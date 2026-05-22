# CodeSwap v1 구현 계획

작성일: 2026-05-22

## 1. 문서 목적

이 문서는 CodeSwap v1 유료 베타 설계를 실제 구현 작업으로 나누기 위한 계획이다.

기준 문서:

- [V1_DESIGN_PLAN.md](./V1_DESIGN_PLAN.md)
- [OFFICIAL_SERVICE_PLAN.md](./OFFICIAL_SERVICE_PLAN.md)
- [SERVICE_RELEASE_CHECKLIST.md](./SERVICE_RELEASE_CHECKLIST.md)
- [OPERATIONS_RUNBOOK.md](./OPERATIONS_RUNBOOK.md)

## 2. 구현 원칙

- 기존 MVP 흐름을 최대한 유지하고, v1 공개에 필요한 보강만 한다.
- 법률/세무 확정이 필요한 영역은 hard-code하지 않고 문구와 운영표로 분리한다.
- production에서 mock/fallback이 고객 데이터에 섞이지 않게 한다.
- 결제, 구매 자료 접근, 환불, 권한 분리는 구현 우선순위를 높게 둔다.
- 새 DB 테이블은 v1 첫 공개에 꼭 필요한 경우에만 추가한다.
- 문서 변경이 필요한 동작 변경은 같은 PR에서 문서도 갱신한다.

## 3. 확정 설계 결정

| 항목 | 결정 |
|---|---|
| 판매자 신청 | 외부 폼으로 시작, 운영자 승인 점수표는 수동 관리 |
| 정산 | 수동 정산표로 시작, 첫 4주 이후 DB 정산 테이블 검토 |
| 정책 공개 | 앱 route로 최소 정적 페이지 제공 |
| 환불 증빙 삭제 | v1에서는 수동 운영, 자동 삭제는 거래량 이후 검토 |
| KPI | DB query와 수동 집계표로 시작, event table은 첫 4주 이후 검토 |

## 4. 구현 마일스톤

| 마일스톤 | 목표 | 완료 기준 |
|---|---|---|
| M1 | 정책/운영 표면 정리 | 정책 route, 상품/결제 문구, production guard 계획 완료 |
| M2 | v1 hardening | 결제, 자료 접근, 환불, 문의, 알림, 권한 smoke 통과 |
| M3 | private beta rehearsal | 판매자 1~2명 기준 등록→구매→환불→정산표 dry-run |
| M4 | paid beta launch | 판매자 3명, ACTIVE 10개, 유료 상품 5개, No-Go 없음 |

## 5. 작업 에픽

### 5.1 Epic A: production foundation

목표:

- production 환경에서 결제, 인증, Supabase, 알림, secret hygiene이 안전하게 동작하게 한다.

작업:

1. production 필수 env 체크리스트를 [SERVICE_RELEASE_CHECKLIST.md](./SERVICE_RELEASE_CHECKLIST.md)에 맞춰 점검한다.
2. production에서 `TOSS_SECRET_KEY` 누락 시 mock 승인으로 흐르지 않게 guard 방식을 정한다.
3. production에서 `CODESWAP_DEV_BUYER_ID`, `CODESWAP_DEV_SELLER_ID`, `CODESWAP_DEV_ADMIN_ID` fallback 사용 여부를 점검한다.
4. Resend 설정 누락 시 유료 베타 Go/No-Go에서 막는다.
5. Supabase Auth redirect, Storage bucket, RLS 정책을 production 기준으로 점검한다.

주요 파일 후보:

- `app/api/payments/confirm/route.ts`
- `lib/auth/request.ts`
- `lib/notifications.ts`
- `lib/supabase/admin.ts`
- `supabase/README.md`
- `docs/SERVICE_RELEASE_CHECKLIST.md`

검증:

- `npm run check:release`
- `npm run check:supabase`
- 실결제 수동 smoke
- Resend 실발송 또는 outbox fallback 확인

### 5.2 Epic B: policy pages and trust copy

목표:

- 구매 전/결제 전 고객이 라이선스, 환불, 약관, 개인정보, 고객지원 기준을 확인할 수 있게 한다.

