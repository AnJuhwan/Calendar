"use client";

import {
  CalendarDays,
  CheckCircle2,
  CirclePlay,
  Clock3,
  ExternalLink,
  Filter,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Radio,
  Share2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import type {
  CalendarCategory,
  CalendarEvent,
  DashboardData,
  ShareMode,
} from "@/lib/calendar-types";
import { cn } from "@/lib/utils";

type CalendarWorkspaceProps = {
  data: DashboardData;
};

type CreateEventPayload = {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  categoryId: string;
  location: string;
  linkUrl: string;
  youtubeUrl: string;
  visibility: "private" | "partial" | "public";
  syncGoogle: boolean;
};

const viewYear = 2025;
const viewMonth = 8;
const weekdays = ["S", "M", "T", "W", "T", "F", "S"];

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

function buildMonthDays() {
  const firstDay = new Date(viewYear, viewMonth, 1);
  const start = new Date(firstDay);
  start.setDate(firstDay.getDate() - firstDay.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

function sameDay(date: Date, isoDate: string) {
  const eventDate = new Date(isoDate);
  return (
    date.getFullYear() === eventDate.getFullYear() &&
    date.getMonth() === eventDate.getMonth() &&
    date.getDate() === eventDate.getDate()
  );
}

function sortEvents(events: CalendarEvent[]) {
  return [...events].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
  );
}

function emptyForm(categories: CalendarCategory[]): CreateEventPayload {
  return {
    title: "",
    description: "",
    startsAt: "2025-09-25T23:40",
    endsAt: "",
    categoryId: categories[0]?.id ?? "",
    location: "",
    linkUrl: "",
    youtubeUrl: "",
    visibility: "partial",
    syncGoogle: false,
  };
}

export function CalendarWorkspace({ data }: CalendarWorkspaceProps) {
  const [events, setEvents] = useState(() => sortEvents(data.events));
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(() =>
    data.categories.map((category) => category.id),
  );
  const [form, setForm] = useState<CreateEventPayload>(() =>
    emptyForm(data.categories),
  );
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(data.notice ?? null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    data.events[0]?.id ?? null,
  );

  const allCategoriesSelected =
    selectedCategoryIds.length === data.categories.length;

  const filteredEvents = useMemo(() => {
    if (selectedCategoryIds.length === 0) {
      return [];
    }

    return events.filter((event) =>
      selectedCategoryIds.includes(event.categoryId),
    );
  }, [events, selectedCategoryIds]);

  const selectedEvent =
    events.find((event) => event.id === selectedEventId) ?? filteredEvents[0];

  const monthDays = useMemo(() => buildMonthDays(), []);

  function toggleCategory(categoryId: string) {
    setSelectedCategoryIds((current) => {
      if (current.includes(categoryId)) {
        return current.filter((id) => id !== categoryId);
      }

      return [...current, categoryId];
    });
  }

  function toggleAllCategories() {
    setSelectedCategoryIds((current) =>
      current.length === data.categories.length
        ? []
        : data.categories.map((category) => category.id),
    );
  }

  async function submitEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus(null);

    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json();

      if (!response.ok) {
        setStatus(payload.error ?? "일정을 등록하지 못했습니다.");
        setIsSubmitting(false);
        return;
      }

      setEvents((current) => sortEvents([...current, payload.event]));
      setSelectedCategoryIds((current) =>
        current.includes(payload.event.categoryId)
          ? current
          : [...current, payload.event.categoryId],
      );
      setSelectedEventId(payload.event.id);
      setForm(emptyForm(data.categories));
      setIsCreateOpen(false);
      setStatus(payload.notice ?? "일정이 등록되었습니다.");
      setIsSubmitting(false);
    } catch {
      setStatus("네트워크 상태를 확인한 뒤 다시 시도해주세요.");
      setIsSubmitting(false);
    }
  }

  async function createShare(mode: ShareMode) {
    setStatus(null);

    const categoryIds =
      mode === "partial" && !allCategoriesSelected ? selectedCategoryIds : [];
    const eventIds =
      mode === "partial" && allCategoriesSelected
        ? filteredEvents.map((event) => event.id)
        : [];

    try {
      const response = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: mode === "full" ? "전체 캘린더" : "부분 캘린더",
          mode,
          categoryIds,
          eventIds,
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        setStatus(payload.error ?? "공유 링크를 만들지 못했습니다.");
        return;
      }

      setShareUrl(payload.url);
      setStatus(payload.notice ?? "공유 링크가 준비되었습니다.");
    } catch {
      setStatus("공유 링크 생성 중 네트워크 오류가 발생했습니다.");
    }
  }

  return (
    <main className="min-h-screen bg-[#eef2fb] text-slate-950">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-3 py-4 sm:px-5 lg:px-8">
        <header className="mb-4 flex flex-col gap-4 rounded-2xl border border-white/70 bg-white/82 px-4 py-4 shadow-[0_22px_80px_rgba(80,99,140,0.12)] backdrop-blur sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-[#6d93d6] text-white shadow-sm">
                <CalendarDays size={21} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#6d93d6]">
                  Official Scheduler
                </p>
                <h1 className="text-2xl font-bold tracking-wide sm:text-3xl">
                  Calendar OS
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {data.userEmail ? (
                <form action="/api/auth/sign-out" method="post">
                  <button className="flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50">
                    <LogOut size={15} />
                    <span className="max-w-32 truncate">{data.userEmail}</span>
                  </button>
                </form>
              ) : (
                <Link
                  className="flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50"
                  href="/login"
                >
                  <LogIn size={15} />
                  로그인
                </Link>
              )}

              <a
                className={cn(
                  "flex h-9 items-center gap-2 rounded-full border px-3 text-sm",
                  data.isGoogleConnected
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                )}
                href="/api/google/connect"
              >
                {data.isGoogleConnected ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <Radio size={15} />
                )}
                Google
              </a>

              <button
                className="flex h-9 items-center gap-2 rounded-full bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
                onClick={() => setIsCreateOpen(true)}
                type="button"
              >
                <Plus size={16} />
                일정 등록
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <Filter size={16} className="shrink-0 text-slate-400" />
              <div className="flex min-w-0 flex-wrap gap-2">
                <button
                  className={cn(
                    "h-9 rounded-full border px-4 text-sm font-medium",
                    allCategoriesSelected
                      ? "border-slate-950 bg-slate-950 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                  onClick={toggleAllCategories}
                  type="button"
                >
                  전체
                </button>
                {data.categories.map((category) => {
                  const isActive = selectedCategoryIds.includes(category.id);

                  return (
                    <button
                      className={cn(
                        "flex h-9 items-center gap-2 rounded-full border px-3 text-sm font-medium",
                        isActive
                          ? "border-slate-950 bg-white text-slate-950 shadow-sm"
                          : "border-slate-200 bg-white/60 text-slate-500 hover:bg-white",
                      )}
                      key={category.id}
                      onClick={() => toggleCategory(category.id)}
                      type="button"
                    >
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      {category.name}
                      <span className="text-xs text-slate-400">
                        {
                          events.filter(
                            (event) => event.categoryId === category.id,
                          ).length
                        }
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                className="flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50"
                onClick={() => createShare("full")}
                type="button"
              >
                <Share2 size={15} />
                전체 공유
              </button>
              <button
                className="flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50"
                onClick={() => createShare("partial")}
                type="button"
              >
                <Lock size={15} />
                선택 필터 공유
              </button>
            </div>
          </div>

          {status ? (
            <div className="rounded-xl border border-[#dbe7ff] bg-[#f7faff] px-4 py-2 text-sm text-slate-700">
              {status}
            </div>
          ) : null}

          {shareUrl ? (
            <a
              className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              href={shareUrl}
              rel="noreferrer"
              target="_blank"
            >
              <ExternalLink size={15} />
              <span className="truncate">{shareUrl}</span>
            </a>
          ) : null}
        </header>

        <section className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_22px_80px_rgba(80,99,140,0.12)]">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
              <div>
                <p className="text-sm font-medium text-slate-400">2025</p>
                <h2 className="text-3xl font-black tracking-[0.12em] text-slate-950 sm:text-5xl">
                  SEPTEMBER
                </h2>
              </div>
              <p className="rounded-full bg-[#eef2fb] px-4 py-2 text-sm font-semibold text-[#5d76ad]">
                {filteredEvents.length} schedules
              </p>
            </div>

            <div className="grid grid-cols-7 border-b border-slate-100 bg-[#f8faff] text-center text-sm font-bold text-[#7b8fbd]">
              {weekdays.map((day, index) => (
                <div
                  className="border-r border-slate-100 py-3 last:border-r-0"
                  key={`${day}-${index}`}
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {monthDays.map((day) => {
                const dayEvents = filteredEvents.filter((event) =>
                  sameDay(day, event.startsAt),
                );
                const isCurrentMonth = day.getMonth() === viewMonth;
                const isTargetDay =
                  day.getFullYear() === 2025 &&
                  day.getMonth() === 8 &&
                  day.getDate() === 25;

                return (
                  <div
                    className={cn(
                      "min-h-28 border-b border-r border-slate-100 p-2 last:border-r-0 sm:min-h-36 sm:p-3",
                      !isCurrentMonth && "bg-slate-50/60 text-slate-300",
                      isTargetDay && "bg-[#f5f8ff]",
                    )}
                    key={day.toISOString()}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className={cn(
                          "flex size-7 items-center justify-center rounded-full text-sm font-bold",
                          isCurrentMonth ? "text-slate-700" : "text-slate-300",
                          isTargetDay && "bg-[#6d93d6] text-white",
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {dayEvents.slice(0, 4).map((event) => (
                        <button
                          className="group flex w-full min-w-0 items-center gap-1.5 rounded-lg border border-slate-100 bg-white px-2 py-1.5 text-left text-xs shadow-sm hover:border-slate-300"
                          key={event.id}
                          onClick={() => setSelectedEventId(event.id)}
                          type="button"
                        >
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: event.categoryColor }}
                          />
                          <span className="min-w-0 flex-1 truncate font-semibold text-slate-700">
                            {event.title}
                          </span>
                          {event.youtubeUrl ? (
                            <CirclePlay
                              className="shrink-0 text-slate-400"
                              size={13}
                            />
                          ) : null}
                        </button>
                      ))}
                      {dayEvents.length > 4 ? (
                        <p className="px-2 text-xs font-medium text-slate-400">
                          +{dayEvents.length - 4}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <aside className="rounded-3xl border border-white/70 bg-white p-4 shadow-[0_22px_80px_rgba(80,99,140,0.12)]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#7b8fbd]">
                  Selected
                </p>
                <h2 className="text-lg font-bold">일정 상세</h2>
              </div>
              <Clock3 size={18} className="text-slate-400" />
            </div>

            {selectedEvent ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-100 bg-[#f8faff] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className="size-3 rounded-full"
                      style={{ backgroundColor: selectedEvent.categoryColor }}
                    />
                    <span className="text-sm font-semibold text-slate-500">
                      {selectedEvent.categoryName}
                    </span>
                  </div>
                  <h3 className="break-words text-xl font-black text-slate-950">
                    {selectedEvent.title}
                  </h3>
                  <p className="mt-2 text-sm font-medium text-slate-500">
                    {formatDateTime(selectedEvent.startsAt)}
                  </p>
                </div>

                {selectedEvent.description ? (
                  <p className="rounded-2xl border border-slate-100 p-4 text-sm leading-6 text-slate-600">
                    {selectedEvent.description}
                  </p>
                ) : null}

                <div className="space-y-2">
                  {selectedEvent.linkUrl ? (
                    <a
                      className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-100 px-3 py-2 text-sm hover:bg-slate-50"
                      href={selectedEvent.linkUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <Link2 size={15} />
                      <span className="truncate">{selectedEvent.linkUrl}</span>
                    </a>
                  ) : null}
                  {selectedEvent.youtubeUrl ? (
                    <a
                      className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-100 px-3 py-2 text-sm hover:bg-slate-50"
                      href={selectedEvent.youtubeUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <CirclePlay size={16} />
                      <span className="truncate">
                        {selectedEvent.youtubeUrl}
                      </span>
                    </a>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <span className="rounded-xl border border-slate-100 px-3 py-2 text-center text-xs font-semibold text-slate-500">
                    {selectedEvent.visibility}
                  </span>
                  <span className="rounded-xl border border-slate-100 px-3 py-2 text-center text-xs font-semibold text-slate-500">
                    {selectedEvent.isGoogleSynced ? "Google synced" : "Local"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500">
                선택된 일정이 없습니다.
              </p>
            )}
          </aside>
        </section>
      </div>

      {isCreateOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 px-3 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6"
            onSubmit={submitEvent}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#7b8fbd]">
                  New schedule
                </p>
                <h2 className="mt-1 text-2xl font-black">일정 등록</h2>
              </div>
              <button
                className="flex size-9 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-50"
                onClick={() => setIsCreateOpen(false)}
                type="button"
                title="닫기"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-4">
              <label className="grid gap-1.5 text-sm font-semibold">
                제목
                <input
                  className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#6d93d6]"
                  autoFocus
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  required
                  value={form.title}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">
                  시작
                  <input
                    className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#6d93d6]"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        startsAt: event.target.value,
                      }))
                    }
                    required
                    type="datetime-local"
                    value={form.startsAt}
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  종료
                  <input
                    className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#6d93d6]"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        endsAt: event.target.value,
                      }))
                    }
                    type="datetime-local"
                    value={form.endsAt}
                  />
                </label>
              </div>

              <label className="grid gap-1.5 text-sm font-semibold">
                카테고리
                <select
                  className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#6d93d6]"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      categoryId: event.target.value,
                    }))
                  }
                  value={form.categoryId}
                >
                  {data.categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                설명
                <textarea
                  className="min-h-24 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 font-normal outline-none focus:border-[#6d93d6]"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  value={form.description}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">
                  링크
                  <input
                    className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#6d93d6]"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        linkUrl: event.target.value,
                      }))
                    }
                    placeholder="https://..."
                    type="url"
                    value={form.linkUrl}
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  YouTube
                  <input
                    className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#6d93d6]"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        youtubeUrl: event.target.value,
                      }))
                    }
                    placeholder="https://youtube.com/..."
                    type="url"
                    value={form.youtubeUrl}
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-sm font-semibold">
                {(["private", "partial", "public"] as const).map((value) => (
                  <button
                    className={cn(
                      "h-10 rounded-lg px-2 text-slate-500 hover:bg-white",
                      form.visibility === value &&
                        "bg-white text-slate-950 shadow-sm",
                    )}
                    key={value}
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        visibility: value,
                      }))
                    }
                    type="button"
                  >
                    {value}
                  </button>
                ))}
              </div>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold">
                <span className="flex items-center gap-2">
                  <Radio size={15} />
                  Google Calendar 동기화
                </span>
                <input
                  checked={form.syncGoogle}
                  className="size-4"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      syncGoogle: event.target.checked,
                    }))
                  }
                  type="checkbox"
                />
              </label>

              <button
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                disabled={isSubmitting}
                type="submit"
              >
                <Plus size={16} />
                {isSubmitting ? "등록 중" : "일정 등록"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </main>
  );
}
