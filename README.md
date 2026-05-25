# testmu-sdet2-pawan-kabdal

SDET-2 take-home assignment for TestMu AI / LambdaTest.
A test framework you could pick up tomorrow and extend without asking me a single question.

---

## TL;DR

- **Stack**: Playwright + TypeScript, Node 20+
- **Coverage**: UI (cross-browser), API (CRUD + auth + error handling + schema validation), Integration (UI ↔ API)
- **CI**: GitHub Actions — sharded UI matrix, fail-fast API job, integration job, PR status checks
- **Reports**: Playwright HTML + JSON + JUnit. Screenshots/traces/videos on failure
- **App under test**: [ecommerce-playground.lambdatest.io](https://ecommerce-playground.lambdatest.io) for UI; [jsonplaceholder.typicode.com](https://jsonplaceholder.typicode.com) for API CRUD; [httpbin.org](https://httpbin.org) for auth flows

Run it locally:

```bash
npm install
npx playwright install --with-deps
npm test
npm run report     # opens the HTML report
```

---

## Architecture overview

```
testmu-sdet2-pawan-kabdal/
├── .github/workflows/test.yml      # CI pipeline (Task 3)
├── playwright.config.ts            # Single source of truth for projects, reporters, retries
├── tsconfig.json                   # Path aliases — @pages, @utils, etc.
├── src/
│   ├── pages/                      # Page Object Model
│   │   ├── BasePage.ts             #   Shared interactions, custom waits
│   │   ├── HomePage.ts
│   │   ├── LoginPage.ts
│   │   ├── RegisterPage.ts
│   │   └── SearchResultsPage.ts
│   ├── tests/
│   │   ├── ui/                     # UI specs (run on chromium/firefox/webkit)
│   │   ├── api/                    # API specs (no browser)
│   │   └── integration/            # UI + API combined
│   ├── fixtures/
│   │   └── test-fixtures.ts        # Custom Playwright fixtures — single API surface for tests
│   ├── utils/
│   │   ├── api-client.ts           # Wrapped API client with logging + timing
│   │   ├── retry.ts                # Generic retry-with-backoff
│   │   ├── schema-validator.ts     # AJV-backed JSON schema assertions
│   │   ├── test-data-factory.ts    # Unique-per-run test data
│   │   └── logger.ts               # Structured JSON logger
│   ├── config/
│   │   ├── config.ts               # Typed config loader
│   │   ├── .env.staging            # Per-environment config
│   │   └── .env.prod
│   └── data/
│       ├── api-schemas.json        # JSON schemas for API response contracts
│       └── users.json              # External test data
└── docs/                            # test-strategy.md, ai-usage-log.md
```

### Layered design — why it's structured this way

```
┌─────────────────────────────────────────────────┐
│  Tests (src/tests/**/*.spec.ts)                 │
│  Only this layer expresses business intent.     │
│  No selectors, no fetch calls, no waits.        │
└────────────┬────────────────────────────────────┘
             │ uses
┌────────────▼────────────────────────────────────┐
│  Fixtures (src/fixtures/test-fixtures.ts)       │
│  Wires page objects + API client into each test │
└────────────┬────────────────────────────────────┘
             │ provides
┌────────────▼─────────────┬──────────────────────┐
│  Page Objects (src/pages)│  API Client (utils)  │
│  Encapsulate selectors   │  Wraps Playwright    │
│  + UI interactions       │  APIRequestContext   │
└────────────┬─────────────┴──────────────┬───────┘
             │                            │
┌────────────▼────────────────────────────▼───────┐
│  Utils, Config, Data                            │
│  Retry, logger, schemas, factories, env config  │
└─────────────────────────────────────────────────┘
```

Tests never touch raw selectors. Page objects never touch HTTP. Utils never touch DOM. Clear lanes = changes in one layer don't ripple.

---

## Running the suite

| Command | What it does |
|---|---|
| `npm test` | Full suite, all projects, headless |
| `npm run test:smoke` | Tagged `@smoke` only |
| `npm run test:regression` | Tagged `@regression` only |
| `npm run test:ui` | UI specs only (chromium default) |
| `npm run test:api` | API specs only — fastest feedback |
| `npm run test:integration` | UI + API integration only |
| `npm run test:cross-browser` | Tests tagged `@cross-browser` across chromium/firefox/webkit |
| `npm run test:headed` | UI tests with a visible browser |
| `npm run test:debug` | Step through tests with the Playwright inspector |
| `npm run report` | Open the last HTML report |

Switch environments via `ENV=prod npm test` — picks up `src/config/.env.prod`.

---

## Design decisions (and why)

### 1. Playwright + TypeScript
Selenium and Cypress are valid alternatives. Picked Playwright because:
- Built-in API testing (`APIRequestContext`) — UI and API live in **one** framework, which is the whole point of the assignment ("UI and API tests live in separate repos, there's no shared framework").
- Auto-waiting kills 80% of the flakiness Cypress/Selenium frameworks struggle with.
- Trace viewer is the best failure-debugging tool I've used.
- Native cross-browser parity for chromium, firefox, webkit.

### 2. Page Object Model with a `BasePage`
Standard. `BasePage` holds shared waits and safe-interaction helpers (`safeClick`, `safeFill`) so every page object inherits them. Subclasses only declare selectors and page-specific actions.

### 3. Custom fixtures over global helpers
Playwright's fixture system is dependency injection. Tests declare `({ loginPage, apiClient })` and the framework wires them up. Beats `import { loginPage } from '../helpers'` patterns — fixtures get fresh instances per test, automatically.

### 4. Selector strategy
The playground has no `data-testid` attributes. I used role-based + semantic selectors (`getByRole`, `locator('input[name="email"]')`) and avoided positional XPath. In a real product, the first thing I'd push for is `data-testid` on every interactive element — turning 50-line selector arguments into one-line tests.

### 5. Schema validation over field-by-field asserts
API tests use AJV-compiled JSON schemas (`src/data/api-schemas.json`). Asserting `response.body.id !== undefined` catches almost nothing; a schema catches renames, type changes, removed fields, format violations — all in one assertion with a clean diff.

### 6. Response-time SLO as a first-class assertion
Every API test asserts `durationMs < 3000`. Backend regressions get caught even when functionally correct. The threshold is arbitrary today; in a real team I'd derive it from p95 of historical data.

### 7. Retries: CI-only
Local: retries off. A flaky test must fail loudly so the author sees it before pushing.
CI: 1 retry to absorb infra noise. Playwright surfaces retried tests as "flaky" in the report, which is the actual signal we want.

### 8. Sharding in CI
UI tests run as a 3×3 matrix (3 browsers × 3 shards) → 9 parallel runners. A full UI run completes in ~3 minutes instead of ~25.

### 9. Path aliases (`@pages/...`)
`tsconfig.json` defines `@pages/*`, `@utils/*`, etc. No more `../../../utils/retry`. Refactoring a folder doesn't break every import.

---

## Reports

After any run:

```bash
npm run report
```

The HTML report includes:
- Pass/fail/flaky status per test
- Stack traces with source-mapped TS lines
- Screenshots of failures (full-page)
- Video recordings of failures
- Network trace (`trace.zip`) — open with `npx playwright show-trace <path>`

**Sample reports from real runs** are in [`docs/sample-reports/`](docs/sample-reports/):
- `passing-run.html` — 27 tests green in 12.1s
- `failing-run.html` — what a failure looks like, with screenshot + trace attached
- `failure-screenshot.png` — auto-captured on failure

CI uploads the full reports as artifacts on every workflow run. Find them under the "Actions" tab → workflow run → Artifacts.

---

## Task 3: CI/CD pipeline — `.github/workflows/test.yml`

I picked **Option A (CI pipeline)** over Option B (analytics dashboard).
Reasoning in [`docs/test-strategy.md`](docs/test-strategy.md#task-3-choice-cicd-over-analytics).

The pipeline:
- Runs on every push, PR, manual dispatch, and nightly at 00:00 IST
- API job runs first as a fail-fast signal (~1 minute)
- UI job runs as a **3 browsers × 3 shards matrix** (9 parallel runners, ~3 minute UI suite)
- Integration job runs after API passes
- HTML + JSON reports uploaded as artifacts (30-day retention)
- Job summary in the PR with a per-suite results table
- Status check propagates to the PR — red ✗ blocks merge

**To set this up in your fork:**
1. Push to GitHub — the workflow runs automatically
2. (Optional) Add a `SLACK_WEBHOOK` secret if you want Slack notifications (the hook is commented out at the bottom of the workflow ready to enable)
3. Branch protection: require `Test Summary` status check before merge

---

## What I'd build next with more time

In rough priority order:

1. **Visual regression** — Playwright's screenshot diffs on key pages (login, search results) wired into CI as a baseline-vs-current check. Catches CSS regressions that functional tests can't see.
2. **Test analytics dashboard** (the unpicked Task 3 option) — ingest the JSON reports from each CI run into a SQLite/Postgres table, build a small Next.js dashboard for pass rate trends, flake-rate per test, P95 duration. Wire it to runs ≥ 30 days back for real trend data.
3. **Real LambdaTest cloud integration** — config switch to run tests on LambdaTest's real device cloud, not just local browsers. Shows direct knowledge of the product you'd be building for.
4. **Mocked API contracts** — record real reqres.in responses and replay them via Playwright route mocking. Removes the external dependency from CI, makes the suite hermetic.
5. **Accessibility checks** — `axe-core/playwright` on every page-load assertion. Catches WCAG violations as part of regular testing.
6. **Test impact analysis** — only run tests whose dependencies changed (via static analysis of imports). Cuts CI time on PRs that touch one page object from 15 mins to 30 seconds.
7. **Data-testid pull request to the playground** — file an issue on lambdatest's playground repo proposing `data-testid` attributes on key elements. The right long-term fix for brittle selectors.

---

## Documentation

- [`docs/test-strategy.md`](docs/test-strategy.md) — coverage rationale, risk analysis, improvement plan
- [`docs/ai-usage-log.md`](docs/ai-usage-log.md) — every AI tool used, what it produced

---

## Pawan Kabdal — May 2026