작업:

1. 최소 정적 정책 route를 추가한다.
2. 상품 상세의 구매 권리 요약을 `STANDARD_LICENSE.md`와 맞춘다.
3. 상품 상세과 결제 화면의 환불 요약을 "24시간 기본, 중대 사유는 이후에도 검토 가능"으로 정리한다.
4. footer 또는 주요 화면에서 정책 route로 이동할 수 있게 한다.
5. 법률 검토 전 문구는 초안 성격을 내부 문서에 유지하고, 고객 공개 문구는 확정 가능한 표현만 사용한다.

route 후보:

- `/terms`
- `/privacy`
- `/refund-policy`
- `/license`
- `/seller-terms`
- `/support`

주요 파일 후보:

- `app/listings/[id]/page.tsx`
- `app/checkout/[id]/page.tsx`
- `app/layout.tsx`
- `app/terms/page.tsx`
- `app/privacy/page.tsx`
- `app/refund-policy/page.tsx`
- `app/license/page.tsx`
- `app/seller-terms/page.tsx`
- `app/support/page.tsx`

검증:

- 정책 route가 200을 반환한다.
- 상품 상세와 결제 화면에 재판매 금지, 외주 사용 가능, 환불 검토 기준이 일관되게 보인다.
- "무제한 환불"로 읽히는 표현이 없다.

### 5.3 Epic C: seller application operations

목표:

- v1 첫 공개는 외부 신청 폼으로 시작하되, 제품 안에서 판매자 신청 안내와 운영자 수동 승인 흐름을 지원한다.

작업:

1. `/seller/apply` 안내 페이지를 만든다.
2. 외부 신청 폼 링크 또는 `CODESWAP_SELLER_APPLICATION_URL` 환경값을 사용한다.
3. 판매자 신청 폼 필수 항목과 승인 점수표를 화면/문서에서 연결한다.
4. 운영자는 외부 폼 결과를 [SELLER_ONBOARDING_PLAN.md](./SELLER_ONBOARDING_PLAN.md)의 점수표로 수동 평가한다.
5. 내부 DB 기반 `seller_applications`는 첫 4주 이후 검토 대상으로 둔다.

주요 파일 후보:

- `app/seller/page.tsx`
- `app/sell/page.tsx`
- `app/seller/apply/page.tsx`
- `docs/SELLER_ONBOARDING_PLAN.md`

검증:

- 비승인 판매자가 상품 등록을 시작할 때 신청 안내를 볼 수 있다.
- 승인된 판매자는 기존 상품 등록 흐름을 사용할 수 있다.
- 외부 신청 폼 링크가 설정되지 않았을 때 지원 이메일 또는 안내 문구가 보인다.

주의:

- 현재 데이터 모델에는 판매자 승인 상태가 없다. v1 첫 공개에서는 운영자가 승인된 판매자만 수동으로 안내하는 운영 방식으로 시작한다.
- 제품 차원의 강제 차단이 필요해지면 `seller_applications` 또는 `seller_profiles` 모델을 추가한다.

### 5.4 Epic D: checkout, library, and asset hardening

목표:

- 결제 완료 후 구매 자료 접근이 안정적으로 열리고, 권한 없는 접근은 막힌다.

작업:

1. 결제 승인 금액 검증과 멱등 처리를 재확인한다.
2. 결제 성공 후 `library_items` 생성 실패 시 운영자가 식별할 수 있는 로그/상태를 확인한다.
3. signed URL 권한 체크를 구매자/판매자/운영자 기준으로 재검증한다.
4. `.env.example`과 문서 미리보기에서 secret 값이 노출되지 않도록 운영 검토 기준을 문서와 화면에 맞춘다.
5. 구매 자료 접근 오류 Runbook을 smoke 또는 수동 검증에 반영한다.

주요 파일 후보:

- `app/api/orders/route.ts`
- `app/api/payments/confirm/route.ts`
- `app/api/assets/[id]/signed-url/route.ts`
- `app/api/assets/[id]/content/route.ts`
- `app/library/[id]/page.tsx`
- `lib/asset-access.ts`
- `lib/library-queries.ts`
- `scripts/smoke-api-cases.mjs`

