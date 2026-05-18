# CodeSwap

CodeSwap is a marketplace MVP for selling and buying production-ready code packs. The app is built with Next.js App Router and uses Supabase-backed flows when Supabase environment variables are configured, with mock/fallback paths for local smoke tests.

## Quick Start

Use the repository Node version first.

```bash
nvm use
npm ci
npm run dev
```

Required local tool versions are declared in `package.json`, `.nvmrc`, `.node-version`, and `.npmrc`.

## Verification

Run the default local gate before opening a PR.

```bash
npm run check:release
```

For DB, Storage, Auth, RLS, seed, or Supabase smoke fixture changes, also run the Supabase-backed smoke test in a Supabase CLI environment.

```bash
npm run check:supabase
```

Remote branch protection can be applied only from an authenticated `gh` environment.

```bash
npm run ci:branch-protection:apply -- --dry-run
npm run ci:branch-protection:apply
npm run ci:branch-protection
```

## Documentation

- [Contributing](./CONTRIBUTING.md)
- [Security](./SECURITY.md)
- [Issue templates](./.github/ISSUE_TEMPLATE)
- [Project docs](./docs/README.md)
- [CI strategy](./docs/CI.md)
- [Release checklist](./docs/RELEASE_CHECKLIST.md)
- [Supabase setup](./supabase/README.md)
