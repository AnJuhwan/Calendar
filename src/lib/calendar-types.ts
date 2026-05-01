export type ShareMode = "full" | "partial";

export type EventVisibility = "private" | "partial" | "public";

export type CalendarCategory = {
  id: string;
  name: string;
  color: string;
  position?: number;
};

export type CalendarEvent = {
  id: string;
  title: string;
  description?: string | null;
  startsAt: string;
  endsAt?: string | null;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  location?: string | null;
  linkUrl?: string | null;
  youtubeUrl?: string | null;
  visibility: EventVisibility;
  googleEventId?: string | null;
  isGoogleSynced?: boolean;
  createdAt?: string;
};

export type DashboardData = {
  categories: CalendarCategory[];
  events: CalendarEvent[];
  isSupabaseConfigured: boolean;
  isGoogleConnected: boolean;
  userEmail?: string | null;
  notice?: string;
};

export type SharedCalendarData = {
  title: string;
  mode: ShareMode;
  categories: CalendarCategory[];
  events: CalendarEvent[];
};
