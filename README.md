# Ewan Procurement: web client

Frontend of the Procurement & Inventory Management System. Arabic and English, RTL and LTR.

**Status:** the shared foundation is ready (login, popups, file preview and upload, interceptors,
UI kit, layouts). Business screens are not built yet and no backend is connected.

## Stack

| Area      | Choice                                                                      |
| --------- | --------------------------------------------------------------------------- |
| Framework | Angular 22 (standalone, zoneless, signals, Signal Forms)                    |
| UI        | Own UI kit on Angular CDK (MIT, free). No PrimeNG: version 22 is commercial |
| Languages | Transloco, one file per module, loaded when needed                          |
| Icons     | Lucide (ISC), only the icons we list are bundled                            |
| Font      | Cairo variable font, self-hosted (OFL)                                      |
| Quality   | ESLint with architecture rules, Prettier, Vitest, GitHub Actions            |

## Run

```powershell
npm.cmd install
npm.cmd start          # http://localhost:4200
npm.cmd run check      # format + lint + translations + tests + production build (same as CI)
```

Development users (in-memory, password `Demo@1234`; they do not exist in production builds):

| User      | Shows                                     |
| --------- | ----------------------------------------- |
| `demo`    | Direct login                              |
| `otp`     | Login with a verification code (`1234`)   |
| `newuser` | Password change required before first use |

**UI kit:** open `http://localhost:4200/dev/ui-kit` to see every shared component.

## Structure

```text
src/
  styles/           Design tokens, base styles, native controls, overlays
  environments/     API URL, enabled releases, idle timeout
  testing/          Test providers
  app/
    shared/         Knows nothing about the app
      ui/           UI kit: forms, dialog, toast, files, data-table, ...
      business/     Procurement display components: status, workflow, quantities, money
    core/           App services: auth, http, errors, i18n, config
    layouts/        auth-layout, main-layout
    features/       One folder per module: domain / application / infrastructure / presentation
    composition/    Chooses gateway implementations and module routes
```

Dependencies go one way: `shared <- core <- layouts / features`. Features never import each other.
ESLint fails the build when this is broken.

### Component files

Every component has its own folder with its own files, and never an inline `template` or `styles`:

```text
workflow/
  workflow-task-card/
    workflow-task-card.ts      templateUrl / styleUrl
    workflow-task-card.html
    workflow-task-card.scss
    workflow-task-card.spec.ts (when the component has its own test)
  workflow.model.ts            models, services, gateways and routes stay beside the folders
```

- A component already alone in a folder of the same name (`shared/ui/card/card.ts`) stays there.
- Styles shared by several components of an area go in `styles/` inside that area.
- Hover motion uses `@use 'motion'` (`src/styles/_motion.scss`: `lift-on-hover`, `nudge-on-hover`,
  `pop-on-hover`) and the `--motion-*` tokens, so timings stay the HR values (0.3s,
  `cubic-bezier(0.4, 0, 0.2, 1)`). Horizontal moves are multiplied by `--dir` (1 in LTR, -1 in RTL),
  and `prefers-reduced-motion` turns them off.

Read [docs/PROJECT_ANALYSIS.md](docs/PROJECT_ANALYSIS.md) for the details and the decisions.
