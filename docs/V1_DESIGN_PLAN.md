# CodeSwap v1 설계 세부 계획

작성일: 2026-05-22

## 1. 문서 목적

이 문서는 CodeSwap 유료 베타 기획을 실제 제품, 데이터, API, 운영, 보안 설계로 옮기기 위한 세부 계획을 정의한다.

기준 문서:

- [OFFICIAL_SERVICE_PLAN.md](./OFFICIAL_SERVICE_PLAN.md)
- [SELLER_ONBOARDING_PLAN.md](./SELLER_ONBOARDING_PLAN.md)
- [OPERATIONS_RUNBOOK.md](./OPERATIONS_RUNBOOK.md)
- [STANDARD_LICENSE.md](./STANDARD_LICENSE.md)
- [SERVICE_RELEASE_CHECKLIST.md](./SERVICE_RELEASE_CHECKLIST.md)
- [DATA_MODEL.md](./DATA_MODEL.md)
- [MVP_SCREENS.md](./MVP_SCREENS.md)
- [LISTING_FORM_SPEC.md](./LISTING_FORM_SPEC.md)

## 2. 설계 목표

v1 설계의 목표는 새 기능을 크게 늘리는 것이 아니라, 현재 MVP 기능을 유료 베타 운영에 맞게 닫는 것이다.

- 구매자는 공개 마켓에서 상품을 판단하고 결제 후 자료에 접근할 수 있다.
- 판매자는 신청 승인 후 상품을 등록하고 문의와 판매 내역을 관리할 수 있다.
- 운영자는 상품 검토, 환불, 리뷰 숨김, 알림 실패, 판매자 신청을 처리할 수 있다.
- 정산은 자동화하지 않되, 월 2회 `D+7` 보류 기준으로 수동 정산이 가능해야 한다.
- 법률/세무 확정이 필요한 영역은 제품에 단단히 박지 않고 정책 문서와 운영표로 분리한다.
- production 환경에서 권한, Storage, 결제, 알림, secret hygiene이 검증되어야 한다.

## 3. 설계 범위

### 3.1 v1 필수 설계

| 영역 | 설계 대상 |
|---|---|
| 판매자 신청 | 신청 폼, 점수표, 승인/보완/보류 상태 |
| 상품 거래 | 기존 listing, asset, Launch Pack, 검토 상태를 v1 기준으로 확정 |
| 결제/배송 | TossPayments 승인, order 검증, library 권한 부여 |
| 구매 자료 접근 | signed URL, 텍스트 문서 미리보기, 권한 분리 |
| 환불 | 요청, 증빙, 운영자 승인/반려, 정산 제외 |
| 문의 | 판매자 문의, 응답 상태, 미응답 운영 기준 |
| 정산 보조 | 자동 정산 대신 정산 대상 산출과 수동 정산표 |
| 알림 | Resend 발송, outbox, 재시도, payload 마스킹 |
| 정책 | 약관/환불/라이선스/개인정보 안내 화면 또는 문서 링크 |
| KPI | 출시 후 4주 지표 수집 기준 |
| 보존/삭제 | 환불 증빙, 문의, 구매 자료 보존 기준 |

### 3.2 v1 제외 설계

- 에스크로
- 판매자 자동 정산
- Private GitHub 레포지토리 초대 자동화
- 자동 코드 분석
- 자동 빌드 검증
- 자동 배포
- Side Project 양도
- Product Spec 독립 판매
- 해외 결제/해외 정산 전용 플로우

## 4. 전체 시스템 구조

```mermaid
flowchart LR
    Buyer["구매자"] --> Market["마켓/상품 상세"]
    Buyer --> Checkout["결제"]
    Checkout --> Toss["TossPayments"]
    Checkout --> Orders["orders"]
    Orders --> Library["library_items"]
    Library --> Assets["listing_assets / Supabase Storage"]
    Buyer --> Refunds["refund_requests"]
    Buyer --> Inquiries["seller_inquiries"]

    Seller["판매자"] --> Application["seller_applications"]
    Seller --> SellForm["상품 등록/수정"]
    SellForm --> Listings["listings"]
    Listings --> ReviewQueue["운영자 상품 검토"]
    Seller --> SellerOps["판매자 대시보드"]

    Admin["운영자"] --> Application
    Admin --> ReviewQueue
    Admin --> Refunds
    Admin --> Notifications["notification_events"]
    Admin --> Reviews["listing_reviews"]
    Admin --> Settlement["정산표/정산 대상 산출"]

    Notifications --> Email["Resend or outbox"]
```

