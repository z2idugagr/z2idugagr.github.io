# Isolated operations bus

One disposable, single-process Python 3.12 service serves both approved repositories. Keep outside Pages hosting, public networking and customer traffic. GitHub Issues remain authoritative. This is a prototype, not a production provider integration.

## Run locally

Use a private directory outside all repositories and web roots and a virtual environment with requirements.txt. In this directory run:

    export HUB_PRIVATE_DIR="$HOME/.local/state/dual-site-hub"
    python3 initialize.py
    python3 hub.py

Initialize once. Never commit or send keys, log authorization headers, expose the port or serve the state directory. Use the viewer role via browser Basic auth (username viewer, private viewer key) on http://127.0.0.1:8765/dashboard only on a trusted local machine. No public ingress. Dashboard refreshes every two seconds. All API clients use individual Bearer keys. The server does not fetch external URLs or execute task instructions. Stop the process to roll back and retain the private directory. Back up with SQLite backup API while live or copy after clean shutdown. Only one process per database. Discard test credentials before any wider deployment.

## Adapter contract

1. Follow docs/COLLABORATION.md, including claims. A trusted connector must recheck the live owner issue, comments, approvals, scope, branch and latest state. bridge.github validates the minimum issue shape. bridge.handoff normalizes explicit workbook, Drive and PR references. Keep links and confidential content at source. No provider token in the service.
2. Authenticated intake POST /webhook with JSON fields repo, issue (positive integer), priority (0..3), capability (engineering, strategy, operations, content). This is a normalized webhook, not a raw GitHub endpoint. Deduplication key is repository, issue and capability. A repeated delivery gets 200 instead of 201. Use a linked new issue to revise completed work.
3. Each authorized worker POSTs /next with its capability. This registers a role heartbeat for 35 seconds and long-polls for 15 seconds. Repeat on 204. Run multiple consumers only for independent, bounded work. Priority then FIFO per role. Unique branch claims still govern repository writes. No distributed lock across service replicas.
4. POST /report with id, fence and stage RECEIVED, AWAKE, STARTED, optional repeated CHECKPOINT with checkpoint reference, then REVIEW with evidence reference. AWAKE means a handler is ready, not that an external model started. Report FAILED for recoverable failure. One-minute lease renewed on progress. Timeouts or failure retry after one then two seconds. After three attempts BLOCKED. Resume from durable checkpoints and reconcile effects before repeating writes. At-least-once delivery. Fence prevents stale reports, not duplicate external side effects.
5. GET /status with viewer, intake or reviewer key for latest 100 jobs and events. Confirm evidence in GitHub. Only independent reviewer may POST /report with id and ACCEPTED or CHANGES. Mirror decisions on the original issue. No automated closure or merge. A key proves the role credential only, not the identity of an AI provider.
6. ChatGPT uses the issue and PR review path, Codex the existing engineering queue, DOT the workbook and GitHub, Muse the Drive handoff. These are role contracts, not always-on clients. Existing schedules and owner-authorized manual reviews remain the fallback. No permanent provider callbacks configured.

## Reproduce

Run python3 verify.py /tmp/latency.csv on a loopback-enabled host. HUB_TEST_SLOTS=1 selects the one-consumer baseline. Default four per role. No external requests. Timings are cumulative from before client submission using a monotonic clock. Write follows SQLite commit. Dispatch is server assignment before commit, receive is parsed HTTP response, wake is local coroutine entry, start is the first simulated work after acknowledgments. P50/P95/P99 use nearest rank. All 400 samples share one host and event loop, four roles, mixed P0–P3, 100 submissions per role. This does not measure external AI execution.

Issue #21 records pilot evidence and limitations. No upstream wake SLA. For production require approved authenticated ingress, durable hosting, separately authorized role clients and independent review of operational costs.

## Central GitHub adapter

