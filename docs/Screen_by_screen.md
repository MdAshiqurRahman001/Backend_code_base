# Screen by Screen (planned client surfaces)

> Generated 2026-12-01 from [User_journey.md](User_journey.md) and [System_Design.md](System_Design.md) §5. **This repo is backend only**: no frontend or app is built or planned here, so there are no UI screens. Each entry below is a client-facing surface of the API (what a separate client would call), kept so every journey step maps to something. No UI route was invented. "Data" says whether the API is real (implemented in code) or demo (none).

Common states for every screen: loading (request pending), error (envelope `message` + optional `errorCode`), 401/403 (not logged in / forbidden), 429 (rate limit message). Per-screen **Empty** states are given below where the screen shows data; form-only screens have none.

| ID | Screen | Roles | Journey | APIs | Data |
|---|---|---|---|---|---|
| SC-01 | Register | Anonymous | J-A1 | `POST /users` | real |
| SC-02 | Verify email (OTP) | Anonymous | J-A1, J-A3 | `POST /auth/verify-otp`, `POST /auth/resend-otp` | real |
| SC-03 | Login (email + social) | Anonymous | J-A2, J-A4 | `POST /auth/login`, `GET /auth/google`, `GET /auth/facebook`, `POST /auth/google-login`, `POST /auth/facebook-login`; callbacks redirect to the frontend | real |
| SC-04 | Forgot password | Anonymous | J-A3 | `POST /auth/forgot-password` | real |
| SC-05 | Reset password | Anonymous | J-A3 | `POST /auth/reset-password` (after SC-02) | real |
| SC-06 | Profile and account | USER, ADMIN | J-U1, J-U6 | `GET /auth/profile`, `PUT /users/profile`, `DELETE /users/delete/:id` | real |
| SC-07 | Change password | USER, ADMIN | J-U2 | `PUT /auth/change-password` | real |
| SC-08 | Plans and my subscription | USER | J-U3 | `GET /subscriptionoffers`, `POST /usersubscriptions/:id`, `GET /usersubscriptions/get/by/userId`, `PUT /usersubscriptions/cancel/:id` | real (payment step not implemented) |
| SC-09 | Notifications | USER; ADMIN for broadcast | J-U4, J-AD4 | `GET /notifications/get-noti`, `/unread-noti`, `PATCH /read-noti`, `DELETE /delete-noti/:id`, admin `POST /send-group-noti` | real |
| SC-10 | Chat | USER, ADMIN | J-U5 | WebSocket events (see System_Design §5), `POST /users/upload-photo` | real |
| SC-11 | Admin: users | ADMIN | J-AD2 | `GET /users`, `PUT /users/approve-users/:id`, `/reject-users/:id`, `/toggle-block/:id` | real |
| SC-12 | Contact support | Anonymous, USER | J-A5 | `POST /users/support/message` | real |
| SC-13 | Admin: plans and subscriptions | ADMIN | J-AD3, J-AD5 | `POST/PUT/DELETE /subscriptionoffers`, `GET /usersubscriptions` | real |

## Per-screen detail

### SC-01 Register
Purpose: create an account. Roles: Anonymous. Content: email, password, optional name/phone/location. Actions: submit → SC-02. States: loading on submit; error `EMAIL_ALREADY_EXISTS` or field errors; empty: n/a (form). Criteria: Done when duplicate email shows `EMAIL_ALREADY_EXISTS`; response contains no OTP/hash (⚠ QA-06); role cannot be chosen (⚠ QA-05).

### SC-02 Verify email (OTP)
Purpose: confirm email / confirm reset. Roles: Anonymous. Content: 4-digit code input, resend. Actions: verify (token is returned), resend. States: loading; error `INVALID_OTP`; empty: n/a (form). Criteria: Done when a wrong/expired code shows `INVALID_OTP`; resend issues a new code. ⚠ QA-14.