## 5. 도메인별 설계

### 5.1 인증과 역할

현재 기준:

- GitHub OAuth 기반 로그인
- `user_profiles.role`: `USER`, `ADMIN`
- 서버 화면은 httpOnly session cookie를 사용한다.
- API는 Bearer token을 우선하고 session cookie를 fallback으로 사용한다.

v1 설계:

- 구매자와 판매자를 별도 role로 나누지 않고, 판매자 권한은 상품 소유 여부와 판매자 신청 승인 상태로 판단한다.
- 운영자 기능은 `ADMIN` role만 접근한다.
- production에서는 개발용 `CODESWAP_DEV_*` fallback이 동작하지 않도록 환경 점검 항목에 넣는다.

검증:

- 비로그인 사용자는 보호 화면에서 로그인으로 이동한다.
- 구매자는 본인 library와 refund만 접근한다.
- 판매자는 본인 listing, sales, inquiries만 접근한다.
- 운영자는 review, refunds, notifications, hidden reviews를 처리한다.

### 5.2 판매자 신청과 승인

신규 설계가 필요한 영역이다.

### 데이터 모델 후보

`seller_applications`

| 필드 | 설명 |
|---|---|
| `id` | 신청 ID |
| `user_id` | 로그인 사용자 ID, nullable 가능 |
| `email` | 신청자 이메일 |
| `display_name` | 신청자 표시 이름 |
| `github_url` | GitHub 프로필 |
| `candidate_title` | 판매 후보 상품명 |
| `listing_type` | `CODE_PACK`, `MVP_PACK` |
| `tech_stack` | 기술 스택 배열 또는 JSON |
| `demo_url` | 데모 URL |
| `screenshot_url` | 스크린샷 링크 또는 추후 asset 연결 |
| `expected_price_krw` | 예상 가격 |
| `launch_pack_ready` | ZIP, README, Setup Guide, env example 준비 여부 JSON |
| `rights_confirmed` | 판매 권리 보유 확인 |
| `third_party_assets_note` | 외부 자산/오픈소스 설명 |
| `can_respond_to_inquiries` | 문의 응답 가능 여부 |
| `status` | `SUBMITTED`, `APPROVED`, `NEEDS_INFO`, `REJECTED` |
| `score_total` | 0~100 |
| `score_breakdown` | 항목별 점수 JSON |
| `review_note` | 운영자 검토 노트 |
| `reviewed_by` | 운영자 ID |
| `reviewed_at` | 검토 시간 |
| `created_at`, `updated_at` | 생성/수정 시간 |

### 화면/API 후보

- 공개 또는 로그인 후 신청 화면: `/seller/apply`
- 신청 제출 API: `POST /api/seller/applications`
- 운영자 신청 목록: `/admin/seller-applications`
- 운영자 판정 API: `POST /api/admin/seller-applications/{id}/review`

### 상태 규칙

- `SUBMITTED`: 운영자 검토 대기
- `APPROVED`: 판매자 등록 가능
- `NEEDS_INFO`: 보완 요청
- `REJECTED`: v1 기준 보류

### 구현 우선순위

1. v1 초반에는 외부 신청 폼 + 운영자 수동 승인으로 시작할 수 있다.
2. 제품 내부 신청 화면과 DB 저장은 유료 베타 공개 직후 개선 후보로 둘 수 있다.
3. 내부 구현을 한다면 운영자 승인 점수표는 처음부터 DB에 남긴다.

### 5.3 상품 등록과 검토

현재 기준:

- `DRAFT`, `PENDING`, `NEEDS_CHANGES`, `ACTIVE`, `PAUSED`, `ARCHIVED`
- `ACTIVE` 상품 직접 수정 금지
- 개정 초안 승인 시 원본 `ACTIVE`는 `PAUSED`
- 제출 최소 요건은 서버에서 검증

v1 보강 설계:

