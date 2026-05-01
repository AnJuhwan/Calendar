import { CalendarDays, CirclePlay, ExternalLink, Link2 } from "lucide-react";

import type { SharedCalendarData } from "@/lib/calendar-types";

function formatSharedDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export function SharedCalendarView({ data }: { data: SharedCalendarData }) {
  return (
    <main className="min-h-screen bg-[var(--app-bg)] text-[var(--app-fg)]">
      <section className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-md bg-[var(--fg)] text-[var(--bg)]">
              <CalendarDays size={18} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold">{data.title}</h1>
              <p className="text-sm text-[var(--muted)]">
                {data.mode === "full" ? "전체 공유" : "부분 공유"} ·{" "}
                {data.events.length}개 일정
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.categories.map((category) => (
              <span
                className="flex h-8 items-center gap-2 rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-sm"
                key={category.id}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                {category.name}
              </span>
            ))}
          </div>
        </header>

        <div className="grid gap-2 py-5">
          {data.events.map((event) => (
            <article
              className="grid gap-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-4 sm:grid-cols-[180px_minmax(0,1fr)_auto]"
              key={event.id}
            >
              <div className="text-sm text-[var(--muted)]">
                {formatSharedDate(event.startsAt)}
              </div>
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: event.categoryColor }}
                  />
                  <h2 className="truncate text-base font-semibold">
                    {event.title}
                  </h2>
                </div>
                {event.description ? (
                  <p className="mt-2 text-sm text-[var(--soft-fg)]">
                    {event.description}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {event.linkUrl ? (
                  <a
                    className="flex size-8 items-center justify-center rounded-md border border-[var(--line)] hover:bg-[var(--hover)]"
                    href={event.linkUrl}
                    rel="noreferrer"
                    target="_blank"
                    title="링크 열기"
                  >
                    <Link2 size={15} />
                  </a>
                ) : null}
                {event.youtubeUrl ? (
                  <a
                    className="flex size-8 items-center justify-center rounded-md border border-[var(--line)] hover:bg-[var(--hover)]"
                    href={event.youtubeUrl}
                    rel="noreferrer"
                    target="_blank"
                    title="YouTube 열기"
                  >
                    <CirclePlay size={16} />
                  </a>
                ) : null}
                <ExternalLink size={15} className="text-[var(--muted)]" />
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
