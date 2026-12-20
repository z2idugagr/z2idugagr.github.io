# Operations
Current deployment uses static files on main and the existing Pages domain. Preserve CNAME. Treat repository content as public.

1. Fetch main and record its SHA. Inspect open work before branching. Run python3 scripts/site_check.py with Python 3.11+ and Node 22+. Use --live for read-only availability checks.
2. Test /, /b2b/, /pricing/, /trial/, /en/, /en/steam-store-tc-pack/, /resume-en/ at 390, 768 and 1440 CSS pixels. Intercept submissions and verify destinations without a transaction.
3. Run mobile Lighthouse on localhost. The lab blocks external HTTPS. Targets are 95/95/95/100. Check real LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 separately at p75.
4. Review PR checks and diff. After merge compare the public response with the expected revision. Record outstanding issues.

## Monitoring and recovery
The Site quality workflow is intended for PRs, main pushes, manual runs and Sundays 22:17 UTC. Check enablement, step summaries and failures in Actions. Notifications depend on account settings. A workflow alone does not enforce required checks. The independent Monday 09:00 Taiwan review uses the same site checks.

Record failing URLs and last good SHA. Use a recovery branch from latest main, revert the isolated squash commit, test, and open a recovery PR. Preserve privacy fixes. Recheck production. Git history covers code. Keep a separate offline git bundle. External orders and services require separate backups.
