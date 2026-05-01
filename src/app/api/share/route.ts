import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getSiteUrl, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const shareSchema = z.object({
  title: z.string().trim().min(1).default("공유 캘린더"),
  mode: z.enum(["full", "partial"]),
  categoryIds: z.array(z.string()).optional().default([]),
  eventIds: z.array(z.string()).optional().default([]),
  expiresAt: z.string().datetime().optional().nullable(),
});

export async function POST(request: NextRequest) {
  const parsed = shareSchema.safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json(
      { error: "공유 설정을 확인해주세요.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const token = crypto.randomUUID().replaceAll("-", "");
  const url = `${getSiteUrl()}/share/${token}`;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      url,
      token,
      notice: "Supabase 환경변수가 없어 데모 공유 링크를 만들었습니다.",
    });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "로그인 후 캘린더를 공유할 수 있습니다." },
      { status: 401 },
    );
  }

  const { error } = await supabase.from("calendar_shares").insert({
    user_id: user.id,
    token,
    title: input.title,
    mode: input.mode,
    category_ids: input.categoryIds,
    event_ids: input.eventIds,
    expires_at: input.expiresAt,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ url, token });
}
