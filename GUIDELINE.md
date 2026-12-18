# GUIDELINE

How-to conventions. Created 2026-12-01 from the code (static read). Rules that must never be broken are in [RULEBOOK.md](RULEBOOK.md).

## Global
- Read order for any task: `CLAUDE.md` → `docs/TASKS.md` → the docs the task names → this file and the RULEBOOK.
- Reference code as `path:line`. Keep messages and commit summaries short and factual.
- Report outcomes honestly: show failing output, say what was skipped.
- A doc change comes with the code change that caused it, in the same task.

### Safe pull and push (commands)
Rules: [RULEBOOK.md](RULEBOOK.md) "Safe pull rule" and "Safe commit-and-push rule". Never run a plain `git pull` or `git push`. Do not print `.env` values at any step.

```bash
# 1. Preflight
git remote -v; git branch --show-current
git status --porcelain --untracked-files=all      # local changes: report, never stash/discard
git log --oneline @{u}..HEAD                       # unpublished commits: report
gh repo view --json visibility,defaultBranchRef    # when gh is authenticated

# 2. Fetch only (no install/build/run of fetched code)
git fetch --no-tags origin <branch>

# 3. Hosting side
git log --format='%h %an <%ae> %ad %s' --date=iso HEAD..origin/<branch>
git merge-base --is-ancestor HEAD@{u} origin/<branch> || echo "REWRITTEN HISTORY: stop"
gh run list --branch <branch> --limit 10           # CI + "Repository malware guard" results
gh api repos/{owner}/{repo}/collaborators --jq '.[].login'
gh api repos/{owner}/{repo}/keys --jq '.[].title'; gh api repos/{owner}/{repo}/hooks --jq '.[].config.url'
gh secret list

# 4. Scan both snapshots with the LOCAL, hash-verified guard (never the fetched copy)
git show HEAD:.github/scripts/github-malware-guard.mjs | sha256sum   # must equal the hash pinned in .github/workflows/repository-malware-scan.yml
cp .github/scripts/github-malware-guard.mjs "$TMP/guard.mjs"         # verified copy outside the tree
node "$TMP/guard.mjs" scan HEAD                                    # local committed tree
node "$TMP/guard.mjs" scan "$(git rev-parse origin/<branch>)" "$(git rev-parse HEAD)"   # remote tip + every incoming commit (refs must be HEAD or a 40-hex SHA)
# known signs the guard misses or that live outside git objects:
git diff --stat HEAD origin/<branch>
git grep -nE 'eval\(|new Function\(|atob\(process\.env|runOn"\s*:\s*"folderOpen"|allowAutomaticTasks|node init' origin/<branch> -- . ':!.github/scripts'
git grep -nE '[ \t]{50,}\S' origin/<branch> -- '*.ts' '*.js' '*.json' '*.mjs' '*.cjs'
git ls-tree -r --name-only origin/<branch> | grep -E '(^|/)init$|^\.vscode/'
git diff HEAD origin/<branch> -- .env | grep -E '^[+-][A-Z_]+=' | sed -E 's/=.*//'   # env NAMES only; ask before taking
grep -rnE 'eval\(|atob\(process\.env' src prisma package.json             # local working tree, untracked included

# 5-6. Merge without committing, drop malicious changes, rescan, then commit
git merge --no-commit --no-ff origin/<branch>
git restore --source=HEAD --staged --worktree -- <malicious paths>      # or: git merge --abort && git merge -s ours origin/<branch>
git commit -m "security: remove malware from origin/<branch>"          # only when something was dropped; otherwise a normal merge commit

# push (safe commit-and-push rule): after steps 1-6, normal push only, then verify
git push origin <branch>
git fetch origin <branch> && test "$(git rev-parse HEAD)" = "$(git rev-parse origin/<branch>)"
node "$TMP/guard.mjs" scan "$(git rev-parse origin/<branch>)"
```
`git` with `core.autocrlf=true` checks the guard out with CRLF, so hash the committed blob (`git show HEAD:...`), not the working file.

## Backend (code at the repo root)

Paths are relative to the repo root. Rules: Backend section of [RULEBOOK.md](RULEBOOK.md). Read both before the first backend source edit of a session.

