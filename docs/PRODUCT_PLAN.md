# CodeSwap 기본 기획 문서

작성일: 2026-05-15

## 1. 서비스 개요

CodeSwap은 개발자가 만든 사이드 프로젝트, 보일러플레이트, MVP, 제품 기획 명세서를 사고팔 수 있는 개발자 중심 마켓플레이스다.

핵심 방향은 단순한 소스코드 거래가 아니라, 구매자가 빠르게 실행하고 배포할 수 있는 "실행 가능한 작은 사업"을 거래하는 것이다.

## 2. 한 줄 정의

방치된 코드와 아이디어를 바로 실행 가능한 Launch Pack으로 사고파는 개발자 마켓.

## 3. 핵심 가치 제안

- 판매자: 잠자고 있는 사이드 프로젝트와 코드 자산을 수익화할 수 있다.
- 구매자: 처음부터 개발하지 않고 검증된 코드와 실행 가이드로 빠르게 MVP를 만들 수 있다.
- 플랫폼: 데모, 문서, 실행 가능성 체크를 통해 코드 거래의 불신을 줄인다.

## 4. 초기 타겟

초기 타겟은 "개발자가 개발자에게 파는 마켓"이다.

### 주요 판매자

- 사이드 프로젝트를 만들었지만 운영하지 않는 개발자
- 반복해서 쓰는 보일러플레이트나 모듈을 보유한 개발자
- 회사나 개인 프로젝트에서 얻은 범용 구현 경험을 템플릿화할 수 있는 개발자
- MVP 수준의 기능을 빠르게 만들어 판매하고 싶은 1인 개발자

### 주요 구매자

- 결제, 인증, 관리자 페이지 등 반복 기능을 빠르게 붙이고 싶은 개발자
- 새 서비스를 만들기 전에 검증된 시작점을 사고 싶은 1인 개발자
- 해커톤, 외주, 부업 프로젝트를 빠르게 시작하려는 개발자
- 비개발자 창업자에게 확장되기 전의 기술 이해도가 있는 초기 구매자

## 5. 해결하려는 문제

### 판매자 문제

- 완성도는 낮아도 쓸 만한 프로젝트가 하드디스크나 GitHub에 방치된다.
- 코드나 보일러플레이트를 팔고 싶어도 어디에 어떻게 올려야 할지 애매하다.
- 구매자가 신뢰할 수 있도록 설명, 데모, 문서를 구성하는 일이 번거롭다.

### 구매자 문제

- 처음부터 결제, 인증, 배포, 관리자 페이지를 만들기에는 시간이 오래 걸린다.
- 코드 판매 상품은 실제로 실행되는지, 유지 가능한지 알기 어렵다.
- 구매 후 환경 설정, API 키 교체, 배포 과정에서 막힐 가능성이 크다.

## 6. 핵심 컨셉: Launch Pack

CodeSwap의 첫 차별화 기능은 Launch Pack이다.

Launch Pack은 구매자가 상품을 산 뒤 바로 실행을 시도할 수 있도록 필요한 자료를 표준화한 패키지다. 모든 코드 상품은 Launch Pack 기준을 만족해야 등록 품질이 높아진다.

### Launch Pack 필수 구성

- Live Demo URL
- 스크린샷
- README
- `.env.example`
- 로컬 실행 명령어
- 배포 가이드
- 기술 스택
- 외부 API 목록
- 필요한 환경 변수 목록
- 예상 유지 비용
- 구매 후 해야 할 일 체크리스트

### Launch Pack의 목적

- 구매 전에는 "실제로 동작하는지"를 빠르게 판단하게 한다.
- 구매 후에는 "내 환경에서 실행할 수 있는지"에 대한 불안을 줄인다.
- 판매자에게는 상품 등록의 기준을 제공한다.
- 플랫폼에는 향후 자동 검증 시스템의 기반 데이터를 제공한다.

## 7. 상품 유형

전체 상품 유형은 아래 4가지로 정의하되, MVP에서는 Code Pack과 MVP Pack만 우선 지원한다.

Side Project와 Product Spec은 거래 리스크와 품질 관리 난이도가 더 높으므로 v0.2 이후 단계적으로 연다.

### 7.1 Code Pack

재사용 가능한 코드 패키지 또는 보일러플레이트.

예시:

