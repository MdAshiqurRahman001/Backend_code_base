# System Design (as-built)

> Generated 2026-12-01 by static code reading. Documents what exists; it is not a proposal. The "compare 2–3 architectures, owner confirms" step of the workflow was **not performed** (needs owner, see §9). Env variables are listed by **name only**; never write values here.

## 1. Theme and colours
Not applicable: this repo is backend only.

## 2. Architecture
Modular monolith: one Express process serving REST under `/api/v1`, with a WebSocket server (`ws`) attached to the same HTTP server and `node-cron` jobs started in-process.

```
client ──HTTP──▶ app.ts (cors, rate-limit, cookie/json parsers, morgan)
                   └▶ /api/v1 routes/index.ts ─▶ module.routes ─▶ [auth][validateRequest] ─▶ controller ─▶ service ─▶ Prisma ─▶ MongoDB
client ──WS────▶ server.ts ─▶ Websocket/websocket.server.ts ─▶ Prisma
server.ts ─▶ startCrons() (shared/cron.ts)        shared/prisma.ts ─▶ initiateSuperAdmin()
errors ─▶ middlewares/globalErrorHandler.ts  (ZodError, ApiError, Prisma errors)
```

Layout (matches `README.md`): `src/app/{db,middlewares,modules,routes}`, `src/config`, `src/errors`, `src/helpars` (sic), `src/interfaces`, `src/shared`, `prisma/schema.prisma`. REST modules (since 2026-12-18, all lowercase, exactly five files `<name>.controller.ts`, `.routes.ts`, `.service.ts`, `.utils.ts`, `.validation.ts`): `auth/`, `user/`, `notification/`, `subscriptionoffer/`, `usersubscription/`, each registered once in `src/app/routes/index.ts`. Controllers read the request and call `<name>Service`; services own the workflows and Prisma; utils hold helpers (e.g. `auth.utils.ts`: OTP, JWT signing, Google OAuth client, social callback URL; `notification.utils.ts`: FCM message builder). `Websocket/websocket.server.ts` is WebSocket-only and keeps its own layout. Rule: RULEBOOK.md Backend.

## 3. Tech stack
Node (dev machine v24), TypeScript 5 strict (`commonjs`, `rootDir src`, `outDir dist`), Express 4, Prisma 6 (`prisma-client-js`, MongoDB), zod, jsonwebtoken (HS256), bcrypt, multer (memory), Cloudinary + DigitalOcean Spaces (S3), nodemailer (Gmail SMTP), firebase-admin (FCM push), ws, node-cron, express-rate-limit, morgan, axios, google-auth-library.
Installed but never imported by `src/`: stripe, paypal-rest-sdk, socket.io, aws-sdk, aws, mongodb (nodemon is a dev tool, also unused by scripts).
Imported but **not declared** in `package.json` (resolve only through transitive installs): `google-auth-library`, `uuid` (QA-29).
Scripts: `dev` (ts-node-dev), `build` (tsc), `start` (`node ./dist/server.js`), `generate` (module scaffolder), `postinstall` (`prisma generate`).

## 4. Database schema (MongoDB via Prisma)
All ids are `ObjectId` (`@map("_id")`). Collections in parentheses.

