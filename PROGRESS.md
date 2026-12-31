# IcingDesk 0.4

See the [beta release](docs/beta.md) for current operation, [priorities](docs/priorities.md) and [naming research](docs/research.md). Older entries below describe earlier releases.

# IcingDesk 0.3.0

## Hosted pilot

- Published the [cloud release](https://bakeflowindia.netlify.app/) on Netlify Free. See [first login and operating instructions](docs/cloud.md), [five competitors and sales approach](docs/market-cloud.md), and [checks](docs/testing.md).
- Registered owners get a private draft, recovery code, order dashboard, product editor, capacity checks, backup, payment QR and optional calendar reminder. Admin approval and owner publication are both required for a self-registered store. Expiry hides the public link while retaining owner access. The live practice bakery is private.
- Real payment processing remains off. The optional Razorpay integration uses simulated test coverage only. Keep manual renewals until provider testing, merchant approval, pricing acceptance and consent are complete. No live charge, paid service or prospect outreach occurred.
- The CLI is linked to the existing project. Deploy both cloud folders together. Never upload the old demo ZIP as a production release. Pilot constraints include the free credit ceiling, file sizes and manual backups. Complete an independent security review before scaling.

## Earlier milestones

- Published the [website enquiry form](https://bakeflowindia.netlify.app/#request) on Netlify Free. Verified a labelled internal test in the [private Netlify inbox](https://app.netlify.com/projects/bakeflowindia/manage/forms/submissions) and in the business Gmail inbox. Review submissions received before email alerts were enabled in Netlify. The [sample bakery](https://bakeflowindia.netlify.app/demo/) still only previews cake messages. The localhost demo requests and SQLite records stay local. See the [deployment guide](README.md#hosted-bakeflow) for updates and QR files.
- See [the updated five-product comparison](docs/competition-v02.md). The strongest Indian alternatives already include order and payment tools. The pilot offer focuses on a done-for-you storefront, file ownership and a shorter WhatsApp workflow.
- Added delivery zones, early time planning, persistent bag shortcut, connected capacity checks, English and Hindi enquiry import, duplicate checks, order filters, a printable estimate and a refreshed sales walkthrough.
- The application uses the existing database schema and supports earlier profiles. Existing account settings default to no booking limits and flat-rate delivery until changed.

## Delivery status

The current milestone is a personalised storefront pilot. The public demo is live. No purchase, outreach or customer payment has occurred. Spend is ₹0. The original prototype was inaccessible. The supplied brief and linked market research guided this implementation.

- Phase 1 delivered locally. The standalone HTML and installable website package include a configurable menu, Hindi and English enquiry controls, cake sketch, cart, IST preparation rules, blackout dates, optional delivery, estimate, customer review and QR. Three sample palettes and profiles are available. A blank demo phone deliberately prevents sending.
- Phase 2 delivered locally. The owner dashboard supports orders, customer history, repeat orders, a month calendar, ingredient alerts, costs, expenses, payment tracking, six-month sales, printable replies and Excel-readable CSV. Use the owner account to manage the server demo. Manual records only.
- Phase 3 delivered as a local pilot. Platform administrators manage clients, plans, payments, reminders, menu profiles, access, selected feature switches and demo requests. The separate hosted pilot is described above.
- Sales pack delivered. The 30 linked prospects were checked against public editorial pages. Current availability and permission to contact remain unverified. Do not contact anyone without explicit authorisation.

## Next commercial step

Choose one interested bakery with permission to use its catalogue. Offer five items at ₹799 once as a pricing test. Confirm scope and images, build a private sample, verify a real estimate and QR with the owner and obtain approval for release. Track fulfilment time and payment. No lead has been qualified or contacted.

## Boundaries

A static export is independent of the server. Suspension and future price changes cannot recall it. Orders and subscription records are manually entered. Local expiry is informational. Hosted expiry controls publishing. The website package supports offline browsing after first load. WhatsApp still requires connectivity. Hindi covers the main customer controls and message, while custom copy, some helper text and dashboards use the baker's language or English. Pricing rules and recipes are shared across cakes, with a 500 g base. Delivery uses a flat rate or specific PIN zones. No live slot reservation, automatic stock decrement, tax invoicing, native spreadsheet file or payment reconciliation is provided.

Public access and sample pricing were verified on Netlify. Local mobile checks used Windows Edge with viewport simulation. Real phones, WhatsApp delivery, public SEO indexing, production load and independent penetration testing remain unverified. See docs/testing.md for executed tests.
