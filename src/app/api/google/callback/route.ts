import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import {
  exchangeGoogleCode,
  fetchGoogleProfile,
} from "@/lib/google-calendar";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookieStore = await cookies();
  const savedState = cookieStore.get("google_oauth_state")?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.json(
      { error: "Google OAuth state가 일치하지 않습니다." },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const tokens = await exchangeGoogleCode(code);
    const profile = await fetchGoogleProfile(tokens.access_token);
    const { data: existing } = await supabase
      .from("google_calendar_connections")
      .select("refresh_token")
      .eq("user_id", user.id)
      .maybeSingle();

    const refreshToken = tokens.refresh_token ?? existing?.refresh_token ?? null;

    await supabase.from("google_calendar_connections").upsert({
      user_id: user.id,
      provider_account_email: profile.email ?? user.email ?? null,
      access_token: tokens.access_token,
      refresh_token: refreshToken,
      expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
      calendar_id: "primary",
      scope: tokens.scope,
      updated_at: new Date().toISOString(),
    });

    cookieStore.delete("google_oauth_state");

    return NextResponse.redirect(new URL("/?google=connected", request.url));
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Google Calendar 연결 중 오류가 발생했습니다.",
      },
      { status: 500 },
    );
  }
}
