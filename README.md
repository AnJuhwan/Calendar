# Calendar OS

Supabase Auth와 Google Calendar OAuth를 연결한 Next.js 기반 캘린더 워크스페이스입니다. 로그인 전에는 데모 데이터로 화면과 흐름을 확인할 수 있고, Supabase 환경변수를 설정하면 실제 일정 저장, 공유 링크 생성, Google Calendar 동기화를 사용할 수 있습니다.

## 주요 기능

- Linear 스타일의 캘린더 워크스페이스
- 일정 등록, 카테고리 필터, 상세 패널
- 일반 링크와 YouTube 링크 저장
- private, partial, public 공개 범위 설정
- 전체 캘린더 또는 일부 일정/카테고리 공유 링크 생성
- Supabase Magic Link 로그인과 RLS 기반 사용자 데이터 분리
- Google Calendar OAuth 연결 및 일정 동기화
- Supabase 미설정 상태에서도 동작하는 데모 모드

## 기술 스택

- Next.js 16.2.4
- React 19.2
- TypeScript
- Tailwind CSS 4
- Supabase Auth, Database, SSR
- Google Calendar API
- Zod
- Lucide React

## 시작하기

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 열면 됩니다.

Supabase 환경변수가 비어 있으면 데모 데이터로 실행됩니다. 이 상태에서는 새로 등록한 일정이 브라우저 세션에만 반영되고, 새로고침하면 초기 데모 데이터로 돌아갑니다.

## 환경변수

`.env.example`을 복사해 `.env.local`을 만들고 값을 채웁니다.

```bash
cp .env.example .env.local
```

| 변수 | 설명 |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | 앱의 기준 URL. 로컬은 `http://localhost:3000` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon public key |
| `GOOGLE_CLIENT_ID` | Google OAuth 클라이언트 ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 클라이언트 secret |
| `GOOGLE_CALENDAR_TIME_ZONE` | Google Calendar 일정 시간대. 기본값은 `Asia/Seoul` |

## Supabase 설정

1. Supabase 프로젝트를 생성합니다.
2. SQL editor에서 `supabase/schema.sql`을 실행합니다.
3. Authentication > Providers에서 Email provider를 활성화합니다.
4. 로컬 개발 URL을 Auth redirect URL에 추가합니다.

```text
http://localhost:3000/auth/callback
```

배포 후에는 실제 도메인의 `/auth/callback`도 추가해야 합니다.

## Google Calendar 설정

1. Google Cloud Console에서 OAuth client를 생성합니다.
2. Authorized redirect URI에 아래 URL을 추가합니다.

```text
http://localhost:3000/api/google/callback
```

3. 배포 환경에서는 실제 도메인의 `/api/google/callback`도 추가합니다.
4. `.env.local`에 `GOOGLE_CLIENT_ID`와 `GOOGLE_CLIENT_SECRET`을 입력합니다.
5. 앱에서 로그인한 뒤 상단의 Google 연결 버튼을 눌러 OAuth를 완료합니다.

## 사용 흐름

1. 앱을 열고 데모 캘린더를 확인합니다.
2. Supabase를 설정한 뒤 Magic Link로 로그인합니다.
3. Google Calendar를 연결합니다.
4. 일정 제목, 시간, 카테고리, 링크, 공개 범위를 입력합니다.
5. 필요하면 Google Calendar 동기화를 켜고 일정을 등록합니다.
6. 공유 영역에서 전체 또는 부분 공유 링크를 만듭니다.

## 프로젝트 구조

```text
src/app/page.tsx                  메인 캘린더 페이지
src/app/login/page.tsx            Magic Link 로그인 페이지
src/app/actions.ts                로그인 서버 액션
src/app/api/events/route.ts       일정 등록 API
src/app/api/share/route.ts        공유 링크 생성 API
src/app/api/google/*              Google Calendar OAuth 라우트
src/app/share/[token]/page.tsx    공개 공유 캘린더 페이지
src/components/                   캘린더 UI 컴포넌트
src/lib/                          서비스, 타입, Supabase, Google 연동 로직
supabase/schema.sql               테이블, RLS, 공유 조회 RPC
```

## 스크립트

```bash
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드
npm run start    # 빌드 결과 실행
npm run lint     # ESLint 검사
```

## 배포 체크리스트

- `NEXT_PUBLIC_SITE_URL`을 실제 배포 도메인으로 설정
- Supabase Auth redirect URL에 실제 도메인 추가
- Google OAuth redirect URI에 실제 도메인의 `/api/google/callback` 추가
- Supabase SQL schema 적용 확인
- Google Calendar API 활성화 확인