- TossPayments 결제 페이지 스타터
- Auth.js 기반 로그인 템플릿
- Next.js + Supabase 관리자 페이지
- 크롬 확장 프로그램 보일러플레이트

MVP 지원 여부: 지원

### 7.2 MVP Pack

기획서, 화면, 코드가 일부 또는 전체 포함된 실행 가능한 MVP 패키지.

예시:

- OpenAI API 기반 문서 요약 SaaS
- 예약/문의 폼 + 관리자 페이지
- 유료 콘텐츠 블로그 스타터

MVP 지원 여부: 지원

### 7.3 Side Project

이미 배포되었거나 사용자가 있는 사이드 프로젝트.

예시:

- 월 소액 매출이 있는 크롬 확장 프로그램
- 운영은 중단했지만 코드와 도메인이 있는 웹 서비스
- 특정 커뮤니티에서 사용된 내부 도구

MVP 지원 여부: 보류

보류 이유:

- 계정 양도, 도메인 이전, 수익 인증 등 거래 변수가 많다.
- 환불과 분쟁 처리 기준이 복잡하다.
- 초기 신뢰 장치를 더 만든 뒤 여는 편이 안전하다.

### 7.4 Product Spec

아이디어 자체가 아니라 바로 개발에 착수할 수 있는 제품 기획 명세서.

포함 가능 항목:

- 문제 정의
- 타겟 사용자
- 핵심 기능
- 유저 플로우
- 화면 구성
- DB 구조 초안
- 필요한 외부 API
- MVP 개발 범위
- 예상 개발 기간
- 수익 모델 가설

MVP 지원 여부: 보류

보류 이유:

- 아이디어와 기획 문서는 품질 편차가 크다.
- 초기에는 실행 가능한 코드 중심의 신뢰를 먼저 만들어야 한다.
- 향후 MVP Pack의 부속 문서로 먼저 검증한 뒤 독립 상품으로 확장한다.

## 8. 아이디어 거래 방향

아이디어는 복제가 쉽고 가치 산정이 어렵기 때문에, 단순 아이디어 장터로 시작하지 않는다.

초기에는 "아이디어"가 아니라 "Build Spec" 또는 "Product Spec" 단위로 거래한다. 즉, 구매자가 바로 개발에 착수할 수 있을 만큼 구체화된 기획 문서를 상품화한다.

단, MVP에서는 Product Spec을 독립 상품으로 열지 않는다. 먼저 MVP Pack 안에 포함된 기획 문서로 다루고, 거래 데이터와 품질 기준이 쌓이면 독립 상품으로 확장한다.

### 아이디어 상품 등급

- Idea Note: 문제, 타겟, 해결 방식, 수익 모델 중심의 가벼운 아이디어
- Product Spec: 유저 플로우, 화면, DB, API, MVP 범위가 포함된 기획 명세서
- MVP Pack: 기획서와 실제 코드 또는 프로토타입이 함께 포함된 패키지

MVP에서는 Product Spec을 MVP Pack 안에 포함된 기획 문서로 먼저 다룬다. Idea Note는 독립 상품으로 열지 않고, 향후 무료 콘텐츠나 저가 상품 후보로 검토한다.

## 9. MVP 범위

첫 번째 버전의 목표는 완전한 자동 M&A가 아니라, 구매자가 상품의 실행 가능성을 빠르게 판단하고 구매 후 자료를 받을 수 있는 마켓을 만드는 것이다.

### 포함 기능

- 회원가입 및 로그인
- 상품 목록
- 상품 상세 페이지
- 상품 등록
- 상품 유형 선택: Code Pack, MVP Pack
- Launch Pack 체크리스트 입력
- Live Demo URL 또는 스크린샷 등록
- 필요한 환경 변수 목록 입력
- GitHub 링크 또는 ZIP 파일 등록
- 가격 입력
- TossPayments 기반 결제
- 구매 후 자료 접근
- 판매자 기본 프로필
- 구매자 라이브러리
- 기술 스택 태그 필터
- 상품 상세의 Environment Variable Preview

### 제외 기능

- 자동 코드 분석
- 자동 프리뷰 배포
- 클라우드 계정 간 리소스 자동 이전
- 완전한 에스크로
- 판매자 자동 정산
- 72시간 구매 확정 후 자동 정산
- Private GitHub 레포지토리 초대 자동화
- 블록체인 기반 공증
- 복잡한 리뷰 분쟁 처리
- 수익 자동 인증
- Side Project 거래
- Product Spec 독립 거래

