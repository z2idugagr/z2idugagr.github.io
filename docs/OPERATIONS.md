# Operations
Current deployment uses static files on main and the existing Pages domain. Preserve CNAME. Treat repository content as public.

1. Fetch main and record its SHA. Inspect open work before branching. Run python3 scripts/site_check.py with Python 3.11+ and Node 22+. Use --live for read-only availability checks.
2. Test /, /b2b/, /pricing/, /trial/, /en/, /en/steam-store-tc-pack/, /resume-en/ at 390, 768 and 1440 CSS pixels. Intercept submissions and verify destinations without a transaction.
3. Run mobile Lighthouse on localhost. The lab blocks external HTTPS. Targets are 95/95/95/100. Check real LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 separately at p75.
4. Review PR checks and diff. After merge compare the public response with the expected revision. Record outstanding issues.

## Monitoring and recovery
The Site quality workflow is intended for PRs, main pushes, manual runs and Sundays 22:17 UTC. Check enablement, step summaries and failures in Actions. Notifications depend on account settings. A workflow alone does not enforce required checks. The independent Monday 09:00 Taiwan review uses the same site checks.

Record failing URLs and last good SHA. Use a recovery branch from latest main, revert the isolated squash commit, test, and open a recovery PR. Preserve privacy fixes. Recheck production. Git history covers code. Keep a separate offline git bundle. External orders and services require separate backups.

## 2026-12-21 · Conversion QA
Use free_qa_complete for completed checks (exclude samples and staff), qa_email_accepted for acknowledged list requests only, affiliate_apply_click for affiliate CTA clicks, order_click for order-link intent. Keep existing paid_product_click on tagged product pages. Never sum click events as orders. Verify actual rows in the lead store and paid receipts in Gumroad, PayPal or Wise. Missing analytics is unknown. Do not send names, addresses, text or referral IDs into analytics. CRM source suffix -checklist. QA checklist opens on successful response; no delivery email implied. Verify actual affiliate product eligibility, 30% rate, 30-day window and payouts in seller account before approving applications.

### Service quote handoff
- /quote/?service=trial, white, verify, localize, translate, toen, subtitle or review. Quote fields stay in memory. Only the service key is prefilled in Google Forms. Copy the summary into the source-note field. A draft ID is not a receipt.
- GA4 landing page and session source/medium measure entry. quote_draft_ready and quote_form_click are intent only. Reconcile a submitted response by its LR reference before qualification. Preserve unknown sources. Never push brief text, IDs or revenue to client analytics.
- DOT verifies the source, lead and scope. Review the private cost floor before a formal offer. Muse records file access, rights, specifications, timezone, changes, QC and approval by version. Finance reconciles transactions and refunds separately. Never commit order data.
- Run python scripts/revenue_test.py with Playwright installed and optional WK and CHROME_PATH browser paths. Network intercepted. Roll back by reverting the merged PR via a recovery branch. No data migration.
