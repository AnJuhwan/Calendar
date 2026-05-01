import { CalendarDays, Mail } from "lucide-react";
import Link from "next/link";

import { signInWithEmail } from "@/app/actions";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    sent?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const message = params.sent
    ? "메일함에서 로그인 링크를 확인해주세요."
    : params.error === "env"
      ? "Supabase 환경변수를 먼저 설정해주세요."
      : params.error === "email"
        ? "이메일을 입력해주세요."
        : null;

  return (
    <main className="grid min-h-screen place-items-center bg-[var(--app-bg)] px-4 text-[var(--app-fg)]">
      <section className="w-full max-w-sm rounded-lg border border-[var(--line)] bg-[var(--bg)] p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-md bg-[var(--fg)] text-[var(--bg)]">
            <CalendarDays size={18} />
          </span>
          <div>
            <h1 className="text-base font-semibold">Calendar OS 로그인</h1>
            <p className="text-sm text-[var(--muted)]">
              Supabase magic link로 접속합니다.
            </p>
          </div>
        </div>

        {message ? (
          <p className="mb-4 rounded-md border border-[var(--line)] bg-[var(--notice)] px-3 py-2 text-sm">
            {message}
          </p>
        ) : null}

        <form action={signInWithEmail} className="space-y-3">
          <label className="grid gap-1 text-sm">
            이메일
            <input
              className="h-10 rounded-md border border-[var(--line)] bg-[var(--panel)] px-3 outline-none focus:border-[var(--focus)]"
              name="email"
              placeholder="you@example.com"
              required
              type="email"
            />
          </label>
          <button className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[var(--fg)] px-3 text-sm font-medium text-[var(--bg)] hover:opacity-90">
            <Mail size={16} />
            로그인 링크 받기
          </button>
        </form>

        <Link
          className="mt-4 flex h-9 items-center justify-center rounded-md border border-[var(--line)] text-sm hover:bg-[var(--hover)]"
          href="/"
        >
          캘린더로 돌아가기
        </Link>
      </section>
    </main>
  );
}
