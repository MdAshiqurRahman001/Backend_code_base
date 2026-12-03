# PRD — Backend Starter (as-built)

> **Provenance.** Generated 2026-12-01 by **static code reading** of this repo (`src/`, `prisma/`, `README.md`, `.env.example`). There is **no client** and no client chat: nothing here is a client wish. Every requirement below is *what the code is built to do*; "Done when" lines describe the intended behaviour implied by the code and README. The app has **never been run**, so none of it is confirmed working (see [QA_issues.md](QA_issues.md)).
> Workflow Step 1 (requirement collection), the human PRD read-through and Step 4 (client approval) are **needs owner**. See [WORKFLOW_STATUS.md](WORKFLOW_STATUS.md).

## 1. Overview and goals

A reusable backend starter (Express + TypeScript + Prisma on MongoDB) to be copied as the fixed stack for new client projects. Goals evident from the code:

- Ready-made user accounts with email/password and social sign-in, role-based access, and OTP email verification.
- Ready-made building blocks: notifications (database + Firebase push), subscription plans, real-time chat over WebSocket, file upload, scheduled jobs, a module generator for new Prisma models.

For a real project, this PRD/User Journey is replaced by the client's; the starter stays as the stack (Step 5/6/9 re-run on top of it).

## 2. User roles

| Role | How obtained | Notes |
|---|---|---|
| Anonymous | no token | can register, log in, reset password, read user list (as built), send support message |
| USER | default on register / social login | `UserRole.USER` |
| ADMIN | seeded super admin on startup (`src/app/db/db.ts`) | `UserRole.ADMIN`; the register API currently also accepts `role` from the request (QA-05) |

## 3. Features and acceptance criteria

Each criterion is "Done when…". Items marked ⚠ are known/suspected to deviate in code (see QA ids).

### F1 Registration and email verification
- A visitor registers with email, password, optional fullName/phone/lat/lon. A unique username is generated from the full name.
- An OTP is emailed; the account is unverified until the OTP is confirmed.
- Done when: a duplicate email is rejected; the password is stored hashed; the registering client never receives the OTP or the hash in the response; only role USER can be self-assigned. ⚠ QA-05, QA-06, QA-14

### F2 Login / logout / profile
- Done when: correct email+password of a verified, non-deleted user returns an access token; an unverified user gets a new OTP and a 403; `GET /auth/profile` returns the caller's non-sensitive profile; logout clears the cookie. ⚠ QA-02, QA-26

### F3 Password management
- Change password (logged in), forgot password (OTP by email), resend OTP, verify OTP, reset password.
- Done when: change-password succeeds with the right old password; reset-password works **only** after a valid OTP check for that email; OTPs expire (5 min login/resend, 10 min register/forgot). ⚠ QA-01, QA-12, QA-14

### F4 Social login (Google, Facebook)
- Web redirect flow and mobile token flow for both providers; creates a verified user and links a `SocialAccount`.
- Done when: a valid provider token/code returns an app token; Google web flow only creates role USER (`ALLOWED_GOOGLE_ROLES`); an existing password account is not silently taken over by Facebook (conflict error). ⚠ QA-17

### F5 User management
- List/search/filter/paginate users, get by id, update own profile (with image), soft-delete, block/unblock for N days, approve/reject (admin), upload a photo, support message to admin email.
- Done when: only ADMIN can delete/block/approve/reject; user data returned never includes password hash, OTP or tokens; profile update keeps the existing image when none is sent. ⚠ QA-03, QA-07, QA-18, QA-19, QA-23, QA-24, QA-27

### F6 Notifications
- Stored per user; push via Firebase when an FCM token exists. List own, unread, mark all read, delete; admin group broadcast; direct send.
- Done when: a user sees and deletes only their own notifications; sending requires an authorised caller (README documents `send-noti` as public — **owner decision**, Q-4). ⚠ QA-10, QA-11

### F7 Subscription plans (admin) and user subscriptions
- Admin CRUD for plans; a user subscribes to one active plan at a time for one month, cancels it; a daily job expires finished subscriptions.
- Done when: a subscription becomes ACTIVE/PAID only after a verified payment; a user can read/modify/cancel only their own subscription. ⚠ QA-08, QA-09, QA-20

### F8 Real-time chat and presence (WebSocket)
- Authenticate with JWT, 1-to-1 messages with rooms, chat history, unread counts, message list, online users, location update.
- Done when: every event except `authenticate` requires an authenticated socket; a user only reads their own rooms. ⚠ QA-15, QA-16

### F9 File upload
- Single image upload to Cloudinary (DigitalOcean Spaces helper also exists).
- Done when: only authenticated users upload; size/type are limited. ⚠ QA-23

### F10 Platform behaviour
- Global rate limit, central error format, request validation (zod), scheduled jobs (inactive users after 3 months, un-suspend users, expire subscriptions), super-admin seeding, module generator (`npm run generate`).
- Done when: the server stops on SIGTERM/SIGINT; secrets come from `.env` only. ⚠ QA-13, QA-21, QA-22

## 4. Non-functional requirements (as built / evident)
- Stack fixed: Node, Express 4, TypeScript (strict), Prisma 6, MongoDB, zod, ws.
- Rate limit 2000 requests / 15 min / IP.
- CORS allows only `http://localhost:3000` and `:3001` (change per project).
- Deployment config present for Vercel (`vercel.json`) — conflicts with WebSocket and cron needs (QA-21, Q-6).
- No automated tests exist (`npm test` is a placeholder).

## 5. Out of scope (not implemented)
- Any frontend or mobile app: this repo is backend only.
- Stripe / PayPal payment flows: keys and SDKs exist, **no code calls them**.
- Follow and FriendRequest features: Prisma models only, no module.
- Refresh tokens (config names exist; README claims them; code issues only an access token).
- Ticketmaster, Google Maps and AI integrations (config keys only).

## 6. Assumptions
- A1: Backend is a starter, so features above are generic, not client-specific.
- A2: MongoDB is the only database (Prisma `provider = "mongodb"`).
- A3: Tokens are sent raw in the `Authorization` header (see QA-02).

## 7. Open questions (need owner)
- Q-1 Who is the target client/product, and which starter features stay or go?
- Q-2 Should `GET /users` and `GET /users/:id` be public (README says so) or restricted, and which fields may be returned?
- Q-3 Should self-registration ever allow ADMIN? (Assumed no.)
- Q-4 Should `POST /notifications/send-noti` be public (README) or admin/system only?
- Q-5 Which payment provider (Stripe/PayPal) and flow should confirm a subscription?
- Q-6 Deployment target: Vercel serverless cannot hold WebSocket connections or cron — is a long-running host intended?
- Q-7 (withdrawn: this repo is backend only; no frontend/app is planned here).
- Q-8 Token format: raw `Authorization: <jwt>` or `Bearer <jwt>`? Cookie or header?
- Q-9 Should the existing hard-coded email/Firebase credentials be rotated and moved to `.env`? (Owner action, see QA-13.)
