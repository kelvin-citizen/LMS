import { BadRequestException, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { passwordResets, sessions, staff, users } from '../../db';
import { DatabaseService } from '../../database/database.service';
import { AuditService } from '../../common/audit.service';
import { OutboxService } from '../../common/outbox.service';
import { hashPassword, hashToken, newToken, verifyPassword } from '../../common/auth/crypto';
import { ADMIN_PORTAL_ROLES } from '../../common/auth/current-user';
import type { Database, Transaction } from '../../types/database';
import type { CurrentUser, Role } from '../../types/auth';

const SESSION_DAYS = 7;
const INVITE_DAYS = 7;
const RESET_HOURS = 2;
const WEB_URL = () => process.env.WEB_URL ?? 'http://localhost:3000';

/** Which portal to open after sign-in. */
export function portalFor(role: Role): string {
  if (ADMIN_PORTAL_ROLES.includes(role)) return '/admin';
  if (role === 'teacher' || role === 'support') return '/staff';
  if (role === 'student') return '/student';
  return '/parents';
}

@Injectable()
export class AuthService {
  // Simple in-memory brake on password guessing: 8 failures per identifier per 15 minutes.
  private readonly failures = new Map<string, { count: number; until: number }>();

  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
    private readonly outbox: OutboxService,
  ) {}

  async login(identifier: string, password: string, meta: { ip?: string; userAgent?: string }) {
    const key = identifier.toLowerCase();
    const f = this.failures.get(key);
    if (f && f.count >= 8 && f.until > Date.now()) {
      throw new HttpException('Too many attempts. Wait 15 minutes and try again.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const db = this.database.db;
    const [user] = await db
      .select()
      .from(users)
      .where(or(eq(users.email, identifier), eq(users.phone, identifier), eq(users.loginCode, identifier.toUpperCase())))
      .limit(1);
    const ok = user && user.status === 'active' && (await verifyPassword(password, user.passwordHash));
    if (!ok || !user) {
      this.failures.set(key, { count: (f && f.until > Date.now() ? f.count : 0) + 1, until: Date.now() + 15 * 60_000 });
      throw new UnauthorizedException('That sign-in or password is not right.');
    }
    if (user.role !== 'parent' && user.role !== 'student') {
      const [member] = await db.select({ active: staff.active }).from(staff).where(eq(staff.userId, user.id)).limit(1);
      if (member && !member.active) throw new UnauthorizedException('Your access is paused. Please speak to the school office.');
    }
    this.failures.delete(key);

    const token = newToken();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
    await db.transaction(async (tx) => {
      await tx.insert(sessions).values({ userId: user.id, tokenHash: hashToken(token), expiresAt, ip: meta.ip ?? null, userAgent: meta.userAgent ?? null });
      await tx.update(users).set({ lastSignInAt: new Date() }).where(eq(users.id, user.id));
      await this.audit.record(tx, { userId: user.id }, 'auth.login', 'users', user.id);
    });
    return { token, expiresAt, role: user.role as Role, portal: portalFor(user.role as Role) };
  }

  /** GET /auth/me: who is signed in and what they can open. */
  me(user: CurrentUser) {
    return {
      name: user.name,
      role: user.role,
      portal: portalFor(user.role),
      staffId: user.staffId,
      studentId: user.studentId,
      permissions: user.role === 'admin' ? 'all' : [...user.permissions],
    };
  }

  async logout(user: CurrentUser) {
    await this.database.db.delete(sessions).where(eq(sessions.id, user.sessionId));
  }

  /** Creates a one-time link for a new account (invite) or a forgotten password (reset). */
  /** With no email, nothing is sent: the link is returned for the office to pass on (e.g. by SMS). */
  async issueLink(db: Database | Transaction, userId: string, email: string | null, purpose: 'invite' | 'reset') {
    const token = newToken();
    const ms = purpose === 'invite' ? INVITE_DAYS * 86_400_000 : RESET_HOURS * 3_600_000;
    await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + ms) });
    const link = `${WEB_URL()}/auth/set-password?token=${token}`;
    if (email) await this.outbox.sendLink(email, purpose, link);
    return link;
  }

  /** Always answers the same way so it cannot be used to discover which emails have accounts. */
  async forgotPassword(email: string) {
    const db = this.database.db;
    const [user] = await db.select({ id: users.id, email: users.email }).from(users).where(and(eq(users.email, email), eq(users.status, 'active'))).limit(1);
    if (!user?.email) return;
    // A failed email must not change the answer, or it would reveal that the account exists.
    await this.issueLink(db, user.id, user.email, 'reset').catch((error: unknown) =>
      console.error(`[auth] reset link for ${email} not sent: ${error instanceof Error ? error.message : String(error)}`),
    );
  }

  /** Accept an invite or finish a reset: set the password, activate the account, sign out elsewhere. */
  async setPassword(token: string, password: string) {
    const db = this.database.db;
    await db.transaction(async (tx) => {
      const [link] = await tx
        .select()
        .from(passwordResets)
        .where(and(eq(passwordResets.tokenHash, hashToken(token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
        .limit(1);
      if (!link) throw new BadRequestException('This link has expired or was already used. Ask the school office for a new one.');
      await tx.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.tokenHash, link.tokenHash));
      await tx
        .update(users)
        .set({ passwordHash: await hashPassword(password), status: 'active' })
        .where(eq(users.id, link.userId));
      await tx.delete(sessions).where(eq(sessions.userId, link.userId));
      await this.audit.record(tx, { userId: link.userId }, 'auth.set_password', 'users', link.userId);
    });
  }
}