- 판매자 신청 승인 여부를 상품 제출 전 또는 첫 상품 공개 전 확인한다.
- `listing_review_events`에 승인/보완/보관 사유를 운영자 문장으로 남긴다.
- 상품 승인 시 Launch Pack 점수 6/8 미만이면 승인 사유를 필수로 적는다.
- secret 의심 문자열 검사는 출시 전 최소한 `secrets:verify`와 운영자 검토 체크리스트로 처리한다.

검증:

- 승인 전 상품은 공개 마켓에 노출되지 않는다.
- `ACTIVE` 상품은 직접 수정할 수 없다.
- 보완 요청 상품은 판매자가 수정 후 다시 제출할 수 있다.
- 개정 승인 시 기존 상품은 구매 자료 접근 이력과 별도로 공개 노출에서 내려간다.

### 5.4 마켓과 상품 상세

현재 기준:

- 홈에서 검색, 유형/기술 스택 필터, 정렬, 페이지네이션 지원
- 상세에서 Markdown, 리뷰, 판매자 문의, 결제 진입 지원

v1 보강 설계:

- 상세 상단에 유료 베타 정책 요약을 짧게 표시한다.
- 라이선스 요약 문구를 `STANDARD_LICENSE.md`와 일치시킨다.
- 환불 요약은 "24시간 이후 중대 사유 검토 가능"으로 오해 없이 조정한다.
- 상품 카드에는 초기 공급 카테고리 판단에 필요한 기술 스택과 실행 시간, 유지비를 유지한다.

검증:

- 구매 전 공개 정보와 구매 후 공개 정보가 섞이지 않는다.
- repository URL이 운영자 검토용이면 구매자에게 노출하지 않는다.
- public sample만 비구매자에게 노출된다.

### 5.5 결제와 주문 배송

현재 기준:

- 결제 전 `PENDING` 주문 생성
- TossPayments 승인 후 금액 검증
- `orders` 갱신 후 `library_items` 생성
- 이미 `DELIVERED`인 승인 재호출은 멱등 성공

v1 보강 설계:

- production에서 `TOSS_SECRET_KEY` 미설정 mock 승인 fallback을 허용하지 않는다.
- 결제 성공 후 library 권한 생성 실패 시 운영자가 복구할 수 있는 절차를 Runbook에 둔다.
- 주문 금액, listing 가격, 결제 승인 금액 불일치는 배송 처리하지 않는다.
- 결제 성공/실패/중복 승인 케이스는 release smoke에 포함한다.

검증:

- 결제 금액 위변조가 배송으로 이어지지 않는다.
- 같은 결제를 여러 번 confirm해도 library row가 중복 생성되지 않는다.
- 결제 실패 주문은 구매 자료 접근 권한을 만들지 않는다.

### 5.6 구매 자료와 Storage 접근

현재 기준:

- `listing-private`, `listing-public` bucket 사용
- private asset은 signed URL로 제공
- README, Setup Guide, `.env.example` 텍스트 본문 미리보기 제공

v1 보강 설계:

- 환불 증빙은 구매자/판매자 공개 자료와 분리된 경로를 사용한다.
- 판매 종료 또는 상품 보관 후 구매자 접근 정책을 별도 결정해야 한다.
- signed URL 만료 시간과 다운로드 로그 추적 여부를 정한다.
- `.env.example` 본문 미리보기에서 secret-looking value 노출을 운영자 검토 기준으로 막는다.

검증:

- 비구매자는 `PURCHASED_ONLY` asset signed URL을 받을 수 없다.
- 구매자는 구매한 listing asset만 접근한다.
- 판매자는 본인 상품 asset만 접근한다.
- 운영자는 검토와 환불 처리에 필요한 asset에 접근한다.

### 5.7 환불

현재 기준:

- 구매자가 환불 요청과 선택 증빙 제출
- 열린 환불 요청은 주문당 하나
- 운영자가 승인/반려
- 승인 시 주문 `REFUNDED`, 반려 시 `DELIVERED`

v1 보강 설계:

- 24시간 기본 검토와 24시간 이후 중대 사유 검토를 UI 문구에서 분리한다.
- 환불 승인 시 정산 대상에서 제외한다.
- 이미 정산된 주문의 환불은 수동 정산 조정 항목으로 남긴다.
- 환불 증빙 파일은 처리 완료 후 180일 보관 후 삭제 후보로 설계한다.

