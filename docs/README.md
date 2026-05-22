# CodeSwap Docs

CodeSwap 문서는 주제별로 나눠 관리한다. 작업을 시작할 때는 이 파일에서 가장 가까운 문서를 고른 뒤 필요한 문서만 추가로 연다.

## 문서 목록

| 문서 | 용도 |
|---|---|
| [../README.md](../README.md) | 저장소 개요, 빠른 시작, 핵심 검증 명령 |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | 개발 루프, PR 전 검증, 기여 절차 |
| [../SECURITY.md](../SECURITY.md) | 취약점 제보, 비밀값 취급, 보안 검증 기준 |
| [PRODUCT_PLAN.md](./PRODUCT_PLAN.md) | 서비스 방향, 타겟 사용자, MVP 범위, 제외 범위 |
| [OFFICIAL_SERVICE_PLAN.md](./OFFICIAL_SERVICE_PLAN.md) | 정식 서비스 v1 출시 범위, 운영 정책, 성공 기준, 미결정 항목 |
| [V1_DESIGN_PLAN.md](./V1_DESIGN_PLAN.md) | v1 유료 베타 제품, 데이터, 권한, 운영, 출시 검증 설계 계획 |
| [V1_IMPLEMENTATION_PLAN.md](./V1_IMPLEMENTATION_PLAN.md) | v1 설계를 에픽, PR, 검증 단위로 나눈 구현 계획 |
| [SELLER_ONBOARDING_PLAN.md](./SELLER_ONBOARDING_PLAN.md) | 판매자 신청, 승인 점수표, 첫 상품 등록 지원, 품질 관리 |
| [OPERATIONS_RUNBOOK.md](./OPERATIONS_RUNBOOK.md) | 상품 검토, 환불, 문의, 결제 오류, 알림 실패 운영 절차 |
| [STANDARD_LICENSE.md](./STANDARD_LICENSE.md) | CodeSwap Standard License v1 초안, 구매자 권리와 제한 사항 |
| [SERVICE_RELEASE_CHECKLIST.md](./SERVICE_RELEASE_CHECKLIST.md) | 유료 베타 공개 전 제품, 결제, 보안, 정책, 운영 준비 체크리스트 |
| [MVP_SCREENS.md](./MVP_SCREENS.md) | MVP 화면 구성, 화면별 역할, UI 요소, 사용자 행동 |
| [DATA_MODEL.md](./DATA_MODEL.md) | 데이터 모델, enum, 테이블 관계, 접근 규칙 |
| [LISTING_FORM_SPEC.md](./LISTING_FORM_SPEC.md) | 상품 등록 단계, 입력 필드, 검증 규칙, 저장 위치 |
| [CI.md](./CI.md) | 기본 CI와 Supabase 통합 smoke 분리 실행 전략 |
| [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md) | 커밋, PR, 원격 branch protection 적용 전 확인 절차 |
| [../supabase/README.md](../supabase/README.md) | Supabase 마이그레이션 적용 범위와 현재 가정 |

## 현재 구현 상태

