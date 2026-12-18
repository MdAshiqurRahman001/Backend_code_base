# CLAUDE.md

## Project summary
Reusable backend starter: Express + TypeScript + Prisma on MongoDB, with auth (email OTP, Google, Facebook), users, notifications, subscription plans, WebSocket chat, uploads, cron jobs. Backend only: there is no frontend and no `app/` in this repo. The backend code lives at the repo root (`src/`, `prisma/`, `.env`). A real project reuses this as the fixed stack with its own PRD.

Where things live:
- `docs/PRD.md`, `docs/User_journey.md`, `docs/System_Design.md`, `docs/Screen_by_screen.md`: what and how (generated from code on 2026-12-01, static read, app never run)
- `docs/TASKS.md`: progress. `docs/QA_issues.md`: issue log. `docs/WORKFLOW_STATUS.md`: progress against `New_Project_Workflow.pdf`
- `RULEBOOK.md` (global must / must-not, includes the former AGENTS.md rules: structure, `.env`, security) and `GUIDELINE.md` (global how-to)
- Backend rules: the **Backend** section of `RULEBOOK.md` and of `GUIDELINE.md` (no separate folder). **Read both before the first backend source edit of a session**, then inspect the five files of the module you touch (or `subscriptionoffer/` for a new one) and trace its router in `src/app/routes/index.ts`.
- `AGENTS.md`: one line pointing here
- `README.md`: developer guide (partly out of date, see WORKFLOW_STATUS drift list)

## Commands
- Install: `npm install` (runs `prisma generate`)
- Sync DB schema: `npx prisma db push` (MongoDB, no migrations)
- Run (dev, hot reload): `npm run dev`
- Build: `npm run build` → `dist/`; run built app: `npm start`
- Type-check: `npx tsc --noEmit`
- Test: none exists (`npm test` is a placeholder)
- Lint: none configured
- New module from the Prisma schema: `npm run generate "<name>"` with the lowercase model name (e.g. `"room"`); `npm run generate -- --sync` regenerates validation/utils of existing modules (custom utils go below the marker line, see GUIDELINE.md "Generator sync")

## Working loop
Progress lives in docs/TASKS.md. Always read it first.

For each task:
1. Take the first unchecked task (or the one named).
2. Read the docs it references and its folder's RULEBOOK/GUIDELINE.
3. Implement it. Do not skip, reorder or merge tasks.
4. Verify every "Done when" item.
5. Tick it in TASKS.md, commit as "<ID>: <short title>",

     give a two-line summary.

Commands:

- "Next task"     -> do one task, then stop.

- "Do T05 to T09" -> do that range in order, then stop.

- "Run phase N" -> do every task in phase N, then stop.

- "Run all tasks" -> continue until done or a stop condition.

- "QA find"       -> walk every role journey and screen, log issues

                  in docs/QA_issues.md (ID, flow, steps, expected
                  vs actual, severity). Do not fix anything.

- "QA fix"        -> fix open issues by severity, re-test each,
                  mark closed. Stop at the end of the list.

Stop and ask me when:
- a task fails its "Done when" check,
- a doc is unclear or contradicts the code (propose the doc change first),
- you need a decision,
- a phase is finished.

## Repo-specific notes for the loop
- Commits include `.env` files per RULEBOOK.md (never excluded). Never print secret values in chat, docs or commits.
- Tasks marked BLOCKED in TASKS.md need the owner's answer to the linked PRD open question: stop and ask.
- MANDATORY: never write backend code outside the module structure: every REST module, new or existing, has exactly five files `<name>.controller.ts`, `.routes.ts`, `.service.ts`, `.utils.ts`, `.validation.ts` in a lowercase `src/app/modules/<name>/`, no exceptions; endpoint operations live in the service, supporting helpers in utils; exact code style of `subscriptionoffer/`. Rule in `RULEBOOK.md` (Backend), template in `GUIDELINE.md` ("Module file template").
- Safe pull: never a plain `git pull`. Preflight, fetch only, check the hosting side, scan local tree and remote tip with the local hash-pinned `.github/scripts/github-malware-guard.mjs` plus the known signs (incl. fetch-then-`eval` in `src/`, QA-30), drop malware, never auto-take `.env` changes (names only, ask), merge only when clean, report. Rule: `RULEBOOK.md` "Safe pull rule"; commands: `GUIDELINE.md` "Safe pull and push".
- Safe commit-and-push: "Commit and push" authorizes the push. Preflight, fetch, hosting check, scan both sides, clean the remote first (`security: remove malware from origin/<branch>`), clean the code, commit per the Git rules, normal push only (never force unless told "force push"), verify the remote tip. Rule: `RULEBOOK.md` "Safe commit-and-push rule".
- Phase 0 (S01–S15) is already in the code; start at T01.

## DEPLOYMENT
Not set up yet (workflow Step 12, task T18, blocked on PRD Q-6).
