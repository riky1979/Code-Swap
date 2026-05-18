# Contributing

## Development Loop

Use the repository toolchain before installing or running the app.

```bash
nvm use
npm ci
npm run dev
```

Keep changes focused on the requested behavior. When behavior changes, update the closest document under `docs/` or `supabase/` alongside the code.

## Verification

Run the release gate before opening or updating a PR.

```bash
npm run check:release
```

Run Supabase-backed smoke only when the change touches DB, Storage, Auth, RLS, seed data, or Supabase smoke fixtures.

```bash
npm run check:supabase
```

For dependency changes, do not reintroduce `latest` ranges. If `overrides` changes, also check audit status.

```bash
npm audit --audit-level=moderate
```

Do not include real secrets in issues, PR descriptions, logs, screenshots, fixtures, or docs. Follow `SECURITY.md` for vulnerability reporting and secret handling.

## Pull Requests

- Use `.github/ISSUE_TEMPLATE` for public bug reports and feature requests.
- Fill out `.github/pull_request_template.md`.
- Confirm the required `Unit, Typecheck, Build, Smoke` check passes.
- Use `docs/RELEASE_CHECKLIST.md` for the full PR handoff checklist.
- Apply or verify branch protection only from an authenticated `gh` environment.
