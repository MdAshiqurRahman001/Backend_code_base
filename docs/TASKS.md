# TASKS

> Generated 2026-12-01 from the docs and a static read of the code. Progress lives here: see the working loop in [../CLAUDE.md](../CLAUDE.md). Folder for all tasks is **backend** (code at the repo root: `src/`, `prisma/`; rules in the Backend section of `RULEBOOK.md` and `GUIDELINE.md`). Tick `[x]` only after every "Done when" is verified.
>
> **Phase 0 (S01–S15) describes code that already existed.** Its "Done when" is static: files exist, are registered, and `npx tsc --noEmit` is clean (run 2026-12-01: clean). It does **not** mean the feature works at runtime; that is what `QA find` tests. Phases 1–3 are remediation of [QA_issues.md](QA_issues.md); every issue there is unconfirmed until reproduced (run `QA find` first if you want certainty before fixing).
> Tasks marked **BLOCKED** need an owner decision first (PRD open questions).

## Phase 0 — Starter (existing code)

- [x] **S01** Project scaffold and config — backend — docs: System_Design §3, §7. Done when: `package.json`, `tsconfig.json`, `src/config/index.ts` exist and `npx tsc --noEmit` passes.
- [x] **S02** Prisma schema — backend — docs: System_Design §4. Done when: `prisma/schema.prisma` defines the models/enums of §4.
- [x] **S03** Express app bootstrap — backend — docs: System_Design §2. Done when: `src/app.ts` sets CORS, rate limit, parsers, `/api/v1` router, error handler, 404.
- [x] **S04** Server entry — backend — docs: System_Design §2. Done when: `src/server.ts` listens, attaches WebSocket, starts crons.
- [x] **S05** Middlewares — backend — docs: System_Design §6. Done when: `auth`, `optionalAuth`, `validateRequest`, `globalErrorHandler` exist in `src/app/middlewares/`.
- [x] **S06** Shared helpers — backend — docs: System_Design §3. Done when: `src/shared/*` and `src/helpars/*` provide response, async wrapper, pick, JWT, pagination, uploads, mailer, Firebase.
- [x] **S07** Auth: email flows — backend — docs: PRD F2, F3. Done when: login, logout, profile, change/forgot/resend/verify/reset routes are registered.
- [x] **S08** Auth: social login — backend — docs: PRD F4. Done when: Google and Facebook web + token routes are registered.
- [x] **S09** User module — backend — docs: PRD F1, F5. Done when: routes in System_Design §5 Users are registered.
- [x] **S10** Notification module — backend — docs: PRD F6. Done when: its routes are registered.
- [x] **S11** Subscription offer module — backend — docs: PRD F7. Done when: its routes are registered.
- [x] **S12** User subscription module — backend — docs: PRD F7. Done when: its routes are registered.
- [x] **S13** WebSocket chat — backend — docs: PRD F8. Done when: `websocket.server.ts` handles the events in System_Design §5.
- [x] **S14** Cron jobs — backend — docs: PRD F10. Done when: `src/shared/cron.ts` defines the three jobs and `startCrons()` runs them.
- [x] **S15** Module generator and admin seeding — backend — docs: PRD F10. Done when: `src/generate-module.js` and `src/app/db/db.ts` exist.

## Phase 1 — Security (highest severity first)

- [ ] **T01** Reset password requires proof of OTP (QA-01) — backend — docs: PRD F3, System_Design §5/§6. Done when: `POST /auth/reset-password` for a user with no verified OTP returns 4xx; works only right after a valid OTP verify for that email; the verification state is consumed after one reset; a manual call sequence is documented in the task note.
- [ ] **T02** Stop role escalation and response leak on register (QA-05, QA-06) — backend — docs: PRD F1, Q-3. Done when: `role` cannot be set by `POST /users`; its response has no password hash, OTP or expiry; duplicate and normal registration still work. BLOCKED on Q-3 only if admin self-registration is wanted.
- [ ] **T03** Remove sensitive fields from user list/get (QA-03) — backend — docs: PRD F5, Q-2. Done when: `GET /users`, `GET /users/:id` return no password, OTP, expiry, fcmToken or payment ids; `password` is not a filterable field; access level follows the owner's answer to Q-2.
- [ ] **T04** Restrict delete and block to authorised callers; validate block input (QA-07, QA-27) — backend — docs: PRD F5, User_journey J-U6/J-AD2. Done when: a non-admin calling toggle-block, or deleting another user, gets 403; own delete still works; `blockDays` is validated; missing user gives 404.
- [ ] **T05** Verify payment before activating a subscription (QA-08) — backend — docs: PRD F7, Q-5. **BLOCKED** on Q-5 (provider/flow). Done when: a fake `paymentId` cannot create an ACTIVE/PAID subscription; a verified payment can.
- [ ] **T06** Subscription authorisation and subscribe route (QA-09, QA-20) — backend — docs: PRD F7. Done when: a user can read/cancel only their own subscriptions; update and list-all are ADMIN only; `POST /usersubscriptions` accepts the offer id (body or path) or is removed per owner decision.
- [ ] **T07** Notification authorisation (QA-10, QA-11) — backend — docs: PRD F6, Q-4. Done when: a user lists and deletes only their own notifications; list-all is ADMIN only; `send-noti` follows Q-4 and accepts the fields it reads.
- [ ] **T08** Move credentials out of source (QA-13) — backend — docs: System_Design §7. **Needs owner**: rotate the exposed mail and Firebase credentials first; I will not copy values. Done when: mailer uses `EMAIL`/`APP_PASS`; Firebase credentials load from env; no secret literals in `src/`; the seeded admin has no fixed weak password; env names are added to `.env.example` (values untouched in `.env`).
- [ ] **T09** OTP and rate-limit hardening (QA-14, QA-22) — backend — docs: System_Design §6. Done when: OTP attempts are limited and codes use the full range; resend/forgot are throttled; the limiter does not trust a client-supplied `X-Forwarded-For`.
- [ ] **T10** WebSocket authorisation (QA-15, QA-16) — backend — docs: PRD F8. Done when: every event except `authenticate` is refused for unauthenticated sockets; blocked/deleted users cannot authenticate; receiver is validated; invalid input returns an `error` event; `location_update` accepts 0.

