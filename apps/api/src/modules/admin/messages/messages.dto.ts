import { z } from 'zod';
import { id, optionalText, page, pageSize, required } from '../../../common/zod.pipe';

/** Who a message goes to; stored as messages.audience_filter (AudienceFilter). */
export const messageAudience = z.discriminatedUnion('group', [
  z.object({ group: z.literal('all') }),
  z.object({ group: z.literal('staff') }),
  z.object({ group: z.literal('classes'), classIds: z.array(id).min(1, 'Choose at least one class').max(30) }),
  z.object({ group: z.literal('owing'), classId: id.nullable().default(null) }),
  z.object({ group: z.literal('learners'), studentIds: z.array(id).min(1, 'Choose at least one learner').max(500) }),
]);
export const messageChannel = z.enum(['sms', 'email']);

/** POST /admin/messages/preview */
export const previewMessage = z.object({ channel: messageChannel, audience: messageAudience, body: z.string().max(2000).default('') });

/** POST /admin/messages */
export const sendMessage = z
  .object({ channel: messageChannel, audience: messageAudience, subject: optionalText(200), body: required(2000) })
  .refine((m) => m.channel === 'sms' || !!m.subject, { message: 'Emails need a subject', path: ['subject'] });

/** GET /admin/messages?channel&q&page&pageSize */
export const listMessages = z.object({ channel: messageChannel.optional(), q: z.string().trim().max(100).optional(), page, pageSize });
