# QA Issues

> **All entries are UNCONFIRMED.** Found on 2026-12-01 by **static code reading plus `tsc --noEmit` (clean)**. The app was never run and no test exists, so nothing here has been reproduced. Statuses are `Open` until `QA find` is run against a running app; severities are the author's proposal for the owner to adjust. Evidence uses `file:line` (line numbers as of 2026-12-01). No secret values are recorded here.
> **Paths moved on 2026-12-18 (TASKS M03–M05):** `modules/Auth/` → `modules/auth/`, `modules/User/` → `modules/user/`, `user.route.ts` → `user.routes.ts`, `user.services.ts` → `user.service.ts`; the inline support handler now lives in `user.controller.ts` + `user.service.ts`; OTP generation and JWT signing are in `auth.utils.ts`. Line numbers below refer to the old files.
> Format: ID, Severity, Status, Flow, Steps, Expected, Actual. Closed issues get `Fix` and `Re-test`.

## Priority checks from the maintenance brief

### QA-01 Severity: Critical Status: Open (unconfirmed)
Flow: Anonymous > Reset password
Steps: `POST /auth/reset-password` with `{email, password}` of any existing user that has no pending OTP (normal state after verification, and the state of every verified user).
Expected: refused until the email owner proved ownership with a valid OTP.
Actual: the only guard is `otp !== null || expirationOtp !== null` → refuse (`src/app/modules/Auth/auth.service.ts:264`). `verifyOtp` clears both, and a user who never requested a reset also has null. So the reset is allowed with no OTP: account takeover of any user, including the seeded admin.

### QA-02 Severity: Medium Status: Open (unconfirmed)
Flow: Any > Authenticated request
Steps: call `GET /auth/profile` with `Authorization: Bearer <token>`.
Expected: token accepted (conventional) or the format documented.
Actual: the raw header value is passed to `jwt.verify` (`src/app/middlewares/auth.ts:17`); `Bearer <jwt>` fails verification. Only the raw token works. The httpOnly cookie set at login is never read.

### QA-03 Severity: Critical Status: Open (unconfirmed)
Flow: Anonymous > List / get users
Steps: `GET /users` and `GET /users/:id` with no token (`src/app/modules/User/user.route.ts:18,21`).
Expected: no sensitive fields (README documents the routes as public; the data returned is still unsafe).
Actual: `findMany`/`findUnique` have no `select` (`user.services.ts` `getUserList`, `getUserById`), so password hash, OTP and expiry, fcmToken, Stripe ids and email are returned to anyone. `password` is also an allowed filter (`user.utils.ts`), so a hash can be matched/probed.

### QA-04 Severity: n/a Status: Closed (not applicable: backend-only repo)
Flow: Frontend > API calls
Steps: compare frontend calls with the API.
Expected: every call hits an existing endpoint.
Actual: this repo is backend only and has no frontend, so the check does not apply here. If a separate client is built later, re-run it against that client.

## Findings from the static read

### QA-05 Severity: Critical Status: Open (unconfirmed)
Flow: Anonymous > Register
Steps: `POST /users` with `"role":"ADMIN"`.
Expected: self-registration always creates USER.
Actual: `role` is allowed by the schema (`user.validation.ts:26`) and passed to `prisma.user.create` (`user.services.ts:52`). Anyone can create an ADMIN; the account is usable after the (leaked, QA-06) OTP step.

### QA-06 Severity: High Status: Open (unconfirmed)
Flow: Anonymous > Register
Steps: read the `POST /users` response.
Expected: a message only.
Actual: returns `{message, result}` where `result` is the created user row (`user.services.ts:74`): password hash, OTP and expiry. The caller can verify any email address it types without owning it.

### QA-07 Severity: Critical Status: Open (unconfirmed)
Flow: USER > Delete / block another user
Steps: with any valid token call `DELETE /users/delete/<otherId>` or `PUT /users/toggle-block/<otherId>`.
Expected: ADMIN only (delete: own account or ADMIN).
Actual: routes use `auth()` with no role (`user.route.ts:27,30`); services take the id from the URL (`user.services.ts` `deleteUser`, `toggleBlock`). Any user can delete or suspend anyone, including the admin.

