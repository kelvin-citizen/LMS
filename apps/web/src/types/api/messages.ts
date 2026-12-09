import type { DeliveryStatus, Id, IsoDateTime, MessageChannel, PageQuery } from "./common";

/** Who a message goes to. Learner groups reach their guardians. */
export type MessageAudience =
  | { group: "all" }
  | { group: "staff" }
  | { group: "classes"; classIds: Id[] }
  /** Guardians of learners who owe fees, in one class or (null) the whole school. */
  | { group: "owing"; classId: Id | null }
  | { group: "learners"; studentIds: Id[] };

export interface MessageFilters extends PageQuery {
  channel?: MessageChannel;
  q?: string;
}

export interface MessageRow {
  id: Id;
  channel: MessageChannel;
  audienceLabel: string;
  subject: string | null;
  body: string;
  sentAt: IsoDateTime;
  sentBy: string | null;
  recipients: number;
  delivered: number;
  failed: number;
}

export interface Message {
  id: Id;
  channel: MessageChannel;
  audienceLabel: string;
  audienceFilter: MessageAudience;
  subject: string | null;
  body: string;
  sentBy: Id | null;
  sentAt: IsoDateTime;
}

export interface MessageDetail extends Message {
  recipients: { address: string; status: DeliveryStatus; error: string | null; updatedAt: IsoDateTime }[];
}

export interface PreviewInput {
  channel: MessageChannel;
  audience: MessageAudience;
  body?: string;
}

export interface MessagePreview {
  audienceLabel: string;
  recipients: number;
  /** People in the group with no phone number (SMS) or email address (email). */
  missingAddress: number;
  /** Up to 5 recipient names. */
  sample: string[];
  /** SMS only: parts per message and the total texts that will be sent. */
  sms: { parts: number; perPart: number; unicode: boolean; totalMessages: number } | null;
}

export interface SendMessageInput {
  channel: MessageChannel;
  audience: MessageAudience;
  /** Required for email. */
  subject?: string | null;
  body: string;
}

export interface SentMessage extends Message {
  /** How many people it was sent to. */
  recipients: number;
}