위 기능은 v1 이후 확장 후보로 둔다.

## 10. 핵심 사용자 흐름

### 판매자 흐름

1. 회원가입한다.
2. 상품 유형을 선택한다.
3. 상품명, 설명, 가격, 기술 스택을 입력한다.
4. GitHub 링크 또는 ZIP 파일을 등록한다.
5. Live Demo URL 또는 스크린샷을 등록한다.
6. 필요한 환경 변수 목록을 입력한다.
7. Launch Pack 체크리스트를 채운다.
8. 플랫폼이 부족한 항목을 알려준다.
9. 상품을 등록한다.

### 구매자 흐름

1. 마켓에서 상품을 탐색한다.
2. 태그, 가격, 기술 스택, 실행 예상 시간을 확인한다.
3. 상세 페이지에서 데모 또는 스크린샷을 확인한다.
4. 필요한 API 키, 환경 변수, 유지 비용을 확인한다.
5. TossPayments로 결제한다.
6. 코드와 문서에 접근한다.
7. 로컬 실행 또는 배포 가이드에 따라 실행한다.
8. 실행 성공 여부를 확인하고 리뷰를 남긴다.

## 11. MVP Clean-Transfer 프로세스

Clean-Transfer는 단순 다운로드가 아니라, 구매자가 상품을 실제로 실행할 수 있도록 돕는 거래 흐름이다.

다만 MVP에서는 에스크로, 72시간 구매 확정, 자동 정산, Private GitHub 초대 자동화까지 구현하지 않는다. MVP의 Clean-Transfer는 Launch Pack 기반의 수동 검증형 흐름으로 시작한다.

### 11.1 판매자 등록

1. 판매자는 Code Pack 또는 MVP Pack을 선택한다.
2. GitHub 링크 또는 ZIP 파일을 등록한다.
3. Live Demo URL 또는 스크린샷을 등록한다.
4. README, `.env.example`, 실행 명령어, 배포 가이드를 체크한다.
5. 필요한 환경 변수와 외부 API 목록을 입력한다.
6. 플랫폼은 Launch Pack 완성도를 계산한다.

### 11.2 구매 전 판단

1. 구매자는 상품 카드에서 기술 스택, 가격, 실행 예상 시간, Launch Pack 점수를 본다.
2. 상세 페이지에서 Live Demo 또는 스크린샷을 확인한다.
3. Environment Variable Preview로 준비해야 할 API 키와 환경 변수를 확인한다.
4. 예상 유지 비용과 배포 가이드를 확인한다.

### 11.3 결제 및 자료 접근

1. 구매자는 TossPayments로 결제한다.
2. 결제가 완료되면 구매자 라이브러리에서 자료 접근 권한이 열린다.
3. 구매자는 ZIP 파일, 문서, `.env.example`, 배포 가이드를 확인한다.
4. 실행 문제가 있으면 환불 요청 또는 판매자 문의를 남긴다.

### 11.4 후속 버전 확장

- GitHub 자동 스캔
- 자동 빌드 검증
- Private GitHub 초대 자동화
- 72시간 구매 확정
- 에스크로
- 판매자 자동 정산
- NCP 배포 자동화

## 12. MVP 데이터 모델 초안

MVP 데이터 모델은 거래를 작게 시작할 수 있도록 Listing, Launch Pack, 결제, 구매 자료 접근을 중심으로 설계한다.

### 12.1 User

회원과 판매자 정보를 담는다.

주요 필드:

- `id`
- `email`
- `name`
- `github_username`
- `avatar_url`
- `role`: `USER`, `ADMIN`
- `created_at`
- `updated_at`

### 12.2 Listing

판매자가 등록한 매물이다. 참조안의 Project 개념은 CodeSwap에서는 Listing으로 부른다.

주요 필드:

- `id`
- `seller_id`
- `type`: `CODE_PACK`, `MVP_PACK`
- `title`
- `short_description`
- `description`: Markdown 지원
- `price`
- `tech_stack`: JSON
- `repository_url`: 선택 입력
- `demo_url`: 선택 입력
- `screenshot_urls`: JSON
- `required_env_vars`: JSON
- `external_apis`: JSON
- `included_items`: JSON
- `estimated_setup_minutes`
- `estimated_monthly_cost`
- `launch_pack_score`
- `sale_mode`: `MULTI_LICENSE`, `EXCLUSIVE_TRANSFER`
- `status`: `DRAFT`, `PENDING`, `NEEDS_CHANGES`, `ACTIVE`, `PAUSED`, `ARCHIVED`
- `created_at`
- `updated_at`

