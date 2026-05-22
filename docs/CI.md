# CI 실행 전략

CodeSwap 검증은 빠른 기본 체크와 느린 Supabase 통합 체크를 분리한다.

## 1. 기본 CI

모든 PR과 push에서 실행한다.

GitHub Actions 워크플로:

- `.github/workflows/ci.yml`
- 실행 조건: `pull_request`, `push` to `main`

```bash
npm ci
npm run check
```

실행 환경:

- Node.js: `>=22 <25`
- CI Node.js: `22`
- npm: `>=10 <12`
- package manager metadata: `npm@11.14.1`
- local version files: `.nvmrc`, `.node-version`
- npm engine enforcement: `.npmrc` `engine-strict=true`
- text normalization: `.editorconfig`, `.gitattributes`

검증 범위:

- `npm run unit`: 순수 유틸리티 계약 검증
- `npm run ci:verify`: GitHub Actions job 이름, trigger, branch protection 문서 명세 검증
- `npm run typecheck`: TypeScript 타입 검증
- `npm run build`: Next.js 프로덕션 빌드
- `npm run smoke`: Supabase/Toss/Resend 환경변수를 비우고 `CODESWAP_DEPLOY_ENV`를 설정하지 않은 mock/fallback HTTP smoke

`npm run smoke`는 빌드 산출물을 `next start`로 띄운 뒤 HTTP 케이스를 검증한다. 서버 준비 대기 기본값은 60초이며 느린 로컬/CI 환경에서는 `CODESWAP_SMOKE_READY_TIMEOUT_MS`로 조정할 수 있다.

성공 기준:

- 외부 서비스 없이 재현 가능해야 한다.
- Supabase CLI, Docker, 실제 이메일 provider, TossPayments secret에 의존하지 않는다.
- 이 레인은 merge gate로 사용한다.
- 같은 ref의 새 기본 CI 실행은 workflow `concurrency`로 이전 실행을 취소한다.
- `actions/checkout`은 `persist-credentials: false`로 실행해 GitHub token을 git config에 남기지 않는다.

## 1.1 의존성 업데이트

`.github/dependabot.yml`은 npm 패키지와 GitHub Actions 업데이트 PR을 weekly로 생성한다. Dependabot PR도 기본 CI의 `Unit, Typecheck, Build, Smoke` check를 통과해야 merge한다.
`package.json` dependency range에는 `latest`를 쓰지 않는다. 현재 lockfile 기준의 명시적 semver range를 사용해 새 설치와 Dependabot 업데이트 기준을 예측 가능하게 유지한다.
Next.js가 직접 고정한 transitive `postcss`는 보안 패치 범위로 올리기 위해 `package.json` `overrides.postcss`로 관리한다. 이 override를 제거하거나 바꿀 때는 `npm audit --audit-level=moderate`와 `npm run check:release`를 함께 실행한다.

## 1.2 리뷰 라우팅

`.github/CODEOWNERS`는 전체 저장소 변경의 기본 리뷰 소유자를 `@riky1979`로 지정한다. GitHub branch protection에서 code owner review를 요구하도록 바꿀 경우 이 파일이 리뷰 라우팅 기준이 된다.

## 2. Supabase 통합 CI

기본 CI와 분리해 수동 실행 또는 nightly로 실행한다.

GitHub Actions 워크플로:

- `.github/workflows/supabase-smoke.yml`
- 실행 조건: `workflow_dispatch`

```bash
npm ci
supabase start
supabase db reset
npm run check:supabase
```