### QA-08 Severity: Critical Status: Open (unconfirmed)
Flow: USER > Subscribe
Steps: `POST /usersubscriptions/<offerId>` with `{"paymentId":"anything"}`.
Expected: subscription activates only after a verified payment.
Actual: any non-empty string is stored and the record is created `PAID`/`ACTIVE` (`usersubscription.service.ts:51,55`). Stripe/PayPal are configured but never called. Free subscriptions for everyone.

### QA-09 Severity: High Status: Open (unconfirmed)
Flow: USER > Other users' subscriptions
Steps: `PUT /usersubscriptions/<anyId>` with `{"status":"ACTIVE","endDate":"2099-01-01","paymentStatus":"PAID"}`; `GET /usersubscriptions`.
Expected: own records only; edits and the full list ADMIN only.
Actual: `auth()` only, no ownership check (`usersubscription.routes.ts:19`, service `updateUsersubscription` and `getUsersubscriptionList`). Any user can extend/alter anyone's subscription and list all.

### QA-10 Severity: High Status: Open (unconfirmed) — owner decision Q-4
Flow: Anonymous > Send notification
Steps: `POST /notifications/send-noti` with `{title, body}` plus `userId`/`deviceToken`.
Expected: authorised senders only (README lists it as public).
Actual: no `auth()` (`notification.routes.ts:16`); `userId` and `deviceToken` are read from the body but the strict schema rejects unknown keys, so the endpoint is likely unusable as written as well as open. Needs a runtime test.

### QA-11 Severity: High Status: Open (unconfirmed)
Flow: USER > Notifications of others
Steps: `GET /notifications/all-noti`; `DELETE /notifications/delete-noti/<anyId>`.
Expected: own notifications only (list-all ADMIN only).
Actual: `auth()` only (`notification.routes.ts:19,34`); services have no ownership filter.

