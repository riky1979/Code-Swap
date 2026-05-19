## Summary

- TBD

## Verification

- [ ] `npm run check:release`
- [ ] `npm run check:supabase` if this changes DB, Storage, Auth, RLS, seed data, or Supabase smoke fixtures
- [ ] `npm run ci:branch-protection` after branch protection is applied or changed, or N/A for GitHub Free private repository limitations

## Notes

- Required default CI check: `Unit, Typecheck, Build, Smoke`
- Manual Supabase smoke check: `Supabase DB, Storage, Auth Smoke`
- Branch protection is applied only from an authenticated `gh` environment on a supported GitHub plan/repository visibility.