| Model (collection) | Key fields | Relations / indexes |
|---|---|---|
| User (`users`) | email (unique), password?, fullName?, userName?, phoneNumber?, profileImage?, coverImage?, role (USER\|ADMIN, default USER), status (default ACTIVE), flags isSocialLogin/emailVerified/isBlocked/isDeleted/isApproved/isProfileComplete?, lat/lon (0.0), suspendedUntil?, lastLoginAt?, otp?, expirationOtp?, fcmToken?, onBoarding, accountLink?, stripeAccountId?, customerId?, paymentMethodId?, createdAt/updatedAt | has Follow, Notification, Room, FriendRequest, Subscriptionoffer, Usersubscription, SocialAccount |
| SocialAccount (`social_accounts`) | provider (GOOGLE\|FACEBOOK), providerId, userId | unique(provider, providerId); index userId; cascade on user delete |
| Follow (`Follow`) | followerId, followingId | unique(followerId, followingId); **no module** |
| Notification (`Notifications`) | userId, title, body, data?, read | index userId |
| Room (`rooms`) | senderId, receiverId | has Chat[] |
| Chat (`chats`) | roomId, senderId, receiverId, message?, imageUrl?, isRead | index(roomId, receiverId) |
| FriendRequest (`FriendRequests`) | senderId, receiverId, status (PENDING\|ACCEPTED\|REJECTED), ignore? | **no module** |
| Subscriptionoffer (`subscription_offers`) | createdBy, planName, planType, facilities[], price, duration (int), details?, status (UserStatus), isDeleted | index createdBy |
| Usersubscription (`user_subscriptions`) | userId, subscriptionOfferId, startDate, endDate, paymentId, duration?, paymentStatus (PENDING\|AUTHORIZED\|PAID\|CANCELLED\|FAILED), status (PENDING\|ACTIVE\|EXPIRED\|CANCELLED) | indexes userId, subscriptionOfferId |

Enums: UserRole {ADMIN, USER}; UserStatus {ACTIVE, INACTIVE, SUSPENDED, BLOCKED, DELETED, REJECTED}.
Notes: Room/Chat sender/receiver are plain ObjectIds (Chat has no User relation). Prisma on MongoDB uses `db push` (no migrations).

## 5. API contract

Base `/api/v1`. Success envelope: `{ success, message, meta?, data? }` (`shared/sendResponse.ts`; falsy `data` is omitted). Error envelope: `{ success:false, message, errorCode?, errorSources, stack? }` (`stack` only when `NODE_ENV=development`). Unknown path → 404 `API NOT FOUND!`. Root `GET /` → server running message.
"Auth" column = current code. `Auth` = valid JWT; `ADMIN` = JWT with role ADMIN; "Body" lists zod-validated fields.

### Auth (`/auth`)
| Method Path | Auth | Body / query | Success | Errors (code) |
|---|---|---|---|---|
| POST /login | – | email, password(≥8) | 200 `{userId,email,emailVerified,role,token}` + cookie `token` | 404 USER_NOT_FOUND, 400 INVALID_PASSWORD, 403 EMAIL_NOT_VERIFIED |
| POST /logout | – | – | 200 | – |
| GET /profile | Auth | – | 200 profile (no password/otp) | 404 |
| PUT /change-password | Auth | oldPassword, newPassword(≥8) | 200 | 401 INVALID_OLD_PASSWORD (⚠ QA-12) |
| POST /forgot-password | – | email (unvalidated) | 200 | 4xx/5xx if email unknown (`findFirstOrThrow`) |
| POST /resend-otp | – | email | 200 | 404 USER_NOT_FOUND |
| POST /verify-otp | – | email, otp(number) | 200 `{message, Token}` | 404, 400 INVALID_OTP |
| POST /reset-password | – | email, password | 200 | 404, 403 OTP_VERIFICATION_REQUIRED (⚠ QA-01) |
| GET /google?role=USER | – | role | 302 to Google | 400 INVALID_ROLE |
| GET /google/callback | – | code, state | 302 to `FRONTEND_BASE_URL/auth/google/callback?token=` | 400 INVALID_OAUTH_STATE |
| POST /google-login | – | token | 200 `{user,token}` | 400 |
| GET /facebook | – | – | 302 | – |
| GET /facebook/callback | – | code | JSON then redirect (⚠ QA-17) | 400 |
| POST /facebook-login | – | token | 200 `{token,user}` | 400 |

