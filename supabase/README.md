# Supabase Schema

이 디렉터리는 CodeSwap MVP 데이터 모델의 Supabase 마이그레이션 초안을 보관한다.

## 현재 마이그레이션

- `migrations/202605170001_initial_schema.sql`
- `migrations/202605170002_rls_policies.sql`

## 적용 범위

- MVP enum 정의
- `user_profiles`, `listings`, `listing_tech_tags`, `listing_env_vars`, `listing_assets`, `listing_launch_checks`
- `orders`, `library_items`, `listing_reviews`, `refund_requests`, `listing_review_events`
- 기본 제약, 인덱스, `updated_at` 트리거
- 모든 도메인 테이블의 RLS 활성화
- 공개 상품 조회, 판매자 초안 관리, 구매자 라이브러리 접근, 운영자 관리에 대한 RLS 정책
- 공개 상품 리뷰 조회와 구매자 리뷰 작성에 대한 RLS 정책
- 로컬 개발용 seed 데이터

## 현재 가정

- 인증은 우선 Supabase Auth를 사용하고, `user_profiles.id`는 `auth.users.id`를 참조한다.
- GitHub OAuth callback은 브라우저에서 Supabase 세션을 교환한 뒤 서버 API로 `user_profiles`를 생성 또는 갱신한다.
- 애플리케이션의 공개 상품 조회는 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`가 설정된 경우 Supabase를 사용한다.
- 환경변수가 없거나 조회에 실패하면 앱은 `lib/listings.ts`의 정적 샘플 데이터로 fallback한다.
- 등록 폼 임시 저장은 Bearer 토큰의 Supabase 사용자 프로필을 우선 판매자로 사용한다. 토큰이 없으면 `CODESWAP_DEV_SELLER_ID`를 개발용 fallback으로 사용한다.
- 등록 파일 업로드는 판매자 권한을 확인한 뒤 `listing-public` 또는 `listing-private` 버킷에 저장하고 `listing_assets` 레코드를 만든다.
- 상품 제출은 판매자 권한과 최소 제출 요건을 확인한 뒤 `DRAFT` 또는 `NEEDS_CHANGES` 상품을 `PENDING`으로 변경하고 `submitted_at`을 갱신한다.
- 판매자 내 상품 관리는 `CODESWAP_DEV_SELLER_ID`를 기준으로 상품 상태, Launch Pack 체크, 주문 요약을 조회하고, `DRAFT`와 `NEEDS_CHANGES` 상품의 수정 prefill 데이터를 제공한다. `ACTIVE` 상품은 직접 수정 저장과 자료 업로드를 허용하지 않는다.
- 활성 상품 개정은 원본 `ACTIVE` 상품을 복제한 `DRAFT`를 만들고 `revision_of_listing_id`로 원본을 추적한다. 개정본 승인 시 원본은 `PAUSED`, 개정본은 `ACTIVE`가 된다.
- 결제 주문 생성과 승인 저장은 Bearer 토큰의 Supabase 사용자 프로필을 우선 구매자로 사용한다. 토큰이 없으면 `CODESWAP_DEV_BUYER_ID`를 개발용 fallback으로 사용한다.
- 구매 자료 signed URL 발급은 `listing-public`, `listing-private` 버킷을 사용하고, 기본 만료 시간은 `CODESWAP_SIGNED_URL_EXPIRES_SECONDS`로 조정한다.
- README, Setup Guide, `.env.example` 본문 미리보기는 같은 권한 확인 후 Storage 파일을 읽고, 기본 최대 크기는 `CODESWAP_TEXT_PREVIEW_MAX_BYTES`로 조정한다.
- 상품 검토는 Bearer 토큰의 관리자 프로필 또는 `CODESWAP_DEV_ADMIN_ID`를 사용해 `listings.status`와 `listing_review_events`를 갱신한다.
- 상품 리뷰는 공개 상품 상세에서 숨김 처리되지 않은 `listing_reviews`를 읽어 표시한다. `POST /api/reviews`는 구매자가 본인 `DELIVERED` 또는 `REFUND_REQUESTED` 주문에 대해 리뷰를 작성하거나 같은 주문의 기존 리뷰를 수정한다. 운영자 구매자 리뷰 숨김은 `DELETE /api/admin/buyer-reviews/{reviewId}`에서 row를 보존한 soft-hide로 처리한다.
- 환불 증빙 업로드와 환불 요청 생성은 Bearer 토큰의 구매자 프로필 또는 `CODESWAP_DEV_BUYER_ID`를 사용하고, `DELIVERED` 주문만 접수한다. 증빙은 `listing-private` 버킷의 `refunds/{order_id}/evidence/` 경로와 `SELLER_ONLY` asset으로 저장한다.
- 환불 요청 운영자 처리는 Bearer 토큰의 관리자 프로필 또는 `CODESWAP_DEV_ADMIN_ID`를 사용해 `refund_requests`와 `orders.payment_status`를 갱신한다.
- 주문 완료, 환불 요청, 환불 처리 알림은 이메일 알림 객체를 생성한다. 기본은 mock이며, `CODESWAP_EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `CODESWAP_EMAIL_FROM`이 설정되면 Resend REST API로 실제 발송을 시도한다. provider 실패는 `notification_events`에 저장하고 `/admin/notifications?type=...`에서 유형별 payload를 마스킹 표시로 확인하거나 `POST /api/admin/notifications/retry`에서 재시도한다. `CODESWAP_LOG_MOCK_EMAILS=false`로 mock 로그 출력을 끌 수 있다.
- 판매자 문의는 `POST /api/inquiries/seller`가 `seller_inquiries`에 문의 본문과 처리 상태를 저장하고 `SELLER_INQUIRY` 이메일 알림을 만든다. Resend provider 실패 시 같은 문의 ID로 `notification_events` outbox에 저장된다. `/seller/inquiries`는 판매자 본인 `seller_inquiries`를 표시하고 `?status=OPEN|RESOLVED`로 문의 처리 상태를 필터링한다. `PATCH /api/seller/inquiries/{inquiryId}/status`는 `status`와 `resolved_at`, `PATCH /api/seller/inquiries/{inquiryId}/note`는 `seller_note`와 `seller_note_updated_at`을 갱신한다. `POST /api/admin/notifications/retry`는 `SELLER_INQUIRY` 재시도 결과를 `seller_inquiries.notification_status`에도 동기화한다.
- `SUPABASE_SERVICE_ROLE_KEY`가 없거나 판매자를 식별할 수 없으면 API는 검증만 수행하고 mock 저장 응답을 반환한다.
- 판매자/구매자/운영자 권한은 `user_profiles.role`과 `auth.uid()`를 기준으로 판단한다.
- Private asset 파일 접근은 DB 권한과 서버 signed URL API에서 모두 확인한다.

