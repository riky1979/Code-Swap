# CodeSwap MVP 데이터 모델 상세 설계

작성일: 2026-05-15

## 1. 문서 목적

이 문서는 CodeSwap MVP 구현에 필요한 주요 데이터 모델, 관계, 상태값, 접근 규칙을 정의한다.

기준 문서:

- [기본 기획 문서](./PRODUCT_PLAN.md)
- [MVP 화면 구성](./MVP_SCREENS.md)

## 2. 설계 원칙

- MVP는 Code Pack과 MVP Pack 거래에 집중한다.
- 에스크로, 자동 정산, 자동 빌드 검증은 데이터 구조상 확장 가능하게만 남긴다.
- 구매 자료 접근 권한은 결제 완료 후 명확하게 분리한다.
- 검색과 필터에 자주 쓰는 값은 JSON에만 넣지 않고 별도 테이블로 관리한다.
- 소스코드 ZIP과 구매 후 문서는 공개 URL로 직접 노출하지 않는다.
- 금액은 원화 기준 정수로 저장한다.
- 날짜는 DB에서는 UTC 기준 timestamp로 저장하고, 화면에서 사용자 로컬 시간대로 표시한다.

## 3. ERD 개요

```mermaid
erDiagram
    user_profiles ||--o{ listings : sells
    user_profiles ||--o{ orders : buys
    listings ||--o{ listing_assets : has
    listings ||--o{ listing_env_vars : requires
    listings ||--o{ listing_tech_tags : tagged_with
    listings ||--|| listing_launch_checks : checked_by
    listings ||--o{ orders : purchased_in
    orders ||--o| library_items : grants
    listings ||--o{ listing_reviews : receives
    orders ||--o{ refund_requests : may_have
    user_profiles ||--o{ refund_requests : requests
    listings ||--o{ listing_review_events : reviewed_by_admin

    user_profiles {
        uuid id PK
        text email
        text display_name
        text github_username
        text role
    }

    listings {
        uuid id PK
        uuid seller_id FK
        text type
        text status
        integer price_krw
        text sale_mode
    }

    orders {
        uuid id PK
        uuid listing_id FK
        uuid buyer_id FK
        uuid seller_id FK
        integer amount_krw
        text payment_status
    }
```

## 4. 네이밍 규칙

### 테이블

- DB 테이블은 snake_case 복수형을 사용한다.
- 코드의 도메인 모델에서는 `Listing`, `Order`처럼 단수형 PascalCase를 사용할 수 있다.

예시:

- `user_profiles`
- `listings`
- `listing_assets`
- `orders`

### ID

- 기본키는 `id`로 통일한다.
- 타입은 `uuid`를 기본으로 한다.
- 외래키는 `{entity}_id` 형식을 사용한다.

### 시간 필드

- `created_at`
- `updated_at`
- 상태 전환 시간이 중요한 경우 별도 timestamp를 둔다.

예시:

- `submitted_at`
- `approved_at`
- `paid_at`
- `refunded_at`

## 5. Enum 정의

### user_role

- `USER`
- `ADMIN`

### listing_type

- `CODE_PACK`
- `MVP_PACK`

후속 확장 후보:

- `SIDE_PROJECT`
- `PRODUCT_SPEC`

### listing_status

- `DRAFT`: 판매자가 작성 중
- `PENDING`: 운영자 검토 대기
- `NEEDS_CHANGES`: 운영자가 보완 요청
- `ACTIVE`: 판매 중
- `PAUSED`: 판매자가 일시 중지
- `ARCHIVED`: 판매 종료 또는 삭제 대기

MVP에서는 `SOLD`를 사용하지 않는다. Code Pack과 MVP Pack은 여러 구매자에게 판매될 수 있기 때문이다.

### sale_mode

- `MULTI_LICENSE`: 여러 구매자에게 판매 가능
- `EXCLUSIVE_TRANSFER`: 독점 양도

MVP 기본값은 `MULTI_LICENSE`다. `EXCLUSIVE_TRANSFER`는 Side Project 또는 독점 매물 단계에서 사용한다.

### asset_type

- `SOURCE_ZIP`
- `README`
- `SETUP_GUIDE`
- `ENV_EXAMPLE`
- `SCREENSHOT`
- `DOC_SAMPLE`
- `OTHER`

### asset_visibility

- `PUBLIC_SAMPLE`: 구매 전 공개 가능
- `PURCHASED_ONLY`: 구매자에게만 공개
- `SELLER_ONLY`: 판매자와 운영자만 확인

### payment_status

- `PENDING`: 결제 생성
- `PAID`: 결제 완료
- `DELIVERED`: 구매 자료 접근 권한 부여
- `REFUND_REQUESTED`: 환불 요청 접수
- `REFUNDED`: 환불 완료
- `CANCELLED`: 결제 취소 또는 실패 처리

에스크로 도입 시 후보:

- `HOLD`
- `RELEASED`

### refund_status

- `REQUESTED`
- `REVIEWING`
- `APPROVED`
- `REJECTED`
- `REFUNDED`

## 6. 테이블 상세

## 6.1 user_profiles

앱에서 사용하는 회원 프로필이다.