### Users (`/users`)
| Method Path | Auth | Body / query | Success | Errors |
|---|---|---|---|---|
| POST / | – | email, password?, fullName?, userName?, phoneNumber?, role?, lat?, lon? (strict) | 201 `{message,result}` (⚠ QA-05/06) | 400 EMAIL_ALREADY_EXISTS |
| GET / | – | searchTerm, id, createdAt, fullName, userName, email, phoneNumber, password, role, status, lat, lon, updatedAt, isSocialLogin, emailVerified, isBlocked, isDeleted, isApproved, isProfileComplete, page, limit, sortBy, sortOrder | 200 `{meta,data}` full user rows (⚠ QA-03) | – |
| GET /:id | – | – | 200 user or empty | – |
| PUT /profile | Auth | multipart `image` + fields (strict; JSON may be in `data`) | 200 user | 404 |
| DELETE /delete/:id | Auth (⚠ QA-07) | – | 200 | 500 on missing |
| PUT /toggle-block/:id | Auth (⚠ QA-07) | blockDays | 200 `{action,...}` | – |
| POST /support/message | – | email, name, phone, message (presence check in `userService.sendSupportMessage`) | 200 `{success,message}` | 400/500 legacy body `{error}` (not the error envelope; T16) |
| POST /upload-photo | Auth (multer runs first) | multipart `image` | 200 URL | 400 NO_FILE_UPLOADED |
| PUT /approve-users/:id | ADMIN | – | 200 | 404 |
| PUT /reject-users/:id | ADMIN | – | 200 | 404 |

### Notifications (`/notifications`)
| Method Path | Auth | Body | Success |
|---|---|---|---|
| POST /send-noti | – (⚠ QA-10) | title, body, data?, read? (strict) + userId, deviceToken read from body but **not in schema** | 200 |
| GET /all-noti | Auth (⚠ QA-11) | page… | 200 all notifications |
| GET /get-noti | Auth | page… | 200 own |
| GET /unread-noti | Auth | – | 200 own unread |
| PATCH /read-noti | Auth | – | 200 marks own read |
| POST /send-group-noti | ADMIN | title, body, users[] (unvalidated) | 200 |
| DELETE /delete-noti/:id | Auth (⚠ QA-11) | – | 200 |

### Subscription offers (`/subscriptionoffers`)
| Method Path | Auth | Body / query | Success |
|---|---|---|---|
| POST / | ADMIN | planName, planType, price, duration(int), facilities?, details?, status?, isDeleted? | 201 |
| GET / | Auth | searchTerm, filters, `*Min/*Max` ranges, paging | 200 `{meta,data}` (includes deleted/inactive) |
| GET /get/by/userId | Auth | – | 200 offers created by caller |
| PUT /:id | ADMIN | any create field optional (strict) | 200 (`status`/`isDeleted` not applied by service) |
| DELETE /:id | ADMIN | – | 200 hard delete |

### User subscriptions (`/usersubscriptions`)
| Method Path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| POST /:id | Auth | paymentId (required), subscriptionOfferId? | 201 ACTIVE+PAID, 1 month | 404 SUBSCRIPTION_OFFER_NOT_FOUND, 400 …UNAVAILABLE / SUBSCRIPTION_ALREADY_ACTIVE (⚠ QA-08) |
| POST / | Auth | as above | ⚠ no offer id → fails (QA-20) | |
| GET / | Auth (⚠ QA-09) | filters, paging | 200 all subscriptions | |
| GET /get/by/userId | Auth | – | 200 own ACTIVE with offer | |
| PUT /:id | Auth (⚠ QA-09) | paymentId?, endDate?, paymentStatus?, status? | 200 | 404 SUBSCRIPTION_NOT_FOUND |
| PUT /cancel/:id | Auth | – | 200 | 404 …_FOR_USER, 400 SUBSCRIPTION_NOT_ACTIVE |

### WebSocket (same host/port as HTTP, no path)
Client → server JSON `{event, ...}`: `authenticate{token}`, `message{receiverId,message?,imageUrl?}`, `fetchChats{receiverId}`, `unReadMessages{receiverId}`, `messageList`, `onlineUsers`, `location_update{lat,lon}`.
Server → client: `userStatus` (broadcast to all), `message{chat}`, `fetchChats[]`, `unReadMessages{messages,count}` / `noUnreadMessages`, `messageList[]`, `onlineUsers[]`, `error`. No error event for most invalid input.

