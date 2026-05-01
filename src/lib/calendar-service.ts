import type {
  CalendarCategory,
  CalendarEvent,
  DashboardData,
  EventVisibility,
  SharedCalendarData,
} from "@/lib/calendar-types";
import { demoCategories, demoEvents, defaultCategorySeeds } from "@/lib/demo-data";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type SupabaseCategoryRow = {
  id: string;
  name: string;
  color: string;
  position: number | null;
};

type SupabaseEventRow = {
  id: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string | null;
  category_id: string;
  location: string | null;
  link_url: string | null;
  youtube_url: string | null;
  visibility: EventVisibility;
  google_event_id: string | null;
  is_google_synced: boolean | null;
  created_at: string;
  calendar_categories:
    | {
        name: string;
        color: string;
      }
    | {
        name: string;
        color: string;
      }[]
    | null;
};

export function mapSupabaseCategory(row: SupabaseCategoryRow): CalendarCategory {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    position: row.position ?? undefined,
  };
}

export function mapSupabaseEvent(row: SupabaseEventRow): CalendarEvent {
  const relation = Array.isArray(row.calendar_categories)
    ? row.calendar_categories[0]
    : row.calendar_categories;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    categoryId: row.category_id,
    categoryName: relation?.name ?? "미분류",
    categoryColor: relation?.color ?? "#71717a",
    location: row.location,
    linkUrl: row.link_url,
    youtubeUrl: row.youtube_url,
    visibility: row.visibility,
    googleEventId: row.google_event_id,
    isGoogleSynced: Boolean(row.is_google_synced),
    createdAt: row.created_at,
  };
}

async function ensureDefaultCategories(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: existing, error } = await supabase
    .from("calendar_categories")
    .select("id,name,color,position")
    .eq("user_id", userId)
    .order("position", { ascending: true });

  if (error) {
    throw error;
  }

  if (existing.length > 0) {
    return existing.map((row) => mapSupabaseCategory(row as SupabaseCategoryRow));
  }

  const seeds = defaultCategorySeeds.map((category) => ({
    user_id: userId,
    name: category.name,
    color: category.color,
    position: category.position,
  }));

  const { data: inserted, error: insertError } = await supabase
    .from("calendar_categories")
    .insert(seeds)
    .select("id,name,color,position")
    .order("position", { ascending: true });

  if (insertError) {
    throw insertError;
  }

  return inserted.map((row) => mapSupabaseCategory(row as SupabaseCategoryRow));
}

export async function getDashboardData(): Promise<DashboardData> {
  if (!isSupabaseConfigured()) {
    return {
      categories: demoCategories,
      events: demoEvents,
      isSupabaseConfigured: false,
      isGoogleConnected: false,
      notice: "Supabase 환경변수가 없어 데모 데이터로 표시 중입니다.",
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        categories: demoCategories,
        events: demoEvents,
        isSupabaseConfigured: true,
        isGoogleConnected: false,
        notice: "로그인하면 Supabase에 실제 일정이 저장됩니다.",
      };
    }

    const categories = await ensureDefaultCategories(user.id);
    const { data: events, error: eventsError } = await supabase
      .from("calendar_events")
      .select(
        "id,title,description,starts_at,ends_at,category_id,location,link_url,youtube_url,visibility,google_event_id,is_google_synced,created_at,calendar_categories(name,color)",
      )
      .eq("user_id", user.id)
      .order("starts_at", { ascending: true });

    if (eventsError) {
      throw eventsError;
    }

    const { data: googleConnection } = await supabase
      .from("google_calendar_connections")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    return {
      categories,
      events: events.map((row) => mapSupabaseEvent(row as SupabaseEventRow)),
      isSupabaseConfigured: true,
      isGoogleConnected: Boolean(googleConnection),
      userEmail: user.email,
    };
  } catch (error) {
    console.error(error);
    return {
      categories: demoCategories,
      events: demoEvents,
      isSupabaseConfigured: true,
      isGoogleConnected: false,
      notice: "Supabase 테이블이 아직 준비되지 않아 데모 데이터로 표시 중입니다.",
    };
  }
}

export async function getSharedCalendarData(
  token: string,
): Promise<SharedCalendarData | null> {
  if (!isSupabaseConfigured()) {
    return {
      title: "공유 캘린더 미리보기",
      mode: "partial",
      categories: demoCategories.slice(0, 3),
      events: demoEvents.filter((event) => event.visibility !== "private"),
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_shared_calendar", {
    share_token: token,
  });

  if (error || !data) {
    return null;
  }

  return data as SharedCalendarData;
}