데이터 보강 후보:

- `refund_requests.resolved_reason`
- `refund_requests.refund_amount_krw`
- `refund_requests.settlement_adjustment_required`

검증:

- 본인 주문이 아니면 환불 요청할 수 없다.
- `REFUND_REQUESTED` 주문은 정산 후보에서 제외된다.
- 환불 증빙은 권한 없는 사용자에게 노출되지 않는다.

### 5.8 판매자 문의

현재 기준:

- 상품 상세와 구매 자료 상세에서 판매자 문의 접수
- `seller_inquiries` 저장
- 판매자 문의 내역, 상태 처리, 내부 메모 제공
- 알림 outbox와 동기화

v1 보강 설계:

- 문의 유형을 `USAGE`, `ACCESS`, `REFUND`, `RIGHTS`, `OTHER` 후보로 분류한다.
- 판매자 2영업일 내 응답률 KPI를 계산할 수 있게 `first_responded_at` 후보를 검토한다.
- 결제/자료 접근/환불/권리 문제는 운영자 확인 대상으로 분류한다.

검증:

- 문의는 판매자 본인 상품에 대해서만 판매자 화면에 보인다.
- 운영자는 반복 미응답 판매자를 확인할 수 있다.
- outbox 재시도 결과가 문의 알림 상태에 반영된다.

### 5.9 리뷰와 신뢰 지표

현재 기준:

- 구매자가 본인 주문에 대해 리뷰 작성/수정
- 공개 상품 상세에 리뷰 요약 표시
- 운영자 soft-hide 가능

v1 보강 설계:

- 실행 성공 여부를 신뢰 지표로 유지한다.
- 리뷰 숨김은 row 삭제가 아니라 `is_hidden`으로 처리한다.
- 구매 후 다운로드율, 실행 성공 리뷰 비율을 4주 KPI로 추적한다.

후보:

- 상품 상세에 "검증된 구매 리뷰"와 "실행 성공 리뷰"를 명확히 분리 표시
- 운영자 리뷰 숨김 사유 기록

### 5.10 알림과 outbox

현재 기준:

- Resend 발송 또는 mock
- provider 실패 시 `notification_events` outbox
- 운영자 재시도
- payload 마스킹

v1 보강 설계:

- production에서는 Resend 설정이 없으면 Go/No-Go에서 막는다.
- 알림 유형별 필수 recipient와 payload 필드를 정의한다.
- DEAD 처리 후 수동 안내가 필요한 이벤트를 운영자가 확인한다.

알림 유형:

- `ORDER_DELIVERED`
- `SELLER_INQUIRY`
- `REFUND_REQUESTED`
- `REFUND_RESOLVED`
- `LISTING_REVIEW_RESULT`
- `SELLER_APPLICATION_RESULT`

### 5.11 정산 보조

v1에서는 자동 정산을 만들지 않는다. 다만 운영자가 정산표를 만들 수 있는 조회 기준은 필요하다.

정산 대상 조건:

- `orders.payment_status = DELIVERED`
- `delivered_at + 7 days <= settlement_cutoff`
- 열린 환불 요청이 없다.
- 이미 이전 정산표에 포함되지 않았다.

데이터 모델 후보:

`settlement_batches`

| 필드 | 설명 |
|---|---|
| `id` | 정산 batch ID |
| `period_start`, `period_end` | 정산 대상 기간 |
| `settlement_date` | 지급 예정일 |
| `status` | `DRAFT`, `CONFIRMED`, `PAID`, `CANCELLED` |
| `created_by` | 운영자 ID |
| `created_at` | 생성 시간 |

`settlement_items`

| 필드 | 설명 |
|---|---|
| `id` | 정산 item ID |
| `batch_id` | 정산 batch |
| `seller_id` | 판매자 |
| `order_id` | 주문 |
| `gross_amount_krw` | 결제 금액 |
| `platform_fee_krw` | 플랫폼 수수료, 초기 3개월 0 |
| `pg_fee_krw` | PG 수수료, 초기 3개월 플랫폼 부담 |
| `payout_amount_krw` | 지급 예정액 |
| `status` | `PENDING`, `PAID`, `HELD`, `ADJUSTED` |

v1 선택지:

