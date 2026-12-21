# Video conversion measurement and evidence

## Web funnel (existing GA tag)

The root homepage and video portfolio load one small first-party script that emits these events through the existing GA tag. It adds no analytics property, cookies, remote vendor or personal identifier. Event payloads contain only a fixed `video_source` value. The script skips the site's `?test=1` mode.

| Event | Meaning | Not evidence of |
| --- | --- | --- |
| video_portfolio_click | Visitor clicks an entry from home | Video viewed |
| video_sample_play | Native video begins playing, once per sample per page load | Completed video or buyer interest |
| video_sample_open | Click toward a standalone video file | Playback |
| video_whatsapp_click | Click opening a WhatsApp conversation | Message sent or received |
| video_trial_click | Click opening a WhatsApp conversation about a US$30 trial | Paid trial or confirmed order |
| video_inquiry_draft_prepared | Local email/WhatsApp text prepared | Inquiry sent |
| video_inquiry_copy_click | Attempt to copy an email or WhatsApp draft | Actual send |
| video_email_open | Click opening a local email draft | Email sent or received |

No free-text form entries, project details, contact data, message contents or customer/transaction IDs are included in these custom event payloads. No purchase, paid conversion or payment events are fabricated. Existing Analytics/Clarity settings and auto-collected events are unchanged; check site consent and retention settings before any analytics administration change.

## Actual inquiries, orders and cash

Keep evidence in the existing private operational records (not this public repository). Record one internal project reference per actual project, with channel, date/time, project scope, inquiry status, quote value/currency and acceptance date, payment terms, receipt/reference and cleared cash received/date/currency. The actual inquiry is counted only after a genuine inbound message is received; acceptance requires explicit written buyer agreement, and actual cash requires confirmed receipt or payment record. Keep unknown attribution as unknown. Do not record card details, customer messages, bank records or IDs in GA or public files.

For each period compare aggregate web action counts with the actual inbox/CRM outcomes. Site events and private transaction records have different denominators and cannot be matched person-by-person; keep confirmed source if supplied, otherwise label unknown. Do not equate clicks, drafts, quoted value, promised deposits and actual receipts. Report gross receipts, refunds and net receipts separately.

Publish real portfolio case studies and testimonials only if the customer permits display of specific media and text, and the attribution and scope are verifiable. In the absence of permission, show independent concepts with clear labeling. Do not publish private project materials, invented ratings, or unverified names/brand claims.

## Test before deployment

Use isolated synthetic data to verify root→portfolio, five native videos, ESG and comparison sections, WhatsApp links, local draft, email and WhatsApp copy paths and invalidation on edits, 390/768/1440px viewports. Verify event names and fixed source payloads without external network or sending. After separately approved deployment, check the deployed pages and only report analytics observations when access and actual events are verified. Never send test customer messages or transactions.
