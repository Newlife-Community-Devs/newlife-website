export type LayoutComponent = React.FC<{
  children: React.ReactNode;
}>;
export interface EventData {
  id: number;
  title: string;
  preview: string;
  date: string;
  time: string;
  location: string;
  description: string;
  badge: string;
}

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
