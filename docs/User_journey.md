# User Journey (as-built)

> Derived from [PRD.md](PRD.md) and the code on 2026-12-01 (static read, app never run). Steps describe what a client of the API sees; "Screen" ids refer to [Screen_by_screen.md](Screen_by_screen.md). No UI exists yet, so each screen is a planned client surface backed by existing APIs.

## How each role enters the system
- **Anonymous visitor:** no token; reaches the registration, login, forgot-password and support surfaces.
- **USER:** registers (J-A1) or signs in with email (J-A2) or Google/Facebook (J-A4). Social login creates the account on first use with role USER.
- **ADMIN:** signs in through the same login (J-A2) with the seeded super-admin account created at server start (`src/app/db/db.ts`). There is no admin sign-up flow; as built, `POST /users` also accepts `role` (QA-05).

## Role: Anonymous visitor

### J-A1 Register → verify email (F1) — screens SC-01, SC-02
1. Sees registration form; submits email, password, optional name/phone/location. `POST /users`.
2. Success: 201, "OTP sent to your email". Next: enter OTP.
3. Enters OTP. `POST /auth/verify-otp` → success returns a token and marks email verified.
4. Errors: email exists (400 `EMAIL_ALREADY_EXISTS`); invalid/expired OTP (400 `INVALID_OTP`); invalid body (zod 4xx); email sending failure (500).
5. Can request a new code: `POST /auth/resend-otp`.

### J-A2 Log in (F2) — SC-03
1. Submits email + password. `POST /auth/login`.
2. Success: token + userId/email/role; cookie `token` set.
3. Errors: unknown email (404 `USER_NOT_FOUND`); wrong password (400 `INVALID_PASSWORD`); unverified email → new OTP sent, 403 `EMAIL_NOT_VERIFIED` → go to J-A1 step 3. Inactive accounts are reactivated on login.

### J-A3 Forgot / reset password (F3) — SC-04, SC-05
1. Enters email. `POST /auth/forgot-password` → OTP emailed (10 min).
2. Enters OTP. `POST /auth/verify-otp` → success.
3. Enters new password. `POST /auth/reset-password` (email + password).
4. Errors: unknown email (404); invalid OTP; reset refused with 403 `OTP_VERIFICATION_REQUIRED` while an unverified OTP is pending.
5. ⚠ As built, step 3 succeeds for any email whose OTP is empty, even without steps 1–2 (QA-01).

### J-A4 Social login (F4) — SC-03
- Web: `GET /auth/google` (role=USER) or `GET /auth/facebook` → provider → callback → redirect to `FRONTEND_BASE_URL/auth/<provider>/callback?token=…`.
- Mobile: `POST /auth/google-login` or `/auth/facebook-login` with the provider token → app token.
- Errors: invalid state (400 `INVALID_OAUTH_STATE`), missing email permission (400 `FACEBOOK_EMAIL_REQUIRED`), account exists with password (400 `SOCIAL_LOGIN_CONFLICT`).

### J-A5 Contact support — SC-12
1. Fills name, email, phone, message. `POST /users/support/message`.
2. Success: "Message sent to admin". Error: missing field (400), mail failure (500).

## Role: USER (logged in)

### J-U1 View and edit profile (F2, F5) — SC-06
1. `GET /auth/profile` shows own data.
2. Edits name/phone/location/image. `PUT /users/profile` (multipart `image`, optional JSON in `data`).
3. Error: user not found (404). ⚠ image is cleared if not re-sent (QA-18).

### J-U2 Change password (F3) — SC-07
1. Enters old + new password. `PUT /auth/change-password`.
2. Error: wrong old password (401 `INVALID_OLD_PASSWORD`). ⚠ As built, this always fails (QA-12).

### J-U3 Browse and buy a subscription (F7) — SC-08
1. `GET /subscriptionoffers` lists plans (filter/search/price range).
2. Picks a plan and pays (payment step not implemented), then `POST /usersubscriptions/:offerId` with `paymentId`.
3. Success: 201, subscription active for one month.
4. Errors: offer missing (404), offer unavailable (400), already has an active subscription (400 `SUBSCRIPTION_ALREADY_ACTIVE`).
5. `GET /usersubscriptions/get/by/userId` shows own active subscriptions. `PUT /usersubscriptions/cancel/:id` cancels (400 if not active).

### J-U4 Notifications (F6) — SC-09
1. `GET /notifications/get-noti` (paged) and `/unread-noti`.
2. `PATCH /notifications/read-noti` marks all read. `DELETE /notifications/delete-noti/:id` removes one.

### J-U5 Chat (F8) — SC-10
1. Open WebSocket, send `authenticate` with token.
2. `messageList` → conversations with unread counts; `fetchChats` → history (marks read); `message` → send text/image URL; `unReadMessages`; `onlineUsers`; `location_update`.
3. Photo for a chat: `POST /users/upload-photo` (field `image`) → URL, then send it as `imageUrl`.
4. Error behaviour: invalid payloads are logged and ignored silently (no error event).

### J-U6 Delete account (F5) — SC-06
- `DELETE /users/delete/:id` soft-deletes (email anonymised, status DELETED). ⚠ not restricted to own/admin (QA-07).

## Role: ADMIN

### J-AD1 Sign in — as J-A2 with the seeded super admin.

### J-AD2 Manage users (F5) — SC-11
1. `GET /users` with search/filters/pagination.
2. `PUT /users/approve-users/:id` → ACTIVE + approved + in-app notification.
3. `PUT /users/reject-users/:id` → REJECTED, anonymised, rejection email.
4. `PUT /users/toggle-block/:id` with `blockDays` → suspended and FCM token cleared; again → unblocked.

### J-AD3 Manage subscription plans (F7) — SC-13
- `POST/PUT/DELETE /subscriptionoffers[/:id]`. Create requires plan name, type, price, integer duration.

### J-AD4 Broadcast notification (F6) — SC-09
- `POST /notifications/send-group-noti` with title, body, user ids → stored + pushed.

### J-AD5 View all subscriptions (F7) — SC-13
- `GET /usersubscriptions` (as built, any logged-in user can; QA-09).

## Contradictions / unclear items from the PRD
- Registration role: schema accepts `role` (QA-05); PRD intent is USER-only. Needs owner (Q-3).
- Public vs protected endpoints: README documents `GET /users` and `send-noti` as public (Q-2, Q-4).
- Subscription "duration" on the plan is stored but ignored when subscribing (always one month).
- Subscribe route exists with and without `:id`; only the `:id` form works (QA-20).
- README says login returns access + refresh tokens; code returns only an access token (Drift).
