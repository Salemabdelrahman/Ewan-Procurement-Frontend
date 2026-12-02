# Project analysis: Ewan Procurement web client

> The complete description of this project for a new developer, a reviewer or an AI assistant.
> When something changes, update the section and add a row to the change log.

**Last updated:** 2026-11-24

## 1. Context

- Frontend of the **Procurement & Inventory Management System**. The roadmap (phases 0-10,
  releases R1-R3) is the manager's README for the whole system.
- The manager asked for: a professional structure (clean architecture, modular), shared
  components (login, file preview, interceptors, popups, ...), and a design close to the other
  Ewan systems.
- No backend exists yet. Development builds use in-memory gateways; production builds answer
  "the sign-in service is not connected" and never fake a login.

## 2. Architecture

| Layer             | May import                     | Contains                                             |
| ----------------- | ------------------------------ | ---------------------------------------------------- |
| `shared/ui`, etc. | `shared` (not `business`)      | UI kit, utils, models. No application services       |
| `shared/business` | `shared`                       | Display components with procurement meaning          |
| `core`            | `shared/ui`, environments      | Auth, HTTP, errors, i18n, release switches           |
| `layouts`         | `core`, `shared`               | Application shells and navigation                    |
| `features/<name>` | `core`, `shared`, its own code | One module                                           |
| `composition`     | everything                     | Gateway providers, module routes, development routes |
| `app.*.ts`        | everything                     | Bootstrap                                            |

Enforced by `eslint-plugin-boundaries` in `eslint.config.mjs`.

### Inside a feature

| Folder           | Contains                                                             |
| ---------------- | -------------------------------------------------------------------- |
| `domain`         | Types and rules in plain TypeScript                                  |
| `application`    | Signal stores and flows, plus the gateway (abstract class) they need |
| `infrastructure` | Gateway implementation: HTTP calls and mapping from the API model    |
| `presentation`   | Pages and components                                                 |

A small feature leaves out the folders it does not need.

### Add a module

1. Create `features/<name>/<name>.routes.ts`.
2. Set `load` for the module in `composition/module-routes.ts`. Until then it shows "coming soon".
3. Add `public/i18n/<name>/ar.json` and `en.json` and `provideTranslocoScope('<name>')`.
4. Provide its gateway in `composition/gateways.ts` and `gateways.development.ts`.

The menu entry already exists in `layouts/main-layout/navigation.ts`.

## 3. HTTP

Interceptors, outermost first. All of them act on our API only; no header reaches another host.

| Interceptor  | Job                                                                |
| ------------ | ------------------------------------------------------------------ |
| loading      | Global progress bar (`SKIP_LOADING` to opt out)                    |
| error        | Every failure becomes an `AppError`; failed commands show a toast  |
| correlation  | `X-Correlation-Id`                                                 |
| language     | `Accept-Language`                                                  |
| idempotency  | `Idempotency-Key` when the caller uses `withIdempotencyKey()`      |
| unauthorized | On 401: one shared refresh, then repeat; otherwise end the session |
| retry        | GET only, after 0 / 502 / 503 / 504                                |
| auth token   | `Authorization: Bearer`                                            |

- `mapHttpError` reads RFC 7807 ProblemDetails and the `{ IsSuccess, FailedReason, Message }`
  envelope of the existing ERP APIs. Bodies of 5xx answers are never displayed.
- Use `HANDLE_ERROR_LOCALLY` when the page shows the error. For `CONCURRENCY_CONFLICT`
  call `dialogs.resolveConflict()`.
- XHR is used instead of Fetch because Fetch cannot report upload progress.

## 4. Authentication

- `AuthGateway` is the port. `LoginFlow` handles credentials, code and forced password change.
- "Remember me" uses localStorage, otherwise sessionStorage. Only `SessionStorage` knows this,
  so moving to HttpOnly cookies changes one class.
- Guards: `authGuard`, `guestGuard`, `permissionGuard(code)`, `releaseGuard(release)`,
  `unsavedChangesGuard`. `*appCan="'code'"` hides elements. These are display rules; the server
  must check every command.
- Idle timeout warns one minute before the end. Sign-out in one tab signs out the others.
- `returnUrl` accepts only paths inside the application.

## 5. Shared components

| Group      | Components                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Forms      | button, icon-button, text, password, number, text-area, date, select, checkbox, switch, radio-group, otp                          |
| Popups     | `DialogService` (open, drawer, confirm, askReason, resolveConflict), `ToastService`, menu, tooltip                                |
| Files      | file-upload, attachment-list, `FilePreviewService`                                                                                |
| Data       | data-table, paginator, filter-bar, search-input, key-value                                                                        |
| Feedback   | spinner, progress-bar, skeleton, empty-state, error-state, alert, badge, status-page                                              |
| Navigation | page-header, breadcrumb, tabs, stepper, card, avatar, icon                                                                        |
| Business   | document-status-badge, integration-status, workflow-timeline, approval-actions, quantity-breakdown, money, quantity, masked-value |