MVP에서는 `MULTI_LICENSE`를 기본 판매 방식으로 둔다. `EXCLUSIVE_TRANSFER`와 `SOLD` 상태는 Side Project 또는 독점 양도 상품을 열 때 확장한다.

### 12.3 ListingAsset

구매 후 제공되는 파일과 문서 자료를 관리한다.

주요 필드:

- `id`
- `listing_id`
- `asset_type`: `SOURCE_ZIP`, `README`, `SETUP_GUIDE`, `ENV_EXAMPLE`, `SCREENSHOT`, `OTHER`
- `storage_key`
- `file_name`
- `visibility`: `PUBLIC_SAMPLE`, `PURCHASED_ONLY`
- `created_at`

### 12.4 LaunchPackCheck

Launch Pack 완성도 계산에 쓰는 체크리스트다.

주요 필드:

- `id`
- `listing_id`
- `has_readme`
- `has_env_example`
- `has_run_command`
- `has_setup_guide`
- `has_demo`
- `has_screenshot`
- `has_api_list`
- `has_estimated_cost`
- `admin_checked`
- `last_checked_at`

MVP에서는 판매자 입력과 운영자 수동 확인을 기준으로 한다. 자동 빌드 결과인 `build_status`는 v0.3 이후 Verification 모델로 확장한다.

### 12.5 Order

구매와 결제 상태를 관리한다. 참조안의 Transaction 개념은 MVP에서는 에스크로 없는 Order로 단순화한다.

주요 필드:

- `id`
- `listing_id`
- `buyer_id`
- `seller_id`
- `amount`
- `payment_provider`: `TOSS_PAYMENTS`
- `payment_key`
- `order_id`
- `payment_status`: `PENDING`, `PAID`, `DELIVERED`, `REFUND_REQUESTED`, `REFUNDED`, `CANCELLED`
- `paid_at`
- `delivered_at`
- `refund_requested_at`
- `refunded_at`
- `created_at`

`HOLD`, `RELEASED`, `transfer_confirmed_at`은 에스크로 도입 시 추가한다.

### 12.6 PurchaseLibrary

구매자가 구매한 상품 자료에 접근하는 라이브러리다.

주요 필드:

- `id`
- `order_id`
- `buyer_id`
- `listing_id`
- `access_granted_at`
- `last_accessed_at`

## 13. 상품 상세 페이지 정보 구조

상품 상세 페이지는 구매자가 30초 안에 구매 가능성을 판단할 수 있어야 한다.

### 상단 정보

- 상품명
- 가격
- 상품 유형
- 기술 스택
- 데모 또는 스크린샷 있음 여부
- 실행 예상 시간
- 난이도
- 판매자 정보

### 핵심 정보

- 무엇을 만들 수 있는지
- 포함된 기능
- 포함되지 않은 기능
- 필요한 외부 API 키
- 필요한 환경 변수
- 예상 월 유지 비용
- 로컬 실행 방법 요약
- 배포 방법 요약

### 구매 전 공개 정보

- Live Demo URL 또는 스크린샷
- 기술 스택
- 주요 기능
- Environment Variable Preview
- 코드 구조 일부
- 문서 샘플
- 실행 조건

### 구매 후 공개 정보

- 전체 소스코드
- 전체 문서
- `.env.example`
- 배포 가이드
- 추가 설정 가이드
- 판매자 문의 채널

## 14. "나도 해볼까?"를 만드는 UI/UX 포인트

초기 화면과 상세 페이지는 사용자가 실행 가능성을 즉시 이해하도록 설계한다.

### Environment Variable Preview

구매 전에도 준비해야 하는 환경 변수를 보여준다.

예시:

```text
필요한 API 키와 환경 변수
- TOSS_CLIENT_KEY
- TOSS_SECRET_KEY
- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY
```

이 기능은 자동 스캔 없이 판매자가 직접 입력하게 하여 MVP부터 제공한다.

### Interactive Tech-Stack Tag

