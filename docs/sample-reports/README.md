# Sample reports

Real reports from local runs of this framework. Captured per the assignment brief:

> "A sample test report (screenshot, HTML output, or hosted link) showing a passing run and a failing run with the failure artifact attached."

## Files

- **`passing-run.html`** — Playwright HTML report from a clean run of the API suite (26 tests) + integration suite (1 test). All 27 passed in 12.1 seconds.
- **`failing-run.html`** — Playwright HTML report from a deliberately-broken UI test, kept here so you can see what a failure looks like in the reporter (assertion error, screenshot, trace, video — all attached).
- **`failure-screenshot.png`** — The full-page screenshot captured automatically on failure.

## How to view

Either open `*.html` files directly in a browser, or:

```bash
# After running tests locally
npm run report
```

In CI, every workflow run uploads `playwright-report/` as a downloadable artifact under the "Actions" tab → Workflow run → Artifacts.

## What the report shows

For passing tests:
- Test name, suite, project (browser), tags
- Duration per test
- Console output (our structured JSON logs are visible here)

For failing tests:
- Stack trace with TS source line
- Full-page screenshot at the moment of failure
- Video recording of the entire test run
- Network trace (`trace.zip`) — open via `npx playwright show-trace`
- "Expected vs Received" diff for assertions
