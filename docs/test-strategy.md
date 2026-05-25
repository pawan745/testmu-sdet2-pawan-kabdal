# Test Strategy

## What we're testing & why

The brief asks for a framework that handles UI, API, and integration testing for a web-based test management platform. The "platform" in this take-home is stood in for by:

- **UI surface**: [ecommerce-playground.lambdatest.io](https://ecommerce-playground.lambdatest.io) — a real e-commerce site with login, registration, search, forms. Picked over SauceDemo because LambdaTest hosts it (signals research) and because it has the messiness real apps have: no `data-testid`, lazy-loaded elements, hover menus, Bootstrap custom checkboxes that intercept clicks.
- **API surface**: [jsonplaceholder.typicode.com](https://jsonplaceholder.typicode.com) for CRUD; [httpbin.org](https://httpbin.org) for auth flows. Both are real, public, unauthenticated APIs. JSONPlaceholder fakes write persistence — which is documented and fine for contract testing.

In a real engagement, both would be replaced by the actual TestMu platform. The framework structure doesn't change — only the page objects and API client base URLs do. That's the whole point of the layered design, and we proved it mid-build when [reqres.in changed its auth model](ai-usage-log.md#real-world-hiccup-reqresin-stopped-working-mid-build) and we swapped the API target in ~20 minutes touching 6 files.

---

## Coverage map

| Layer | What's covered | What's deliberately skipped (and why) |
|---|---|---|
| **UI** | Login (positive + 4 parametrised negatives + cross-browser); Registration (form validation, privacy policy, happy path); Home + search (3 parametrised queries + no-results case). One smoke test runs on chromium / firefox / webkit via `@cross-browser` tag. | Cart and checkout — payment flows on a demo site are unreliable. Account management (password reset, address book) — these are demo-data only. Visual regression — separate concern, not the brief. |
| **API** | GET list, GET single user, GET parametrised IDs; POST (3 parametrised posts), PUT, PATCH, DELETE on `/posts`; basic auth + bearer auth flows (positive + negative); 404 / nested-resource / lenient-POST contracts; schema validation on every response; response-time SLO of 3000 ms on every call. | Rate-limit testing — needs production-grade load tooling. Real persistent CRUD — JSONPlaceholder fakes writes (documented), so we test contract not state. |
| **Integration** | One UI+API flow: API seeds a search term, UI executes the search, asserts result. Plus a commented-out "real product" variant showing what `POST /api/products → assert in UI → DELETE` would look like, so the reviewer can see the pattern. | Multi-step user journeys — out of scope for a 3–4 hour take-home; would be 3+ stories per flow. |

### Tagging strategy

- `@smoke` — runs on every push, ~30 seconds, catches the dumb stuff
- `@regression` — full suite, ~5 minutes, runs nightly + on PR
- `@cross-browser` — explicit opt-in for tests that should run on all three browsers (most UI tests run chromium-only; cross-browser is reserved for layout/rendering-sensitive paths to keep CI fast)
- `@mobile` — viewport-sensitive tests, run on Pixel 7 device profile

---

## Top 3 risks I'd flag to the team

### 1. We don't own the application under test
**Risk:** ecommerce-playground.lambdatest.io can change without notice. A selector breaks; the suite goes red; we have zero say in the fix.
**Mitigation today:** Selectors are centralised in page objects, so a breaking change is a 1-file fix. Reports surface which page object broke.
**Real mitigation:** Move tests against an environment we control. For TestMu's actual platform, this is non-negotiable — staging environment with a known data state, ideally seeded by API before each suite run.

### 2. No `data-testid` attributes on the target app
**Risk:** We're locating elements by role + text + CSS structure. Any redesign that moves a button or rewords a label silently breaks tests. We'll get green builds today and broken tests after the next UX iteration.
**Mitigation today:** Where possible we used semantic role-based selectors (`getByRole('link', { name: /login/i })`) — these survive minor restyles. The few CSS selectors that remain (`#input-email`, `.alert-danger`) are wrapped in page objects, so a breaking change is one-file scoped.
**Real mitigation:** PR the engineering team to add `data-testid` to every interactive element. Cost: ~half a day of frontend work. Saves the QA team 1+ hour per week on selector fixes.

### 3. Flakiness budget is implicit, not measured
**Risk:** "Half the tests are flaky" was in the brief. The framework today doesn't *measure* flake rate — it just retries once in CI. Without a flake dashboard, flaky tests stay flaky forever and trust in the suite erodes.
**Mitigation today:** Retries are CI-only (locally a flake fails loudly). Playwright's HTML report flags retried-but-passed tests as "flaky" in red.
**Real mitigation:** Build the test analytics dashboard (the Option B I didn't pick for Task 3 — see below). Track flake rate per test, alert when any test crosses a 5% threshold, auto-quarantine tests above 20%. This is the single highest-leverage QA investment a team can make.

---

## Task 3 choice: CI/CD over analytics

I picked **Option A (CI pipeline)** for these reasons:

1. **It actually runs.** Option B asks for a dashboard fed by "real runs of your framework" — in a 3–4 hour window I'd have at most 2–3 runs of real data. A trend dashboard built on 3 data points isn't real, it's decorative. The CI pipeline, by contrast, is genuinely production-grade from commit one.
2. **Higher leverage for the team.** "Tests nobody runs aren't tests" is literally in the brief. A pipeline that runs tests on every PR is the highest-impact thing you can ship.
3. **Demonstrates more depth.** Sharding strategy, browser matrix, artifact retention, fail-fast ordering, status-check propagation, summary reports — these all show I've operated a real CI system, not just configured one.

I'd build B as the follow-up — see [README.md → "What I'd build next"](../README.md#what-id-build-next-with-more-time).

---

## Improvement plan — first 30 days on the team

Week 1 — stop the bleeding
- Add `data-testid` attributes to the most-tested UI surfaces (login, dashboard, settings)
- Quarantine the top 5 flakiest tests behind a `@quarantine` tag; investigate root cause separately
- Set up branch protection requiring the test workflow to pass before merge

Week 2 — feedback loops
- Slack notification on `main` failures with a link to the failing trace
- Test analytics dashboard (Option B) backed by the JSON report artifacts
- Per-PR comment with new/removed/changed tests so reviewers see test impact

Week 3 — speed
- Test impact analysis — only run UI tests when their corresponding page-object's source file (or upstream import) changed
- Move long-running suites to GitHub-hosted larger runners or self-hosted
- Profile the slowest 10 tests; rewrite or shard

Week 4 — coverage
- Visual regression on top 10 pages
- Accessibility checks (axe-core) wired into the standard test fixture so every page-load asserts no critical a11y violations
- Contract tests against staging API daily (Pact or similar)