- 초기에는 DB 테이블 없이 관리자 sales/refund 데이터로 CSV 정산표를 수동 작성한다.
- 거래가 반복되면 위 테이블을 추가해 정산 중복 포함을 막는다.

권장:

- 유료 베타 첫 공개 전에는 수동 정산표로 시작한다.
- 첫 4주 거래가 발생하면 `settlement_batches/items` 추가 여부를 결정한다.

### 5.12 정책 페이지와 법률/세무 검토

v1 공개 전 고객이 확인할 수 있어야 하는 문서:

- 서비스 이용약관
- 개인정보 처리방침
- 환불 정책
- CodeSwap Standard License v1
- 판매자 이용 조건
- 고객지원/보안 신고 안내

설계 원칙:

- 기획 문서와 운영 문서는 repository에 둔다.
- 고객 공개 정책은 앱 route 또는 외부 문서 URL로 제공한다.
- 법률 검토 전 문구는 "초안" 상태로 관리한다.

후보 route:

- `/terms`
- `/privacy`
- `/refund-policy`
- `/license`
- `/seller-terms`
- `/support`

### 5.13 KPI와 분석

출시 후 4주 KPI:

- 판매자 신청 수
- 판매자 승인율
- 상품 제출 후 승인까지 걸린 시간
- 상품 상세에서 결제 전환율
- 구매 후 다운로드율
- 첫 4주 구매 20건 이상
- 환불 요청률 10% 이하
- 판매자 문의 2영업일 내 응답률 80% 이상
- 리뷰 작성률
- 실행 성공 리뷰 비율

v1 최소 설계:

- 운영자는 DB query 또는 수동 스프레드시트로 KPI를 산출한다.
- 별도 analytics SDK 도입은 출시 후 결정한다.
- 이벤트 테이블을 추가한다면 개인정보를 최소화한다.

이벤트 후보:

- `listing_viewed`
- `checkout_started`
- `payment_delivered`
- `asset_downloaded`
- `seller_inquiry_created`
- `refund_requested`
- `review_submitted`

## 6. 권한 설계 요약

| 리소스 | 공개 | 구매자 | 판매자 | 운영자 |
|---|---|---|---|---|
| `ACTIVE` listing | 읽기 가능 | 읽기 가능 | 본인 상품 관리 | 전체 관리 |
| `DRAFT` listing | 불가 | 불가 | 본인만 | 전체 |
| `PURCHASED_ONLY` asset | 불가 | 구매한 상품만 | 본인 상품만 | 전체 |
| refund evidence | 불가 | 본인 제출 | 원칙상 직접 노출 안 함 | 전체 |
| seller inquiry | 생성 가능 | 본인 문의 생성 | 본인 상품 문의 | 전체 |
| notification outbox | 불가 | 불가 | 불가 | 전체 |
| seller application | 신청 가능 | 본인 신청 | 본인 신청 | 전체 |
| settlement data | 불가 | 불가 | 본인 정산 안내 | 전체 |

## 7. 구현 에픽

### 7.1 Epic A: production foundation

목표:

- 유료 베타 공개 전 환경, 권한, 결제, 알림, Storage를 production 기준으로 고정한다.

작업:

- production env 필수값 점검 로직 또는 체크리스트 확정
- 개발용 fallback이 production에서 켜지지 않는지 점검
- Supabase Auth redirect 확인
- RLS production smoke 확인
- TossPayments 실결제 확인
- Resend 실발송 확인

검증:

- `npm run check:release`
- `npm run check:supabase`
- 실결제 수동 smoke

### 7.2 Epic B: seller application design

목표:

- 판매자 신청과 승인 점수표를 운영 가능하게 만든다.

작업:

- v1 선택지 결정: 외부 폼으로 시작할지 내부 화면을 만들지 정한다.
- 내부 구현 시 `seller_applications` migration 작성
- 신청 화면과 운영자 검토 화면 설계
- 승인 결과 알림 설계

검증:

- 70점 이상 승인, 50~69점 보완, 50점 미만 보류 케이스 확인
- 승인 전 상품 제출/공개 제한 확인

### 7.3 Epic C: policy and trust surfaces

목표:

- 구매 전 신뢰 판단에 필요한 정책과 라이선스를 화면에 일관되게 노출한다.

작업:

