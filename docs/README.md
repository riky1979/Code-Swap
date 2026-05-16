# CodeSwap Docs

CodeSwap 문서는 주제별로 나눠 관리한다. 작업을 시작할 때는 이 파일에서 가장 가까운 문서를 고른 뒤 필요한 문서만 추가로 연다.

## 문서 목록

| 문서 | 용도 |
|---|---|
| [PRODUCT_PLAN.md](./PRODUCT_PLAN.md) | 서비스 방향, 타겟 사용자, MVP 범위, 제외 범위 |
| [MVP_SCREENS.md](./MVP_SCREENS.md) | MVP 화면 구성, 화면별 역할, UI 요소, 사용자 행동 |
| [DATA_MODEL.md](./DATA_MODEL.md) | 데이터 모델, enum, 테이블 관계, 접근 규칙 |
| [LISTING_FORM_SPEC.md](./LISTING_FORM_SPEC.md) | 상품 등록 단계, 입력 필드, 검증 규칙, 저장 위치 |

## 현재 구현 상태

- `app/page.tsx`는 문서화된 마켓 홈 요구사항을 바탕으로 만든 첫 실행 화면이다.
- 현재 데이터는 `lib/listings.ts`의 정적 샘플 데이터다.
- 인증, 결제, 업로드, 구매자 라이브러리, 관리자 검토는 아직 구현되지 않았다.

## 다음 구현 후보

1. 상품 상세 라우트와 정적 상세 데이터 연결
2. 상품 등록 폼의 단계별 UI 구현
3. Supabase 스키마 초안과 마이그레이션 추가
4. TossPayments 결제 플로우 목업 또는 샌드박스 연동
