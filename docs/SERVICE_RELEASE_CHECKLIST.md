# CodeSwap v1 서비스 출시 체크리스트

작성일: 2026-05-22

## 1. 문서 목적

이 문서는 CodeSwap 유료 베타를 실제 사용자에게 공개하기 전 확인해야 하는 제품, 운영, 결제, 보안, 정책, 공급 준비 항목을 정리한다.

개발 PR 검증은 [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md)를 따르고, 이 문서는 서비스 오픈 준비를 다룬다.

## 2. 출시 방식

- 외부 명칭: 유료 베타
- 대상 시장: 한국 우선
- 결제 통화: KRW
- 판매자 진입: 신청 폼 제출 후 운영자 승인
- 상품 공개: 운영자 검토 후 `ACTIVE`
- 상품 유형: `Code Pack`, `MVP Pack`
- 판매 방식: `MULTI_LICENSE`

## 3. Go/No-Go 기준

아래 조건을 모두 만족해야 공개한다.

- `/admin/release`에서 차단 항목이 없고 수동 확인 항목의 운영 기록이 남아 있다.
- `npm run check:release`가 통과했다.
- Supabase production 환경에서 핵심 smoke를 통과했다.
- TossPayments 실결제 성공/실패/환불 경로를 확인했다.
- Resend 실발송 또는 outbox fallback을 확인했다.
- 운영자 계정과 권한을 확인했다.
- 약관, 개인정보 처리방침, 환불 정책, 라이선스 안내가 준비됐다.
- 승인된 판매자 3명 이상이 있다.
- `ACTIVE` 상품 10개 이상이 있다.
- 결제 가능한 유료 상품 5개 이상이 있다.
- 운영 Runbook과 판매자 온보딩 문서를 운영자가 확인했다.

## 4. 제품 준비

### 4.1 공개 화면

- 마켓 홈에서 `ACTIVE` 상품만 노출된다.
- 검색, 필터, 정렬, 페이지네이션이 동작한다.
- 상품 상세에서 가격, Launch Pack 점수, Demo/스크린샷, 환경 변수 목록, 권리/환불 요약이 보인다.
- 로그인하지 않은 구매자가 결제 전 로그인 흐름으로 이동할 수 있다.
- 빈 상태와 오류 상태가 사용자에게 다음 행동을 안내한다.

### 4.2 판매자 화면

- `/seller/apply`에서 판매자 신청 안내와 외부 신청 폼 또는 지원 이메일 fallback이 보인다.
- `CODESWAP_SELLER_APPLICATION_URL` 또는 판매자 신청 접수용 지원 이메일이 준비되어 있다.
- 판매자가 GitHub 로그인 후 상품 등록을 시작할 수 있다.
- `DRAFT` 저장이 동작한다.
- 파일 업로드가 private/public visibility에 맞게 저장된다.
- 제출 최소 요건이 서버에서 검증된다.
- `ACTIVE` 상품 직접 수정이 막히고 개정 초안 생성 흐름이 동작한다.
- 판매 내역과 문의 내역 화면이 동작한다.

### 4.3 구매자 화면

- 결제 진행 화면에서 상품명, 금액, 권리, 환불 요약이 보인다.
- 결제 성공 후 라이브러리 접근 권한이 열린다.
- 구매 자료 상세에서 ZIP, README, Setup Guide, `.env.example`에 접근할 수 있다.
- signed URL 다운로드가 동작한다.
- 판매자 문의와 환불 요청 진입 경로가 보인다.
- 리뷰 작성 또는 수정 흐름이 동작한다.

### 4.4 운영자 화면

- 상품 검토 큐를 확인할 수 있다.
- `ACTIVE`, `NEEDS_CHANGES`, `ARCHIVED` 처리가 동작한다.
- 환불 요청 목록과 증빙 다운로드가 동작한다.
- 환불 승인/반려 처리가 동작한다.
- 알림 outbox 상태 확인과 재시도가 동작한다.
- 리뷰 soft-hide가 동작한다.
- 정산 후보, 출시 점검, 릴리스 준비 상태 화면이 동작한다.

## 5. 결제 준비

- production 배포 환경에는 `CODESWAP_DEPLOY_ENV=production` 또는 `VERCEL_ENV=production`이 설정되어 있다.
- TossPayments production client key가 설정되어 있다.
- TossPayments secret key가 서버 환경에만 설정되어 있다.
- production에서는 TossPayments key 누락 시 목업 결제 완료 경로가 보이지 않고 승인 API도 mock 응답을 반환하지 않는다.
- 성공 URL과 실패 URL이 production domain으로 설정되어 있다.
- 결제 승인 후 주문 금액 검증이 동작한다.
- 중복 승인 요청이 멱등 처리된다.
- 결제 실패 시 주문 상태가 잘못 배송 처리되지 않는다.
- 환불 처리 절차와 관리자 접근 경로가 확인됐다.
- 결제수단별 PG 수수료와 VAT가 정산표에 반영될 수 있다.

## 6. Supabase 준비

