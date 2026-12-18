# Workflow Status (New_Project_Workflow.pdf)

Last updated: 2026-12-18 (maintenance run: backend standard installed, full REST migration, QA-30 loader removed).
Last synced: 2026-12-18 at HEAD `deb17fd` (marker for the next sync: review `git log --oneline deb17fd..HEAD`).

Previous baseline: 2026-12-01. Source: the PDF's 12 steps and deliverables tracker. Status is based on what exists in this repo; human-only items are **needs owner**.

| Step | Deliverable | Status | Notes |
|---|---|---|---|
| 1 Requirement collection | collected + validated requirements | **Not started — needs owner** | No client chat/documents exist. PRD was reverse-engineered from code. |
| 2 PRD | `docs/PRD.md` | Baseline done (as-built, 2026-12-01) | Needs human read-through; open questions Q-1…Q-9. |
| 3 User Journey | `docs/User_journey.md` | Baseline done | Matches PRD; needs human check. |
| 4 Client review | client approval | **Not started — needs owner** | No client identified (Q-1). |
| 5 System Design | `docs/System_Design.md` | Baseline done | Architecture comparison not done; theme/colours N/A (Backend section in the root files). |
| 6 Screen by screen | `docs/Screen_by_screen.md` | Baseline done | Backend only: entries are API client surfaces, no UI. |
| 7 Project setup + global rules | root `RULEBOOK.md`, `GUIDELINE.md`, `CLAUDE.md`, `AGENTS.md`; folder `docs/` | Done, one deviation | `AGENTS.md` is the PDF's one line; its former rules were moved into `RULEBOOK.md`. `docs/` exists. `backend/`, `frontend/` and `app/` were not created: backend-only repo, code stays at the repo root (owner decision 2026-12-01). **Deviation from PDF:** no `backend/` folder. |
| 8 Folder rulebooks | per-folder `RULEBOOK.md` + `GUIDELINE.md` | Done (merged; refreshed 2026-12-18) | Single backend, so the folder rules are the Backend section of the root `RULEBOOK.md` and `GUIDELINE.md`. 2026-12-18: replaced with the mandatory five-file REST standard (no layout exceptions); safe pull and safe commit-and-push rules added to the root files. |
| 9 Task breakdown | `docs/TASKS.md` | Baseline done | S01–S15 ticked (static), T01–T18 open. |
| 10 Implementation | all tasks ticked | In progress | Starter exists; Phase M (REST migration, M01–M08) done 2026-12-18; remediation tasks T01–T18 open. |
| 11A QA find | `docs/QA_issues.md` | Partially done | 31 issues, mostly from **static** reading; app never run; QA-04 closed as not applicable (backend only); QA-30 (remote-code loader) fixed in code; QA-31 reproduced on a scratch copy. Needs a real `QA find`. |
| 11B QA fix | all issues closed | Not started | |
| 12 Deployment | live project | Not started | Vercel config exists but conflicts with WebSocket/cron (Q-6). |

## Deliverables tracker
- [ ] Requirements collected and validated (needs owner)
- [~] `docs/PRD.md` — generated, not human-read
- [~] `docs/User_journey.md`
- [ ] Client approved PRD + User Journey (needs owner)
- [~] `docs/System_Design.md`
- [~] `docs/Screen_by_screen.md`
- [x] Root RULEBOOK, GUIDELINE, CLAUDE.md, AGENTS.md
- [x] Folder RULEBOOK + GUIDELINE (backend only)
- [x] `docs/TASKS.md`
- [ ] Every task in TASKS.md ticked
- [~] QA issues found and logged (static only)
- [ ] QA issues fixed and closed
- [ ] Project deployed and live

`[~]` = baseline present, not confirmed by a human or by running the app.

## Owner decisions on record
- 2026-12-01: no `backend/` folder; code stays at the repo root; backend rules live in the root files' Backend sections.
- 2026-12-18: backend REST standard authorized for every module, renames included (maintenance prompt). Applied in TASKS M03–M07.

## Docs vs code drift (recorded 2026-12-18)
- `auth.validation.ts` schemas are not `.strict()` and use `changePasswordValidationSchema` (RULEBOOK Backend notes it; strict would change the request contract).
- `POST /users/support/message` failures answer `{ error }`, not the error envelope (System_Design §5, T16).
- Notification lists return `{ total, page, limit, data }`, not `{ meta, data }`.
- `DELETE /subscriptionoffers/:id` hard-deletes although offers have `isDeleted` (RULEBOOK Backend Data).
- `npm run generate -- --sync` rewrites hand-written service/validation code (QA-31).
- `.env` contains `AUTH_API_KEY`, which no code uses (QA-30 leftover; owner to delete).
- Phase 0 note in TASKS says `tsc` was clean on 2026-12-01; the merged tree failed `tsc` because of the QA-30 loader until M01.

## Docs vs code drift (recorded 2026-12-01)
- README documents Stripe/PayPal gateways, refresh tokens and port 5000; code has none of the first two. See QA-25.
- `.env.example` vs `config/index.ts` env names differ. See QA-25.
- PDF puts the code in `backend/`; per the owner (2026-12-01) there is no `backend/` folder and the code stays at the repo root.