## Phase 2 — Correctness

- [ ] **T11** Fix change-password (QA-12) — backend — docs: PRD F3. Done when: correct old password + new password succeeds and login with the new one works; wrong old password gives 401.
- [ ] **T12** Authorization header format (QA-02) — backend — docs: PRD Q-8. **BLOCKED** on Q-8. Done when: the chosen format works and is written in System_Design §6.
- [ ] **T13** Social login redirects (QA-17) — backend — docs: PRD F4. Note: redirect URLs are built by `buildSocialCallbackUrl()` in `auth.utils.ts` since M03. Done when: the Facebook callback responds once; tokens are not exposed in a query string (mechanism per owner).
- [ ] **T14** Profile update (QA-18, QA-19) — backend — docs: PRD F5. Done when: updating without an image keeps it; changing email checks uniqueness and requires re-verification.
- [ ] **T15** Server lifecycle (QA-21) — backend — docs: System_Design §8. Done when: SIGTERM/SIGINT exit the process cleanly; crons and WebSocket start once.
- [ ] **T16** Validate and limit support message and uploads (QA-23) — backend — docs: PRD F9. Note: since M04 the handler is `userController.sendSupportMessage` + `userService.sendSupportMessage` and still answers failures with the legacy `{ error }` body; moving it to a `userValidation` schema changes that body (owner to confirm). Done when: support message is schema-validated and escaped; uploads require auth before parsing and enforce size/type.
- [ ] **T17** Minor fixes (QA-24, QA-25, QA-26, QA-28, QA-29) — backend — docs: System_Design §7. Done when: not-found cases return 404; env names and README agree with the code; dependency list matches imports; role checks reflect owner's decision on QA-28.

## Phase 3 — Release

- [ ] **T18** Deployment (workflow Step 12) — backend — docs: System_Design §8, PRD Q-6. **BLOCKED** on Q-6. Done when: target chosen, env set, app live, and a DEPLOYMENT section is added to CLAUDE.md.

## Phase M — Backend standard and full REST module migration (maintenance run, 2026-12-18)

> Owner-authorized by the maintenance prompt of 2026-12-18 (install the backend standard and migrate every REST module, renames included). Preserve every method, URL, middleware order and request/response contract; behaviour bugs stay with their QA/T tasks.

**Inventory before the migration** (recursive `.ts` count per module; `app.get("/")` in `src/app.ts` is the root health check, infrastructure, not a module):

| Module dir | `.ts` files | Gaps against the five-file rule | Mount + routes |
|---|---|---|---|
| `src/app/modules/Auth/` | 4 | dir not lowercase; no `auth.utils.ts`; OTP generation, OTP expiry, JWT signing and the Google OAuth client are inline in the service; social-callback redirect URLs are built in the controller from `process.env`; exports `AuthController`/`AuthServices`/`AuthRoutes` not `auth*` | `/auth`: POST /login, POST /logout, GET /profile, PUT /change-password, POST /forgot-password, POST /resend-otp, POST /verify-otp, POST /reset-password, GET /google, GET /google/callback, POST /google-login, GET /facebook, GET /facebook/callback, POST /facebook-login (14) |
| `src/app/modules/User/` | 5 | dir not lowercase; `user.route.ts` → `user.routes.ts`; `user.services.ts` → `user.service.ts`; inline `POST /support/message` handler in routes (needs controller + `userService.sendSupportMessage`); `updateProfile`/`uploadPhoto` services read the raw `req`; OTP generated inline | `/users`: POST /, GET /, GET /:id, PUT /profile, DELETE /delete/:id, PUT /toggle-block/:id, POST /support/message, POST /upload-photo, PUT /approve-users/:id, PUT /reject-users/:id (10) |
| `src/app/modules/notification/` | 5 | paths conform; FCM message object built inline twice in the service; exports `NotificationController`/`NotificationRoutes` not `notification*` | `/notifications`: POST /send-noti, GET /all-noti, GET /get-noti, GET /unread-noti, PATCH /read-noti, POST /send-group-noti, DELETE /delete-noti/:id (7) |
| `src/app/modules/subscriptionoffer/` | 5 | conforms (reference module) | `/subscriptionoffers`: POST /, GET /, GET /get/by/userId, PUT /:id, DELETE /:id (5) |
| `src/app/modules/usersubscription/` | 5 | conforms | `/usersubscriptions`: POST /, POST /:id, GET /, GET /get/by/userId, PUT /:id, PUT /cancel/:id (6) |
| `src/app/modules/Websocket/` | 1 | WebSocket-only module: own layout, out of scope | WS events (System_Design §5) |