기술 스택 태그를 클릭하면 같은 스택으로 만들어진 상품을 필터링한다.

예시:

- `Next.js`
- `Supabase`
- `TossPayments`
- `OpenAI API`
- `Chrome Extension`

### Run in Cloud 정보

MVP에서는 실제 자동 배포 버튼을 제공하지 않는다. 대신 구매 전 상세 페이지에 배포 시 필요한 예상 비용과 준비 사항을 보여준다.

예시:

- 예상 월 서버 비용
- 필요한 클라우드 서비스
- 필요한 외부 API 계정
- 배포 난이도
- 예상 배포 시간

향후에는 NCP 배포 버튼 또는 배포 스크립트 자동화를 검토한다.

## 15. 품질 기준

MVP 단계에서는 자동 검증보다 표준화된 등록 기준이 중요하다.

### 기본 등록 기준

- 상품 설명이 구체적이어야 한다.
- 실행 방법이 문서화되어야 한다.
- 필요한 환경변수가 정리되어야 한다.
- Live Demo 또는 스크린샷이 있어야 한다.
- 외부 API 의존성이 명시되어야 한다.
- 구매자가 추가로 해야 할 일이 명확해야 한다.

### 추천 등록 기준

- Live Demo URL 제공
- `.env.example` 제공
- 배포 가이드 제공
- 테스트 계정 제공
- 실행 예상 시간 제공
- 예상 유지 비용 제공

### Launch Pack 완성도 표시

Launch Pack은 등록을 막는 절대 조건이 아니라, 상품 품질을 보여주는 점수로 표시한다.

예시:

- README 있음
- `.env.example` 있음
- 실행 명령어 있음
- 배포 가이드 있음
- Live Demo 있음
- 스크린샷 있음
- API 목록 있음
- 예상 유지 비용 있음

상품 카드와 상세 페이지에는 `Launch Pack 6/8`처럼 완성도를 보여준다.

## 16. 신뢰 장치

초기 신뢰 장치는 기술적으로 복잡한 자동화보다 명확한 정보 공개에 집중한다.

- Launch Pack 완성도 표시
- 데모 또는 스크린샷 있음 표시
- 문서 있음 표시
- API 의존성 표시
- 판매자 프로필
- 구매자 리뷰
- 실행 성공 후기
- 신고 및 환불 요청 기능

향후에는 GitHub 연동, 자동 빌드 체크, 코드 품질 리포트, 수익 인증을 추가할 수 있다.

## 17. 구매 권리와 환불 정책

초기 디지털 코드 상품은 구매 권리와 환불 기준을 명확하게 정의해야 한다.

### 기본 구매 권리

- 구매자는 개인 프로젝트와 상업 프로젝트에 사용할 수 있다.
- 구매자는 코드를 수정할 수 있다.
- 구매자는 구매한 코드를 기반으로 서비스를 운영할 수 있다.
- 원저작권은 판매자에게 유지된다.
- 구매자는 원본 코드 또는 수정 코드를 재판매할 수 없다.
- 구매자는 상품 자료를 외부에 무단 공유할 수 없다.

### 환불 정책

- 구매 후 24시간 이내에 환불 요청할 수 있다.
- 문서대로 실행했는데 핵심 기능이 실행되지 않는 경우 환불 검토 대상이다.
- 상품 설명과 실제 제공 자료가 명백히 다른 경우 환불 검토 대상이다.
- 단순 변심, 기술 스택 미숙지, 구매자의 환경 설정 문제는 원칙적으로 환불 대상이 아니다.
- 다운로드형 디지털 상품이므로 환불 악용을 막기 위해 운영자 검토를 거친다.

## 18. 수익 모델

### 초기 수익 모델

- 거래 수수료: 거래 금액의 5%에서 시작
- 등록비: 없음
- 프리미엄 등록: 상단 노출 또는 추천 매물 노출
- 검수 배지: 플랫폼이 직접 실행 확인 후 Verified 표시

### 확장 수익 모델

- 에스크로 수수료
- 전문가 코드 리뷰 리포트
- 기획서 시장성 분석 리포트
- 클라우드, 결제, API 서비스 리퍼럴
- 팀 또는 기업용 라이선스

## 19. 초기 대표 매물

초기 콜드스타트 문제를 해결하기 위해 운영자가 직접 예시 매물을 준비한다.