## 6. Authentication and authorization
- Access token: JWT HS256 signed with `JWT_SECRET`, payload `{id,email,role}`, lifetime from `EXPIRES_IN`. Sent raw in `Authorization` header (no `Bearer ` handling). Login also sets an httpOnly `token` cookie that the middleware does **not** read.
- `auth(...roles)` (`src/app/middlewares/auth.ts`): verifies token, loads user, rejects missing/deleted/suspended/BLOCKED, then checks role **from the token**.
- `optionalAuth` exists but is not used by any route. `checkUserActivity` exists but is disabled in `app.ts`.
- Passwords: bcrypt, rounds from `BCRYPT_SALT_ROUNDS` (fallback 12 in some paths; register uses the env value directly).
- OTP: 4-digit, stored on the user with expiry.
- Google OAuth state: JWT signed with `JWT_SECRET`, 10 min. Allowed web roles: USER only.
- Super admin seeded at every startup if missing (fixed email and password defined in source; see QA-13).

## 7. Environment variables (names only)
Used by code: `DATABASE_URL` (Prisma), `NODE_ENV`, `PORT`, `BCRYPT_SALT_ROUNDS`, `JWT_SECRET`, `EXPIRES_IN`, `REFRESH_TOKEN_SECRET`, `REFRESH_TOKEN_EXPIRES_IN`, `RESET_PASS_TOKEN`, `RESET_PASS_TOKEN_EXPIRES_IN`, `RESET_PASS_LINK`, `EMAIL`, `APP_PASS`, `DO_SPACE_ENDPOINT`, `DO_SPACE_ACCESS_KEY`, `DO_SPACE_SECRET_KEY`, `DO_SPACE_BUCKET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `FRONTEND_BASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_CALLBACK_URL`, `GOOGLE_MAP_API_KEY`, `TICKETMASTER_BASE_URL`, `TICKETMASTER_API_KEY`, `AI_API_KEY`.
Drift vs `.env.example`: `.env.example` has `GOOGLE_MAPS_API_KEY` (code reads `GOOGLE_MAP_API_KEY`) and `ENVIRONMENT_VARIABLE` (unused); it lacks `TICKETMASTER_*`. `EMAIL`/`APP_PASS` are read by config but the mailer does not use them (it has hard-coded credentials, QA-13). PayPal base URL switches on `NODE_ENV === 'live'`.
`FRONTEND_BASE_URL` is read through `config.frontend_base_url` (since 2026-12-18).
**`AUTH_API_KEY` is present in `.env` but is not a project variable:** it fed the remote-code loader removed in M01 (QA-30). The owner should delete it from `.env`; do not add it to `.env.example`.
Firebase credentials are **not** env-based: they are an object in `src/shared/serviceAccount.ts` (QA-13).
Policy: `.env` is tracked in git on purpose (RULEBOOK.md); `.env.example` is kept too.

## 8. Deployment
- `vercel.json` routes everything to `dist/server.js` via `@vercel/node` (serverless). Build: `npm run build`; start: `npm start`.
- Conflict: WebSocket connections, in-process cron and the restart-on-signal logic in `server.ts` do not fit serverless (QA-21, Q-6). Not deployed or tested; CI/CD not set up (Step 12 not started).

## 9. Open questions (need owner)
- Confirm the modular-monolith architecture or choose another (workflow Step 5 comparison not done).
- Deployment target: long-running server vs Vercel serverless (PRD Q-6).
- Payment provider and flow (PRD Q-5); refresh-token design (PRD Q-8).
- Move Firebase and SMTP credentials to env/secret storage and rotate them (PRD Q-9).
- Does the `GOOGLE_MAP_API_KEY` / `GOOGLE_MAPS_API_KEY` name need aligning (code or `.env.example`)?
