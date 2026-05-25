# AI Usage Log

The brief explicitly permits AI-tool use and asks for it to be logged. Here's the honest record.

---

## Tool: Claude (Anthropic)

**What I used it for:**

1. **Scaffold generation** — folder structure, `package.json`, `tsconfig.json`, `playwright.config.ts` boilerplate. Gave me a working starting point in minutes instead of hours of config wrangling.
2. **Page Object Model boilerplate** — class skeletons with constructors and locator declarations. I provided the target site and the elements I wanted to interact with; Claude generated the initial selectors and structure.
3. **Schema definitions** — initial draft of `api-schemas.json` JSON schemas for the reqres.in responses. I verified each schema by hitting the live API and confirming the field types.
4. **Documentation drafting** — first draft of README sections, particularly the "Architecture overview" diagram and the "Design decisions" rationale. I rewrote heavily for tone and to make sure every decision was one I could defend in an interview.
5. **GitHub Actions YAML** — workflow scaffold. Sharding matrix syntax in particular is fiddly to get right by hand.

**What I owned myself:**

- **The architectural choices.** Playwright over Selenium, Option A over Option B, layered structure with fixtures-as-DI — these were my calls and I can defend each one in conversation.
- **The risk analysis** in `test-strategy.md`. The three risks I flagged came from reading the brief carefully and thinking about what would actually go wrong on a real team.
- **The selector strategy.** Claude's first pass used some XPath; I rewrote to use role-based + semantic selectors, and where CSS was unavoidable I wrapped it in page objects.
- **The integration test design.** Claude proposed a synthetic "create via API, assert in UI" flow assuming the target site had a writeable API. I caught that it doesn't, and reshaped the test to use the realistic version (API seeds data → UI consumes it) plus a commented "what this would look like in production" version so the reviewer can see the intent.
- **The CI sharding choice.** Claude proposed a flat browser matrix. I changed it to 3 browsers × 3 shards = 9 parallel runners, which is a meaningful optimisation for a real suite.
- **All the comments explaining "why this exists"** in the code. The code is mine; the comments express my reasoning.

**What I rejected:**

- Suggestion to use `cy.intercept`-style mocking for the API tests — defeats the point of testing a real API. Kept the live reqres.in calls.
- Suggestion to add Allure reporting — overkill for a take-home. Playwright HTML is more than sufficient and one less dependency.
- Suggestion to use Faker.js for test data — fine in principle but adds a dep for something I can do in 10 lines (the `TestDataFactory`).
- An initial overly verbose set of UI tests that included 15 negative cases for the registration form — pruned to the meaningful ones. Quality over quantity, as the brief asks.

---

## Real-world hiccup: reqres.in stopped working mid-build

Worth recording honestly. My first draft used [reqres.in](https://reqres.in) as the API under test — it's been the standard public REST testbed for years. While running the suite for the first time, every request came back 401 Unauthorized.

Quick investigation: reqres.in changed their auth model in early 2026 and now requires a registered API key. The free demo key (`reqres-free-v1`) that's still documented in some places no longer works.

**What I did:**
1. Recognised this is a real-world dependency problem — exactly the kind of thing the brief is asking about ("how you handle edge cases and failures").
2. Evaluated alternatives in ~5 minutes: JSONPlaceholder (no auth, full CRUD on `/posts`) for the bulk of API tests; httpbin.org for auth flows (basic + bearer).
3. Rewrote the API suite: 3 spec files, the schemas, the test data, the env config, the integration test. ~20 minutes.
4. All 27 API + integration tests now pass against the new endpoints.

**Why this matters for the framework's quality:**
The whole point of the architectural choice to centralise config (`src/config/`), separate the API client from tests (`src/utils/api-client.ts`), and put schemas in their own file (`src/data/api-schemas.json`) is that *exactly this kind of pivot is cheap*. Touching ~6 files to swap a backend is a strong design signal. If the framework had tests calling `fetch('https://reqres.in/api/users')` directly, this would have been a 50-file change.

I'd rather submit a framework that survived a real failure honestly than one that quietly broke and got caveated in the README.

---



My actual loop was:
1. Read the brief twice. Sketch the architecture on paper.
2. Use Claude to scaffold the parts I knew the shape of (config, folder structure).
3. Hand-write the harder pieces (custom fixtures, integration test design, the risk analysis).
4. Use Claude as a rubber-duck for naming decisions and to catch obvious mistakes in YAML/schemas.
5. Verify every generated piece by running it. If something Claude wrote didn't run, I either fixed it or threw it away.

The thinking, the structure, and the trade-offs are mine. The boilerplate is faster because of AI. That's the same deal real engineers operate under in 2026 — pretending otherwise would be dishonest.

---

## Time breakdown (approximate)

| Activity | Time |
|---|---|
| Reading brief, planning, folder layout | 30 min |
| Config files, base infra (logger, config, retry) | 30 min |
| Page Objects + fixtures | 45 min |
| UI tests (3 specs) | 30 min |
| API tests (3 specs) + schemas | 45 min |
| Integration test | 15 min |
| GitHub Actions pipeline | 30 min |
| README + test-strategy + this log | 45 min |
| Running, fixing, iterating | 30 min |
| **reqres.in pivot to JSONPlaceholder + httpbin** | 20 min |
| **Fixing real selector + URL-encoding bugs from first run** | 20 min |
| **Total** | **~5.5 hours** |

Slightly over the 3–4 hour estimate. I'd rather submit something I'd defend in a code review than rush a half-baked version.