Rules: form components work with Signal Forms (`[formField]`) or `[(value)]`; texts come from
translations; styles use semantic tokens and logical properties; every control has a label.

File preview never renders HTML or SVG and never trusts the content type from the server.

## 5a. Workflow cycle (same as the HR system)

The manager asked for the complete approval cycle of the HR system, in this order:

| Step                   | Screen (route)                                              | What it does                                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Organization        | `/organization` → `/:companyId/units` → `/:companyId/chart` | Companies with their managers; organization unit tree (add root, add child, edit, unique code, account code locked after creation); read-only chart with search, expand / collapse, zoom and the employees of a unit (manager first) |
| 2. Workflow management | `/approvals/definitions`                                    | Workflow cards; assign a request type from a searchable list; steps dialog (order, time limit, units, skip condition)                                                                                                                |
| 3. Workflow builder    | `/approvals/definitions/new`                                | Code, name, description; add steps; drag to reorder; time limit, skip condition, mandatory, units for "chosen units" steps; the same step can never follow itself; leaving with unsaved input asks first                             |
| 4. Pending requests    | `/approvals?requestCode=`                                   | Requests waiting for the user, grouped by type; details and workflow history; approve (optional comment), reject (reason required), reassign for managers                                                                            |
| 5. History             | `<app-workflow-request-actions>` on request lists           | History of every step (done, current, waiting, rejected, skipped, parallel tasks); submit for drafts, cancel for drafts and waiting requests                                                                                         |

Code: `features/organization`, `features/workflow` (pages, gateways, mocks in `composition/mock`) and the
shared pieces in `shared/business/workflow` (progress timeline, request actions, task card and group).
Admin pages need `admin.organization` / `admin.workflows`; the demo user has both.
The HR "step component" dialogs (a form opened by a step instead of approve) are not built: they are
specific to each HR request type.

## 6. Design

- Tokens in `src/styles/_tokens.scss`: primitives (raw values) and semantic names. Components use
  semantic names only.
- Brand `#a3257c`: the token of the Business and HR systems, and the closest to the logo pixels.
- Status colours of the company are used for fills and icons. Status text uses darker shades,
  because the originals are below WCAG AA as text.

## 7. Decisions

| Date       | Decision                                       | Reason                                                                                |
| ---------- | ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| 2026-11-24 | Angular CDK + own UI kit, PrimeNG removed      | PrimeNG 22 needs a paid licence; the manager asked for a free solution                |
| 2026-11-24 | Stay on Angular 22                             | Going below 22 was only needed for PrimeNG 21                                         |
| 2026-11-24 | Signal Forms, `httpResource` for reads         | Public API since Angular 22                                                           |
| 2026-11-24 | No NgRx and no microfrontend now               | One team and a modular-monolith backend; module borders allow Native Federation later |
| 2026-11-24 | Transloco with one scope per module            | One file for everything reached 186 KB in the Core system                             |
| 2026-11-24 | `lucide` data instead of `@lucide/angular`     | The Angular package added 282 KB for 62 icons                                         |
| 2026-11-24 | Native date input                              | Enough for now; a Hijri calendar is not in scope                                      |
| 2026-12-02 | Separate .ts/.html/.scss, folder per component | Same layout in every area; inline templates had been used for some components only    |
| 2026-12-02 | Shared hover motion with the HR timings        | One mixin file and tokens instead of values copied into each component                |

## 8. Open questions

| Question                                                                          | Ask               |
| --------------------------------------------------------------------------------- | ----------------- |
| Which identity API: OIDC/JWT (README) or the existing `Security/Auth/Login` + OTP | Manager / backend |
| Does this system replace the `purchasing` module of EwanHRFront?                  | Manager           |
| Endpoints for organization, workflow set-up, request details and delegation       | Backend           |
| Logo: HR company or holding? An SVG version is needed                             | Manager / design  |
| Document status names (Phase 0 may rename some)                                   | Business          |
| Permission codes                                                                  | Backend           |

## 9. Known limits

- PDF preview uses the browser viewer. Browsers without one (some phones) need the download button.
- Uploaded files are checked by extension, size and first bytes. The server must validate and scan again.
- `select` is single choice only.
- No dark theme yet; the tokens are ready for it.

## 10. Change log

| Date       | Change                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-22 | Project created: login page and auth layout                                                                                           |
| 2026-11-24 | Renamed to `ewan-procurement`; restructured to match the backend modules; core, UI kit, login flow, layouts, tests, lint and CI added |
| 2026-11-30 | Workflow cycle as in the HR system: organization, workflow management and builder, pending requests, step history and request actions |
