# CodeSwap MVP 상품 등록 폼 명세

작성일: 2026-05-15

## 1. 문서 목적

이 문서는 CodeSwap MVP에서 판매자가 Code Pack 또는 MVP Pack을 등록할 때 입력해야 하는 폼 구조, 필드, 검증 규칙, 저장 위치, 제출 흐름을 정의한다.

기준 문서:

- [기본 기획 문서](./PRODUCT_PLAN.md)
- [MVP 화면 구성](./MVP_SCREENS.md)
- [MVP 데이터 모델 상세 설계](./DATA_MODEL.md)

## 2. 폼 설계 원칙

- 판매자는 10분 안에 상품 등록 초안을 만들 수 있어야 한다.
- 작성 중에는 `DRAFT` 상태로 저장한다.
- 판매 제출 시 `PENDING` 상태가 되며, 운영자 승인 후 `ACTIVE` 상태가 된다.
- MVP에서는 `Code Pack`과 `MVP Pack`만 선택할 수 있다.
- 상품 등록은 완벽한 검증보다 명확한 정보 공개와 Launch Pack 완성도 표시를 우선한다.
- 실제 API 키, 비밀번호, secret 값은 입력받지 않는다.
- 구매 전 공개 정보와 구매 후 공개 정보를 명확히 분리한다.

## 3. 전체 등록 단계

1. 상품 유형 선택
2. 기본 정보 입력
3. 기술 스택 입력
4. 실행 정보 입력
5. 데모와 스크린샷 입력
6. 환경 변수와 외부 API 입력
7. 구매 후 제공 자료 업로드
8. Launch Pack 체크
9. 가격, 권리, 환불 정책 확인
10. 미리보기와 제출

## 4. 단계별 상세 명세

## 4.1 상품 유형 선택

### 화면 목적

판매자가 등록하려는 상품이 Code Pack인지 MVP Pack인지 선택한다.

### 필드

| 필드 | 저장 위치 | 필수 | 입력 방식 | 설명 |
|---|---|---:|---|---|
| 상품 유형 | `listings.type` | Y | 카드 선택 | `CODE_PACK`, `MVP_PACK` |

### 선택지

#### Code Pack

재사용 가능한 코드 패키지 또는 보일러플레이트.

예시:

- 결제 모듈
- 로그인 스타터
- 관리자 페이지 템플릿
- 크롬 확장 프로그램 보일러플레이트

#### MVP Pack

실행 가능한 작은 제품 또는 MVP 패키지.

예시:

- 문서 요약 SaaS
- 예약/문의 폼과 관리자 페이지
- 유료 콘텐츠 블로그 스타터

### 검증 규칙

- MVP에서는 `CODE_PACK`, `MVP_PACK`만 허용한다.
- 선택 전에는 다음 단계로 이동할 수 없다.

## 4.2 기본 정보 입력

### 화면 목적

상품 카드와 상세 페이지에 표시될 핵심 정보를 입력한다.

### 필드

| 필드 | 저장 위치 | 필수 | 입력 방식 | 검증 규칙 |
|---|---|---:|---|---|
| 상품명 | `listings.title` | Y | 텍스트 | 4~80자 |
| URL slug | `listings.slug` | Y | 자동 생성, 수정 가능 | 영문 소문자, 숫자, 하이픈 |
| 짧은 설명 | `listings.short_description` | Y | 텍스트 | 20~160자 |
| 상세 설명 | `listings.description_md` | Y | Markdown textarea | 200자 이상 권장 |
| 난이도 | `listings.difficulty` | N | 선택 | `BEGINNER`, `INTERMEDIATE`, `ADVANCED` |

### 상세 설명 권장 구조

판매자가 빈 화면에서 막히지 않도록 기본 템플릿을 제공한다.

```markdown
## 무엇을 만들 수 있나요?

## 포함된 기능

## 포함되지 않은 기능

## 이런 사람에게 적합합니다

## 실행 전 준비해야 할 것

## 구매 후 진행 순서
```

