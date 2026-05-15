# AGENTS.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

## 5. Project Documentation Routing

RAG Auditor documentation is intentionally split by topic. Do not read every document by default. Start with `docs/README.md`, then open only the documents relevant to the current task.

| Task | Read first |
|---|---|
| Product direction, users, positioning, monetization | `docs/PRODUCT.md` |
| v0.1 scope, feature requirements, acceptance criteria | `docs/PRD.md` |
| CLI commands, user scenarios, execution flow | `docs/WORKFLOWS.md` |
| CSV/XLSX columns, YAML config, JSONPath, result schemas | `docs/CONTRACTS.md` |
| Metrics, scoring, failure classification, recommendations | `docs/EVALUATION.md` |
| Quality gates, acceptance thresholds, deployment/regression criteria | `docs/QUALITY_GATES.md` |
| Test set authoring, coverage, good/bad test cases | `docs/TESTSET_GUIDE.md` |
| HTML/Excel reports, run artifacts, compare reports | `docs/REPORTING.md` |
| Security, closed-network deployment, secrets, artifacts | `docs/SECURITY_AND_DEPLOYMENT.md` |
| Module boundaries, data flow, implementation structure | `docs/ARCHITECTURE.md` |
| Milestones, backlog, risk, prioritization | `docs/IMPLEMENTATION_PLAN.md` |
| Step-by-step development progress and completion checklist | `docs/DEVELOPMENT_CHECKLIST.md` |
| Technical decisions and tradeoffs | `docs/ADR.md` |
| Test-first workflow and verification commands | `docs/tdd-harness.md` |

When changing behavior, update the closest topic document before or alongside the code. If a change affects input/output contracts, update `docs/CONTRACTS.md`. If it affects calculations, update `docs/EVALUATION.md`. If it affects generated files or reports, update `docs/REPORTING.md`. If it affects pass/fail criteria, update `docs/QUALITY_GATES.md`. If it affects secrets, logs, artifacts, or closed-network deployment, update `docs/SECURITY_AND_DEPLOYMENT.md`.