- production에서는 Supabase service role 또는 public env 누락 시 보호 화면과 쓰기 API가 mock fallback으로 진행되지 않는다.
- production project가 준비되어 있다.
- DB migration이 적용되어 있다.
- seed 또는 초기 상품 데이터가 준비되어 있다.
- GitHub OAuth redirect URL이 production domain으로 설정되어 있다.
- `listing-private` bucket은 private이다.
- 공개 샘플 bucket 또는 public asset 정책이 의도대로 설정되어 있다.
- RLS 정책이 buyer/seller/admin 권한을 분리한다.
- service role key는 서버 환경에만 있다.
- signed URL 만료 시간이 과도하게 길지 않다.
- Storage 객체 cleanup 절차를 운영자가 알고 있다.

## 7. 이메일/알림 준비

- Resend API key가 설정되어 있다.
- 발신 도메인 인증이 완료되어 있다.
- `CODESWAP_EMAIL_FROM`이 production 발신 주소다.
- production에서는 Resend 설정 누락 시 mock 이메일이 만들어지지 않고 provider 설정 오류로 기록된다.
- 구매 자료 준비 알림이 동작한다.
- 판매자 문의 알림이 동작한다.
- 환불 요청/처리 알림이 동작한다.
- provider 실패 시 `notification_events` outbox에 남는다.
- 운영자가 실패 알림을 재시도할 수 있다.

## 8. 정책 문서 준비

고객 공개 전 준비:

- 서비스 이용약관
- 개인정보 처리방침
- 환불 정책
- CodeSwap Standard License v1
- 판매자 이용 조건 또는 판매자 약정
- 고객지원/문의 안내

내부 운영 문서:

- [OFFICIAL_SERVICE_PLAN.md](./OFFICIAL_SERVICE_PLAN.md)
- [OPERATIONS_RUNBOOK.md](./OPERATIONS_RUNBOOK.md)
- [SELLER_ONBOARDING_PLAN.md](./SELLER_ONBOARDING_PLAN.md)
- [STANDARD_LICENSE.md](./STANDARD_LICENSE.md)
- 판매자 정산표
- 환불 판단 기준표

법률/세무 검토 필요:

- 디지털 콘텐츠 청약철회/환불 문구
- 통신판매업 신고와 표시 의무
- 개인정보 보존/파기 기준
- 개인 판매자 정산과 원천징수
- 세금계산서/현금영수증/영수증 처리
- 판매자와 플랫폼의 책임 범위

## 9. 공급 준비

출시 전 목표:

- 승인된 초기 판매자 3명 이상
- `ACTIVE` 상품 10개 이상
- `Next.js + Supabase SaaS Starter` 4개 이상
- `TossPayments 결제/구독 Pack` 3개 이상
- `OpenAI API 업무 자동화 MVP` 3개 이상
- 결제 가능한 유료 상품 5개 이상
- 모든 공개 상품 Launch Pack 6/8 이상 또는 운영자 승인 사유 기록

상품별 확인:

- Demo URL 또는 스크린샷
- ZIP
- README
- Setup Guide
- `.env.example`
- 환경 변수 목록
- 외부 API 목록
- 예상 실행 시간
- 예상 월 유지비
- 가격
- 라이선스/환불 요약

## 10. 보안과 데이터 준비

- production env 값이 repository에 포함되어 있지 않다.
- `npm run secrets:verify`가 통과한다.
- `.env.example`에는 실제 secret 값이 없다.
- 구매 자료 텍스트 미리보기/API 응답에서 secret-looking 환경변수 값이 `[REDACTED]`로 치환된다.
- 운영자 화면 payload에서 민감 정보가 마스킹된다.
- 환불 증빙 파일은 구매자/판매자에게 공개되지 않는다.
- 구매 후 자료는 signed URL로만 접근된다.
- 관리자 권한 계정 수를 최소화한다.
- 보안 신고 접수 경로가 준비되어 있다.

## 11. 운영 준비

- 운영자가 상품 검토 절차를 숙지했다.
- 운영자가 환불 처리 절차를 숙지했다.
- 운영자가 결제 완료 후 자료 접근 오류 대응 절차를 숙지했다.
- 운영자가 알림 outbox 재시도 절차를 숙지했다.
- 판매자 미응답 처리 기준이 준비되어 있다.
- 구매자 문의 응답 템플릿이 준비되어 있다.
- 장애 공지 템플릿이 준비되어 있다.
- 정산일과 정산표 양식이 준비되어 있다.

## 12. 출시 후 24시간 점검

출시 후 첫 24시간 동안 아래를 확인한다.

- 첫 결제 성공 여부
- 결제 후 라이브러리 접근 여부
- signed URL 다운로드 성공 여부
- 이메일 알림 성공 여부
- outbox 실패 여부
- 신규 판매자 신청 여부
- 신규 문의 여부
- 에러 로그와 5xx 발생 여부

## 13. 출시 후 4주 KPI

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

## 14. No-Go 조건

아래 항목 중 하나라도 해당하면 공개를 미룬다.

- 실결제 승인 후 자료 접근 권한이 안정적으로 열리지 않는다.
- private asset이 공개 URL로 노출된다.
- 판매자/구매자 권한 분리가 깨진다.
- 운영자 없이도 미검토 상품이 `ACTIVE`가 된다.
- 환불 요청 증빙이 권한 없는 사용자에게 노출된다.
- production secret이 코드나 문서에 포함되어 있다.
- 고객 공개 정책 문서가 준비되지 않았다.
