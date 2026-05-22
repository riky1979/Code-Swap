# CodeSwap

CodeSwap is a marketplace MVP for selling and buying production-ready code packs. The app is built with Next.js App Router and uses Supabase-backed flows when Supabase environment variables are configured, with mock/fallback paths for local smoke tests.

## Quick Start

Use the repository Node version first.

```bash
nvm use
npm ci
cp .env.example .env.local
npm run dev
```

Required local tool versions are declared in `package.json`, `.nvmrc`, `.node-version`, and `.npmrc`.
Leave production secrets empty for local mock/fallback development, and fill the Supabase/Toss/Resend values only in real integration or deployment environments.

## Verification

Run the default local gate before opening a PR.

```bash
npm run check:release
```

For DB, Storage, Auth, RLS, seed, or Supabase smoke fixture changes, also run the Supabase-backed smoke test in a Supabase CLI environment.

```bash
npm run check:supabase
```

Remote branch protection can be applied only from an authenticated `gh` environment on a GitHub plan/repository visibility that supports the configured rule. For GitHub Free private repositories, keep the dry-run payload as the release record and mark remote apply/verify as N/A.

```bash
npm run ci:branch-protection:apply -- --dry-run
npm run ci:branch-protection:apply # supported plans/public repositories only
npm run ci:branch-protection # after apply succeeds
```

## Documentation

- [Contributing](./CONTRIBUTING.md)
- [Security](./SECURITY.md)
- [Issue templates](./.github/ISSUE_TEMPLATE)
- [Project docs](./docs/README.md)
- [CI strategy](./docs/CI.md)
- [Release checklist](./docs/RELEASE_CHECKLIST.md)
- [Supabase setup](./supabase/README.md)