Auth.js 또는 Supabase Auth의 인증 계정과 연결될 수 있다. 인증 어댑터가 별도 테이블을 만들더라도, 앱 도메인에서는 이 테이블을 기준으로 판매자/구매자 정보를 참조한다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 사용자 ID |
| `email` | text | Y | 이메일 |
| `display_name` | text | Y | 표시 이름 |
| `github_username` | text | N | GitHub 사용자명 |
| `avatar_url` | text | N | 프로필 이미지 |
| `role` | user_role | Y | 기본값 `USER` |
| `bio` | text | N | 판매자 소개 |
| `website_url` | text | N | 개인 사이트 |
| `created_at` | timestamptz | Y | 생성일 |
| `updated_at` | timestamptz | Y | 수정일 |

### 제약

- `email`은 unique.
- `github_username`은 nullable unique.

현재 구현은 Supabase GitHub OAuth callback에서 세션을 교환한 뒤 `POST /api/auth/profile`을 호출해 `auth.users.id`와 같은 `user_profiles.id`를 생성 또는 갱신한다. 기존 프로필이 있으면 `role`은 변경하지 않고 이메일, 표시 이름, GitHub ID, 아바타만 동기화한다. 이후 `POST /api/auth/session`이 access token을 검증하고 서버 화면 접근 가드용 httpOnly 쿠키로 저장한다. `DELETE /api/auth/session`은 로그아웃 또는 만료 세션 정리 시 서버 쿠키를 삭제한다. 쓰기 API는 `Authorization: Bearer`를 우선 사용하고, 없으면 같은 서버 세션 쿠키를 fallback으로 사용한다.

## 6.2 listings

판매자가 등록한 매물이다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 매물 ID |
| `seller_id` | uuid | Y | 판매자 ID |
| `type` | listing_type | Y | `CODE_PACK`, `MVP_PACK` |
| `status` | listing_status | Y | 기본값 `DRAFT` |
| `sale_mode` | sale_mode | Y | 기본값 `MULTI_LICENSE` |
| `title` | text | Y | 상품명 |
| `slug` | text | Y | 상세 URL용 slug |
| `short_description` | text | Y | 카드용 짧은 설명 |
| `description_md` | text | Y | Markdown 상세 설명 |
| `price_krw` | integer | Y | 원화 가격 |
| `demo_url` | text | N | Live Demo URL |
| `repository_url` | text | N | GitHub 링크 |
| `estimated_setup_minutes` | integer | N | 예상 실행 시간 |
| `estimated_monthly_cost_min_krw` | integer | N | 예상 월 유지비 최소 |
| `estimated_monthly_cost_max_krw` | integer | N | 예상 월 유지비 최대 |
| `difficulty` | text | N | `BEGINNER`, `INTERMEDIATE`, `ADVANCED` 후보 |
| `launch_pack_score` | integer | Y | 0~8 |
| `license_summary` | text | Y | 구매 권리 요약 |
| `refund_summary` | text | Y | 환불 정책 요약 |
| `revision_of_listing_id` | uuid | N | 활성 상품 개정 초안이면 원본 listing ID |
| `submitted_at` | timestamptz | N | 검토 제출 시간 |
| `approved_at` | timestamptz | N | 승인 시간 |
| `created_at` | timestamptz | Y | 생성일 |
| `updated_at` | timestamptz | Y | 수정일 |

### 제약

- `price_krw >= 0`
- `launch_pack_score`는 0 이상 8 이하.
- `slug`는 unique.
- `seller_id`는 `user_profiles.id`를 참조한다.

### 인덱스

- `status`
- `type`
- `seller_id`
- `price_krw`
- `created_at`
- `launch_pack_score`
- `slug`

## 6.3 listing_tech_tags

기술 스택 필터와 태그 탐색을 위한 테이블이다.

`listings.tech_stack`을 JSON으로만 저장하면 필터링과 집계가 지저분해지므로, MVP부터 태그를 별도 테이블로 둔다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 태그 연결 ID |
| `listing_id` | uuid | Y | 매물 ID |
| `tag` | text | Y | 예: `Next.js`, `Supabase` |
| `category` | text | N | `frontend`, `backend`, `db`, `api`, `tool` |
| `created_at` | timestamptz | Y | 생성일 |

### 제약

- `(listing_id, tag)` unique.

### 인덱스

- `tag`
- `category`
- `(tag, listing_id)`

## 6.4 listing_env_vars

Environment Variable Preview에 표시할 환경 변수 목록이다.

실제 secret 값은 절대 저장하지 않는다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 환경 변수 ID |
| `listing_id` | uuid | Y | 매물 ID |
| `key` | text | Y | 예: `TOSS_SECRET_KEY` |
| `description` | text | N | 변수 용도 |
| `service_name` | text | N | 필요한 외부 서비스 |
| `is_required` | boolean | Y | 필수 여부 |
| `sort_order` | integer | Y | 표시 순서 |
| `created_at` | timestamptz | Y | 생성일 |

### 제약

- `(listing_id, key)` unique.
- `key`에는 secret 값이 아니라 변수명만 저장한다.

## 6.5 listing_assets

상품에 첨부된 파일과 문서 자료다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 자료 ID |
| `listing_id` | uuid | Y | 매물 ID |
| `asset_type` | asset_type | Y | 자료 유형 |
| `visibility` | asset_visibility | Y | 공개 범위 |
| `storage_key` | text | Y | 스토리지 객체 키 |
| `file_name` | text | Y | 파일명 |
| `content_type` | text | N | MIME 타입 |
| `size_bytes` | bigint | N | 파일 크기 |
| `checksum_sha256` | text | N | 파일 무결성 확인용 |
| `sort_order` | integer | Y | 표시 순서 |
| `created_at` | timestamptz | Y | 생성일 |