### 추천 첫 매물

1. TossPayments 멤버십 스타터
2. 개인 블로그 유료 콘텐츠 템플릿
3. OpenAI API 기반 문서 요약 SaaS
4. 예약/문의 폼 + 관리자 페이지
5. 크롬 확장 프로그램 보일러플레이트

### 첫 매물 예시

상품명: TossPayments 멤버십 스타터

설명: Next.js, Supabase, TossPayments를 사용해 유료 멤버십 결제를 빠르게 붙일 수 있는 스타터 패키지.

포함 항목:

- Next.js 소스코드
- TossPayments 결제 연동
- Supabase 사용자 테이블 예시
- `.env.example`
- 로컬 실행 가이드
- 배포 가이드

가격 가설: 29,000원

핵심 메시지: API 키만 바꾸고 오늘 바로 결제 테스트를 시작하세요.

첫 번째 공식 시드 매물은 TossPayments 멤버십 스타터로 고정한다.

고정 이유:

- 한국 개발자에게 결제 연동은 실용적인 문제다.
- 구매자가 "바로 수익화할 수 있다"는 가치를 쉽게 이해한다.
- CodeSwap의 메시지인 "실행 가능한 작은 사업"과 잘 맞는다.
- 플랫폼 자체 결제 기능과도 자연스럽게 연결된다.

## 20. 성공 지표

### 공급 측 지표

- 등록된 상품 수
- Launch Pack 완성 상품 비율
- 판매자 재등록률
- 상품 등록 완료율

### 수요 측 지표

- 상품 상세 페이지 전환율
- 데모 클릭률
- 구매 전환율
- 구매 후 실행 성공률
- 리뷰 작성률

### 플랫폼 지표

- 총 거래액
- 거래 수수료 매출
- 환불 요청률
- 신고율
- 재구매율

## 21. 단계별 로드맵

### v0.1: 수동 검증형 마켓

- 기본 회원 기능
- 상품 등록 및 목록
- 상품 상세
- Launch Pack 체크리스트
- TossPayments 결제 연동
- 구매 후 자료 접근
- Code Pack과 MVP Pack 거래
- Live Demo 또는 스크린샷 필수
- 기본 구매 권리와 환불 정책 안내
- Environment Variable Preview
- Interactive Tech-Stack Tag

### v0.2: 신뢰 강화

- 리뷰
- 판매자 프로필
- 실행 성공 체크
- 신고 및 환불 요청
- 추천 매물
- Launch Pack 완성도 점수
- 판매자 문의

### v0.3: 자동화 시작

- GitHub 링크 분석
- README, `.env.example`, package.json 존재 여부 체크
- 외부 API 후보 감지
- 판매가 추천 계산기
- 자동 빌드 검증 후보 기능

### v1.0: 개발자 거래 플랫폼

- 자동 데모 배포 후보 기능
- 에스크로
- 72시간 구매 확정
- 판매자 자동 정산
- Private GitHub 초대 자동화
- Verified 검수
- Product Spec 거래 고도화
- 판매자 대시보드
- 구매자 라이브러리

## 22. 초기 기술 스택

부업으로 시작하는 MVP이므로, 유지보수가 쉽고 한국 개발자 대상 기능을 빠르게 만들 수 있는 스택을 우선한다.

### 추천 스택

- Frontend: Next.js App Router
- Backend: Next.js API Routes
- Database: PostgreSQL
- BaaS: Supabase
- Auth: Supabase Auth
- Social Login: GitHub 로그인 우선
- Payment: TossPayments
- File Storage: Supabase Storage
- Infra: Vercel을 우선 배포 대상으로 둔다. NCP는 상품 배포 가이드와 v1 이후 자동 배포 후보로 남긴다.

### 기술 스택 원칙

- MVP에서는 별도 Go/Python 백엔드를 두지 않는다.
- 자동 검증 스크립트가 필요해지는 v0.3 이후 별도 워커 또는 스크립트 런타임을 검토한다.
- NCP 자동 배포는 v1.0 이후 기능으로 둔다.
- GitHub 로그인은 개발자 타겟에 맞는 기본 인증 수단으로 우선한다.

## 23. 핵심 원칙

