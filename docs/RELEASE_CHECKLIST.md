# 릴리스 체크리스트

큰 변경 묶음을 커밋하거나 PR로 넘기기 전에 아래 순서로 확인한다.

## 1. 로컬 커밋 전

```bash
nvm use
node -v
npm -v
git status --short
npm run check:release
```

`npm run check:release`는 기본 체크, 공백 검사, secret hygiene, branch protection 적용 payload dry-run을 함께 실행한다.
Node.js는 `.nvmrc`/`.node-version`의 `22` 기준으로 선택하고, 지원 범위는 `>=22 <25`다. npm은 `>=10 <12` 범위에서 실행하며 `.npmrc`의 `engine-strict=true`로 설치 시 engine 범위를 강제한다.
텍스트 파일은 `.editorconfig`와 `.gitattributes` 기준으로 LF 줄바꿈을 유지한다.

DB, Storage, Auth, RLS, seed 데이터, Supabase smoke fixture를 변경한 경우에는 Supabase CLI 환경에서 통합 smoke도 실행한다.

```bash
npm run check:supabase
```

## 2. 원격 설정

`main` branch protection은 GitHub 인증이 있고 현재 GitHub plan/repository visibility가 설정을 지원하는 환경에서만 적용한다. GitHub Free private repository에서 기능 제한으로 실패하면 dry-run payload를 릴리스 기록으로 남기고 실제 apply/verify는 public 전환 또는 지원 플랜 이후 N/A로 표시한다.

```bash
npm run ci:branch-protection:apply -- --dry-run
npm run ci:branch-protection:apply # supported plans/public repositories only
npm run ci:branch-protection # after apply succeeds
```

현재 기본 대상은 `riky1979/Code-Swap` 저장소의 `main` 브랜치다. 다른 저장소나 브랜치에는 `CODESWAP_GITHUB_REPO=owner/repo`, `CODESWAP_GITHUB_BRANCH=branch-name`을 사용한다.

## 3. PR 확인

- 기여 절차는 `CONTRIBUTING.md`를 따른다.
- 취약점 제보와 비밀값 취급은 `SECURITY.md`를 따른다.
- PR 본문은 `.github/pull_request_template.md`의 검증 항목을 채운다.
- `.github/CODEOWNERS` 기준으로 code owner review 요청이 올바르게 라우팅되는지 확인한다.
- Dependabot PR도 기본 CI 결과를 확인하고, Supabase 관련 변경이면 수동 smoke 필요 여부를 판단한다.
- 의존성 변경 PR은 `package.json`에 `latest` range를 다시 넣지 않는다.
- 의존성 override 변경 PR은 `npm audit --audit-level=moderate` 결과를 확인한다.
- 기본 CI required check는 `Unit, Typecheck, Build, Smoke`다.
- `Supabase DB, Storage, Auth Smoke`는 수동 실행 레인이며 required check로 지정하지 않는다.
- Supabase 관련 변경이 있으면 수동 smoke 실행 결과를 PR 코멘트나 체크 로그로 남긴다.
- 원격 branch protection 적용은 `gh` CLI 설치, `repo` 권한 인증, 지원되는 GitHub plan/repository visibility가 필요하다.
