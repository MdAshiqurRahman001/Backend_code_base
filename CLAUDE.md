# CLAUDE.md

## Project summary
Reusable backend starter: Express + TypeScript + Prisma on MongoDB, with auth (email OTP, Google, Facebook), users, notifications, subscription plans, WebSocket chat, uploads, cron jobs. Backend only: there is no frontend and no `app/` in this repo. The backend code lives at the repo root (`src/`, `prisma/`, `.env`). A real project reuses this as the fixed stack with its own PRD.

Where things live:
- `docs/PRD.md`, `docs/User_journey.md`, `docs/System_Design.md`, `docs/Screen_by_screen.md`: what and how (generated from code on 2026-12-01, static read, app never run)
- `docs/TASKS.md`: progress. `docs/QA_issues.md`: issue log. `docs/WORKFLOW_STATUS.md`: progress against `New_Project_Workflow.pdf`
- `RULEBOOK.md` (global must / must-not, includes the former AGENTS.md rules: structure, `.env`, security) and `GUIDELINE.md` (global how-to)
- Backend rules: the **Backend** section of `RULEBOOK.md` and of `GUIDELINE.md` (no separate folder)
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
- New module from the Prisma schema: `npm run generate -- --sync` or `npm run generate "ModelName"`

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
- MANDATORY: never write backend code outside the module structure (`<name>.controller.ts`, `.routes.ts`, `.service.ts`, `.utils.ts`, `.validation.ts` in `src/app/modules/<name>/`) and the exact code style of `subscriptionoffer/`. Rule in `RULEBOOK.md` (Backend), template in `GUIDELINE.md` ("Module file template").
- Phase 0 (S01–S15) is already in the code; start at T01.

## DEPLOYMENT
Not set up yet (workflow Step 12, task T18, blocked on PRD Q-6).