### 제약

- `SOURCE_ZIP`은 기본적으로 `PURCHASED_ONLY`.
- `SCREENSHOT`, `DOC_SAMPLE`은 `PUBLIC_SAMPLE` 가능.
- 구매 전 공개 자료와 구매 후 공개 자료를 visibility로 분리한다.

### 인덱스

- `listing_id`
- `(listing_id, visibility)`
- `asset_type`

## 6.6 listing_launch_checks

Launch Pack 완성도 계산에 사용하는 1:1 체크 테이블이다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `listing_id` | uuid | Y | 매물 ID, PK |
| `has_readme` | boolean | Y | README 있음 |
| `has_env_example` | boolean | Y | `.env.example` 있음 |
| `has_run_command` | boolean | Y | 실행 명령어 있음 |
| `has_setup_guide` | boolean | Y | 배포/설정 가이드 있음 |
| `has_demo` | boolean | Y | Live Demo 있음 |
| `has_screenshot` | boolean | Y | 스크린샷 있음 |
| `has_api_list` | boolean | Y | API 목록 있음 |
| `has_estimated_cost` | boolean | Y | 예상 유지비 있음 |
| `admin_checked` | boolean | Y | 운영자 확인 여부 |
| `last_checked_at` | timestamptz | N | 마지막 확인 시간 |
| `created_at` | timestamptz | Y | 생성일 |
| `updated_at` | timestamptz | Y | 수정일 |

### 점수 계산

`launch_pack_score`는 아래 8개 항목의 true 개수다.

- `has_readme`
- `has_env_example`
- `has_run_command`
- `has_setup_guide`
- `has_demo`
- `has_screenshot`
- `has_api_list`
- `has_estimated_cost`

운영자 확인 여부는 점수에는 포함하지 않고, 별도 신뢰 표시로 사용한다.

## 6.7 orders

구매와 TossPayments 결제 상태를 관리한다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 내부 주문 ID |
| `listing_id` | uuid | Y | 구매 상품 |
| `buyer_id` | uuid | Y | 구매자 |
| `seller_id` | uuid | Y | 판매자 |
| `amount_krw` | integer | Y | 결제 금액 |
| `payment_provider` | text | Y | `TOSS_PAYMENTS` |
| `provider_order_id` | text | Y | TossPayments에 전달한 주문 ID |
| `payment_key` | text | N | TossPayments paymentKey |
| `payment_method` | text | N | 카드, 간편결제 등 |
| `payment_status` | payment_status | Y | 결제 상태 |
| `paid_at` | timestamptz | N | 결제 완료 시간 |
| `delivered_at` | timestamptz | N | 자료 접근 권한 부여 시간 |
| `refund_requested_at` | timestamptz | N | 환불 요청 시간 |
| `refunded_at` | timestamptz | N | 환불 완료 시간 |
| `cancelled_at` | timestamptz | N | 취소 시간 |
| `provider_payload` | jsonb | N | 민감정보 제거 후 저장한 결제 응답 |
| `created_at` | timestamptz | Y | 생성일 |
| `updated_at` | timestamptz | Y | 수정일 |

### 제약

- `amount_krw >= 0`
- `provider_order_id`는 unique.
- 구매자와 판매자는 같을 수 없다.
- 결제 완료 후 가격 변경의 영향을 받지 않도록 `amount_krw`는 주문 생성 시점의 가격을 저장한다.

### 인덱스

- `buyer_id`
- `seller_id`
- `listing_id`
- `payment_status`
- `provider_order_id`
- `created_at`

## 6.8 library_items

구매자가 구매한 상품 자료에 접근하는 권한 레코드다.

`orders`에서 파생할 수도 있지만, 접근 권한과 마지막 접근 시간을 분리하기 위해 별도 테이블로 둔다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 라이브러리 ID |
| `order_id` | uuid | Y | 주문 ID |
| `buyer_id` | uuid | Y | 구매자 ID |
| `listing_id` | uuid | Y | 상품 ID |
| `access_granted_at` | timestamptz | Y | 접근 권한 부여 시간 |
| `last_accessed_at` | timestamptz | N | 마지막 접근 시간 |
| `created_at` | timestamptz | Y | 생성일 |

### 제약

- `order_id`는 unique.
- `(buyer_id, listing_id, order_id)` unique.

## 6.9 listing_reviews

구매자가 상품 실행 경험을 남기는 공개 리뷰다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 리뷰 ID |
| `listing_id` | uuid | Y | 리뷰 대상 상품 |
| `order_id` | uuid | N | 연결된 주문 |
| `buyer_id` | uuid | Y | 작성자 |
| `rating` | numeric(2,1) | Y | 1.0~5.0 평점 |
| `title` | text | Y | 리뷰 제목 |
| `body` | text | Y | 리뷰 본문 |
| `setup_success` | boolean | Y | 실행 성공 여부 |
| `is_verified_purchase` | boolean | Y | 검증된 구매 여부 |
| `is_hidden` | boolean | Y | 운영자 숨김 여부 |
| `hidden_reason` | text | N | 숨김 사유 |
| `hidden_at` | timestamptz | N | 숨김 처리 시간 |
| `hidden_by` | uuid | N | 숨김 처리 운영자 |
| `created_at` | timestamptz | Y | 생성일 |
| `updated_at` | timestamptz | Y | 수정일 |

