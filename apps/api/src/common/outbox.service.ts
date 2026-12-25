import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

import type { OutgoingMessage } from '../types/messages';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

/**
 * Sends texts and emails.
 *
 * Email goes through Brevo (brevo.com) when BREVO_API_KEY and MAIL_FROM are set in apps/api/.env.
 * Without them (e.g. in development) each email is logged instead, links included, so every
 * screen still works end to end. SMS is always logged until the school chooses an SMS gateway
 * (docs/backend-plan.md §11): replace the SMS branch of `deliver` with the gateway's API call.
 */
@Injectable()
export class OutboxService {
  private readonly logger = new Logger('Outbox');

  /** Brevo settings, read when used so a changed .env applies after a restart. */
  private get brevo() {
    const apiKey = process.env.BREVO_API_KEY?.trim();
    const fromEmail = process.env.MAIL_FROM?.trim();
    if (!apiKey || !fromEmail) return null;
    return { apiKey, sender: { email: fromEmail, name: process.env.MAIL_FROM_NAME?.trim() || 'Child Time Preparatory & JHS' } };
  }

  async deliver(msg: OutgoingMessage): Promise<{ ok: true; providerRef: string } | { ok: false; error: string }> {
    if (msg.channel === 'email' && this.brevo) {
      const result = await this.sendEmail(msg.to, msg.subject || 'A message from the school', textToHtml(msg.body), msg.body);
      return result.ok ? { ok: true, providerRef: result.messageId } : result;
    }
    this.logger.log(`[${msg.channel}] → ${msg.to}${msg.subject ? ` · ${msg.subject}` : ''} · ${msg.body.slice(0, 80)}`);
    return { ok: true, providerRef: `dev-${Date.now().toString(36)}` };
  }

  /**
   * Invite and password-reset links. Throws when the email provider refuses, so the caller's
   * transaction rolls back and the admin sees why (rather than an account nobody can open).
   */
  async sendLink(to: string, purpose: 'invite' | 'reset', link: string) {
    const subject = purpose === 'invite' ? 'Set up your school portal account' : 'Reset your school portal password';
    const brevo = this.brevo;
    if (!brevo) {
      this.logger.log(`[email] → ${to} · ${subject}: ${link}`);
      return;
    }
    const { html, text } = linkEmail(purpose, link, brevo.sender.name);
    const result = await this.sendEmail(to, subject, html, text);
    if (!result.ok) throw new ServiceUnavailableException(`The email to ${to} could not be sent (${result.error}). Please try again later.`);
    this.logger.log(`[email] ${purpose} link sent to ${to} (${result.messageId})`);
  }

  private async sendEmail(
    to: string,
    subject: string,
    htmlContent: string,
    textContent: string,
  ): Promise<{ ok: true; messageId: string } | { ok: false; error: string }> {
    const brevo = this.brevo;
    if (!brevo) return { ok: false, error: 'email is not set up' };
    try {
      const response = await fetch(BREVO_URL, {
        method: 'POST',
        headers: { 'api-key': brevo.apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: brevo.sender, to: [{ email: to }], subject, htmlContent, textContent }),
        signal: AbortSignal.timeout(15_000),
      });
      const body = (await response.json().catch(() => ({}))) as { messageId?: string; message?: string; code?: string };
      if (!response.ok) {
        this.logger.error(`Brevo refused the email to ${to}: ${response.status} ${body.code ?? ''} ${body.message ?? ''}`.trim());
        return { ok: false, error: body.message ?? `email provider answered ${response.status}` };
      }
      return { ok: true, messageId: body.messageId ?? 'brevo' };
    } catch (error) {
      this.logger.error(`Could not reach Brevo for the email to ${to}: ${error instanceof Error ? error.message : String(error)}`);
      return { ok: false, error: 'could not reach the email provider' };
    }
  }
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Plain text to simple HTML: blank lines separate paragraphs. */
function textToHtml(text: string) {
  const paragraphs = text.split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px">${escape(p).replace(/\n/g, '<br>')}</p>`);
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1e293b">${paragraphs.join('')}</div>`;
}

/** The invite or reset email, as HTML and plain text. */
function linkEmail(purpose: 'invite' | 'reset', link: string, school: string) {
  const invite = purpose === 'invite';
  const intro = invite
    ? `You have been given an account on the ${school} school portal. Choose a password to start using it.`
    : `We received a request to reset your ${school} school portal password. Choose a new password below.`;
  const button = invite ? 'Set up my account' : 'Choose a new password';
  const expiry = invite ? 'This link works once and expires in 7 days.' : 'This link works once and expires in 2 hours.';
  const ignore = invite
    ? 'If you were not expecting this, you can ignore this email.'
    : 'If you did not ask for this, you can ignore this email: your password will not change.';

  const html = `<!doctype html>
<html><body style="margin:0;background:#f1f5f9;padding:24px 12px">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;font-family:Arial,Helvetica,sans-serif;color:#1e293b">
    <p style="margin:0 0 4px;font-size:13px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#1d3a8a">${escape(school)}</p>
    <h1 style="margin:0 0 16px;font-size:22px;color:#0f1f4d">${invite ? 'Welcome to the school portal' : 'Reset your password'}</h1>
    <p style="margin:0 0 24px;font-size:15px;line-height:1.6">${escape(intro)}</p>
    <p style="margin:0 0 24px"><a href="${escape(link)}" style="display:inline-block;background:#1d3a8a;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">${button}</a></p>
    <p style="margin:0 0 8px;font-size:13px;color:#64748b">${expiry}</p>
    <p style="margin:0 0 8px;font-size:13px;color:#64748b">If the button does not work, copy this address into your browser:<br><a href="${escape(link)}" style="color:#1d3a8a;word-break:break-all">${escape(link)}</a></p>
    <p style="margin:16px 0 0;font-size:13px;color:#64748b">${escape(ignore)}</p>
  </div>
</body></html>`;

  const text = `${school}\n\n${intro}\n\n${button}: ${link}\n\n${expiry}\n${ignore}\n`;
  return { html, text };
}
