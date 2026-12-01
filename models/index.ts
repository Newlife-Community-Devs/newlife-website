export type LayoutComponent = React.FC<{
  children: React.ReactNode;
}>;
export interface UserSession {
  email: string;
  name?: string;
  roles: string[];
  token: string;
  refreshToken: string;
  tokenExpiresAt: string;
  expires: string;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasMore: boolean;
}

export interface SermonListItem {
  id: string;
  title: string;
  summary: string | null;
  audioUrl: string;
  durationSeconds: number | null;
  artworkUrl: string | null;
  publishedAt: string;
}

export interface AdminSermon {
  id: string;
  title: string;
  summary: string | null;
  descriptionHtml: string | null;
  audioUrl: string;
  durationSeconds: number | null;
  artworkUrl: string | null;
  publishedAt: string;
  isVisible: boolean;
}

export interface SermonSyncResult {
  added: number;
  updated: number;
  total: number;
}

export interface AdminTicketType {
  id: string;
  eventId: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  quantity: number;
  maxPerOrder: number;
  salesStartAt: string | null;
  salesEndAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminEvent {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  venue: string | null;
  startAt: string;
  endAt: string | null;
  bannerMediaId: string | null;
  bannerUrl: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  ticketingEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  ticketTypes: AdminTicketType[];
}

export interface PublicEvent {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  venue: string | null;
  startAt: string;
  endAt: string | null;
  bannerUrl: string | null;
  isFeatured: boolean;
  ticketingEnabled: boolean;
}

export interface PublicTicketType {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  remaining: number;
  maxPerOrder: number;
  salesStartAt: string | null;
  salesEndAt: string | null;
  isOnSale: boolean;
}

export interface EventUpsertPayload {
  title: string;
  slug?: string | null;
  description?: string | null;
  venue?: string | null;
  startAt: string;
  endAt?: string | null;
  bannerMediaId?: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  ticketingEnabled: boolean;
}

export interface TicketTypeUpsertPayload {
  name: string;
  description?: string | null;
  price: number;
  quantity: number;
  maxPerOrder: number;
  salesStartAt?: string | null;
  salesEndAt?: string | null;
  isActive: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  isPinned: boolean;
  isPublished: boolean;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface AnnouncementUpsertPayload {
  title: string;
  body: string;
  isPinned: boolean;
  isPublished: boolean;
  publishAt?: string | null;
  expiresAt?: string | null;
}

export interface MediaAsset {
  id: string;
  url: string;
  key: string;
  fileName: string;
  contentType: string;
  sizeBytes: number | null;
  title: string | null;
  altText: string | null;
  createdAt: string;
}

export interface PresignedUpload {
  url: string;
  method: string;
  headers: Record<string, string>;
  key: string;
  publicUrl: string;
  expiresAt: string;
}

export interface RegisterMediaPayload {
  key: string;
  fileName: string;
  contentType: string;
  sizeBytes?: number | null;
  title?: string | null;
  altText?: string | null;
}
export interface Prayer {
  id: string;
  user: {
    name: string;
    initials: string;
    color: string;
  };
  timestamp: string;
  prayer: {
    title: string;
    content: string;
  };
  isAnswered?: boolean;
  isFlagged?: boolean;
}

export interface PrayerRequest {
  id: string;
  name: string;
  status: "Open" | "Closed";
  phone: string;
  dateSubmitted: string;
  canDelete?: boolean;
}