현재 구현은 공개 상품 상세에서 숨김 처리되지 않은 `listing_reviews`를 읽어 평균 평점, 리뷰 수, 실행 성공 건수와 최근 리뷰를 표시한다. `POST /api/reviews`는 구매자 본인의 `DELIVERED` 또는 `REFUND_REQUESTED` 주문에 대해서만 리뷰를 생성하고, 같은 `order_id`의 기존 리뷰가 있으면 수정한다. 운영자는 `/admin/reviews`에서 최근 구매자 리뷰를 확인하고 `DELETE /api/admin/buyer-reviews/{reviewId}`로 row를 삭제하지 않고 `is_hidden`을 true로 바꿔 공개 상품 상세에서 제외한다.

## 6.10 refund_requests

환불 요청을 구조적으로 관리한다.

Order 상태와 메모만으로 시작할 수도 있지만, 환불 검토 화면과 증빙 첨부를 고려하면 MVP부터 별도 테이블이 더 안전하다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 환불 요청 ID |
| `order_id` | uuid | Y | 주문 ID |
| `listing_id` | uuid | Y | 상품 ID |
| `buyer_id` | uuid | Y | 구매자 ID |
| `seller_id` | uuid | Y | 판매자 ID |
| `status` | refund_status | Y | 환불 처리 상태 |
| `reason_code` | text | Y | 환불 사유 코드 |
| `description` | text | Y | 상세 설명 |
| `evidence_asset_id` | uuid | N | 첨부 증빙 자료 |
| `admin_note` | text | N | 운영자 메모 |
| `requested_at` | timestamptz | Y | 요청 시간 |
| `resolved_at` | timestamptz | N | 처리 시간 |
| `created_at` | timestamptz | Y | 생성일 |
| `updated_at` | timestamptz | Y | 수정일 |

### reason_code 후보

- `CORE_FEATURE_NOT_WORKING`
- `DESCRIPTION_MISMATCH`
- `MISSING_FILE`
- `OTHER`

### 제약

- 동일 주문에 열린 환불 요청은 하나만 허용한다.
- 구매 후 24시간 이내 요청인지 애플리케이션 로직에서 검사한다.

현재 구현은 `POST /api/refunds/evidence`에서 Bearer 토큰 또는 `CODESWAP_DEV_BUYER_ID`로 구매자를 식별하고, `DELIVERED` 주문에 대해 선택 증빙 파일을 `SELLER_ONLY` asset으로 저장한다. `POST /api/refunds`는 같은 주문의 증빙 asset을 검증해 `evidence_asset_id`에 연결하고, 환불 요청 생성 후 주문 상태를 `REFUND_REQUESTED`로 변경한다. 같은 주문에 열린 환불 요청이 이미 있으면 새 row와 알림을 만들지 않고 기존 요청을 반환한다.

운영자 처리는 `POST /api/admin/refunds/{refundRequestId}/resolve`에서 Bearer 토큰의 관리자 또는 `CODESWAP_DEV_ADMIN_ID`를 사용한다. `review` 액션은 환불 요청을 `REVIEWING`으로 바꾸고 `admin_note`를 저장하되 주문 상태와 결과 알림은 만들지 않는다. 승인 시 환불 요청은 `APPROVED`, 주문은 `REFUNDED`가 되고, 반려 시 환불 요청은 `REJECTED`, 주문은 `DELIVERED`가 된다.

## 6.11 listing_review_events

운영자 상품 검토 이력을 남긴다.

### 필드

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 검토 이벤트 ID |
| `listing_id` | uuid | Y | 매물 ID |
| `admin_id` | uuid | Y | 운영자 ID |
| `from_status` | listing_status | N | 이전 상태 |
| `to_status` | listing_status | Y | 변경 상태 |
| `note` | text | N | 승인, 반려, 보완 요청 사유 |
| `created_at` | timestamptz | Y | 생성일 |

현재 구현은 `POST /api/admin/listings/{listingId}/review`에서 Bearer 토큰의 관리자 또는 `CODESWAP_DEV_ADMIN_ID`를 사용해 검토자를 식별한다. 승인 시 `ACTIVE`, 보완 요청 시 `NEEDS_CHANGES`, 반려 시 `ARCHIVED`로 변경하고 `listing_review_events`를 기록한다.

판매자 제출은 `POST /api/listings/{listingId}/submit`에서 Bearer 토큰의 판매자 또는 `CODESWAP_DEV_SELLER_ID`를 사용해 식별한다. 제출 전 최소 요건을 만족한 `DRAFT` 또는 `NEEDS_CHANGES` 상품만 `PENDING`으로 전환하고 `submitted_at`을 갱신한다.

## 6.12 notification_events

이메일 provider 실패를 재시도하기 위한 outbox 테이블이다.

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 알림 이벤트 ID |
| `channel` | text | Y | 현재 `email` |
| `provider` | text | Y | 현재 `resend` |
| `type` | text | Y | `ORDER_DELIVERED`, `REFUND_REQUESTED`, `REFUND_RESOLVED`, `SELLER_INQUIRY` |
| `status` | text | Y | `PENDING`, `SENT`, `FAILED`, `DEAD` |
| `recipient` | text | Y | 수신 이메일 |
| `subject` | text | Y | 제목 |
| `payload` | jsonb | Y | 알림 메타데이터 |
| `provider_message_id` | text | N | provider 발송 ID |
| `provider_error` | text | N | 마지막 실패 사유 |
| `attempts` | integer | Y | 재시도 횟수 |
| `next_attempt_at` | timestamptz | Y | 다음 재시도 가능 시각 |
| `sent_at` | timestamptz | N | 발송 성공 시각 |