### Modules, request flow and route registration (verified 2026-12-18)
- `src/server.ts` starts Express (`src/app.ts`), attaches the WebSocket server (`src/app/modules/Websocket/websocket.server.ts`) and starts the crons (`src/shared/cron.ts`). `src/app.ts` applies CORS, the rate limiter, cookie/JSON/urlencoded parsers, static `public/`, morgan, the root health check `GET /`, mounts `src/app/routes/index.ts` at `/api/v1`, then the global error handler and the 404 handler.
- `src/app/routes/index.ts` registers each module router once in `moduleRoutes`: `/users` → `user/user.routes.ts` (`userRoutes`), `/auth` → `auth/auth.routes.ts` (`authRoutes`), `/notifications` → `notification/notification.routes.ts` (`notificationRoutes`), `/subscriptionoffers` → `subscriptionoffer/...` (`subscriptionofferRoutes`), `/usersubscriptions` → `usersubscription/...` (`usersubscriptionRoutes`).
- Each module: `<name>.routes.ts` → `<name>.controller.ts` (`<name>Controller`) → `<name>.service.ts` (`<name>Service`) → Prisma; helpers in `<name>.utils.ts`; zod schemas in `<name>.validation.ts`.
- Build `npm run build` (tsc → `dist/`), run `npm start`; dev `npm run dev`; type check `npx tsc --noEmit`; tests: none (`npm test` is a placeholder).

### Adding a feature module
1. Add or change the model in `prisma/schema.prisma`, then `npx prisma db push` and `npx prisma generate`.
2. Either run `npm run generate "<name>"` with the lowercase model name (e.g. `npm run generate "room"` for model `Room`; it scaffolds the five files in `src/app/modules/room/` and registers `/rooms` in `src/app/routes/index.ts`) or copy a comparable module by hand (e.g. `subscriptionoffer`). Read `src/generate-module.js` first if it changed since your last use.
3. Review the generated code: the scaffold has no ownership checks, returns full rows, and accepts arbitrary filters. Fix those before use.
4. Document the new endpoints in `docs/System_Design.md` §5, the screen in `docs/Screen_by_screen.md`, the task in `docs/TASKS.md`.

### Generator sync (`npm run generate -- --sync`)
Rewrites, for every module folder whose capitalised name is a Prisma model (`user`, `notification`, `subscriptionoffer`, `usersubscription`): the `validation` file, the generated part of the `utils` file, the service's `getList` block when it carries the generator's comments, and adds `validateRequest` to `POST /` and `PUT|PATCH /:id`. `auth/` and `Websocket/` have no model and are skipped. Keep custom helpers in a utils file below this exact line, which sync preserves together with everything after it:

```ts
// ===== Custom module utils (kept by npm run generate -- --sync) =====
```
Run `git diff` after a sync and revert anything it should not have touched. Known damage today (QA-31, reproduced 2026-12-18): it replaces `getAllNotifications` in `notification.service.ts` (breaks the build and the legacy list shape), rewrites the `usersubscription` getList, re-adds `password`, `fcmToken` and payment ids to the user filter lists (QA-03) and reformats validation files. Until QA-31 is fixed, prefer creating new modules with `npm run generate "<name>"` and do not run `--sync` on existing ones.

### Module file template (mandatory style)
Source of truth: `src/app/modules/subscriptionoffer/`. Replace `Xyz`/`xyz` with the module name (lower-case folder and file names, PascalCase in Prisma and types). Rule: [RULEBOOK.md](RULEBOOK.md) "Mandatory REST module structure" and "Mandatory implementation style".