검증:

- 결제 금액 불일치가 배송으로 이어지지 않는다.
- 중복 confirm이 중복 library row를 만들지 않는다.
- 비구매자가 `PURCHASED_ONLY` asset에 접근할 수 없다.
- 구매자, 판매자, 운영자 권한 경로가 smoke로 확인된다.

현재 구현 상태:

- 기본 smoke는 mock signed URL과 asset content fallback을 확인한다.
- Supabase smoke는 private asset 비로그인 거부, 구매자 접근, 판매자 본인 상품 접근, 운영자 접근을 확인한다.

### 5.5 Epic E: refund and inquiry hardening

목표:

- 환불과 판매자 문의가 v1 운영 기준, 알림, 정산 제외 기준과 연결되게 한다.

작업:

1. 환불 화면에서 기본 24시간 검토와 중대 예외 사유 안내를 분리한다.
2. 환불 승인/반려 결과가 주문 상태와 알림에 반영되는지 재검증한다.
3. 열린 환불 요청 주문을 정산 후보에서 제외하는 query 기준을 문서화한다.
4. 판매자 문의 화면에서 2영업일 응답 권장 문구를 제공한다.
5. 문의 유형과 `first_responded_at`은 v1 이후 데이터 보강 후보로 남긴다.

주요 파일 후보:

- `app/library/[id]/refund/page.tsx`
- `app/library/[id]/refund/RefundRequestForm.tsx`
- `app/api/refunds/route.ts`
- `app/api/admin/refunds/[id]/resolve/route.ts`
- `app/seller/inquiries/page.tsx`
- `components/SellerInquiryForm.tsx`
- `lib/seller-contact.ts`
- `lib/admin-refund-queries.ts`

검증:

- 본인 주문이 아닌 환불 요청은 거부된다.
- 열린 환불 요청이 중복 생성되지 않는다.
- 승인/반려 재호출이 멱등 처리된다.
- 판매자 문의 접수와 알림 outbox 동기화가 유지된다.

현재 구현 상태:

- 환불 요청 화면은 기본 24시간 검토와 24시간 이후 중대 예외 사유를 분리해 안내한다.
- 운영자 환불 검토 화면은 요청별 상태 변경 이력, 1차 확인/결정 SLA, SLA 초과 건수, 검토 중 메모 저장을 제공한다.
- 판매자 문의 내역은 미처리 문의의 2영업일 응답 권장 기준, 상태 변경 이력, SLA 초과 건수를 표시한다.

### 5.6 Epic F: settlement support

목표:

- 자동 정산 없이도 월 2회 `D+7` 기준 정산표를 만들 수 있게 한다.

작업:

1. 수동 정산표 컬럼을 확정한다.
2. 정산 후보 query를 정의한다.
3. 정산 제외 조건을 문서화한다.
4. 첫 4주 동안은 스프레드시트로 중복 포함을 막는다.
5. 첫 4주 이후 `settlement_batches/items` 모델 필요성을 판단한다.

수동 정산표 컬럼:

| 컬럼 | 설명 |
|---|---|
| settlement_period | 정산 기간 |
| settlement_date | 지급 예정일 |
| seller_id | 판매자 ID |
| seller_email | 판매자 email |
| order_id | 주문 ID |
| listing_id | 상품 ID |
| listing_title | 상품명 |
| paid_at | 결제 시각 |
| delivered_at | 자료 접근 부여 시각 |
| gross_amount_krw | 결제 금액 |
| platform_fee_krw | 플랫폼 수수료, 초기 3개월 0 |
| pg_fee_paid_by_platform_krw | 플랫폼 부담 PG 수수료 |
| payout_amount_krw | 지급 예정액 |
| refund_status | 환불 상태 |
| hold_reason | 보류 사유 |
| payout_status | `PENDING`, `PAID`, `HELD`, `ADJUSTED` |

정산 후보 조건:

