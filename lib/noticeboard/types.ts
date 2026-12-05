import type { RichDoc } from "@/lib/rich-text/doc";
import type { FileAnswer } from "@/lib/forms/types";

// Noticeboard (Communications – Updates; docs/base-updates.md). What the screens share: client and server.

export type Confirm = "seen" | "understood";
export type PostStatus = "draft" | "waiting" | "changes_requested" | "rejected" | "published";
export type AudienceKind = "everyone" | "staff" | "role" | "person" | "my_team" | "my_families";
export type FeedFilter = "all" | "unread" | "confirm" | "mine";

export const FEED_FILTERS: { key: FeedFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "confirm", label: "To confirm" },
  { key: "mine", label: "From me" },
];

export const PAGE_SIZE = 20;
export const TITLE_MAX = 150;
export const COMMENT_MAX = 2000;
export const MAX_POST_FILES = 10;
/** The folder of the bucket (lib/files/bucket.ts, FILES_BUCKET) where the files of the Noticeboard go. */
export const noticeboardFolder = (serviceId: string) => `${serviceId}/noticeboard/`;

/** The two ways of asking to confirm (Irene, 05/12/2026: "que se ha visto o que se ha entendido"). */
export const CONFIRM_TEXT: Record<Confirm, { option: string; band: string; button: string; done: string; todo: string }> = {
  seen: {
    option: "They have seen it",
    band: "Please confirm you have seen this",
    button: "I have seen it",
    done: "You confirmed you have seen it",
    todo: "Confirm you have seen",
  },
  understood: {
    option: "They have read and understood it",
    band: "Please confirm you have read and understood this",
    button: "I have read and understood it",
    done: "You confirmed you have read and understood it",
    todo: "Confirm you have read and understood",
  },
};

export const STATUS_TEXT: Record<PostStatus, { label: string; tone: "neutral" | "accent" | "ok" | "warn" | "bad" }> = {
  draft: { label: "Draft", tone: "neutral" },
  waiting: { label: "Waiting for approval", tone: "accent" },
  changes_requested: { label: "Changes requested", tone: "warn" },
  rejected: { label: "Rejected", tone: "bad" },
  published: { label: "Published", tone: "ok" },
};

/** One destination, as the window of writing keeps it. */
export type AudiencePick = { kind: AudienceKind; roleCode?: string | null; personId?: string | null; label: string };

export type PostFile = FileAnswer;

export type CommentView = {
  id: string;
  parentId: string | null;
  authorId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
  likes: number;
  liked: boolean;
  canDelete: boolean;
};

export type PostView = {
  id: string;
  title: string;
  body: RichDoc;
  files: PostFile[];
  /** Signed links of its files and pictures (path -> url), 1 hour. */
  links: Record<string, string>;
  authorId: string | null;
  authorName: string;
  asService: boolean;
  audienceLabel: string;
  confirm: Confirm | null;
  confirmBy: string | null;
  pinnedUntil: string | null;
  /** Pinned today. */
  pinned: boolean;
  reactionsOn: boolean;
  status: PostStatus;
  approvalRequestId: string | null;
  decidedByName: string | null;
  decisionComment: string | null;
  publishedAt: string | null;
  editedAt: string | null;
  /** I wrote it, or it is signed by the service and I sign as the service: I can change it and see who read it. */
  canManage: boolean;
  likes: number;
  liked: boolean;
  commentCount: number;
  seenAt: string | null;
  confirmedAt: string | null;
  /** Only for who can manage it, once published. */
  stats: { reach: number; seen: number; confirmed: number } | null;
  comments: CommentView[];
};

/** What the window of writing sends. */
export type PostInput = {
  id: string | null;
  title: string;
  body: unknown;
  files: PostFile[];
  asService: boolean;
  confirm: Confirm | null;
  confirmBy: string;
  pinnedUntil: string;
  reactionsOn: boolean;
  audience: AudiencePick[];
  send: boolean;
};

/** Who can be chosen one by one in the window of writing. */
export type PersonOption = { id: string; name: string; roles: string; isParent: boolean };

/** What a screen needs to write: the groups and people it may choose, and how it may send. */
export type Writer = {
  serviceId: string;
  serviceName: string;
  myName: string;
  /** Publishes at once; without it, it goes for approval. */
  direct: boolean;
  asService: boolean;
  /** Groups of the whole service (Everyone, All staff, a role): SERVICE.ALL_DATA. */
  wholeService: boolean;
  roles: { code: string; name: string }[];
  people: PersonOption[];
};