### 공개 범위

- 상품명, 짧은 설명, 상세 설명, 난이도는 구매 전 공개된다.

## 4.3 기술 스택 입력

### 화면 목적

구매자가 자신의 기술 환경과 맞는 상품을 찾을 수 있게 한다.

### 필드

| 필드 | 저장 위치 | 필수 | 입력 방식 | 설명 |
|---|---|---:|---|---|
| 프론트엔드 | `listing_tech_tags` | N | 태그 입력 | 예: `Next.js`, `React` |
| 백엔드 | `listing_tech_tags` | N | 태그 입력 | 예: `Next.js API Routes`, `NestJS` |
| 데이터베이스 | `listing_tech_tags` | N | 태그 입력 | 예: `PostgreSQL`, `Supabase` |
| 외부 API | `listing_tech_tags` | N | 태그 입력 | 예: `TossPayments`, `OpenAI API` |
| 기타 | `listing_tech_tags` | N | 태그 입력 | 예: `Chrome Extension`, `Docker` |

### 추천 태그

MVP 기본 추천:

- `Next.js`
- `Supabase`
- `PostgreSQL`
- `TossPayments`
- `OpenAI API`
- `Auth.js`
- `Chrome Extension`
- `Docker`
- `NCP`

### 검증 규칙

- 최소 1개 이상의 기술 태그를 입력해야 한다.
- 동일 상품에 같은 태그를 중복 저장하지 않는다.
- 태그는 표시명 기준으로 저장하되, 추후 검색용 정규화 필드를 추가할 수 있다.

### 공개 범위

- 기술 태그는 구매 전 공개된다.
- 기술 태그는 마켓 홈 필터에 사용된다.

## 4.4 실행 정보 입력

### 화면 목적

구매자가 이 상품을 실행하는 데 드는 시간, 비용, 준비 사항을 미리 판단하게 한다.

### 필드

| 필드 | 저장 위치 | 필수 | 입력 방식 | 검증 규칙 |
|---|---|---:|---|---|
| 예상 실행 시간 | `listings.estimated_setup_minutes` | Y | 숫자 | 1 이상 |
| 예상 월 유지비 최소 | `listings.estimated_monthly_cost_min_krw` | N | 숫자 | 0 이상 |
| 예상 월 유지비 최대 | `listings.estimated_monthly_cost_max_krw` | N | 숫자 | 최소값 이상 |
| 실행 명령어 | `listing_assets` 또는 문서 본문 | Y | textarea | 최소 1개 명령어 |
| 배포 요약 | `listings.description_md` 또는 Setup Guide | N | textarea | 상세 문서 업로드 권장 |

### 실행 명령어 예시

```bash
pnpm install
pnpm dev
```

### 공개 범위

- 예상 실행 시간과 예상 월 유지비는 구매 전 공개된다.
- 실행 명령어는 구매 전 요약 공개, 구매 후 상세 문서로 제공한다.

## 4.5 데모와 스크린샷 입력

### 화면 목적

구매자가 구매 전 실제 동작 또는 화면을 확인하게 한다.

### 필드

| 필드 | 저장 위치 | 필수 | 입력 방식 | 설명 |
|---|---|---:|---|---|
| Live Demo URL | `listings.demo_url` | 조건부 | URL | 데모가 있을 때 입력 |
| 스크린샷 | `listing_assets` | 조건부 | 파일 업로드 | 최소 1장 권장 |
| 문서 샘플 | `listing_assets` | N | 파일 업로드 또는 Markdown | 구매 전 공개 샘플 |

### 필수 조건

- Live Demo URL 또는 스크린샷 중 하나는 반드시 필요하다.
- Live Demo URL이 있으면 `has_demo`가 true가 된다.
- 스크린샷이 있으면 `has_screenshot`이 true가 된다.

### 검증 규칙

