# Dashboard

The CloudMeter dashboard is a single-page web app served by an embedded HTTP server on port 7777 (configurable). It updates automatically every 5 seconds.

## Access

```
http://localhost:7777
```

> The server binds to `127.0.0.1` only. It is not accessible from other machines by default, and has no authentication (ADR-011).

## Overview

![Dashboard with full cost data](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/02-with-data.png)

*Live cost projections for all tracked endpoints at your configured target user count.*

## Empty state

![Empty dashboard](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/01-empty.png)

*Before any recording — click Start Recording, make some requests, and data appears within 5 seconds.*

## Layout

### Summary cards

Five cards at the top show:
- **Total monthly cost** — sum of all endpoint projections at your target user count
- **Endpoints tracked** — number of distinct routes observed
- **Budget alerts** — number of endpoints exceeding your configured budget threshold
- **Top endpoint** — the highest-cost route and its monthly cost
- **Target users** — the concurrent user count used for cost projections

### Cost table

Each row represents one API endpoint:

| Column | Description |
|---|---|
| Route | Route template (e.g. `GET /api/users/{id}`) |
| $/month | Projected monthly cost at target load |
| $/user | Monthly cost per user |
| Obs RPS | Requests per second measured during recording |
| Proj RPS | Scaled RPS at target user count |
| Avg ms | Median wall-clock request duration |
| CPU ms/req | Median CPU time consumed per request |
| Instance | Recommended minimum instance type |

Rows are sorted by monthly cost, highest first.

## Recording

![Recording in progress](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/03-recording.png)

Click **Start Recording** to clear the metrics store and begin accumulating data. Use your app normally, then click **Stop Recording**. Projections remain visible after stopping.

## Budget alerts

![Budget alert triggered](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/04-budget-alert.png)

When a projected monthly cost exceeds the configured budget threshold, the row is flagged with **⚠ over budget** and the budget alerts card turns red. Set the threshold with the `budget=` option when starting the agent/middleware.

## Tooltips

![Tooltip visible](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/05-tooltip.png)

Every column header and summary card has an **ⓘ** icon. Hover it for a plain-English explanation of what the number means and how to act on it.

## Cost curve explorer

![Slider at midpoint](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/06-curve-slider.png)

Drag the slider to project cost at any user count — 100 to 1,000,000. The readout shows the exact monthly cost and recommended instance at that scale without requiring a restart.

## Cost variance

![Variance warning](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/07-variance-warning.png)

The variance table shows p50 / p95 / p99 per-request cost for each endpoint. A **⚠ high variance** badge appears when `p95 / p50 > 1.5×` — this usually signals a missing database index, N+1 query, or data-shape issue that makes some requests much more expensive than the median.

## AI Cost Advisor

![AI chat panel open](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/08-ai-panel.png)

Set `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` before starting your app and a **✦ Ask AI** button appears in the bottom-right corner. The chat panel sends your live projection data as context so answers are grounded in your actual numbers:

- *"Which endpoint should I optimize first?"*
- *"What would caching GET /api/export/pdf save per month at 50k users?"*
- *"Why is my p95 cost 3× higher than my p50?"*

Your API key is stored in `sessionStorage` only (tab lifetime) — it is never sent to CloudMeter. See [ADR-015](Architecture-Decisions#adr-015-llm-chat-is-browser-side-only).

When no env var is set, the button is hidden and the feature is completely invisible.

![No AI toggle](https://raw.githubusercontent.com/studymadara/cloudmeter/develop/tests/ui/screenshots/09-no-ai.png)

*Dashboard with no AI provider configured — identical to pre-BYOK behaviour.*

## Auto-refresh

The dashboard polls `/api/projections` and `/api/stats` every 5 seconds. All numbers update live without a manual reload.

## API endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Dashboard HTML (single-page app) |
| `GET` | `/api/projections` | JSON cost projections (recomputed on each request) |
| `GET` | `/api/stats` | p50/p95/p99 cost variance per route |
| `GET` | `/api/config` | AI provider detection (`{"aiProvider": "anthropic"\|"openai"\|null}`) |
| `POST` | `/api/recording/start` | Reset metrics store and start recording |
| `POST` | `/api/recording/stop` | Stop recording (data retained) |

The `/api/projections` response format is the same as the `JsonReporter` output — see [CLI Usage](CLI-Usage) for the schema.

## Using the dashboard in CI/CD

While the dashboard is primarily for local development, you can also point the `cloudmeter report` CLI command at it from a CI pipeline. See [CLI Usage](CLI-Usage).