- 상품 상세 권리/환불 문구 조정
- 결제 화면 권리/환불 요약 조정
- 고객 공개 정책 route 또는 링크 추가
- `STANDARD_LICENSE.md` 기반 공개 요약 작성

검증:

- 구매 전/후 공개 정보 분리 확인
- "무제한 환불"로 읽히는 문구가 없는지 확인

### 7.4 Epic D: refund and inquiry hardening

목표:

- 환불과 문의가 정산, 알림, 판매자 응답 기준과 연결되게 한다.

작업:

- 환불 사유와 예외 사유 UI 정리
- 환불 승인 시 정산 제외 기준 문서화
- 판매자 문의 유형 또는 응답 시간 추적 후보 설계
- 반복 미응답 운영 기준 반영

검증:

- 열린 환불 요청 주문이 정산 후보에서 제외되는지 확인
- 판매자 문의 상태/메모/알림 재시도 흐름 확인

### 7.5 Epic E: settlement support

목표:

- 자동 정산 없이도 월 2회 정산을 실수 없이 운영한다.

작업:

- 정산 후보 query 정의
- 수동 정산표 컬럼 정의
- 이미 정산된 주문 중복 포함 방지 방식 결정
- 개인/사업자 정산 세무 처리 방식은 외부 검토 항목으로 분리

검증:

- `D+7`, `DELIVERED`, 열린 환불 없음 조건을 만족하는 주문만 정산 후보가 된다.
- 환불 주문과 보류 주문이 정산표에서 제외된다.

### 7.6 Epic F: launch KPI and operations

목표:

- 출시 후 4주 KPI와 운영 루틴을 추적 가능하게 만든다.

작업:

- KPI 산출 query 또는 수동 집계표 정의
- 운영자 일일/주간 체크리스트 확인
- No-Go 조건 최종 점검
- 장애 공지와 문의 템플릿 준비

검증:

- 출시 후 24시간 점검표를 운영자가 실행할 수 있다.
- 4주 KPI를 최소 수동으로 산출할 수 있다.

## 8. 마일스톤

### M1: 설계 확정

산출물:

- 이 문서 리뷰 완료
- `seller_applications` 내부 구현 여부 결정
- 수동 정산표 컬럼 확정
- 정책 route 또는 외부 문서 링크 방식 결정

완료 기준:

- 추가 구현 이슈를 Epic A~F로 나눌 수 있다.

### M2: v1 hardening

산출물:

- production env 점검
- 결제/자료 접근/환불/문의 hardening
- 정책 문구 화면 반영
- 운영자 Runbook 기반 smoke 보강

완료 기준:

- `SERVICE_RELEASE_CHECKLIST.md`의 Go/No-Go 기준을 대부분 만족한다.

### M3: private beta rehearsal

산출물:

- 승인 판매자 1~2명으로 상품 등록부터 구매, 환불, 정산표까지 리허설
- 운영자 일일 루틴 1회 실행
- 첫 24시간 점검표 dry-run

완료 기준:

- 치명적인 권한/결제/자료 접근 문제가 없다.

### M4: paid beta launch

산출물:

- 판매자 3명 이상
- ACTIVE 상품 10개 이상
- 유료 상품 5개 이상
- 고객 공개 정책 문서 준비

완료 기준:

- No-Go 조건이 없다.

## 9. 확정된 설계 결정

v1 유료 베타 첫 공개 기준 설계 결정은 아래와 같다.

| 항목 | 결정 |
|---|---|
| 판매자 신청 | 외부 폼으로 시작하고, 운영자 승인 점수표는 수동으로 관리한다. |
| 정산 중복 방지 | 수동 정산표로 시작하고, 첫 4주 이후 `settlement_batches/items` 필요성을 판단한다. |
| 고객 공개 정책 | 앱 route로 최소 정적 페이지를 만든다. |
| 환불 증빙 삭제 | v1에서는 수동 운영 항목으로 두고, 자동 삭제는 거래량 이후 결정한다. |
| KPI 수집 | DB query와 수동 집계표로 시작하고, event table은 첫 4주 이후 결정한다. |

## 10. 다음 문서

구현 순서와 작업 단위는 [V1_IMPLEMENTATION_PLAN.md](./V1_IMPLEMENTATION_PLAN.md)를 따른다.