- 처음부터 모든 사람을 대상으로 하지 않는다.
- 개발자 간 거래에 집중한다.
- 아이디어보다 실행 가능한 패키지를 우선한다.
- 복잡한 자동화보다 신뢰 가능한 정보 구조를 먼저 만든다.
- 구매자가 30초 안에 판단하고, 구매 후 30분 안에 실행할 수 있게 만든다.

## 24. 현재 결정된 방향

- MVP 서비스명은 CodeSwap으로 확정한다.
- 초기 타겟은 개발자다.
- 첫 차별화 기능은 Launch Pack이다.
- MVP 상품 유형은 Code Pack과 MVP Pack으로 제한한다.
- Side Project와 Product Spec 독립 거래는 보류한다.
- 결제는 MVP부터 TossPayments로 제공한다.
- 에스크로와 판매자 자동 정산은 MVP에서 제외한다.
- 상품 등록에는 Live Demo 또는 스크린샷이 필요하다.
- 구매 권리는 상업적 사용 가능, 수정 가능, 재판매 금지로 시작한다.
- 환불은 구매 후 24시간 이내 실행 불가 또는 설명 불일치 건에 한해 검토한다.
- 첫 MVP는 자동 배포보다 실행 가능성 표시와 구매 후 자료 접근에 집중한다.
- 첫 번째 공식 시드 매물은 TossPayments 멤버십 스타터로 한다.
- 참조안의 Project는 Listing으로 명명한다.
- MVP 데이터 모델은 Listing, ListingAsset, LaunchPackCheck, Order, PurchaseLibrary 중심으로 설계한다.
- Environment Variable Preview와 기술 스택 태그 필터는 MVP부터 제공한다.
- Clean-Transfer는 MVP에서는 Launch Pack 기반 수동 검증형 프로세스로 시작한다.

## 25. MVP 정책 확정

- 구매 후 자료 제공은 Supabase Storage private asset과 짧은 만료 signed URL을 기준으로 한다.
- README, Setup Guide, `.env.example`은 구매 자료 상세에서 미리보기하되, 등록은 파일 업로드를 기준으로 한다.
- TossPayments 흐름은 결제 전 `PENDING` 주문 생성, 승인 API에서 금액 검증, 성공 시 `library_items` 생성 순서로 고정한다. secret이 없는 로컬 환경만 mock 승인을 사용한다.
- 일반 판매 상품은 유료 중심으로 운영한다. `0원` 상품은 운영자 시드, 프로모션, 테스트 매물에 한해 허용하고 self-serve 무료 배포 UX는 v0.2 이후로 둔다.
- 환불 승인 후에도 `library_items`는 감사와 분쟁 이력 보존을 위해 유지한다. 환불 후 재다운로드 제한은 v0.2 권한 정책에서 별도 검토한다.
- 운영자가 직접 준비한 공식 시드 상품은 seed 또는 운영자 도구에서 바로 `ACTIVE`로 열 수 있다. 일반 판매자 상품은 `PENDING` 검토를 거쳐야 한다.
- 소스코드 ZIP 업로드 기본 최대 용량은 50MiB이며 `CODESWAP_UPLOAD_MAX_BYTES`로 운영 환경에서 조정한다.

## 26. MVP 이후 다음 단계 기획

- v0.2의 1순위 후보는 Launch Pack 자동 검증이다. ZIP 내부 secret scan, 필수 파일 존재 확인, README/Setup Guide 품질 체크, 실행 명령어 dry-run 후보 추출부터 시작한다.
- 판매자 온보딩은 GitHub 프로필 보강, 판매자 체크리스트, 첫 상품 등록 도움말, 운영자 검토 피드백 템플릿을 우선한다.
- 구매자 신뢰 지표는 리뷰 요약, 실행 성공률, 환불 요청률, 최근 업데이트 일자를 상품 상세에 더 명확히 드러내는 방향으로 확장한다.
- 운영 자동화는 환불 승인 후 접근 권한 정책, 알림 재시도 운영 기준, 향후 판매자 정산 모델을 순서대로 다룬다.
- 성장 실험은 공식 시드 매물 추가, 카테고리/태그 SEO, 무료 또는 저가 샘플 Pack 제공으로 검증한다.

## 27. 관련 문서

- [MVP 화면 구성](./MVP_SCREENS.md)
- [MVP 데이터 모델 상세 설계](./DATA_MODEL.md)
- [상품 등록 폼 명세](./LISTING_FORM_SPEC.md)