## 6.13 seller_inquiries

판매자 문의 본문, 처리 상태, 내부 메모를 보존하는 전용 테이블이다. 이메일 알림 전송 상태는 같이 복사해 판매자 화면에서 확인하되, provider 실패 재시도 원본은 `notification_events` outbox가 담당한다. `SELLER_INQUIRY` outbox row는 같은 문의 ID를 사용해 재시도 결과를 `seller_inquiries.notification_status`에 동기화한다.

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | uuid | Y | 문의 ID |
| `listing_id` | uuid | N | 연결 상품 ID |
| `seller_id` | uuid | N | 판매자 ID |
| `listing_title` | text | Y | 접수 시점 상품명 |
| `seller_name` | text | Y | 접수 시점 판매자명 |
| `order_id` | text | N | 구매 후 문의의 주문 ID |
| `contact_email` | text | N | 문의자 회신 이메일 |
| `message` | text | Y | 문의 내용 |
| `status` | text | Y | `OPEN`, `RESOLVED` |
| `resolved_at` | timestamptz | N | 처리 완료 시각 |
| `seller_note` | text | N | 판매자 내부 메모 |
| `seller_note_updated_at` | timestamptz | N | 내부 메모 수정 시각 |
| `notification_status` | text | Y | `PENDING`, `SENT`, `FAILED`, `DEAD` |
| `provider_error` | text | N | 알림 provider 오류 |
| `notification_provider_message_id` | text | N | provider 발송 ID |
| `created_at` | timestamptz | Y | 생성일 |
| `updated_at` | timestamptz | Y | 수정일 |

## 7. 상태 전환

## 7.1 Listing 상태 전환

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PENDING: submit
    PENDING --> ACTIVE: approve
    PENDING --> NEEDS_CHANGES: request changes
    NEEDS_CHANGES --> DRAFT: seller edits
    ACTIVE --> DRAFT: create revision draft
    DRAFT --> PENDING: submit revision
    PENDING --> ACTIVE: approve revision
    ACTIVE --> PAUSED: replaced by approved revision
    ACTIVE --> PAUSED: pause
    PAUSED --> ACTIVE: resume
    ACTIVE --> ARCHIVED: archive
    PAUSED --> ARCHIVED: archive
```

### 상태 규칙

- `DRAFT`: 판매자와 운영자만 볼 수 있다.
- `PENDING`: 판매자와 운영자만 볼 수 있다.
- `NEEDS_CHANGES`: 판매자와 운영자만 볼 수 있다.
- `ACTIVE`: 모든 사용자가 볼 수 있다.
- `PAUSED`: 판매자와 운영자만 볼 수 있다.
- `ARCHIVED`: 기본 목록에서 제외한다.
- 기존 상품의 판매자 수정 저장과 자료 업로드는 `DRAFT`, `NEEDS_CHANGES`에서만 허용한다.
- `ACTIVE` 상품은 공개 안정성을 위해 직접 덮어쓰지 않고 별도 개정 초안이 필요하다.
- `revision_of_listing_id`가 있는 개정본이 승인되면 원본 `ACTIVE` 상품은 `PAUSED`로 전환하고 개정본을 `ACTIVE`로 전환한다.

## 7.2 Order 상태 전환

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> PAID: payment approved
    PENDING --> CANCELLED: payment failed or cancelled
    PAID --> DELIVERED: grant library access
    DELIVERED --> REFUND_REQUESTED: buyer requests refund
    REFUND_REQUESTED --> REFUNDED: admin approves refund
    REFUND_REQUESTED --> DELIVERED: admin rejects refund
```

### 상태 규칙

- `PENDING`: 결제 승인 전.
- `PAID`: TossPayments 결제 승인 완료. `library_items` 생성 전 중간 상태이며, 접근 권한 생성이 실패하면 운영자가 식별해야 하는 상태다.
- `DELIVERED`: 구매자 라이브러리 접근 권한 생성 완료.
- `REFUND_REQUESTED`: 환불 요청 접수.
- `REFUNDED`: 환불 완료. MVP에서는 감사와 분쟁 이력 보존을 위해 `library_items` 접근 기록은 유지한다.
- `CANCELLED`: 결제 실패 또는 취소.

MVP에서는 결제 성공 직후 `PAID`에서 `DELIVERED`로 자동 전환한다. 단, `library_items` 생성이나 `DELIVERED` 갱신이 실패하면 `PAID`에 남기고 `provider_payload.libraryAccessError` 또는 서버 로그로 운영자가 복구 대상을 식별한다.

## 8. 주요 화면별 데이터 매핑

