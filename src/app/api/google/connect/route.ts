import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { isGoogleConfigured, isSupabaseConfigured } from "@/lib/env";
import { buildGoogleOAuthUrl } from "@/lib/google-calendar";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured() || !isGoogleConfigured()) {
    return NextResponse.json(
      { error: "Supabase와 Google OAuth 환경변수를 먼저 설정해주세요." },
      { status: 501 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const state = crypto.randomUUID();
  const cookieStore = await cookies();
  cookieStore.set("google_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 10 * 60,
  });

  return NextResponse.redirect(buildGoogleOAuthUrl(state));
}
