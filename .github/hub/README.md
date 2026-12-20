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