## 로컬 실행

Supabase CLI가 설치된 환경에서는 아래 명령으로 로컬 DB를 초기화할 수 있다.

```bash
supabase start
supabase db reset
```

`seed.sql`은 로컬 개발용 Supabase Auth 사용자와 email identity, 샘플 상품, 구매 완료 주문, 라이브러리 권한, 판매자 문의, 구매 자료 asset row를 만든다.

| 계정 | 이메일 | 비밀번호 |
|---|---|---|
| 판매자 | `seller@example.com` | `password123` |
| 구매자 | `buyer@example.com` | `password123` |
| 운영자 | `admin@example.com` | `password123` |

## 실제 Supabase 통합 Smoke

기본 `npm run smoke`는 Supabase 환경변수를 비워 mock/fallback 경로를 검증한다. 실제 로컬 Supabase DB와 앱 경로를 검증하려면 별도 명령을 사용한다.

1. Supabase CLI로 로컬 DB를 준비한다.

```bash
supabase start
supabase db reset
```

2. `.env.local` 또는 shell env에 아래 값을 설정한다.

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<local anon key>
SUPABASE_SERVICE_ROLE_KEY=<local service role key>
CODESWAP_DEV_SELLER_ID=00000000-0000-0000-0000-000000000001
CODESWAP_DEV_BUYER_ID=00000000-0000-0000-0000-000000000002
CODESWAP_DEV_ADMIN_ID=00000000-0000-0000-0000-000000000003
```

3. 빌드 후 Supabase-backed smoke를 실행한다.

```bash
npm run check:supabase
```

`scripts/supabase-smoke.mjs`는 seed 상품, 구매자 라이브러리 권한, 판매자 문의, 구매 자료 asset row가 있는지 확인하고, `listing-public`/`listing-private` 버킷과 fixture 객체를 준비한다. 이후 seed 계정으로 로그인해 보호된 판매자/관리자 화면, `GET /api/assets/{id}/signed-url`, `GET /api/assets/{id}/content`, 임시 draft 생성 후 `POST /api/listings/{id}/assets` 업로드, `POST /api/inquiries/seller`, `PATCH /api/seller/inquiries/{id}/status`, `PATCH /api/seller/inquiries/{id}/note`를 실제 Supabase DB/Storage에 대해 실행한다. buyer/seller 토큰으로 `seller_inquiries`와 `notification_events` RLS 읽기 차단, buyer의 판매자 draft 업로드 차단, buyer의 판매자 문의 상태 변경 차단, non-admin의 관리자 화면 redirect도 확인한다. 생성한 문의 row, draft, 업로드 Storage 객체는 종료 시 정리한다. 실제 이메일 발송은 막기 위해 스크립트 실행 환경에서 Resend 설정은 비운다.

CI에서는 기본 `npm run check`와 Supabase 통합 smoke를 분리한다. `.github/workflows/ci.yml`은 모든 PR/push의 merge gate로 사용하고, `.github/workflows/supabase-smoke.yml`은 DB/Storage/Auth 관련 변경에서 수동 실행한다. 자세한 기준은 [CI 실행 전략](../docs/CI.md)을 따른다.
커밋/PR 준비 전에는 `npm run check:release`로 기본 체크, 공백 검사, secret hygiene, branch protection 적용 payload dry-run을 함께 확인한다.

## 다음 작업

1. 인증된 `gh` 환경에서 `npm run ci:branch-protection:apply` 실행 후 `npm run ci:branch-protection` 확인