- **`xyz.routes.ts`**: `const router = express.Router();`, one line per route, then `export const xyzRoutes = router;`. Middleware order: `auth(...)` → `validateRequest(xyzValidation.createSchema|updateSchema)` → `xyzController.handler`. Single quotes, no inline handlers. Standard routes: `POST /`, `GET /`, `GET /get/by/userId`, `PUT /:id`, `DELETE /:id`.
- **`xyz.controller.ts`**: one `// <action> Xyz` comment above each handler; each handler is `const name = catchAsync(async (req: Request, res: Response) => { const result = await xyzService.name(...); sendResponse(res, { statusCode: httpStatus.X, success: true, message: 'Xyz ... successfully', data: result }); });`. List handlers use `pick(req.query, ['limit','page','sortBy','sortOrder'])` and `pick(req.query, xyzFilterableFields)`. Create uses `httpStatus.CREATED`; the owner id comes from `req.user.id`. End with `export const xyzController = { ... };`.
- **`xyz.service.ts`**: arrow functions with a `// <action> Xyz` comment, Prisma through `import prisma from "../../../shared/prisma"`, expected failures as `throw new ApiError(httpStatus.NOT_FOUND, 'Xyz not found', 'XYZ_NOT_FOUND')`. List function = `paginationHelper.calculatePagination`, `searchTerm` OR over `xyzSearchAbleFields` with `mode: "insensitive"`, filters/range (`Min`/`Max`) into `AND`, return `{ meta: { total, page, limit }, data }`. Update reads the existing row first and uses `data.field ?? existing.field`. End with `export const xyzService = { ... };`.
- **`xyz.utils.ts`**: `IXyzFilterRequest` type, `BOOLEAN_FIELDS`, `toBoolean`, `NUMBER_FIELDS`, `toNumber`, `xyzSearchAbleFields`, `xyzFilterableFields` (in that order).
- **`xyz.validation.ts`**: `createSchema` and `updateSchema` with zod, every field carrying `required_error` / `invalid_type_error`, `.optional()` on every update field, `z.nativeEnum(...)` with `errorMap` for enums, `.strict()` on both, then `export const xyzValidation = { createSchema, updateSchema };`.
- Known drift (do not copy): `subscriptionoffer.service.ts` has a commented-out block; `userController.sendSupportMessage` keeps a legacy `{ error }` failure body (T16). New code follows the template above, not these.

### Request flow
`routes` → `auth(...roles)` (when protected) → `validateRequest(schema)` → controller (`catchAsync`) → service (Prisma) → `sendResponse`.
- Roles: `auth(UserRole.ADMIN)`; `auth()` means any logged-in user only, so add an ownership check in the service for user-owned data.
- The user id is `req.user.id`; never take a user id from the body for "own" actions.
- Token format today: raw JWT in `Authorization` (see QA-02 / PRD Q-8).

### Validation
- One `*.validation.ts` per module exporting `createSchema` / `updateSchema` with zod and the existing `required_error` / `invalid_type_error` messages.
- Multipart routes: put JSON in the `data` field; `validateRequest` parses it.
- Note: `validateRequest` validates but does not replace `req.body` with the parsed result.

### Responses and errors
- Success: `sendResponse(res, {statusCode, success, message, data, meta?})`.
- Failure: `throw new ApiError(httpStatus.X, "message", "ERROR_CODE")`; codes are UPPER_SNAKE and listed in System_Design §5.
- Zod, Prisma and unknown errors are mapped by `globalErrorHandler`.

### Lists, search, filters, paging
Follow `user.service.ts` / `subscriptionoffer.service.ts`: `pick(req.query, filterableFields)`, `paginationHelper.calculatePagination`, build `AND` conditions, return `{meta:{page,limit,total}, data}`. Whitelist filter fields; never allow `password`, tokens or OTP fields.

### Config and env
Add the name to `.env.example`, read it in `src/config/index.ts`, document the **name** in System_Design §7. Never write values in docs. Do not edit `.env` unless the owner asks.

### Naming and style (as the code does it)
- REST module folders and files are lower-case (`auth/`, `user/`, …). Only the WebSocket-only `Websocket/` keeps its spelling.
- Exports are `<name>Controller`, `<name>Service`, `<name>Routes`, `<name>Validation` objects (`authService`, `userService`, `notificationController`, …).
- Prisma collection names are mapped with `@@map`.
- Emails: HTML templates in `src/shared/emailHTML.ts`, sending via `src/shared/emailSender.ts`.

### Testing and verification
- No automated tests exist. Verify with `npx tsc --noEmit` and by running the endpoint (`npm run dev`, then HTTP calls) against a **non-production** database.
- For WebSocket checks, connect with a `ws` client and send `{ "event": "authenticate", "token": "..." }` first.
- Do not claim a task done on type-check alone when its "Done when" is behavioural.

### Deployment
Not set up. See `docs/System_Design.md` §8 and TASKS T18.