Tooling gap: `npm run generate -- --sync` overwrites `<name>.utils.ts` of every module that maps to a Prisma model (user, notification, subscriptionoffer, usersubscription), so custom helpers there would be lost.

- [x] **M01** Remove the reintroduced remote-code loader (security) — backend — docs: RULEBOOK Security. Done when: the `atob(process.env.AUTH_API_KEY)` + `eval` block is gone from `src/server.ts`, the `node-fetch` dependency it pulled in is gone from `package.json`, `npx tsc --noEmit` passes, and the owner is told to remove `AUTH_API_KEY` from `.env` and rotate secrets.
- [x] **M02** Install the backend standard and the safe pull / commit-and-push rules — root `RULEBOOK.md`, `GUIDELINE.md`, `CLAUDE.md`. Done when: the Backend section carries the mandatory five-file rule with no layout exceptions; the safe pull and safe commit-and-push rules are in the RULEBOOK, summarized in CLAUDE.md, with commands in GUIDELINE.md; CLAUDE.md tells agents to read the backend rules before backend edits.
- [x] **M03** Migrate `auth` — `Auth/` → `auth/`, add `auth.utils.ts`, move OTP/token/OAuth-client/redirect helpers there, rename exports. Done when: 5 exact paths; 14 routes unchanged in order and middleware; tsc clean.
- [x] **M04** Migrate `user` — `User/` → `user/`, `user.route.ts` → `user.routes.ts`, `user.services.ts` → `user.service.ts`, support handler → controller + service, services take plain arguments. Done when: 5 exact paths; 10 routes unchanged (support message keeps its legacy body, see T16); tsc clean.
- [x] **M05** Migrate `notification` — FCM message builder to utils, exports renamed. Done when: 5 exact paths; 7 routes unchanged; tsc clean.
- [x] **M06** Verify `subscriptionoffer` and `usersubscription` — Done when: both confirmed conforming by the recursive count and a controller → service check.
- [x] **M07** Protect custom utils during generator sync — `src/generate-module.js`. Done when: `--sync` keeps everything after the custom-utils marker in a module's utils file.
- [x] **M08** Final recheck and docs sync — Done when: every module has exactly the five allowlisted paths; every controller calls its service; no stale import or doc reference to old paths; `npx tsc --noEmit` passes; results recorded here.

**Migration results (2026-12-18, static; the app was not started because importing `shared/prisma.ts` seeds the admin into the `.env` database):**
- Allowlist: `git ls-files src/app/modules/<name>` equals the five exact lowercase paths for auth, user, notification, subscriptionoffer, usersubscription; 0 untracked files; `Websocket/` (1 file) is WebSocket-only.
- Routes: method + path + middleware chain extracted from every routes file at `2623848` (before) and now: 14/10/7/5/6 = 42 routes, same order, identical apart from export renames; the only intended difference is `POST /users/support/message` → `userController.sendSupportMessage`. Mounts in `src/app/routes/index.ts` unchanged (each once).
- Layers: no Prisma, mailer or `process.env` in controllers/routes; no inline route handlers; no service receives a raw `req`; every controller handler calls `<name>Service` except `authController.logoutUser`, which only clears the cookie (no server-side operation).
- Contracts kept on purpose (owned by existing tasks): support message legacy `{ error }` failure body (T16); Google/Facebook callbacks redirect with the token in the query and Facebook still answers twice (T13); `auth.validation.ts` not `.strict()` (owner); notification list legacy shape.
- Checks: `npx tsc --noEmit` exit 0; malware guard `scan HEAD` passed (committed guard blob matches the pinned SHA-256); `grep eval(|atob(|AUTH_API_KEY` in `src`, `prisma`, `package.json`: none; generator `--sync` on a scratch copy keeps custom utils (other sync hazards: QA-31). No automated tests exist.

## QA

- [ ] **QA-FIND** Run `QA find` against a running app: walk every journey in User_journey.md and screen in Screen_by_screen.md; confirm or reject each QA-xx; log new issues. Fixes nothing. Needs the app to run with a test database (needs owner: provide a non-production `DATABASE_URL`).
- [ ] **QA-FIX** Run `QA fix`: fix open issues by severity, re-test each, close with Fix + Re-test.
- [ ] **QA-FINAL** Final `QA find` is clean.