| 화면 | 주요 테이블 |
|---|---|
| 마켓 홈 | `listings`, `listing_tech_tags`, `listing_launch_checks`, `user_profiles` |
| 상품 상세 | `listings`, `listing_assets`, `listing_env_vars`, `listing_tech_tags`, `listing_launch_checks`, `user_profiles` |
| 상품 등록 | `listings`, `listing_assets`, `listing_env_vars`, `listing_tech_tags`, `listing_launch_checks` |
| 결제 진행 | `listings`, `orders`, `user_profiles` |
| 결제 성공 | `orders`, `library_items`, `listings` |
| 구매자 라이브러리 | `library_items`, `orders`, `listings`, `user_profiles` |
| 구매 자료 상세 | `library_items`, `listing_assets`, `listing_env_vars`, `orders`, `listings` |
| 판매자 대시보드 | `listings`, `listing_launch_checks`, `orders` |
| 판매 내역 상세 | `orders`, `listings`, `user_profiles` |
| 판매자 문의 내역 | `seller_inquiries`, `listings` |
| 리뷰 표시 | `listing_reviews`, `listings`, `user_profiles` |
| 상품 검토 | `listings`, `listing_assets`, `listing_launch_checks`, `listing_review_events` |
| 환불 요청 | `orders`, `refund_requests`, `listings` |
| 알림 Outbox | `notification_events` |

마켓 홈 현재 구현은 Supabase 설정이 있으면 `ACTIVE` 상품을 조회하고, Supabase 설정이 없거나 조회 실패 시 정적 샘플 상품으로 fallback한다. `?q=` 검색어, `?type=` 상품 유형, `?stack=` 기술 스택, `?sort=` 정렬, `?page=` 페이지 번호는 서버 렌더링 시 조회 결과 또는 fallback 목록에 적용한다.

판매자 대시보드 현재 구현은 Supabase 설정이 있으면 서버 세션 쿠키에서 확인한 사용자 ID를 기준으로 `listings`, `listing_launch_checks`, `orders`를 조회한다. Supabase 설정이 없으면 개발용 판매자 ID 또는 정적 mock 상품으로 fallback한다. `?page=` 쿼리로 조회된 판매자 상품 목록을 화면에서 페이지 단위로 나누고, 요약 수치는 전체 목록 기준으로 계산한다. 같은 query layer가 `DRAFT`와 `NEEDS_CHANGES` 상품의 수정 prefill 데이터, 내 상품 상세 데이터, 판매 내역 데이터, 판매자 문의 내역 데이터를 제공하고, `revision_of_listing_id`로 원본 상품과 개정본 목록을 묶어 표시한다. `ACTIVE` 상품은 직접 수정하지 않고 후속 개정 초안/교체 승인 흐름에서 다룬다. 판매 내역은 `/seller/sales`에서 `orders.seller_id` 기준으로 조회하며 `?status=`, `?q=`, `?sort=`, `?page=`를 적용한다. 판매자 문의 내역은 `/seller/inquiries`에서 `seller_inquiries.seller_id` 기준으로 조회하고 `?status=OPEN|RESOLVED`로 문의 처리 상태를 필터링한다. 문의 처리 상태는 `status`, `resolved_at`, 내부 메모는 `seller_note`, `seller_note_updated_at`에 저장하며, 화면은 `created_at` 기준 영업일 2일 응답 SLA와 초과 건수를 계산해 표시한다.

구매자 라이브러리와 환불 요청 화면은 Supabase 설정이 있으면 서버 세션 쿠키에서 확인한 사용자 ID를 기준으로 `library_items`를 조회한다. Supabase 설정이 없으면 로컬 smoke test를 위해 개발용 구매자 ID 또는 정적 mock 구매 항목으로 fallback한다. 라이브러리 항목은 연결된 `orders.payment_status`와 `refund_requested_at`도 함께 읽어 결제 배송, 환불 요청, 환불 처리 후 상태를 표시한다. 라이브러리, 운영자 환불 요청, 알림 outbox 화면은 `?status=` 쿼리로 서버 쿼리 또는 fallback 목록을 필터링한다. 라이브러리와 운영자 환불 목록은 추가로 `?q=` 검색어와 `?sort=` 정렬 옵션을 서버 렌더링 시 적용한다. 구매자 라이브러리, 운영자 상품 검토, 운영자 환불 요청 목록은 `?page=`로 현재 결과를 페이지 단위로 나눈다.

## 9. 접근 권한 규칙

### 공개 사용자

- `ACTIVE` 상태의 listing 목록과 상세를 볼 수 있다.
- `PUBLIC_SAMPLE` asset만 볼 수 있다.
- `PURCHASED_ONLY` asset은 볼 수 없다.

### 구매자

- 본인의 주문과 라이브러리 항목을 볼 수 있다.
- 결제 완료 후 생성된 library item이 있는 listing의 `PURCHASED_ONLY` asset에 접근할 수 있다.
- 본인 주문에 대해서만 환불 요청을 만들 수 있다.

### 판매자

- 본인이 만든 listing을 모든 상태에서 볼 수 있다.
- 본인 listing의 주문 요약을 볼 수 있다.
- 구매자의 결제 민감정보는 볼 수 없다.
- 환불 요청은 본인 상품에 대한 요청만 볼 수 있다.

### 운영자

- 모든 listing, order, refund request를 볼 수 있다.
- listing 상태를 변경할 수 있다.
- 환불 요청을 승인 또는 반려할 수 있다.

권한 부족 시 서버 화면은 `/forbidden` 안내 화면으로 이동한다. 운영자 role 부족은 `reason=admin`, 구매 자료 접근 권한 부족은 `reason=purchase`로 구분한다.

## 10. 파일 저장 설계

### MVP 확정 저장소

- Supabase Storage

### 버킷 또는 경로 구분

