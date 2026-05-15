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

## 6.9 refund_requests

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

## 6.10 listing_review_events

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

## 7. 상태 전환

## 7.1 Listing 상태 전환

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PENDING: submit
    PENDING --> ACTIVE: approve
    PENDING --> NEEDS_CHANGES: request changes
    NEEDS_CHANGES --> DRAFT: seller edits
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
- `PAID`: TossPayments 결제 승인 완료.
- `DELIVERED`: 구매자 라이브러리 접근 권한 생성 완료.
- `REFUND_REQUESTED`: 환불 요청 접수.
- `REFUNDED`: 환불 완료 후 자료 접근 제한 여부는 정책으로 결정한다.
- `CANCELLED`: 결제 실패 또는 취소.

MVP에서는 결제 성공 직후 `PAID`에서 `DELIVERED`로 자동 전환한다.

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
| 상품 검토 | `listings`, `listing_assets`, `listing_launch_checks`, `listing_review_events` |
| 환불 요청 | `orders`, `refund_requests`, `listings` |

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

## 10. 파일 저장 설계

### 저장소 후보

- NCP Object Storage
- Supabase Storage

### 버킷 또는 경로 구분

- `listing-public`: 스크린샷, 문서 샘플
- `listing-private`: 소스코드 ZIP, 구매 후 문서
- `refund-evidence`: 환불 증빙 파일

### storage_key 예시

```text
listings/{listing_id}/public/screenshots/{asset_id}.png
listings/{listing_id}/private/source/{asset_id}.zip
refunds/{refund_request_id}/evidence/{asset_id}.png
```

### 접근 원칙

- private 파일은 signed URL로만 제공한다.
- signed URL은 짧은 만료 시간을 둔다.
- 결제 완료 여부는 URL 발급 전에 서버에서 확인한다.
- 파일명에는 사용자가 올린 원본명을 그대로 신뢰하지 않는다.

## 11. TossPayments 결제 데이터 흐름

1. 구매자가 상품 상세에서 결제하기를 누른다.
2. 서버가 `orders`에 `PENDING` 주문을 생성한다.
3. TossPayments 결제창에 `provider_order_id`와 금액을 전달한다.
4. 결제 성공 callback에서 서버가 paymentKey와 금액을 검증한다.
5. 검증 성공 시 `orders.payment_status`를 `PAID`로 변경한다.
6. `library_items`를 생성한다.
7. `orders.payment_status`를 `DELIVERED`로 변경한다.
8. 구매자를 구매 자료 상세 화면으로 보낸다.

### 검증 규칙

- TossPayments 승인 금액과 `orders.amount_krw`가 같아야 한다.
- `provider_order_id`가 기존 주문과 일치해야 한다.
- 이미 `PAID` 또는 `DELIVERED` 처리된 주문은 중복 처리하지 않는다.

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

## 13. 미확정 사항

- Auth.js를 사용할지 Supabase Auth를 사용할지 최종 선택해야 한다.
- 파일 저장소를 NCP Object Storage로 할지 Supabase Storage로 할지 정해야 한다.
- 환불 승인 후 구매 자료 접근 권한을 유지할지 제한할지 정해야 한다.
- 운영자가 직접 등록한 시드 상품은 검토 없이 바로 `ACTIVE`로 열지 정해야 한다.
- ZIP 파일 최대 용량을 정해야 한다.

## 14. 관련 문서

- [기본 기획 문서](./PRODUCT_PLAN.md)
- [MVP 화면 구성](./MVP_SCREENS.md)
- [상품 등록 폼 명세](./LISTING_FORM_SPEC.md)