- Demo URL은 `https://` URL을 권장한다.
- 스크린샷은 이미지 파일만 허용한다.
- 업로드한 스크린샷은 `PUBLIC_SAMPLE`로 저장한다.

### 공개 범위

- Demo URL, 스크린샷, 문서 샘플은 구매 전 공개된다.

## 4.6 환경 변수와 외부 API 입력

### 화면 목적

Environment Variable Preview를 통해 구매자가 구매 전 준비해야 할 키와 외부 서비스를 알 수 있게 한다.

### 환경 변수 필드

| 필드 | 저장 위치 | 필수 | 입력 방식 | 설명 |
|---|---|---:|---|---|
| 변수명 | `listing_env_vars.key` | Y | 텍스트 | 예: `TOSS_SECRET_KEY` |
| 용도 | `listing_env_vars.description` | N | 텍스트 | 예: 결제 승인 |
| 외부 서비스 | `listing_env_vars.service_name` | N | 텍스트 | 예: TossPayments |
| 필수 여부 | `listing_env_vars.is_required` | Y | 토글 | 기본값 true |
| 정렬 순서 | `listing_env_vars.sort_order` | Y | 자동 | 표시 순서 |

### 외부 API 목록

외부 API는 기술 태그와 환경 변수 입력을 함께 사용해 표현한다.

예시:

```text
TossPayments
- TOSS_CLIENT_KEY
- TOSS_SECRET_KEY

Supabase
- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY
```

### 검증 규칙

- 실제 secret 값은 입력받지 않는다.
- 변수명은 영문 대문자, 숫자, 밑줄을 권장한다.
- 동일 상품에 같은 변수명을 중복 저장하지 않는다.
- 환경 변수가 하나 이상 있으면 `has_env_example` 또는 `has_api_list` 체크와 연결한다.

### 공개 범위

- 변수명, 용도, 외부 서비스, 필수 여부는 구매 전 공개된다.
- 실제 값은 어떤 경우에도 저장하거나 공개하지 않는다.

## 4.7 구매 후 제공 자료 업로드

### 화면 목적

구매자가 결제 후 받을 파일과 문서를 등록한다.

### 필드

| 필드 | 저장 위치 | 필수 | 입력 방식 | 공개 범위 |
|---|---|---:|---|---|
| 소스코드 ZIP | `listing_assets` | Y | 파일 업로드 | `PURCHASED_ONLY` |
| README | `listing_assets` | Y | 파일 업로드 | `PURCHASED_ONLY` |
| Setup Guide | `listing_assets` | Y | 파일 업로드 | `PURCHASED_ONLY` |
| `.env.example` | `listing_assets` | Y | 파일 업로드 | `PURCHASED_ONLY` |
| 기타 문서 | `listing_assets` | N | 파일 업로드 | `PURCHASED_ONLY` |
| GitHub 링크 | `listings.repository_url` | N | URL | 운영자 검토용, 구매자 미노출 |

### GitHub 링크 정책

MVP에서는 GitHub Private 레포지토리 초대 자동화를 하지 않는다.

기본 정책:

- GitHub 링크는 운영자 검토 참고용으로 입력받을 수 있다.
- 구매자에게는 MVP에서 노출하지 않는다.
- 소스코드 제공의 기준은 업로드된 ZIP 파일이다.
- 구매 후 GitHub 링크 노출과 private repo 초대는 v0.2 이후 별도 정책으로 검토한다.

### 파일 검증 규칙

- 소스코드 ZIP은 필수다.
- 업로드 기본 최대 용량은 50MiB이며 `CODESWAP_UPLOAD_MAX_BYTES`로 조정한다.
- 소스코드 ZIP은 `.zip` 확장자를 확인한다.
- private asset은 signed URL로만 제공한다.