- `app/page.tsx`는 문서화된 마켓 홈 요구사항을 바탕으로 만든 첫 실행 화면이며, `?q=`, `?type=`, `?stack=`, `?sort=`, `?page=` 쿼리로 상품 검색, 유형/기술 스택 필터, 정렬, 페이지네이션을 서버 렌더링에 적용하고 현재 결과/조건 요약을 표시한다.
- `app/listings/[id]/page.tsx`는 상품 상세 화면이며, Supabase 설정이 있으면 DB를 조회하고 상품 상세 Markdown을 제한 렌더러로 표시한다.
- `app/loading.tsx`와 `app/listings/[id]/loading.tsx`는 상품 조회 지연 중 표시되는 로딩 화면이다.
- 홈 화면은 Supabase에 `ACTIVE` 상품이 없을 때 빈 상태와 판매 등록 진입을 표시한다.
- `app/sell/page.tsx`와 `app/sell/SellForm.tsx`는 상품 등록 명세를 바탕으로 만든 단계형 등록 초안/수정 화면이며, `?listingId=`가 있으면 `DRAFT` 또는 `NEEDS_CHANGES` 판매자 상품을 prefill한다. 파일 업로드 시 draft가 없으면 자동 임시 저장 후 구매 자료 업로드를 시작한다.
- `app/api/listings/drafts/route.ts`는 등록 폼 임시 저장 요청을 검증하고, Bearer 토큰 또는 개발용 판매자 ID로 판매자를 식별해 `DRAFT`/`NEEDS_CHANGES` 매물 메타데이터를 저장한다. `ACTIVE`, `PENDING`, `PAUSED`, `ARCHIVED` 상품은 직접 수정 저장을 거부한다.
- `app/api/listings/[id]/assets/route.ts`는 판매자 권한과 수정 가능 상태를 확인하고 파일을 Supabase Storage에 업로드한 뒤 `listing_assets`를 생성한다.
- `app/api/listings/[id]/submit/route.ts`는 판매자 권한과 제출 최소 요건을 확인한 뒤 `DRAFT` 또는 `NEEDS_CHANGES` 상품을 `PENDING`으로 제출한다.
- `app/api/listings/[id]/revision/route.ts`는 `ACTIVE` 상품을 직접 수정하지 않고, 메타데이터와 자료를 복제한 `DRAFT` 개정 초안을 생성한다.
- `app/checkout/[id]/page.tsx`, `app/checkout/success/page.tsx`, `app/checkout/fail/page.tsx`는 TossPayments SDK 샌드박스 호출과 키 미설정 시 목업 성공/실패 흐름을 함께 제공한다. 결제 승인 확인 후 화면 데이터를 갱신하고 구매 자료 상세로 바로 이동할 수 있게 한다.
- `app/api/orders/route.ts`는 결제 전 `PENDING` 주문을 생성하고, Bearer 토큰 또는 개발용 구매자 ID로 구매자를 식별한다.
- `lib/runtime-guards.ts`, `lib/listing-queries.ts`, `lib/library-queries.ts`, `lib/seller-listing-queries.ts`, `app/api/payments/confirm/route.ts`, `app/api/orders/route.ts`, `app/checkout/[id]/CheckoutPaymentButton.tsx`는 `CODESWAP_DEPLOY_ENV=production` 또는 `VERCEL_ENV=production` 배포 환경에서 TossPayments, Supabase, 인증 설정 누락 시 공개 상품, 결제/주문, 라이브러리, 판매자 관리, 구매 자료 접근이 mock fallback으로 진행되지 않게 막고, 로컬 smoke 환경에서는 기존 목업 흐름을 유지한다.
- `app/api/payments/confirm/route.ts`는 TossPayments 승인 API를 호출한 뒤 주문 금액을 검증하고 `orders`를 `PAID`로 기록한 다음 `library_items` 생성에 성공했을 때만 `DELIVERED`로 전환하며 구매 자료 준비 이메일을 만든다. 이미 `DELIVERED`인 주문 재호출은 멱등 성공으로 처리하고, `PAID`에 머문 주문 재호출은 TossPayments 재승인 없이 라이브러리 권한 생성을 다시 시도한다. 권한 생성 실패는 `provider_payload.libraryAccessError`와 서버 로그로 남긴다. `TOSS_SECRET_KEY`가 없을 때는 로컬 개발용 목업 승인 응답을 반환한다.
- `app/api/assets/[id]/signed-url/route.ts`는 구매 권한, 판매자 권한, 관리자 권한을 확인한 뒤 Supabase Storage signed URL을 발급한다.
- `app/api/assets/[id]/content/route.ts`와 `lib/secret-redaction.ts`는 동일한 접근 권한을 확인한 뒤 README, Setup Guide, `.env.example` 같은 텍스트 자료 본문을 반환하되 secret-looking 환경변수 값은 미리보기/API 응답에서 `[REDACTED]`로 숨긴다.
- `app/login/page.tsx`, `app/login/LoginActions.tsx`, `app/login/AuthSessionCleanup.tsx`, `app/auth/callback/page.tsx`, `app/api/auth/session/route.ts`, `lib/auth/server.ts`, `lib/auth/request.ts`, `components/LogoutButton.tsx`는 Supabase GitHub OAuth 진입, 세션 교환, `user_profiles` 동기화, 서버용 httpOnly 세션 쿠키 저장/삭제, 만료 세션 정리, 관리자/판매자 서버 화면 접근 가드와 API 요청의 Bearer/cookie 인증 해석을 처리한다.
- `app/api/auth/profile/route.ts`는 Bearer 토큰의 Supabase 사용자를 앱 도메인 `user_profiles`로 생성 또는 갱신한다.
- `app/forbidden/page.tsx`는 관리자 role 부족 또는 구매 자료 접근 권한 부족 시 이유와 다음 행동을 안내한다.
- `app/terms/page.tsx`, `app/privacy/page.tsx`, `app/refund-policy/page.tsx`, `app/license/page.tsx`, `app/seller-terms/page.tsx`, `app/support/page.tsx`, `components/PolicyPage.tsx`, `components/SiteFooter.tsx`, `lib/policies.ts`, `lib/policy-copy.ts`는 유료 베타 정책 route와 공통 정책 링크, 표준 구매 권리/환불 문구를 제공한다.
- `components/ResultToast.tsx`와 `components/OrderStatusBadge.tsx`는 결제/환불 처리 결과 메시지와 주문 상태 배지를 공통 스타일로 표시한다.
- `lib/listing-review-queries.ts`, `app/listings/[id]/page.tsx`, `app/library/[id]/review/page.tsx`, `app/api/reviews/route.ts`는 공개 상품 상세에서 구매자 리뷰 요약, 평점, 검증된 구매 여부, 실행 성공 여부를 표시하고, 구매자가 본인 주문에 대한 리뷰를 작성 또는 수정하는 흐름을 제공한다. Supabase 설정이 없거나 조회 실패 시 smoke test용 mock 리뷰와 mock 저장 응답으로 fallback한다.
- `app/library/page.tsx`는 서버 세션 구매자 ID 기준으로 라이브러리 목록과 주문 상태/검색/정렬/페이지 쿼리 필터, 현재 결과/조건 요약을 보여주고, `app/library/[id]/page.tsx`는 구매 자료 상세, signed URL 다운로드 버튼, Markdown 문서 미리보기와 텍스트 자료 본문 미리보기를 제공한다.
- `app/library/[id]/refund/page.tsx`, `app/api/refunds/evidence/route.ts`, `app/api/refunds/route.ts`는 서버 세션 구매자 ID 기준으로 환불 요청 진입 권한을 확인하고, 기본 24시간 검토와 24시간 이후 중대 예외 사유를 분리해 안내하며, 구매자가 환불 사유, 상세 설명, 선택 증빙 파일을 제출해 `refund_requests`를 생성하고 구매자/판매자 이메일 알림을 만드는 흐름을 제공한다. 열린 환불 요청이 이미 있으면 기존 요청을 멱등 성공으로 반환한다. 접수 후 폼을 잠그고 구매 자료 화면의 주문 상태를 갱신한다.
- `lib/seller-contact.ts`, `components/SellerInquiryForm.tsx`, `app/api/inquiries/seller/route.ts`, `app/listings/[id]/page.tsx`, `app/library/[id]/page.tsx`는 `seller_inquiries` 저장과 `SELLER_INQUIRY` 이메일 알림으로 판매자 문의를 접수한다. 상품 ID, 상품명, 판매자명과 구매 자료 상세의 주문 ID를 포함하고, Resend 실패 outbox는 같은 문의 ID로 연결하며, 기존 `CODESWAP_SUPPORT_EMAIL` mailto 링크도 보조 경로로 유지한다.
- `app/seller/apply/page.tsx`, `app/seller/page.tsx`, `app/seller/listings/[id]/page.tsx`, `app/seller/sales/page.tsx`, `app/seller/inquiries/page.tsx`, `app/api/seller/inquiries/[id]/status/route.ts`, `app/api/seller/inquiries/[id]/note/route.ts`, `app/seller/CreateRevisionButton.tsx`, `lib/seller-listing-queries.ts`는 판매자가 신청 기준, 외부 신청 폼 또는 지원 이메일 fallback, 본인 상품 상태, Launch Pack 보완 항목, 판매 건수, 매출 요약, 최근 구매자 문의 안내, 원본/개정본 관계, 판매 내역 필터/검색/정렬, `seller_inquiries` 기반 문의 내역/처리 상태 필터/내부 메모, 2영업일 응답 권장 기준, 상태 변경 이력, SLA 초과 건수와 현재 페이지 요약을 확인하고 `DRAFT`/`NEEDS_CHANGES` 상품 수정 또는 `ACTIVE` 상품 개정 초안 생성을 시작하는 판매자 신청, 내 상품 관리, 내 상품 상세, 판매 내역, 문의 내역 화면을 제공한다.
- `app/admin/page.tsx`와 `app/admin/reviews/page.tsx`는 운영자 검토 대시보드, 페이지 단위 상품 검토 큐, 검토 노트 입력 UI, 최근 구매자 리뷰 관리와 soft-hide 목록을 제공한다.
- `app/api/admin/listings/[id]/review/route.ts`는 운영자 권한을 확인하고 상품 상태를 `ACTIVE`, `NEEDS_CHANGES`, `ARCHIVED`로 변경하며 검토 노트를 포함한 `listing_review_events`를 남긴다. 개정본 승인 시 원본 `ACTIVE` 상품은 `PAUSED`로 전환한다.
- `app/api/admin/buyer-reviews/[id]/route.ts`는 운영자 권한을 확인한 뒤 구매자 리뷰 row를 보존한 채 `is_hidden`으로 숨겨 공개 상품 상세에서 제외한다.
- `app/admin/refunds/page.tsx`와 `app/api/admin/refunds/[id]/resolve/route.ts`는 환불 요청 운영자 검토, 상태/검색/정렬/페이지 쿼리 필터, 현재 결과/조건 요약, 상태 변경 이력, SLA 초과 건수, 증빙 다운로드, 검토 중 메모 저장, 승인/반려 처리, 환불 처리 결과 이메일 알림을 제공한다.
- `app/admin/settlements/page.tsx`, `lib/admin-settlement-queries.ts`, `lib/operations-sla.ts`는 운영자가 월 2회 수동 정산표를 만들 수 있도록 `DELIVERED`, D+7 보류, 열린 환불 요청 없음 기준의 정산 가능/보류 주문과 지급 예정액을 보여준다.
- `app/admin/launch/page.tsx`와 `lib/admin-launch-queries.ts`는 유료 베타 공개 후 첫 24시간 점검표, 4주 KPI 수동 집계표, 현재 DB 스냅샷 기반 주문/환불/리뷰/알림 요약을 제공한다.
- `app/admin/release/page.tsx`와 `lib/admin-release-readiness.ts`는 Go/No-Go 필수 검증, production 환경변수 존재 여부, 공급 준비, 운영 큐 상태를 릴리스 준비 상태로 보여준다. 비밀값은 표시하지 않고 설정 여부만 노출한다.
- `lib/notifications.ts`는 기본 mock 이메일 알림을 만들고, `CODESWAP_EMAIL_PROVIDER=resend`와 `RESEND_API_KEY`, `CODESWAP_EMAIL_FROM`이 설정되면 Resend REST API로 실제 발송을 시도한다. provider 실패는 `notification_events` outbox에 저장한다.
- `app/admin/notifications/page.tsx`, `app/admin/notifications/AdminNotificationRetryButton.tsx`, `lib/admin-notification-queries.ts`, `app/api/admin/notifications/retry/route.ts`는 운영자가 `notification_events` outbox 상태/유형 필터, 마스킹된 payload 메타데이터, 페이지네이션, 현재 결과/조건 요약, provider 오류를 확인하고 due 실패 알림을 다시 전송해 `SENT`, `FAILED`, `DEAD` 상태로 갱신하는 화면과 API를 제공한다. `SELLER_INQUIRY` 재시도 결과는 `seller_inquiries.notification_status`에도 동기화한다.
- `scripts/smoke.mjs`, `scripts/smoke-cases.mjs`, `scripts/smoke-api-cases.mjs`, `scripts/smoke-fixtures.mjs`, `scripts/smoke-helpers.mjs`는 빌드된 앱을 `next start`로 실행해 마켓 검색/필터/정렬/페이지네이션 링크와 비활성 상태, 비정상 페이지 번호 보정, 목록 상태 요약/빈 상태/초기화 링크/정렬 옵션/필터 링크 문구, 상품 상세의 구매자 리뷰와 판매자 문의 접수, 구매 자료 상세의 리뷰 작성/판매자 문의 접수, 결제, 라이브러리 검색/정렬/페이지네이션, 판매자 관리/상품 상세/판매 내역/문의 내역/문의 상태 처리/필터/메모, 상품 수정 prefill, 개정 초안 생성, 리뷰 저장/API 삭제, 문의 접수 API, asset 다운로드/본문, 업로드, 제출, 환불 증빙, 운영자 검토/환불/정산 후보/출시 점검/릴리스 준비 페이지, 이메일 fallback, 알림 outbox 상태/유형/payload 마스킹 표시와 재시도 mock 경로를 HTTP 수준에서 검증한다. smoke support 파일은 상단 책임 주석으로 역할을 구분한다. smoke helper는 `next start` 서버 수명주기, 공통 assertion, HTTP/HTML assertion을 담당한다. 정적 route/UI 케이스, 정적 API JSON 케이스, 반복 fixture와 서버 환경 fixture는 별도 파일로 분리하며, 파일 업로드 FormData fixture는 공통 helper로 만든다. FormData나 이전 응답값에 의존하는 API 흐름은 이름 있는 시나리오 실행 배열로 관리한다. smoke 실패 메시지는 `[smoke:<scope>] <path>: <expectation>` 형식으로 경로와 검증 범위를 함께 표시하고, page/API 그룹 실패에는 `[smoke:page-case]` 또는 `[smoke:scenario]` 컨텍스트를 추가한다.
- `scripts/supabase-smoke.mjs`는 Supabase CLI로 seed가 적용된 실제 DB와 빌드된 앱을 대상으로 공개 상품, 보호된 판매자/관리자 화면, Storage signed URL/텍스트 본문 조회, private asset 비로그인 거부, 구매자/판매자/운영자 private asset 접근 허용, 임시 draft의 Storage 업로드/DB row 생성, 판매자 문의 생성/상태/메모 DB 반영, buyer/seller의 RLS 읽기 차단과 잘못된 사용자 토큰의 403/redirect 실패 경로를 검증한다. 기본 smoke와 달리 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`가 필요하고 생성한 문의 row, draft, Storage 객체는 종료 시 정리한다.
- `.github/workflows/ci.yml`, `.github/workflows/supabase-smoke.yml`, `.github/dependabot.yml`, `.github/CODEOWNERS`, `docs/CI.md`는 외부 서비스 없는 기본 `npm run check`를 PR/push merge gate로 두고, Supabase DB/Storage/Auth 통합 smoke는 수동 실행 레인으로 분리하며, workflow concurrency와 checkout credential hardening을 적용하고, npm/GitHub Actions 업데이트 PR을 weekly로 만들고 기본 리뷰 소유자를 지정한다. `docs/CI.md`에는 `main` branch protection required check 설정값도 포함한다.
- `.github/pull_request_template.md`는 PR 본문에서 `check:release`, 조건부 Supabase smoke, branch protection 검증 여부를 확인하게 한다.
- `.github/ISSUE_TEMPLATE`는 공개 버그/기능 요청 입력을 표준화하고 보안 신고를 private advisory로 유도한다.
- `supabase/migrations/202605170001_initial_schema.sql`은 MVP 데이터 모델의 초기 Supabase 스키마 초안이다.
- `lib/listing-queries.ts`는 Supabase 조회를 우선 사용하고, 환경변수가 없거나 조회 실패 시 `lib/listings.ts`의 정적 샘플 데이터로 fallback한다.
- `lib/pagination.ts`는 목록 화면의 `?page=` 파싱과 현재 페이지 slice 계산을 공통으로 처리한다.
- `lib/url-query.ts`는 목록 화면 링크에서 빈 값과 기본값을 제외한 쿼리 URL 생성을 공통으로 처리한다.
- `components/PaginationNav.tsx`와 `components/ListStateSummary.tsx`는 목록 화면의 이전/다음 페이지 내비게이션과 현재 결과/조건 요약 마크업을 공통으로 렌더링한다.
- `components/MarkdownContent.tsx`는 상품 상세와 구매 문서 미리보기에 공통으로 쓰는 제한 Markdown 렌더러다.
- `scripts/unit.mjs`는 별도 테스트 러너 없이 TypeScript source를 임시 transpile해 `lib/url-query.ts`의 `buildHref` URL 생성 계약, 판매자 문의 알림 재시도 동기화 payload 계약, 영업일 기준 운영 SLA와 D+7 정산 후보 계산 계약을 검증한다.
- `package.json`, `.nvmrc`, `.node-version`, `.npmrc`는 Node.js `>=22 <25`, 로컬/CI 기본 major `22`, npm `>=10 <12`, package manager metadata `npm@11.14.1`, `engine-strict=true`를 명시해 CI와 로컬 설치 기준을 맞춘다.
- `.editorconfig`와 `.gitattributes`는 텍스트 파일 LF 줄바꿈, 2-space indent, 바이너리 파일 변환 제외 기준을 고정한다.

## 검증 명령

- `npm run unit`: `buildHref`와 알림 재시도 동기화 payload 같은 순수 유틸리티 단위 검증
- `npm run ci:verify`: GitHub Actions와 branch protection 문서의 required check 명세 검증
- `npm run ci:branch-protection:apply -- --dry-run`: 원격 `main` branch protection 적용 payload 확인
- `npm run ci:branch-protection`: 인증된 `gh` CLI와 지원되는 GitHub plan/repository visibility에서 원격 `main` branch protection 설정값 검증
- `npm run secrets:verify`: git 커밋 후보 파일에서 명백한 토큰과 민감 env 값 혼입 여부 검증
- `npm run typecheck`: TypeScript 타입 검증
- `npm run build`: Next.js 프로덕션 빌드
- `npm run smoke`: 빌드 산출물을 `next start`로 띄운 뒤 핵심 HTTP 경로 검증
- `npm run smoke:supabase`: Supabase seed 데이터와 실제 DB write/read 경로 검증. 실행 전 `npm run build`와 Supabase env 설정이 필요하다.
- `npm run check:supabase`: 빌드 후 Supabase-backed smoke test 실행
- `npm run check`: 단위 검증, CI 설정 검증, 타입체크, 빌드, smoke test 순차 실행
- `npm run check:release`: `npm run check`, `git diff --check`, secret hygiene, branch protection 적용 payload dry-run을 순차 실행

## smoke 케이스 명명

- page case `name`은 화면 또는 운영 영역 단위의 `kebab-case`로 작성한다. 예: `marketplace`, `admin-refunds`.
- API scenario `name`은 사용자/운영 흐름 단위의 `kebab-case`로 작성한다. 예: `order-and-asset`, `notification-and-session`.
- 새 smoke 케이스를 추가할 때는 실패 메시지의 `[smoke:page-case]` 또는 `[smoke:scenario]` 컨텍스트만 보고도 깨진 영역을 식별할 수 있는 이름을 사용한다.

## 릴리스/PR 정리 상태

- 2026-05-20 기준 로컬 `dev` 브랜치 작업트리는 깨끗하며 `npm run check:release`가 통과했다.
- `riky1979/Code-Swap:main` branch protection은 인증된 `gh` 환경에서 적용 후 `npm run ci:branch-protection`으로 검증 완료했다.
- 기본 required check는 `Unit, Typecheck, Build, Smoke`다.
- Supabase DB/Storage/Auth/RLS 관련 변경이 있는 PR은 별도 수동 레인인 `npm run check:supabase` 결과를 PR 기록에 남긴다.

## 다음 기획 후보

1. MVP 이후 v0.2 범위를 판매자 온보딩, Launch Pack 자동 검증, 구매자 신뢰 지표, 정산/운영 자동화 중 어디부터 열지 정한다.
2. 무료 상품 self-serve 제공, GitHub 레포 노출 선택, Markdown 에디터 등록 같은 후속 UX 확장을 검토한다.