- `listing-public`: 스크린샷, 문서 샘플
- `listing-private`: 소스코드 ZIP, 구매 후 문서
- `listing-private`: 환불 증빙 파일도 같은 private 버킷에 `refunds/{order_id}/evidence/` 경로로 저장한다.

### storage_key 예시

```text
listings/{listing_id}/public/screenshots/{asset_id}.png
listings/{listing_id}/private/source/{asset_id}.zip
refunds/{order_id}/evidence/{asset_id}.png
```

### 접근 원칙

- private 파일은 signed URL로만 제공한다.
- signed URL은 짧은 만료 시간을 둔다.
- 결제 완료 여부는 URL 발급 전에 서버에서 확인한다.
- 파일명에는 사용자가 올린 원본명을 그대로 신뢰하지 않는다.

현재 구현은 `GET /api/assets/{assetId}/signed-url`과 `GET /api/assets/{assetId}/content`에서 Supabase Bearer 토큰 또는 서버 세션 쿠키로 사용자를 식별한다. `PUBLIC_SAMPLE`은 활성 상품이면 허용하고, `PURCHASED_ONLY`는 `library_items` 접근 권한이 있는 구매자 또는 판매자/관리자에게만 signed URL을 발급한다. Supabase smoke는 private asset 비로그인 거부와 구매자, 판매자, 운영자 접근 허용 경로를 함께 확인한다.

등록 파일 업로드는 `POST /api/listings/{listingId}/assets`에서 Bearer 토큰 또는 `CODESWAP_DEV_SELLER_ID`로 판매자를 식별한 뒤 `listing_assets`와 Storage 객체를 함께 생성한다.

환불 증빙 업로드는 `POST /api/refunds/evidence`에서 구매자 주문 권한을 확인한 뒤 `listing-private` 버킷에 저장하고, `listing_assets.visibility = SELLER_ONLY`로 기록한다.

텍스트 자료 본문은 `GET /api/assets/{assetId}/content`에서 같은 접근 권한을 확인한 뒤 반환한다. 기본 최대 본문 크기는 512KiB이며 `CODESWAP_TEXT_PREVIEW_MAX_BYTES`로 조정한다.

## 10. 정산 후보 산출

v1에서는 정산 전용 테이블을 만들지 않고 `orders`, `refund_requests`, `user_profiles`, `listings`에서 수동 정산표 후보를 산출한다.

현재 구현은 `/admin/settlements`에서 관리자 세션을 확인한 뒤 `orders.payment_status = DELIVERED`, `delivered_at + 7 days <= settlement_cutoff`, 열린 `refund_requests` 없음 조건을 만족하는 주문을 정산 가능으로 표시한다. `REFUND_REQUESTED`, `REFUNDED`, `CANCELLED`, D+7 미경과, 자료 접근 부여 시각 없음 주문은 보류 사유와 함께 `HELD`로 표시한다. 플랫폼 수수료는 유료 베타 첫 3개월 0원으로 계산하고, 이전 정산표 포함 여부는 첫 4주 동안 운영 스프레드시트에서 중복 관리한다.

## 11. TossPayments 결제 데이터 흐름

1. 구매자가 상품 상세에서 결제하기를 누른다.
2. 서버가 `orders`에 `PENDING` 주문을 생성한다.
3. TossPayments 결제창에 `provider_order_id`와 금액을 전달한다.
4. 결제 성공 callback에서 서버가 paymentKey와 금액을 검증한다.
5. 검증 성공 시 `orders.payment_status`를 `PAID`로 변경한다.
6. `library_items`를 생성한다.
7. `orders.payment_status`를 `DELIVERED`로 변경한다.
8. 구매자를 구매 자료 상세 화면으로 보낸다.

현재 구현은 TossPayments SDK 샌드박스 호출, `PENDING` 주문 생성, 승인 API 검증, `PAID` 상태 기록, `library_items` 생성, `DELIVERED` 상태 변경을 연결한다. 이미 `DELIVERED`인 주문 승인 재호출은 library row와 알림을 다시 만들지 않고 멱등 성공으로 반환한다. 이미 `PAID`인 주문 승인 재호출은 TossPayments 재승인 호출 없이 라이브러리 권한 생성을 다시 시도한다. `library_items` 생성이 실패하면 주문을 `PAID`에 남기고 `provider_payload.libraryAccessError`와 `[codeswap:library-access-grant-failed]` 서버 로그를 남긴다. `TOSS_SECRET_KEY`가 없으면 로컬 개발과 smoke 환경에서만 승인 API가 저장 없이 목업 응답을 반환한다. `CODESWAP_DEPLOY_ENV=production` 또는 `VERCEL_ENV=production`인 배포 환경에서는 TossPayments secret, Supabase service role, 인증 세션이 없으면 공개 상품, 결제 생성/승인, 라이브러리, 판매자 관리, 구매 자료 접근 API가 mock fallback으로 진행되지 않는다. 구매 자료 본문 미리보기는 README, Setup Guide, `.env.example` 같은 텍스트 자료를 반환하되 secret-looking 환경변수 값은 `[REDACTED]`로 치환한다. 결제 완료 후에는 `ORDER_DELIVERED` 이메일 알림 객체를 API 응답과 서버 로그에 남긴다.

### 검증 규칙