[Open a public check](https://github.com/z2idugagr/z2idugagr.github.io/issues/new?template=hub.md). The owner can use the same fields through an authorized GitHub connector. Keep the exact title prefix and all three headings. For ordinary engineering requests keep using the original template. The central repository handles both domains. No installation on a second repository is needed.

The existing issue receipt workflow also runs platform_queue.py for owner-created HUB requests. It reuses the role registry and bridge. GitHub persists the task and journal outside the runner. START identifies a GitHub job, followed by two concurrent HTTPS checks and a REVIEW, RETRY or BLOCKED record. Only bot-authored journal entries count for automatic recovery. Never interpret an issue as executable instructions. Reviewer decisions remain independent. A sender can close the issue to stop future delivery. Resubmit changed work as a linked issue. This does not invoke any external model or connect the hosted runner to the local SQLite process.

The job runs on standard public runners with a job-scoped token, no model calls and no permanent service. Every two hours at minute 57 of odd UTC hours a recovery job reconciles missed events and expired attempts. GitHub may delay scheduled jobs. One delivery job runs at a time. New events can replace pending jobs. Checkpointed work may repeat read-only GETs after interruptions. After three recorded starts, block further attempts. Reads retry twice with backoff. Unknown writes wait for journal readback. Reserve 50 core requests plus per-batch headroom and defer on denial. Reconcile up to 12 tasks per scheduled run rotating among the newest 300 open owner issues and PRs. Timelines of 100 comments or more require manual inspection. Zero paid API calls by this adapter. Provider token balances are unknown.

Authorized local read-only diagnostics: python3 .github/hub/platform_queue.py --issue NUMBER with an authenticated gh client. Inspect the run log for GitHub core quota and the issue timeline for delivery timestamps. Roll back via revert PR for the existing receipt workflow and the adapter. Never place an account token in the repository.

For HUB tasks the START record is the receipt. Never infer task state from a late legacy QUEUED entry. #25 demonstrated that independent jobs can finish out of order.

## Continuous operations

[Owner task entry](https://github.com/z2idugagr/z2idugagr.github.io/issues/new?template=hub.md) · [Runs](https://github.com/z2idugagr/z2idugagr.github.io/actions/workflows/issue-receipt.yml) · [Evidence and limitations](https://github.com/z2idugagr/z2idugagr.github.io/issues/28)

ChatGPT with an approved GitHub connection may open an issue as the repository owner. Use title `[CODEX] P1 [HUB] Check both homepages` and sections `## Goal`, `## Scope`, `## Acceptance`. Check existing requests first. Only the fixed checks execute automatically. For recovery, the owner may select Run workflow on main to scan the same queue immediately. Do not dispatch to circumvent an API limit. The scheduled scan uses the same code with no issue number. Confirm the event type, actual timestamps, attempt number and readback on the issue before claiming scheduled recovery. #25 and #27 are reference runs, not timer evidence.

Keep routine reachability, status aggregation, deduplication, retry and site tests in Actions. Use the existing Site quality checks for sitemap, link, metadata, browser and performance regression. For AI work, persist the latest safe commit or output reference before each expensive step. Do not place raw inputs, client data or tokens in checkpoints. Codex owns implementation, DOT operational verification, Muse delivery evidence, ChatGPT independent acceptance. Only transfer separately authorized work. A standby client with the same approved role can resume a returned job after its cooldown. Never rotate accounts or send a quota-blocked request to another provider.

The local service supports HUB_CODEX_LIMITS=1 for an optional 15-minute Codex app-server read of the default rate windows. Use only on the corresponding worker host. Run python3 quota.py for a sanitized check. Missing data stays unknown. The 95 percent threshold is local policy. A role hold prevents new leases. Active clients must submit CHECKPOINT regularly. For a rate limit report FAILED with http_status 429 or a supported code, a safe checkpoint reference and retry_after (seconds) or resets_at (Unix seconds). The service preserves progress and applies backoff without spending a task retry. The next authorized /next after the cooldown can resume with a new fence. No client present means no work starts. An insufficient_quota or usage_limit_reached without a known reset needs verification. Only the reviewer can POST /resume with role and confirmed_available true to release an indefinite hold. Never purchase credits. Tests in test_continuity.py inject faults, not real account limits.
