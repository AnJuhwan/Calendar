import type { SupabaseClient } from "@supabase/supabase-js";

import type { CalendarEvent } from "@/lib/calendar-types";
import { defaultTimeZone, getSiteUrl, isGoogleConfigured } from "@/lib/env";

type GoogleTokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  token_type: string;
};

type GoogleProfile = {
  email?: string;
};

type GoogleConnectionRow = {
  user_id: string;
  provider_account_email: string | null;
  access_token: string;
  refresh_token: string | null;
  expires_at: string;
  calendar_id: string | null;
};

function requireGoogleConfig() {
  if (!isGoogleConfigured()) {
    throw new Error("Google Calendar OAuth environment variables are missing.");
  }
}

export function getGoogleRedirectUri() {
  return `${getSiteUrl()}/api/google/callback`;
}

export function buildGoogleOAuthUrl(state: string) {
  requireGoogleConfig();

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  url.searchParams.set("redirect_uri", getGoogleRedirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set(
    "scope",
    [
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/calendar.readonly",
      "https://www.googleapis.com/auth/userinfo.email",
    ].join(" "),
  );
  url.searchParams.set("state", state);

  return url;
}

export async function exchangeGoogleCode(code: string) {
  requireGoogleConfig();

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: getGoogleRedirectUri(),
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return (await response.json()) as GoogleTokenResponse;
}

export async function refreshGoogleAccessToken(refreshToken: string) {
  requireGoogleConfig();

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return (await response.json()) as GoogleTokenResponse;
}

export async function fetchGoogleProfile(accessToken: string) {
  const response = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    return {};
  }

  return (await response.json()) as GoogleProfile;
}

function googleDescription(event: CalendarEvent) {
  const lines = [event.description ?? ""].filter(Boolean);

  if (event.linkUrl) {
    lines.push(`Link: ${event.linkUrl}`);
  }

  if (event.youtubeUrl) {
    lines.push(`YouTube: ${event.youtubeUrl}`);
  }

  return lines.join("\n\n");
}

async function resolveAccessToken(
  supabase: SupabaseClient,
  connection: GoogleConnectionRow,
) {
  const expiresAt = new Date(connection.expires_at).getTime();

  if (expiresAt > Date.now() + 60_000) {
    return connection.access_token;
  }

  if (!connection.refresh_token) {
    throw new Error("Google refresh token is missing. Reconnect Google Calendar.");
  }

  const refreshed = await refreshGoogleAccessToken(connection.refresh_token);
  const nextExpiresAt = new Date(
    Date.now() + refreshed.expires_in * 1000,
  ).toISOString();

  await supabase
    .from("google_calendar_connections")
    .update({
      access_token: refreshed.access_token,
      expires_at: nextExpiresAt,
      scope: refreshed.scope,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", connection.user_id);

  return refreshed.access_token;
}

export async function syncEventToGoogleCalendar(
  supabase: SupabaseClient,
  userId: string,
  event: CalendarEvent,
) {
  const { data: connection, error } = await supabase
    .from("google_calendar_connections")
    .select(
      "user_id,provider_account_email,access_token,refresh_token,expires_at,calendar_id",
    )
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !connection) {
    throw new Error("Google Calendar is not connected.");
  }

  const googleConnection = connection as GoogleConnectionRow;
  const accessToken = await resolveAccessToken(supabase, googleConnection);
  const calendarId = googleConnection.calendar_id || "primary";
  const endsAt =
    event.endsAt ??
    new Date(new Date(event.startsAt).getTime() + 60 * 60 * 1000).toISOString();

  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId,
    )}/events`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        summary: event.title,
        description: googleDescription(event),
        location: event.location || undefined,
        start: {
          dateTime: event.startsAt,
          timeZone: defaultTimeZone,
        },
        end: {
          dateTime: endsAt,
          timeZone: defaultTimeZone,
        },
        source: event.linkUrl
          ? {
              title: event.title,
              url: event.linkUrl,
            }
          : undefined,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const googleEvent = (await response.json()) as { id: string };

  await supabase
    .from("calendar_events")
    .update({
      google_event_id: googleEvent.id,
      is_google_synced: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", event.id)
    .eq("user_id", userId);

  return googleEvent.id;
}
