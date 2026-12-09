import type { z } from 'zod';
import type { listMessages, previewMessage, sendMessage } from '../modules/admin/messages/messages.dto';

/** Who a message goes to (messages.audience_filter). */
export type AudienceFilter =
  | { group: 'all' }
  | { group: 'classes'; classIds: string[] }
  | { group: 'owing'; classId: string | null }
  | { group: 'learners'; studentIds: string[] }
  | { group: 'staff' };

/** One person a message is delivered to. */
export interface Recipient {
  guardianId: string | null;
  staffId: string | null;
  studentId: string | null;
  name: string;
  address: string;
}

/** One text or email handed to the outbox. */
export interface OutgoingMessage {
  channel: 'sms' | 'email';
  to: string;
  subject?: string | null;
  body: string;
}

export type ListMessages = z.infer<typeof listMessages>;
export type PreviewMessage = z.infer<typeof previewMessage>;
export type SendMessage = z.infer<typeof sendMessage>;
