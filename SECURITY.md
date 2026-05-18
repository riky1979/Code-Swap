# Security

## Reporting Vulnerabilities

Do not open public issues or pull requests for exploitable vulnerabilities or leaked secrets.

Use GitHub private vulnerability reporting or a private security advisory for the repository owner. If private reporting is unavailable, contact the repository owner out of band and include only the minimum reproduction details needed to triage the issue.
The public issue template links to the private security advisory form and disables blank issues to avoid accidental public disclosure.

## Secret Handling

- Do not commit real Supabase, TossPayments, Resend, GitHub, or OAuth secrets.
- Keep `.env`, `.env.local`, and `*.local` environment files untracked.
- Use `.env.example` for placeholder names only.
- Rotate any exposed token immediately before documenting or remediating the leak.

## Local Checks

Run the release gate before opening a PR.

```bash
npm run check:release
```

For dependency or override changes, also run:

```bash
npm audit --audit-level=moderate
```

The release gate includes `npm run secrets:verify`, which scans git candidate files for high-confidence tokens and non-placeholder sensitive env assignments.
