import type { CalendarCategory, CalendarEvent } from "@/lib/calendar-types";

export const defaultCategorySeeds: CalendarCategory[] = [
  { id: "strategy", name: "전략", color: "#5b8def", position: 1 },
  { id: "launch", name: "런칭", color: "#10b981", position: 2 },
  { id: "content", name: "콘텐츠", color: "#f59e0b", position: 3 },
  { id: "personal", name: "개인", color: "#f43f5e", position: 4 },
];

export const demoCategories = defaultCategorySeeds;

export const demoEvents: CalendarEvent[] = [
  {
    id: "demo-1",
    title: "YouTube 캠페인 공개",
    description: "영상 링크와 랜딩 페이지를 함께 저장하는 일정 예시입니다.",
    startsAt: "2025-09-25T23:40:00+09:00",
    endsAt: "2025-09-26T00:20:00+09:00",
    categoryId: "content",
    categoryName: "콘텐츠",
    categoryColor: "#f59e0b",
    linkUrl: "https://linear.app",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    visibility: "partial",
    isGoogleSynced: true,
    googleEventId: "demo-google-event",
  },
  {
    id: "demo-2",
    title: "제품 릴리즈 캘린더 점검",
    description: "공유 범위와 카테고리 필터링을 확인합니다.",
    startsAt: "2025-09-18T10:00:00+09:00",
    categoryId: "launch",
    categoryName: "런칭",
    categoryColor: "#10b981",
    linkUrl: "https://supabase.com",
    visibility: "public",
  },
  {
    id: "demo-3",
    title: "분기 로드맵 리뷰",
    startsAt: "2025-09-30T15:30:00+09:00",
    categoryId: "strategy",
    categoryName: "전략",
    categoryColor: "#5b8def",
    visibility: "private",
  },
];