### QA-12 Severity: High Status: Open (unconfirmed)
Flow: USER > Change password
Steps: `PUT /auth/change-password` with `{oldPassword,newPassword}` (the schema's names).
Expected: password changes.
Actual: the controller reads `req.body.currentPassword` and passes it as the *new* password (`auth.controller.ts:48`; service signature `(userId, newPassword, oldPassword)` at `auth.service.ts:125`). The old password is compared with the new one, and `hash(undefined)` throws. It never succeeds.

### QA-13 Severity: Critical Status: Open (unconfirmed) — owner action
Flow: Repository > Secrets
Steps: read `src/shared/emailSender.ts`, `src/shared/serviceAccount.ts`, `src/app/db/db.ts`.
Expected: credentials only in `.env`/secret store.
Actual: (a) a Gmail app password is hard-coded in the live mailer (`emailSender.ts:42`) and an SMTP key in its commented-out block (`:12`); (b) a Firebase service-account private key is committed (`serviceAccount.ts`); (c) the seeded admin has a fixed email and weak fixed password (`db.ts:7,10`), re-created at every start if missing. The `EMAIL`/`APP_PASS` env vars are ignored by the mailer. Treat (a) and (b) as exposed: rotate them. `.env` tracking is a deliberate owner policy and is not part of this finding.

### QA-14 Severity: High Status: Open (unconfirmed)
Flow: Anonymous > OTP verify / forgot / resend
Steps: loop `POST /auth/verify-otp` over codes for a victim email; spam `forgot-password`/`resend-otp`.
Expected: attempt limits and throttling.
Actual: OTP is `randomInt(1000, 9999)` (≈9000 values, never 9999; `auth.service.ts:40,162,191`, `user.services.ts:37`), with no attempt counter; the global limiter allows 2000 requests/15 min. A correct code returns a login token, so account takeover is brute-forceable. Email flooding is also unthrottled.

### QA-15 Severity: High Status: Open (unconfirmed, needs runtime test)
Flow: Anonymous > WebSocket
Steps: connect without `authenticate`; send `onlineUsers`, then `messageList`.
Expected: refused.
Actual: `onlineUsers` (`websocket.server.ts:165`) has no auth check and returns online users' id/email/role. `messageList` (`:220`) has none either; with `ws.userId` undefined Prisma ignores the `undefined` filters, which would return every room's last message and partner info (to confirm by running).

### QA-16 Severity: Medium Status: Open (unconfirmed)
Flow: USER > WebSocket
Steps: authenticate with a token of a blocked/deleted user; message a non-existent `receiverId`; send `location_update` with 0.
Expected: status re-checked; receiver validated; valid coordinates accepted.
Actual: `authenticate` (`:37`) only verifies the JWT, not DB status, and there is no origin check; `message` creates rooms/chats for any `receiverId`; `location_update` (`:315`) rejects 0 (`!lat`). Invalid input is only logged (no error event).

### QA-17 Severity: Medium Status: Open (unconfirmed)
Flow: Anonymous > Facebook/Google web login
Steps: complete `GET /auth/facebook/callback`.
Expected: one redirect.
Actual: `facebookCallback` sends JSON and then redirects (`auth.controller.ts:167-174`) → headers-already-sent error. Both providers put the access token in the redirect URL query (`:139,173`), which leaks via history/logs/referrers.

### QA-18 Severity: Medium Status: Open (unconfirmed)
Flow: USER > Update profile
Steps: `PUT /users/profile` without an image.
Expected: existing image kept.
Actual: `image` starts as `""` and `image ?? existing` never falls back (`user.services.ts:190,214`), so profileImage is set to an empty string.

### QA-19 Severity: Medium Status: Open (unconfirmed)
Flow: USER > Update profile email
Steps: change `email`.
Expected: uniqueness checked and the new email re-verified.
Actual: updated directly (`user.services.ts:210`); a duplicate surfaces as a raw Prisma error (500) and the new address is trusted without verification.

### QA-20 Severity: Medium Status: Open (unconfirmed)
Flow: USER > Subscribe
Steps: `POST /usersubscriptions` (no id) with `subscriptionOfferId` in the body.
Expected: subscribes to that offer.
Actual: the controller uses `req.params.id` only (`usersubscription.controller.ts`), which is undefined → Prisma validation error; the body field is ignored.

### QA-21 Severity: Medium Status: Open (unconfirmed)
Flow: Operations > Shutdown / deploy
Steps: send SIGTERM/SIGINT or trigger an unhandled rejection.
Expected: graceful exit.
Actual: `exitHandler` closes the server then calls `main()` again (`server.ts:23-40`), re-registering listeners, WebSocket and crons each cycle; the process never exits. `vercel.json` targets serverless where WebSocket and cron cannot work (Q-6).

### QA-22 Severity: Medium Status: Open (unconfirmed)
Flow: Any > Rate limiting
Steps: send a forged `X-Forwarded-For` per request.
Expected: limit by real client IP.
Actual: the limiter key trusts the client-supplied header (`app.ts:30`), so the limit is bypassable; no stricter limit on login/OTP routes.

### QA-23 Severity: Medium Status: Open (unconfirmed)
Flow: Anonymous > Support message / upload
Steps: `POST /users/support/message` with HTML in fields; `POST /users/upload-photo` with a large file and no token.
Expected: validated, rate-limited, escaped; auth before parsing; size/type limits.
Actual: no zod validation, no escaping seen in the email template (`emailHTML.ts`), unauthenticated mail sends; multer parses the file into memory before `auth()` runs with no size/type limit (`user.route.ts:57`, `fileUploader.ts`).

### QA-24 Severity: Low Status: Open (unconfirmed)
Flow: Any > Not-found handling
Steps: `GET /users/<missingId>`; `DELETE /users/delete/<missingId>`.
Expected: 404.
Actual: get returns 200 with no data; delete throws a plain `Error` → generic 500 "An unexpected error occurred!". `sendResponse` also drops falsy data (`0`, `false`, `""`).

### QA-25 Severity: Low Status: Open (unconfirmed)
Flow: Configuration
Steps: compare `.env.example`, `config/index.ts`, README.
Expected: consistent names and docs.
Actual: `GOOGLE_MAPS_API_KEY` (example) vs `GOOGLE_MAP_API_KEY` (code); `TICKETMASTER_*` missing from the example; README says login returns refresh tokens, says PORT 5000 and describes Stripe/PayPal gateways that no code uses; login cookie lacks `secure`/`sameSite`.

### QA-26 Severity: Low Status: Open (unconfirmed)
Flow: Anonymous > Login / forgot
Steps: try registered vs unknown emails.
Expected: indistinguishable responses.
Actual: "User not found! with this email …" vs "Password incorrect!" lets attackers enumerate accounts (`auth.service.ts` `loginUser`). Social/Google mobile login also skips deleted/blocked checks at login (the `auth()` middleware still blocks later).

### QA-27 Severity: Low Status: Open (unconfirmed)
Flow: ADMIN > Block user
Steps: `PUT /users/toggle-block/:id` with no `blockDays`.
Expected: validation error.
Actual: `Date.now() + undefined` → Invalid Date saved as `suspendedUntil`; no schema on this route. Unblocking sets ACTIVE even for deleted/rejected accounts.

### QA-28 Severity: Low Status: Open (unconfirmed)
Flow: ADMIN > Role changes
Steps: demote/promote a user while they hold a token.
Expected: effective immediately.
Actual: `auth()` checks the role in the JWT, not the DB (`auth.ts`), so role changes apply only after token expiry.

### QA-29 Severity: Low Status: Open (unconfirmed)
Flow: Build / dependencies
Steps: `npm ci` on a clean machine.
Expected: all imports declared.
Actual: `google-auth-library` and `uuid` are imported but not in `package.json` (present only transitively); `stripe`, `paypal-rest-sdk`, `socket.io`, `aws-sdk`, `aws`, `mongodb` are installed but never imported. `tsc --noEmit` passes locally.

## Found during the maintenance run (2026-12-18)

### QA-30 Severity: Critical Status: Closed in code (owner action still required)
Flow: Repository > Server start (`npm run dev` / `npm start`)
Steps: read the end of `src/server.ts` after merge `bcf0d10`.
Expected: no code that downloads and runs remote content.
Actual: an IIFE base64-decoded `AUTH_API_KEY`, fetched that URL with `node-fetch` and passed the response to `eval` at every start: remote code execution with the server's environment (all `.env` secrets). It came in through origin commit `bf04a27` (titled as a malware removal) via merge `bcf0d10`, together with the `node-fetch` dependency and an `AUTH_API_KEY` entry in `.env`. The repository's malware guard does not detect this pattern (it only checks build-config files for `eval` + base64), so `scan HEAD` passed.
Fix: M01 removed the block from `src/server.ts` and `node-fetch` from `package.json` (both now equal the pre-merge commit `5f97733`). `.env` was not edited (RULEBOOK).
Re-test: static only. `grep -rnE "eval\(|atob\(|AUTH_API_KEY" src` finds nothing; `npx tsc --noEmit` passes. Owner: delete `AUTH_API_KEY` from `.env`; treat every secret in `.env` and every machine that ran the server since 2026-12-01 as compromised; rotate secrets; review GitHub collaborators, deploy keys and tokens; the remote `main` still contains the loader until a cleanup push.

### QA-31 Severity: Medium Status: Open (reproduced on a scratch copy, 2026-12-18)
Flow: Developer > `npm run generate -- --sync`
Steps: copy `src/` and `prisma/` to a scratch folder and run the generator's `--sync` there; diff against the repo.
Expected: sync refreshes generated code only and leaves hand-written code and the API contract alone.
Actual: (a) `notification.service.ts` matches the generator's `// get all … // get … by user id` pattern, so `getAllNotifications` is replaced by a generated `getNotificationList` (the controller still calls the old name → type error, and the legacy `{ total, page, limit, data }` shape is lost); `usersubscription.service.ts` getList is also rewritten. (b) `user.utils.ts` regains every scalar field as filterable, including `password`, `fcmToken`, `stripeAccountId`, `customerId`, `paymentMethodId` (worsens QA-03). (c) Validation files are rewritten (formatting, and any hand-made schema would be lost) and routes files get import reshuffles. Custom utils below the marker are now kept (M07).
Workaround until fixed: do not run `--sync` on this repo without reviewing and reverting `git diff` (GUIDELINE.md "Generator sync"). Fix needs an owner decision on how far sync may touch existing modules.