현재 구현은 파일 업로드 시 draft가 없으면 먼저 임시 저장으로 `DRAFT` listing을 만든 뒤 `POST /api/listings/{listingId}/assets`에서 판매자 권한을 확인하고 `listing-private` 또는 `listing-public` 버킷에 파일을 업로드한다. Supabase 설정이 없으면 검증 후 mock 업로드 응답을 반환한다.

### 공개 범위

- `SOURCE_ZIP`, `README`, `SETUP_GUIDE`, `ENV_EXAMPLE`은 기본적으로 구매 후 공개된다.
- 공개 문서 샘플은 별도 `DOC_SAMPLE` asset으로 등록한다.

## 4.8 Launch Pack 체크

### 화면 목적

판매자가 상품의 실행 가능성을 스스로 점검하고, 구매자에게 신뢰 지표를 제공한다.

### 체크 항목

| 항목 | 저장 위치 | 점수 포함 | 설명 |
|---|---|---:|---|
| README 있음 | `listing_launch_checks.has_readme` | Y | README 또는 동등 문서 |
| `.env.example` 있음 | `listing_launch_checks.has_env_example` | Y | 환경 변수 예시 |
| 실행 명령어 있음 | `listing_launch_checks.has_run_command` | Y | 로컬 실행 명령 |
| 배포 가이드 있음 | `listing_launch_checks.has_setup_guide` | Y | Setup Guide |
| Live Demo 있음 | `listing_launch_checks.has_demo` | Y | Demo URL |
| 스크린샷 있음 | `listing_launch_checks.has_screenshot` | Y | 구매 전 화면 확인 |
| API 목록 있음 | `listing_launch_checks.has_api_list` | Y | 외부 API와 키 목록 |
| 예상 유지 비용 있음 | `listing_launch_checks.has_estimated_cost` | Y | 월 비용 범위 |

### 점수 계산

8개 항목 중 true 개수를 `listings.launch_pack_score`에 저장한다.

예시:

```text
Launch Pack 7/8
```

### 자동 체크와 수동 체크

MVP에서는 판매자 입력값과 업로드 여부를 기준으로 자동 보조 체크를 제공한다.

예시:

- README 파일이 업로드되면 `has_readme` 추천 체크
- `.env.example` 파일이 업로드되면 `has_env_example` 추천 체크
- Demo URL이 있으면 `has_demo` 추천 체크
- 스크린샷이 있으면 `has_screenshot` 추천 체크

운영자는 검토 단계에서 `admin_checked`를 true로 변경할 수 있다.

## 4.9 가격, 권리, 환불 정책 확인

### 화면 목적

판매자가 가격과 구매 조건을 확인하고, 구매자에게 노출될 기본 정책을 인지하게 한다.

### 필드

| 필드 | 저장 위치 | 필수 | 입력 방식 | 설명 |
|---|---|---:|---|---|
| 가격 | `listings.price_krw` | Y | 숫자 | 원화 정수 |
| 판매 방식 | `listings.sale_mode` | Y | 고정값 | MVP 기본 `MULTI_LICENSE` |
| 구매 권리 요약 | `listings.license_summary` | Y | 고정 문구 | 기본 정책 |
| 환불 정책 요약 | `listings.refund_summary` | Y | 고정 문구 | 기본 정책 |

### MVP 기본 구매 권리

```text
개인/상업적 사용 가능 · 수정 가능 · 외주/클라이언트 프로젝트 사용 가능 · 재판매 금지
```

### MVP 기본 환불 정책

```text
문서대로 실행했는데 핵심 기능이 동작하지 않는 경우, 구매 후 24시간 이내 환불 검토를 요청할 수 있습니다.
상품 설명 불일치, 필수 파일 누락, 자료 접근 장애, 권리 문제는 24시간 이후에도 운영자가 검토할 수 있습니다.
```

### 검증 규칙

- 가격은 0 이상 정수로 저장한다.
- 일반 판매 상품은 유료 중심으로 운영한다.
- `0원` 상품은 운영자 시드, 프로모션, 테스트 매물에 한해 허용한다.
- MVP에서는 판매자가 구매 권리와 환불 정책을 임의 수정하지 않는다.

