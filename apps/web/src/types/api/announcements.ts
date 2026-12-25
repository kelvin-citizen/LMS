import type { Audience, Id, IsoDateTime } from "./common";

export interface AnnouncementRow {
  id: Id;
  title: string;
  body: string;
  audience: Audience;
  pinned: boolean;
  publishedAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  author: string | null;
}

export interface CreateAnnouncementInput {
  title: string;
  body: string;
  audience: Audience;
  pinned?: boolean;
  /** true = publish now; false (default) = save as a draft. */
  publish?: boolean;
}

export type UpdateAnnouncementInput = Partial<Omit<CreateAnnouncementInput, "publish">>;