### SC-03 Login
Purpose: sign in. Roles: Anonymous. Content: email/password, Google, Facebook buttons. Actions: submit; on `EMAIL_NOT_VERIFIED` go to SC-02; store the token and send it on later calls (format per QA-02 / Q-8). States: loading; error `USER_NOT_FOUND`, `INVALID_PASSWORD`, `EMAIL_NOT_VERIFIED`, `INVALID_OAUTH_STATE`, `SOCIAL_LOGIN_CONFLICT`; empty: n/a. Criteria: Done when each error code maps to a message.

### SC-04 / SC-05 Forgot and reset password
Purpose: recover access. Roles: Anonymous. Content: email → code (SC-02) → new password. Actions: request code, verify, set password. States: loading; error `USER_NOT_FOUND`, `INVALID_OTP`, `OTP_VERIFICATION_REQUIRED`; empty: n/a. Criteria: Done when reset is impossible without a verified code (⚠ QA-01).

### SC-06 Profile and account
Roles: USER, ADMIN. Content: profile fields, image, delete-account action. Actions: view, edit, upload image, delete account. States: loading; error `USER_NOT_FOUND`; empty: no profile image/phone shown as blank. Criteria: Done when saving without a new image keeps the current one (⚠ QA-18) and delete only affects the caller's own account (⚠ QA-07).

### SC-07 Change password
Roles: USER, ADMIN. Content: old password, new password (≥ 8 chars). Actions: submit. States: loading; error `INVALID_OLD_PASSWORD`; empty: n/a (form). Criteria: Done when old+new password succeeds (⚠ QA-12).

### SC-08 Plans and my subscription
Roles: USER. Content: plan cards (name, type, price, facilities, details), active subscription with end date, cancel. Actions: subscribe, cancel. States: loading; error `SUBSCRIPTION_ALREADY_ACTIVE`, `SUBSCRIPTION_OFFER_UNAVAILABLE`, `SUBSCRIPTION_NOT_ACTIVE`; empty: no plans / no active subscription. Criteria: Done when subscribing needs a verified payment (⚠ QA-08), and "subscribe" works from this screen (⚠ QA-20).

### SC-09 Notifications
Roles: USER; ADMIN for the compose form. Content: paged list, unread badge, mark-all-read, delete one; admin compose form (title, body, recipients). Actions: read, delete, broadcast. States: loading; error; empty: no notifications. Criteria: Done when a user cannot see/delete others' notifications (⚠ QA-11).

### SC-10 Chat
Roles: USER, ADMIN. Content: conversation list with unread counts, thread, image attach, online indicator. Actions as J-U5. States: connecting / disconnected socket; loading history; empty: no conversations, no messages yet; error: the server sends no error event for bad input, so the client must time out. Criteria: Done when only authenticated sockets can query (⚠ QA-15/16).

### SC-11 Admin: users
Roles: ADMIN. Content: searchable, filterable, paged table; approve/reject/block actions. Actions: search, filter, approve, reject, block/unblock (days). States: loading; error `USER_NOT_FOUND`; empty: no users match the filters. Criteria: Done when responses omit sensitive fields (⚠ QA-03) and only ADMIN can act (⚠ QA-07).

### SC-12 Contact support
Roles: Anonymous, USER. Content: name, email, phone, message. Actions: send. States: loading; success "Message sent to admin"; error (all fields required, send failure); empty: n/a (form). Criteria: Done when input is validated and rate-limited (⚠ QA-23).

### SC-13 Admin: plans and subscriptions
Roles: ADMIN. Content: plan CRUD form and list; all-subscriptions list. Actions: create, edit, delete plan; list subscriptions with filters. States: loading; error `SUBSCRIPTION_OFFER_NOT_FOUND`; empty: no plans / no subscriptions. Criteria: Done when only ADMIN can list all subscriptions (⚠ QA-09).

## Coverage check
Every journey step J-A1…J-AD5 maps to SC-01…SC-13 above. Every API listed exists in System_Design §5. Not covered by any screen: `GET /users/:id` (used for a profile view, none planned), `GET /subscriptionoffers/get/by/userId`, `POST /notifications/send-noti` — **needs owner** to say whether they get a screen.

## Open questions
- Which of the uncovered endpoints are kept?
