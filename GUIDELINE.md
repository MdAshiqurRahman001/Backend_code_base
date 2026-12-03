# GUIDELINE

How-to conventions. Created 2026-12-01 from the code (static read). Rules that must never be broken are in [RULEBOOK.md](RULEBOOK.md).

## Global
- Read order for any task: `CLAUDE.md` → `docs/TASKS.md` → the docs the task names → this file and the RULEBOOK.
- Reference code as `path:line`. Keep messages and commit summaries short and factual.
- Report outcomes honestly: show failing output, say what was skipped.
- A doc change comes with the code change that caused it, in the same task.

## Backend (code at the repo root)

Paths are relative to the repo root.

### Adding a feature module
1. Add or change the model in `prisma/schema.prisma`, then `npx prisma db push` and `npx prisma generate`.
2. Either run `npm run generate "ModelName"` (scaffolds routes/controller/service/validation/utils and registers it in `src/app/routes/index.ts`) or copy a comparable module by hand (e.g. `subscriptionoffer`).
3. Review the generated code: the scaffold has no ownership checks, returns full rows, and accepts arbitrary filters. Fix those before use.
4. Document the new endpoints in `docs/System_Design.md` §5, the screen in `docs/Screen_by_screen.md`, the task in `docs/TASKS.md`.

### Module file template (mandatory style)
Source of truth: `src/app/modules/subscriptionoffer/`. Replace `Xyz`/`xyz` with the module name (lower-case file names, PascalCase in Prisma and types). Rule: [RULEBOOK.md](RULEBOOK.md) "Mandatory module structure and code style".

- **`xyz.routes.ts`**: `const router = express.Router();`, one line per route, then `export const xyzRoutes = router;`. Middleware order: `auth(...)` → `validateRequest(xyzValidation.createSchema|updateSchema)` → `xyzController.handler`. Single quotes, no inline handlers. Standard routes: `POST /`, `GET /`, `GET /get/by/userId`, `PUT /:id`, `DELETE /:id`.
- **`xyz.controller.ts`**: one `// <action> Xyz` comment above each handler; each handler is `const name = catchAsync(async (req: Request, res: Response) => { const result = await xyzService.name(...); sendResponse(res, { statusCode: httpStatus.X, success: true, message: 'Xyz ... successfully', data: result }); });`. List handlers use `pick(req.query, ['limit','page','sortBy','sortOrder'])` and `pick(req.query, xyzFilterableFields)`. Create uses `httpStatus.CREATED`; the owner id comes from `req.user.id`. End with `export const xyzController = { ... };`.
- **`xyz.service.ts`**: arrow functions with a `// <action> Xyz` comment, Prisma through `import prisma from "../../../shared/prisma"`, expected failures as `throw new ApiError(httpStatus.NOT_FOUND, 'Xyz not found', 'XYZ_NOT_FOUND')`. List function = `paginationHelper.calculatePagination`, `searchTerm` OR over `xyzSearchAbleFields` with `mode: "insensitive"`, filters/range (`Min`/`Max`) into `AND`, return `{ meta: { total, page, limit }, data }`. Update reads the existing row first and uses `data.field ?? existing.field`. End with `export const xyzService = { ... };`.
- **`xyz.utils.ts`**: `IXyzFilterRequest` type, `BOOLEAN_FIELDS`, `toBoolean`, `NUMBER_FIELDS`, `toNumber`, `xyzSearchAbleFields`, `xyzFilterableFields` (in that order).
- **`xyz.validation.ts`**: `createSchema` and `updateSchema` with zod, every field carrying `required_error` / `invalid_type_error`, `.optional()` on every update field, `z.nativeEnum(...)` with `errorMap` for enums, `.strict()` on both, then `export const xyzValidation = { createSchema, updateSchema };`.
- Known drift (do not copy): `user.route.ts` has an inline `/support/message` handler and `subscriptionoffer.service.ts` has a commented-out block. New code follows the template above, not these.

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
Follow `user.services.ts` / `subscriptionoffer.service.ts`: `pick(req.query, filterableFields)`, `paginationHelper.calculatePagination`, build `AND` conditions, return `{meta:{page,limit,total}, data}`. Whitelist filter fields; never allow `password`, tokens or OTP fields.

### Config and env
Add the name to `.env.example`, read it in `src/config/index.ts`, document the **name** in System_Design §7. Never write values in docs. Do not edit `.env` unless the owner asks.

### Naming and style (as the code does it)
- Module folders: PascalCase for Auth/User/Websocket, lower-case for the rest; keep what exists.
- Services export an object (`userService`, `AuthServices`); controllers likewise.
- Prisma collection names are mapped with `@@map`.
- Emails: HTML templates in `src/shared/emailHTML.ts`, sending via `src/shared/emailSender.ts`.

### Testing and verification
- No automated tests exist. Verify with `npx tsc --noEmit` and by running the endpoint (`npm run dev`, then HTTP calls) against a **non-production** database.
- For WebSocket checks, connect with a `ws` client and send `{ "event": "authenticate", "token": "..." }` first.
- Do not claim a task done on type-check alone when its "Done when" is behavioural.

### Deployment
Not set up. See `docs/System_Design.md` §8 and TASKS T18.