- `orders.payment_status = DELIVERED`
- `delivered_at + 7 days <= settlement_cutoff`
- 열린 `refund_requests`가 없다.
- 이전 정산표에 포함되지 않았다.

검증:

- `REFUND_REQUESTED`, `REFUNDED`, `CANCELLED` 주문은 정산 후보에서 제외된다.
- `D+7` 이전 주문은 제외된다.
- 같은 주문이 두 번 정산표에 들어가지 않는다.

현재 구현 상태:

- `/admin/settlements`는 관리자 전용 수동 정산 후보 화면으로, 정산 가능/보류 주문, 지급 예정액, 다음 정산일, 보류 사유를 보여준다.
- `lib/admin-settlement-queries.ts`는 `orders`, `refund_requests`, 판매자 프로필을 조회해 정산 후보를 계산한다.
- `lib/operations-sla.ts`는 `DELIVERED`, D+7, 열린 환불 없음 기준과 월 2회 10일/25일 정산일 계산을 제공한다.
- 첫 4주 동안 이전 정산표 중복 포함 방지는 DB가 아니라 운영 스프레드시트에서 관리한다.

### 5.7 Epic G: KPI and launch operations

목표:

- 출시 후 24시간 점검과 4주 KPI를 수동으로라도 산출할 수 있게 한다.

작업:

1. KPI 수동 집계표를 만든다.
2. DB query 후보를 문서화한다.
3. 출시 후 24시간 점검 항목을 운영자가 체크할 수 있게 한다.
4. 첫 4주 후 analytics event table 도입 여부를 판단한다.

KPI:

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

검증:

- 운영자가 최소한 수동 집계표로 KPI를 채울 수 있다.
- 첫 24시간 점검에서 결제, library, signed URL, 알림을 확인할 수 있다.

현재 구현 상태:

- `/admin/launch`는 첫 24시간 운영 점검표와 4주 KPI 수동 집계표를 제공한다.
- `lib/admin-launch-queries.ts`는 ACTIVE 상품 수, 주문 수, 열린 환불, 리뷰, 알림 재시도 같은 현재 산출 가능 지표를 모아 스냅샷을 만든다.
- 판매자 신청 수, 승인율, 문의 2영업일 응답률처럼 외부 신청 폼 또는 `first_responded_at` 도입이 필요한 지표는 수동 집계 항목으로 표시한다.

## 6. 구현 순서

1. Epic B: 정책 페이지와 구매 전/결제 전 문구 정리
2. Epic A: production foundation 점검과 guard 설계
3. Epic D: checkout, library, asset 접근 hardening
4. Epic E: 환불과 문의 hardening
5. Epic C: 판매자 신청 안내와 외부 폼 연결
6. Epic F: 수동 정산표와 정산 후보 query 정의
7. Epic G: KPI 수동 집계표와 출시 후 운영 점검

이 순서는 고객에게 직접 보이는 신뢰 문구와 결제/자료 접근 안정성을 먼저 닫기 위한 것이다.

## 7. PR 분리 제안

| PR | 범위 | 검증 |
|---|---|---|
| PR 1 | 정책 route, 라이선스/환불 문구, navigation/footer 링크 | typecheck, build, smoke |
| PR 2 | production env guard, Toss/Resend/Supabase release checks | check:release, manual env review |
| PR 3 | 결제/library/asset 접근 hardening과 smoke 보강 | check, check:supabase |
| PR 4 | 환불/문의 문구와 운영 기준 반영 | check, smoke |
| PR 5 | 판매자 신청 안내 페이지와 외부 폼 링크 | typecheck, build, smoke |
| PR 6 | 정산표/KPI 운영 문서와 query helper 후보 | unit 또는 script 검증 |

## 8. 구현 전 확인 질문

현재 추천 결정 기준으로는 추가 질문 없이 구현에 들어갈 수 있다.

다만 PR 1 전에 아래 값은 실제 텍스트가 필요하다.

- 서비스 사업자명
- 고객지원 이메일
- 보안 신고 이메일
- 판매자 신청 외부 폼 URL
- 정책 페이지에 표시할 최종 약관/개인정보 문구 또는 임시 안내 문구
