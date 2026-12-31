# IcingDesk · feature decisions

The audience is a single bakery operator managing custom orders in India. These are product judgements for a small pilot, not forecasts. Value, complexity, incremental infrastructure, upkeep and potential revenue are rated low (L), medium (M) or high (H). Zero means no new paid infrastructure in the pilot. Priority reflects the work to launch, including items now implemented. P0 blocks any real-customer launch, P1 is required before commercial launch, P2 is useful and P3 is exploratory.

| Capability | Current decision and customer advantage | Value | Complexity | Infra | Upkeep | Revenue | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Business dashboard | Existing next actions and balances. Added monthly summary and download. | H | M | 0 | L | H | P1 |
| Orders and customers | Existing CRUD. Added 20-record pages while preserving filtered exports. | H | M | 0 | M | H | P1 |
| Catalogue | Existing variants, photos and availability. Require deliberate price entry. | H | M | L | M | H | P1 |
| Ingredient stock | Existing manual amounts. Defer automatic recipe drawdown until units and waste are proven. | M | H | L | H | M | P2 |
| Low stock | Existing minimum thresholds. Avoid push alerts for now. | M | L | 0 | L | M | P2 |
| Recipe costing | Added private saved recipes, ingredient packs, overhead, margin and updates. | H | M | 0 | M | H | P1 |
| Sales analytics | Existing six-month sales. Added fulfilment-month totals. | H | M | 0 | L | M | P1 |
| Expenses | Existing dated records and CSV. Included in new month summaries. | H | L | 0 | L | M | P1 |
| Customer history | Existing phone grouping and erasure. Shared numbers need human review. | H | M | 0 | M | M | P1 |
| Invoices | Existing printable quotes and order records. Defer compliant tax invoicing pending review. | H | H | L | H | H | P2 |
| Custom orders | Existing cake options and enquiry import. Confirm manually to avoid overbooking. | H | M | 0 | M | H | P1 |
| Scheduling | Existing pickup, delivery PIN zones and capacity. Pickup is the new default. | H | M | 0 | M | H | P1 |
| Status | Existing owner status transitions. Defer unauthenticated tracking links. | H | M | L | M | M | P1 |
| Storefront | Existing public links and QR. New approved free limit and re-review after phone changes. | H | M | L | M | H | P1 |
| WhatsApp | Existing bilingual customer messages and draft import. No inbox access required. | H | M | 0 | L | H | P1 |
| Notifications | Manual response drafts exist. Automated delivery needs consent, provider and operating budget. | M | H | H | H | M | P3 |
| Reminders | Existing calendar files. Automated scheduling deferred. | M | L | 0 | L | M | P2 |
| Import and export | Existing backups, CSV and menu downloads. Added recipes to backup. | H | M | 0 | M | H | P1 |
| Reports | Added monthly management CSV. No statutory filing. | M | L | 0 | L | M | P2 |
| Multiple businesses | Separate bakery accounts exist. Defer a shared owner portfolio. | L | H | M | H | M | P3 |
| Staff | Admin and single owner exist. Named staff permissions need a separate identity model. | M | H | M | H | H | P3 |
| Business settings | Existing editor. Added account requests, no silent upgrades. | H | M | 0 | M | M | P1 |
| Mobile | Responsive web and larger controls. Continue validating on physical phones. | H | M | 0 | M | H | P1 |
| PWA | Standalone menu ZIP supports offline viewing. No offline private writes. | M | H | L | H | L | P2 |
| Feedback | Added direct support and feedback links. Validate delivery before inviting users. | M | L | 0 | L | M | P1 |
| Onboarding | New in-app approval and visible request state replace manual lead-form handoff. | H | M | 0 | M | H | P1 |
| Help | FAQ, support, terms and operator runbook. Defer a paid helpdesk. | H | L | 0 | M | M | P1 |
| Monetisation | Free self-service, support tiers, server-side quota and review, optional expiry. Live collection blocked. | H | H | 0 | M | H | P1 |
| Retention and erasure | Password-confirmed request and withdrawal. Finish operational removal and restore drills before wider release. | H | H | L | H | M | P1 |
