import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import type { CalendarEvent, EventVisibility } from "@/lib/calendar-types";
import { demoCategories } from "@/lib/demo-data";
import { isSupabaseConfigured } from "@/lib/env";
import { mapSupabaseEvent } from "@/lib/calendar-service";
import { syncEventToGoogleCalendar } from "@/lib/google-calendar";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const optionalUrl = z
  .string()
  .trim()
  .url()
  .optional()
  .or(z.literal(""));

const eventSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().optional().default(""),
  startsAt: z.string().trim().min(1),
  endsAt: z.string().trim().optional().or(z.literal("")),
  categoryId: z.string().trim().min(1),
  location: z.string().trim().optional().default(""),
  linkUrl: optionalUrl,
  youtubeUrl: optionalUrl,
  visibility: z
    .enum(["private", "partial", "public"])
    .optional()
    .default("partial"),
  syncGoogle: z.boolean().optional().default(false),
});

function toIsoDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("날짜 형식이 올바르지 않습니다.");
  }

  return date.toISOString();
}

function createDemoEvent(input: z.infer<typeof eventSchema>): CalendarEvent {
  const category =
    demoCategories.find((item) => item.id === input.categoryId) ??
    demoCategories[0];

  return {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description || null,
    startsAt: toIsoDate(input.startsAt),
    endsAt: input.endsAt ? toIsoDate(input.endsAt) : null,
    categoryId: category.id,
    categoryName: category.name,
    categoryColor: category.color,
    location: input.location || null,
    linkUrl: input.linkUrl || null,
    youtubeUrl: input.youtubeUrl || null,
    visibility: input.visibility as EventVisibility,
    isGoogleSynced: false,
    createdAt: new Date().toISOString(),
  };
}

export async function POST(request: NextRequest) {
  const parsed = eventSchema.safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json(
      { error: "입력값을 확인해주세요.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const input = parsed.data;

  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          event: createDemoEvent(input),
          notice: "Supabase 환경변수가 없어 브라우저 세션에만 추가했습니다.",
        },
        { status: 201 },
      );
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "로그인 후 일정을 등록할 수 있습니다." },
        { status: 401 },
      );
    }

    const { data, error } = await supabase
      .from("calendar_events")
      .insert({
        user_id: user.id,
        category_id: input.categoryId,
        title: input.title,
        description: input.description || null,
        starts_at: toIsoDate(input.startsAt),
        ends_at: input.endsAt ? toIsoDate(input.endsAt) : null,
        location: input.location || null,
        link_url: input.linkUrl || null,
        youtube_url: input.youtubeUrl || null,
        visibility: input.visibility,
      })
      .select(
        "id,title,description,starts_at,ends_at,category_id,location,link_url,youtube_url,visibility,google_event_id,is_google_synced,created_at,calendar_categories(name,color)",
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    let event = mapSupabaseEvent(data);
    let notice = "일정이 Supabase에 저장되었습니다.";

    if (input.syncGoogle) {
      try {
        const googleEventId = await syncEventToGoogleCalendar(
          supabase,
          user.id,
          event,
        );
        event = {
          ...event,
          googleEventId,
          isGoogleSynced: true,
        };
        notice = "일정이 Supabase와 Google Calendar에 저장되었습니다.";
      } catch (error) {
        notice =
          error instanceof Error
            ? `Supabase 저장 완료, Google 동기화 실패: ${error.message}`
            : "Supabase 저장 완료, Google 동기화 실패";
      }
    }

    return NextResponse.json({ event, notice }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "일정을 등록하는 중 오류가 발생했습니다.",
      },
      { status: 500 },
    );
  }
}
