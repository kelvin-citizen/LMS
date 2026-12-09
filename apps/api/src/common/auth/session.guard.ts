import { ForbiddenException, Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { and, eq, gt } from 'drizzle-orm';
import type { Request } from 'express';
import { guardians, rolePermissions, sessions, staff, students, users } from '../../db';
import { DatabaseService } from '../../database/database.service';
import { hashToken } from './crypto';
import { ADMIN_PORTAL_ROLES, AdminPortal, Public, RequirePermission } from './current-user';
import type { CurrentUser, Permission, Role } from '../../types/auth';

export const SESSION_COOKIE = 'lms_session';

/** Session token from the cookie (browser) or an Authorization: Bearer header (server-to-server). */
export function readToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) return auth.slice(7).trim() || null;
  const cookie = req.headers.cookie;
  if (!cookie) return null;
  for (const part of cookie.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === SESSION_COOKIE) return decodeURIComponent(v.join('=')) || null;
  }
  return null;
}

/**
 * Runs before every route (registered as APP_GUARD). Loads the signed-in user from the session,
 * then checks the route's @AdminPortal / @RequirePermission requirements.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly database: DatabaseService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride(Public, targets)) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user?: CurrentUser }>();
    const token = readToken(req);
    if (!token) throw new UnauthorizedException('Please sign in.');
    const user = await this.load(token);
    if (!user) throw new UnauthorizedException('Your session has ended. Please sign in again.');
    req.user = user;

    const permission = this.reflector.getAllAndOverride(RequirePermission, targets);
    const adminOnly = this.reflector.getAllAndOverride(AdminPortal, targets);
    if ((permission || adminOnly) && !ADMIN_PORTAL_ROLES.includes(user.role)) {
      throw new ForbiddenException('This is part of the admin portal.');
    }
    if (permission && user.role !== 'admin' && !user.permissions.has(permission)) {
      throw new ForbiddenException('Your role does not have access to this. Ask an administrator.');
    }
    return true;
  }

  private async load(token: string): Promise<CurrentUser | null> {
    const db = this.database.db;
    const [row] = await db
      .select({
        sessionId: sessions.id,
        userId: users.id,
        role: users.role,
        status: users.status,
        staffId: staff.id,
        staffName: staff.fullName,
        staffTitle: staff.title,
        staffActive: staff.active,
        studentId: students.id,
        studentFirst: students.firstName,
        studentLast: students.lastName,
        guardianId: guardians.id,
        guardianName: guardians.fullName,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .leftJoin(staff, eq(staff.userId, users.id))
      .leftJoin(students, eq(students.userId, users.id))
      .leftJoin(guardians, eq(guardians.userId, users.id))
      .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
      .limit(1);
    if (!row || row.status !== 'active' || row.staffActive === false) return null;

    const perms = await db.select({ p: rolePermissions.permission }).from(rolePermissions).where(eq(rolePermissions.role, row.role));
    const name = row.staffName
      ? [row.staffTitle, row.staffName].filter(Boolean).join(' ')
      : row.studentFirst
        ? `${row.studentFirst} ${row.studentLast}`
        : (row.guardianName ?? '');
    return {
      userId: row.userId,
      sessionId: row.sessionId,
      role: row.role as Role,
      name,
      staffId: row.staffId,
      studentId: row.studentId,
      guardianId: row.guardianId,
      permissions: new Set(perms.map((p) => p.p as Permission)),
    };
  }
}