필수 환경:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CODESWAP_DEV_SELLER_ID=00000000-0000-0000-0000-000000000001`
- `CODESWAP_DEV_BUYER_ID=00000000-0000-0000-0000-000000000002`
- `CODESWAP_DEV_ADMIN_ID=00000000-0000-0000-0000-000000000003`

검증 범위:

- seed 데이터와 Auth seed 계정 로그인
- 보호된 판매자/관리자 화면 접근
- Supabase Storage signed URL과 텍스트 본문 조회
- 임시 draft 생성과 실제 Storage 업로드
- 판매자 문의 생성, 상태 변경, 내부 메모 저장
- RLS 읽기 차단과 잘못된 사용자 토큰의 403/redirect 실패 경로

성공 기준:

- 테스트가 만든 문의 row, draft, Storage 객체를 종료 시 정리해야 한다.
- Resend와 TossPayments는 이 레인에서도 비활성화한다.
- 실패하면 DB/Storage/Auth 통합 회귀로 보고 merge 전에 확인한다.
- 수동 smoke는 workflow `concurrency`로 같은 ref의 중복 실행만 큐잉하고, 실행 중인 작업은 취소하지 않는다.
- `actions/checkout`은 `persist-credentials: false`로 실행한다.

## 3. 운영 규칙

- 기본 CI 실패는 항상 차단한다.
- 커밋/PR 준비 전에는 `npm run check:release`로 기본 체크, 공백 검사, secret hygiene, branch protection 적용 payload dry-run을 함께 확인한다.
- 커밋/PR 절차는 [릴리스 체크리스트](./RELEASE_CHECKLIST.md)를 따른다.
- PR 본문은 `.github/pull_request_template.md`의 검증 항목을 채운다.
- Supabase 통합 CI는 DB/Storage/Auth 관련 변경에서 필수로 실행한다.
- Supabase 통합 CI가 인프라 문제로 실패하면 같은 commit에서 재실행해 재현성을 먼저 확인한다.
- GitHub branch protection에는 `Unit, Typecheck, Build, Smoke` job을 required check로 지정한다.
- `Supabase DB, Storage, Auth Smoke` job은 수동 실행 결과를 PR 코멘트나 체크 로그로 확인한다.
- 통합 smoke 범위를 늘릴 때는 `scripts/supabase-smoke.mjs`와 이 문서를 함께 갱신한다.

## 4. Branch Protection 설정값

대상 저장소:

- `riky1979/Code-Swap`

대상 브랜치:

- `main`

GitHub UI에서 설정:

1. Repository Settings → Branches → Branch protection rules로 이동한다.
2. `main` 패턴의 rule을 추가하거나 수정한다.
3. `Require status checks to pass before merging`를 켠다.
4. `Require branches to be up to date before merging`를 켠다.
5. Required status check에 `Unit, Typecheck, Build, Smoke`를 추가한다.
6. Supabase 수동 smoke인 `Supabase DB, Storage, Auth Smoke`는 required check로 추가하지 않는다.
7. `Require review from Code Owners`를 켠다.

권장 추가 설정:

- `Require a pull request before merging`: on
- `Require approvals`: 1명 이상
- `Dismiss stale pull request approvals when new commits are pushed`: on
- `Require review from Code Owners`: on
- `Do not allow bypassing the above settings`: 팀 운영 정책에 따라 on

`gh` CLI로 적용할 때 필요한 전제:

- `gh` CLI 설치
- `repo` 권한이 있는 GitHub 인증
- 기본 CI가 최소 1회 실행되어 required check 이름이 GitHub에 등록된 상태
- 현재 GitHub plan/repository visibility가 branch protection rule 적용을 지원하는 상태. GitHub Free private repository에서 제한이 걸리면 dry-run payload만 릴리스 기록으로 남기고 실제 적용은 public 전환 또는 지원 플랜 이후 진행한다.

적용 전 payload 확인:

```bash
npm run ci:branch-protection:apply -- --dry-run
```

적용:

```bash
npm run ci:branch-protection:apply
```

GitHub Free private repository에서 branch protection/ruleset 기능 제한 오류가 발생하면 이 단계는 N/A로 기록한다. `npm run ci:branch-protection:apply -- --dry-run` 출력이 의도한 required check와 review 설정을 보존하므로, 릴리스 체크 자체는 dry-run으로 충분하다.

기본 대상은 `riky1979/Code-Swap` 저장소의 `main` 브랜치다. 다른 fork나 브랜치에 적용할 때는 `CODESWAP_GITHUB_REPO=owner/repo` 또는 `CODESWAP_GITHUB_BRANCH=branch-name` 환경변수로 바꾼다.

동일한 요청을 직접 실행해야 할 때의 `gh` API 명령:

```bash
gh api \
  --method PUT \
  /repos/riky1979/Code-Swap/branches/main/protection \
  --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["Unit, Typecheck, Build, Smoke"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1,
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": true
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "required_linear_history": false,
  "required_conversation_resolution": false
}
JSON
```

적용 후 확인:

```bash
npm run ci:branch-protection
```

검증 기본 대상도 `riky1979/Code-Swap` 저장소의 `main` 브랜치다. 2026-05-20 기준 해당 대상은 인증된 `gh` 환경에서 적용과 검증이 완료되었다. 다른 fork나 브랜치를 확인할 때는 적용 명령과 같은 환경변수로 바꾼다.

주의:

- GitHub Free private repository에서는 일부 branch protection/ruleset 기능이 제한될 수 있다.
- 기능 제한으로 apply/verify가 실패하면 PR에는 `branch protection apply/verify: N/A (GitHub Free private repository limitation)`로 남긴다.
- Required check 이름은 workflow 파일의 job `name` 기준으로 등록된다.
- `Supabase DB, Storage, Auth Smoke`는 Docker/Supabase CLI 의존성이 있으므로 기본 merge gate가 아니라 수동 검증 레인으로 유지한다.
