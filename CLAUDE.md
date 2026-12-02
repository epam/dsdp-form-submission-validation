# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NestJS microservice that validates form submissions against UI-form schemas using the Form.io validation engine (`formiojs`). It fetches form schemas from an external `form-schema-provider` service and validates submission data in a worker thread pool (Piscina).

## Commands

```bash
npm run build          # Clean build (rimraf dist && nest build)
npm run lint           # ESLint on src/**/*
npm test               # Run all tests (Jest)
npm test -- --testPathPattern=mime   # Run a single test file by pattern
npm run start:watch    # Dev mode with hot reload
```

## Architecture

**Request flow:** Controller → FormValidationService → Piscina worker pool → `formioValidateCore` (formiojs)

Key layers:
- `src/modules/form-submissions/` — HTTP controller with three endpoints under `POST /api/form-submissions/:formKey/...` (validate, validateField, checkFields)
- `src/services/form-validation/` — Validation logic. Heavy form.io validation runs in a Piscina thread pool (`worker/validation.worker.ts` → `core/formio-core.ts`)
- `src/services/form-provider/` — Fetches form schemas from `form-schema-provider` service (or uses mocked storage when `USE_MOCKED_FORM_PROVIDER=true`)
- `src/services/data-factory/` — Calls external data-factory API for CSV file validation
- `src/modules/i18n/` — i18next setup with `en` and `uk` locales (`src/i18n/*.json`)

**Module wiring:** `AppModule` → `FormSubmissionsModule` (contains all service providers) + `I18nModule`

**Path aliases:** `#app/*` maps to `src/*` (configured in both `tsconfig.json` paths and `package.json` imports)

## Environment

Key env vars (see `.env.example`):
- `PORT` (default 8080), `FORM_PROVIDER_BASE_URL`, `DATA_FACTORY_BASE_URL`
- `USE_MOCKED_FORM_PROVIDER` — bypass external service with in-memory form storage
- `WORKER_MIN_POOL_SIZE`, `WORKER_MAX_POOL_SIZE` (default 10), `WORKER_TIMEOUT_MS` (default 61s)
- `SUPPORTED_LANGUAGES` — comma-separated list (e.g. `en,uk`)

## Critical Rules

| Rule | Trigger | Action |
|------|---------|--------|
| **Testing** | User says "test", "write tests", "run tests" | ONLY then work on tests |
| **Git Ops** | User says "commit", "push", "PR", "branch" | ONLY then do git operations |

## Commit Convention

### Format

```
[MDDABPD-XXXX] Short imperative description
```

- **Task number is mandatory.** Every commit must start with `[MDDABPD-XXXX]` where `XXXX` is the Jira ticket number. Commits without a task number are invalid.
- Description follows after a single space, starts with a capital letter, uses imperative mood (e.g. "Add", "Fix", "Update", not "Added" or "Adds").
- An optional body may follow a blank line to explain the *why* when non-obvious.
- **Never add a `Co-Authored-By` trailer.**

### Examples

```
[MDDABPD-3025] Update Node.js base image to v24
```

```
[MDDABPD-918] Fix CVEs in flatted and minimatch dependencies
```

### Staging rules

When the user asks to commit:
1. **Staged files exist** → commit only the already-staged files, do not `git add` anything extra.
2. **No staged files** → stage everything (`git add -A`) then commit.

## Branching Convention

Branch naming format: `MDDABPD-XXXX-short-description`

- Prefix with the Jira ticket number (same as commit convention).
- Use lowercase kebab-case for the description part.
- Branch from `main`.

Examples: `MDDABPD-3025-update-node-24`, `MDDABPD-918-fix-cves`

## Deployment

Docker image based on `node:24.22.3-alpine3.24`. Helm chart in `deploy-templates/`. App runs as non-root user on port 8080.