- TossPayments 승인 금액과 `orders.amount_krw`가 같아야 한다.
- `provider_order_id`가 기존 주문과 일치해야 한다.
- 이미 `DELIVERED` 처리된 주문은 중복 처리하지 않는다.
- 이미 `PAID` 처리됐지만 라이브러리 권한이 열리지 않은 주문은 권한 생성을 재시도한다.

## 12. MVP에서 의도적으로 제외하는 모델

### Verification

자동 빌드 검증, API endpoint 감지, 코드 품질 리포트를 위한 모델이다.

MVP에서는 `listing_launch_checks`와 운영자 수동 확인으로 대체한다. v0.3 이후 아래 필드로 확장할 수 있다.

- `listing_id`
- `build_status`
- `detected_api_endpoints`
- `detected_package_managers`
- `last_checked_at`
- `check_log`

### EscrowTransaction

에스크로, 72시간 구매 확정, 판매자 자동 정산을 위한 모델이다.

MVP에서는 `orders`만 사용한다. v1.0 이후 아래 필드로 확장할 수 있다.

- `order_id`
- `hold_status`
- `transfer_confirmed_at`
- `release_scheduled_at`
- `released_at`
- `seller_payout_id`

### Messages

판매자 문의와 구매 후 지원을 위한 모델이다.

MVP 1차에서는 이메일 안내 또는 간단 문의 링크로 대체할 수 있다. v0.2 이후 별도 메시지 모델을 추가한다.

현재 구현은 `lib/seller-contact.ts`에서 `CODESWAP_SUPPORT_EMAIL` 기반 mailto 링크를 만들고, `POST /api/inquiries/seller`에서 `SELLER_INQUIRY` 이메일 알림을 생성한 뒤 `seller_inquiries`에 문의 본문과 처리 상태를 저장한다. 공개 상품 상세는 상품 ID, 상품명과 판매자명, 구매 자료 상세는 상품 ID, 상품명, 판매자명, 주문 ID를 포함한다. 판매자 내 상품 상세는 같은 이메일 채널을 최근 구매자 문의 안내로 표시하고, `/seller/inquiries`는 판매자 본인 `seller_inquiries`와 상태 변경 이력, 2영업일 응답 SLA를 보여준다. `PATCH /api/seller/inquiries/{inquiryId}/status`와 `PATCH /api/seller/inquiries/{inquiryId}/note`는 판매자 소유 상품 문의인지 확인한 뒤 전용 테이블의 처리 상태 또는 내부 메모를 갱신한다. `POST /api/admin/notifications/retry`가 `SELLER_INQUIRY` outbox를 재시도하면 성공/실패/최대 실패 상태를 같은 ID의 `seller_inquiries`에 반영한다.

현재 구현의 이메일 알림은 `lib/notifications.ts`에서 처리한다. 기본값은 mock 객체를 API 응답과 서버 로그에 남기는 방식이다. `CODESWAP_EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `CODESWAP_EMAIL_FROM`을 설정하면 Resend REST API로 실제 발송을 시도하고 provider message id 또는 provider error를 응답에 포함한다. production 배포 환경에서는 Resend provider 또는 필수 env가 없을 때 mock 이메일을 만들지 않고 provider 설정 오류를 반환하며, Supabase outbox 설정이 있으면 실패 알림을 `notification_events`에 남긴다.

provider 전송 실패는 `notification_events` outbox에 `PENDING`으로 저장한다. `/admin/notifications`는 최근 outbox 이벤트, 상태별 건수, payload 메타데이터, provider 오류, 다음 재시도 시각을 보여주고 `?status=`, `?type=`, `?page=` 쿼리로 상태/유형 필터와 페이지네이션을 적용한다. payload 원본은 유지하되 화면에서는 이메일을 부분 마스킹하고 토큰, secret, password, API key 계열 값을 숨긴다. `POST /api/admin/notifications/retry`는 due 이벤트를 다시 전송하고, 성공 시 `SENT`, 재시도 가능 실패 시 `FAILED`, 최대 시도 횟수 초과 시 `DEAD`로 갱신한다. 최대 시도 횟수는 `CODESWAP_NOTIFICATION_MAX_ATTEMPTS`로 조정한다.

## 13. MVP 확정 정책

- 인증은 Supabase Auth와 GitHub OAuth를 사용한다. 앱 도메인 권한은 `user_profiles.role`을 기준으로 판단한다.
- 파일 저장소는 Supabase Storage를 사용한다. NCP Object Storage와 자동 배포 연동은 v1 이후 후보로 둔다.
- 환불 승인 후에도 `library_items`는 보존한다. 주문 상태를 `REFUNDED`로 표시하고, 재다운로드 제한은 v0.2 권한 정책에서 별도 검토한다.
- 운영자가 직접 등록하거나 seed로 준비한 공식 상품은 검토 없이 `ACTIVE`로 열 수 있다. 일반 판매자 상품은 운영자 검토 후 `ACTIVE`가 된다.
- ZIP 파일 기본 최대 용량은 50MiB이며 `CODESWAP_UPLOAD_MAX_BYTES`로 조정한다.
- 일반 판매 상품은 유료 중심으로 운영한다. `price_krw = 0`은 운영자 시드, 프로모션, 테스트 매물에 한해 허용한다.

## 14. 관련 문서

- [기본 기획 문서](./PRODUCT_PLAN.md)
- [MVP 화면 구성](./MVP_SCREENS.md)
- [상품 등록 폼 명세](./LISTING_FORM_SPEC.md)
- [Supabase 스키마 초안](../supabase/README.md)