## 4.10 미리보기와 제출

### 화면 목적

판매자가 구매자에게 보이는 상품 상세를 제출 전에 확인한다.

### 미리보기 표시 항목

- 상품 카드 미리보기
- 상품 상세 상단
- Demo 또는 스크린샷
- 기술 스택 태그
- Environment Variable Preview
- 포함 자료 목록
- Launch Pack 점수
- 구매 권리와 환불 정책 요약

### 제출 전 최소 요건

아래 조건을 만족해야 `PENDING`으로 제출할 수 있다.

- 상품 유형 선택
- 상품명 입력
- 짧은 설명 입력
- 상세 설명 입력
- 가격 입력
- 기술 태그 1개 이상
- Live Demo URL 또는 스크린샷 1개 이상
- 소스코드 ZIP 업로드
- README 등록
- Setup Guide 등록
- `.env.example` 등록
- Launch Pack 체크 생성

### 상태 전환

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> DRAFT: save draft
    DRAFT --> PENDING: submit
    PENDING --> ACTIVE: admin approve
    PENDING --> NEEDS_CHANGES: admin request changes
    NEEDS_CHANGES --> DRAFT: seller edits
```

현재 구현은 최종 단계의 `검토 제출` 버튼이 먼저 최신 입력값을 `POST /api/listings/drafts`로 저장한 뒤 `POST /api/listings/{listingId}/submit`을 호출한다. 제출 API는 판매자 권한을 확인하고, `DRAFT` 또는 `NEEDS_CHANGES` 상태에서만 `PENDING`으로 전환한다.

판매자 대시보드에서 `DRAFT` 또는 `NEEDS_CHANGES` 상품을 수정하면 `/sell?listingId={listingId}`가 기존 `listings`, `listing_tech_tags`, `listing_env_vars`, `listing_assets`, `listing_launch_checks` 값을 읽어 폼 초기값으로 채운다. `ACTIVE` 상품은 공개 안정성을 위해 직접 수정하지 않는다. 활성 상품 변경은 `POST /api/listings/{listingId}/revision`이 원본을 복제한 `DRAFT` 개정 초안을 만들고, 운영자 승인 시 원본을 `PAUSED`, 개정본을 `ACTIVE`로 전환한다.

## 5. 임시 저장 정책

### 저장 방식

- 첫 단계에서 상품 유형을 선택하면 `listings` 레코드를 `DRAFT`로 생성한다.
- 이후 각 단계는 저장 또는 다음 단계 이동 시 부분 저장한다.
- 업로드 파일은 `listing_assets`에 연결한다.
- 기술 태그와 환경 변수는 각 단계 저장 시 upsert한다.

### 임시 저장 가능 조건

임시 저장은 필수값이 일부 비어 있어도 가능하다.

최소 필요:

- 로그인된 판매자
- 상품 유형

기존 상품 수정 저장은 `DRAFT`와 `NEEDS_CHANGES` 상태에서만 허용한다. `ACTIVE`, `PENDING`, `PAUSED`, `ARCHIVED` 상태의 기존 상품은 임시 저장과 자료 업로드를 거부한다.

### 제출 가능 조건

제출은 4.10의 최소 요건을 만족해야 한다.

서버 제출 검증은 필수 메타데이터, 기술 태그, Live Demo URL 또는 스크린샷, `SOURCE_ZIP`, `README`, `SETUP_GUIDE`, `ENV_EXAMPLE`, Launch Pack 체크 저장 여부를 다시 확인한다. Supabase 설정이 없으면 로컬 개발을 위해 mock 제출 응답을 반환한다.

## 6. 필드와 테이블 매핑 요약

| 폼 단계 | 주요 테이블 |
|---|---|
| 상품 유형 선택 | `listings` |
| 기본 정보 입력 | `listings` |
| 기술 스택 입력 | `listing_tech_tags` |
| 실행 정보 입력 | `listings`, `listing_assets` |
| 데모와 스크린샷 입력 | `listings`, `listing_assets` |
| 환경 변수와 외부 API 입력 | `listing_env_vars`, `listing_tech_tags` |
| 구매 후 제공 자료 업로드 | `listing_assets` |
| Launch Pack 체크 | `listing_launch_checks`, `listings.launch_pack_score` |
| 가격과 정책 확인 | `listings` |
| 제출 | `listings`, `listing_review_events` |

## 7. 구매 전 공개 정보와 구매 후 공개 정보

### 구매 전 공개

- 상품명
- 짧은 설명
- 상세 설명
- 가격
- 기술 스택
- Demo URL
- 스크린샷
- 문서 샘플
- 예상 실행 시간
- 예상 월 유지비
- Environment Variable Preview
- 포함 자료 목록
- Launch Pack 점수
- 구매 권리 요약
- 환불 정책 요약

### 구매 후 공개

- 소스코드 ZIP
- README 전체
- Setup Guide 전체
- `.env.example`
- 기타 첨부 문서
- 판매자가 구매 후 공개로 설정한 GitHub 링크

## 8. 운영자 검토 기준

운영자는 `PENDING` 상품을 검토해 `ACTIVE` 또는 `NEEDS_CHANGES`로 변경한다.

### 필수 검토 항목

- 상품 설명이 실제 제공 자료와 크게 다르지 않은가
- Demo URL 또는 스크린샷이 있는가
- README가 있는가
- Setup Guide가 있는가
- `.env.example`이 있는가
- 소스코드 ZIP이 있는가
- 환경 변수 목록에 secret 값이 들어가 있지 않은가
- 구매 권리와 환불 정책이 표시되는가

### 운영자 액션

- 승인: `ACTIVE`
- 보완 요청: `NEEDS_CHANGES`
- 보관 처리: `ARCHIVED`

## 9. 에러 메시지 원칙

- 개발자에게 익숙한 용어를 사용한다.
- 어떤 필드가 왜 필요한지 짧게 설명한다.
- 자동화되지 않은 검증을 자동 검증처럼 표현하지 않는다.

### 예시

| 상황 | 메시지 |
|---|---|
| 기술 태그 없음 | 기술 스택 태그를 1개 이상 추가해주세요. 구매자가 검색과 필터에서 상품을 찾는 데 필요합니다. |
| Demo와 스크린샷 모두 없음 | Live Demo URL 또는 스크린샷 중 하나는 필요합니다. 구매자가 실행 결과를 확인할 수 있어야 합니다. |
| secret 값 입력 의심 | 실제 API 키나 secret 값은 저장하지 마세요. 변수명만 입력해주세요. |
| ZIP 누락 | 구매 후 제공할 소스코드 ZIP을 업로드해주세요. MVP에서는 ZIP 파일을 기준으로 자료를 제공합니다. |

## 10. MVP 확정 정책과 후속 후보

### 확정

- 일반 판매 상품은 유료 중심으로 운영하고, `0원` 상품은 운영자 시드, 프로모션, 테스트 매물에 한해 허용한다.
- ZIP 파일 기본 최대 용량은 50MiB이며 `CODESWAP_UPLOAD_MAX_BYTES`로 조정한다.
- GitHub 링크는 운영자 검토 참고용으로만 저장하고 구매자에게 노출하지 않는다.
- README와 Setup Guide는 MVP에서 파일 업로드를 기준으로 받는다.
- 운영자가 직접 등록하거나 seed로 준비한 공식 상품은 검토 없이 `ACTIVE`로 열 수 있다.

### 후속 후보

- self-serve 무료 상품 배포와 결제 없는 라이브러리 지급 흐름
- README와 Setup Guide Markdown 에디터 입력
- 판매자 선택에 따른 구매 후 GitHub 링크 노출 또는 private repo 초대
