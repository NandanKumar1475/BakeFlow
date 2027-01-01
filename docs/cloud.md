# IcingDesk 0.4 · Hosted workspace guide

[Home](https://icingdesk.bakeflowindia.workers.dev/) · [Create a bakery](https://icingdesk.bakeflowindia.workers.dev/register) · [Owner](https://icingdesk.bakeflowindia.workers.dev/owner) · [Recovery](https://icingdesk.bakeflowindia.workers.dev/recover) · [Platform admin](https://icingdesk.bakeflowindia.workers.dev/admin) · [Website enquiries](https://app.netlify.com/projects/bakeflowindia/manage/forms/submissions)

[Signup QR](IcingDesk-Signup-QR.png) · [Registration preview](signup-mobile.png) · [Owner preview](owner-mobile.png) · [Admin preview](admin-mobile.png)

The screenshots show a local test workspace with fictional details. Share the signup QR or live links with interested bakers. The local address in the screenshots is for testing only.

## Start here

1. Open the platform sign-in link in a separate browser profile. The initial ID is **admin**. On the original PC the first password is in `data/cloud-setup/first-login.txt`. Move it into a password manager, use **Password** to change it, sign in again and remove the original plaintext file. The initial hash in `data/cloud-setup/admin.json` is for first provisioning only. Never redeploy it over a live account.
2. Use **Owner** in another browser profile. The private practice bakery has ID **bakeflow-demo**. Its initial login and recovery code are in `data/cloud-setup/demo-login.txt` on the original PC. Secure these separately. Its eight sample items have no real WhatsApp destination. Keep this practice account private.
3. Have the first real baker use **Create bakery**. They choose a stable lowercase ID and password. Have them save the private recovery code immediately. Recovery rotates the code and revokes existing sessions. Registration uses account IDs and does not verify email ownership. An admin-created account or a password reset by admin requires admin-assisted recovery if credentials are lost.
4. In **Store** add photos you may publish, a real business phone, menu items, preparation time, delivery rules and pickup windows. Save. Preview and verify with the baker. In Overview press **Request menu approval**. The request appears in Admin. Form submissions and private order records have separate inboxes.
5. Independently verify the bakery and contact number. In **Admin → Manage** choose the plan, set an agreed expiry date if applicable, select **Approve publishing**, and save. New self-service workspaces start private. Admin-created workspaces start approved and private. The owner refreshes the overview and presses **Publish menu**. The public URL uses `/s/` followed by the bakery ID. Check it in a signed-out window before sharing its QR.
6. **Unpublish** hides the menu. Removing approval hides it until the owner publishes again. Suspension signs the owner out and blocks access. An expiry date is inclusive in India. After that day the public menu is unavailable and the owner can still sign in and retrieve records. Renewing can reopen a previously published menu. Blank expiry means no automatic expiry. Copies exported outside IcingDesk remain independent.
7. Record a payment in Admin only after checking the actual payment. With manual renewal, set the agreed expiry yourself. The app does not automatically debit a baker by default.

## Daily use

- Review customer requests on WhatsApp and use **Orders → Paste enquiry** to make a draft. Check price and availability, then explicitly confirm the order. IcingDesk cannot read WhatsApp chats or automatically reserve a time from a message.
- Use **Request UPI payment** on an unpaid order. Enter the bakery’s own verified UPI ID and check the amount. The QR is generated in the browser and can be downloaded. The 50% option deducts advances already recorded. Requesting money has no effect on the paid amount or order status. Confirm the recipient in the payment app and reconcile against the bank before recording a receipt. QR compatibility depends on the merchant account and payment app.
- For a timed confirmed, preparing or ready order, **Calendar reminder** downloads an iCalendar event with an alert two hours before handover. Import it into a calendar that supports reminders. Changes require updating that calendar separately. The file uses a reference or record number and omits the customer name, phone and address.
- **Plan → Download backup** saves a private JSON file covering menu, orders, expenses and stock. Store encrypted copies daily and before significant edits. **Restore backup** replaces those records for the same bakery ID after confirmation. It does not restore credentials, approvals, payment history or subscriptions. Verify totals and test a signed-out menu after recovery. A customer and their orders can be erased in **Customers**. Handle retention and removal of separate backups, exports and chat copies as well.

## Cloud design and limits

The [hosting guide](hosting.md) covers both providers. Durable Objects hold live workspace records and Netlify Blobs store asynchronous standby copies. The [Netlify Free plan allows commercial applications](https://www.netlify.com/solutions/web-applications/) within [credit limits](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/). The plan checked has 300 credits a month, including 15 per production deployment. Compute, bandwidth and requests also count. Watch [team usage](https://app.netlify.com/teams/bakeflow/billing/usage). Exhaustion can interrupt service. Do not enable paid upgrades without owner authorization.

- Production has its own accounts and storage. Nothing in the PC’s SQLite database is synchronized. The existing local pilot remains a separate tool. Neither build reads a local customer database to create public assets.
- A server-generated session token is delivered in a Secure, HttpOnly, SameSite=Strict host cookie. Only token hashes persist. Sessions last eight hours with up to five active sessions per account. Passwords use salted scrypt. Requests check origin, roles, the signed-in account, data shape and revision. Conditional writes use the current storage version. An edit conflict requires reloading. Signups, password operations and login attempts have application rate limits. Authenticated public-menu requests receive the same public fields as signed-out requests.
- Photos are resized in the editor. The cloud service checks format, dimensions and supported WebP chunks. It does not run a malware scanner. Each workspace is capped at 3,850,000 serialized bytes including images. Keep photos small and export older records. A full admin list reads bakery records to compute summaries. Migrate to indexed transactional storage, separate media storage and managed backups before large-scale onboarding.
- Only Netlify administrators should have platform CLI access. The approved local CLI persists login across sessions. Use Netlify account applications settings to revoke it when no longer needed. Protect the Windows profile and keep configuration files out of uploads.
- This release has functional, authorization and isolation tests. It has not had an independent penetration test, a legal privacy review, a production load certification, or payment-provider certification. Arrange a privacy and retention policy, incident process, independent review and restore drill before broad rollout. The platform administrator can reset access, so verify requests privately.

## Repeatable releases

Use the project root on Windows with Node 24 or newer, npm and Microsoft Edge. The current Netlify CLI was installed locally under `test-output/deploy-tools`. An extracted source archive can use the pinned CLI through npm.

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:cloud
node tests/public.mjs
npx.cmd --yes netlify-cli@27.33.0 status
```

If needed, log in using the official CLI and link **bakeflowindia**. Verify the team and URLs. The production release command below publishes a new version and consumes free credits. Only run for an approved release.

```powershell
npx.cmd --yes netlify-cli@27.33.0 deploy --no-build --dir cloud-public --functions cloud-functions --prod --site b06ba374-7e8c-4d3c-94c9-c4c32a29543b
```

Use the freshly generated folders together. Uploading the older static ZIP would remove the hosted workspace and API from the live deployment. Never upload the full repository, data folder or source archive. Preserve form detection. Confirm the live signup, sign-in, menu and form, and verify data after any deployment. Roll back by selecting the last working hosted deploy in Netlify. A deploy rollback does not undo database changes. Do not reset the database to roll back code.

Before a fresh deployment, configure a dedicated namespace, origin checks and matching service keys as described in [launch and recovery](launch.md). For a new, empty environment only, set the function's `BAKE_ORIGIN` to its exact HTTPS origin. Provision a fresh admin using `node cloud/bootstrap.mjs` from a clean private workspace. With the CLI linked to the correct empty project, check `netlify blobs:list bakeflow-workspaces` first. Only if no admin exists, use `netlify blobs:set bakeflow-workspaces platform-admin --input data/cloud-setup/admin.json`. Do not use the force option. A separate site is required for staging because site-wide storage persists across deploys.

## Optional recurring membership

Future integration notes only. Both production handlers currently block collection. Changing environment settings alone does not enable it.

For direct merchant UPI, see [the setup and verification checklist](launch.md). Automatic gateway charging is disabled. The initial release uses manual plan records and direct bakery UPI requests. [Razorpay lists transaction fees](https://razorpay.com/pricing/) and [possible KYC processing charges](https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained/). Do not activate a live account under a zero-spend instruction. No bank details, Aadhaar, payment PINs or API secrets belong in a support chat.

The adapter implements [Razorpay subscriptions](https://razorpay.com/docs/payments/subscriptions/), plan validation, hosted authorization, cancellation, and [signed webhook processing](https://razorpay.com/docs/webhooks/validate-test/). It is for the baker’s IcingDesk membership only. On a separate test site use test-mode credentials and matching monthly plans. Configure function-only environment values for `BAKE_BILLING=test`, `BAKE_KEY_ID`, `BAKE_KEY_SECRET`, `BAKE_WEBHOOK_SECRET`, and `BAKE_PLAN_BASIC`, `BAKE_PLAN_PROFESSIONAL`, `BAKE_PLAN_BUSINESS` for the enabled monthly plans at ₹199, ₹399 and ₹699 respectively. Register the HTTPS endpoint `/.netlify/functions/workspace?op=webhook` for [subscription events](https://razorpay.com/docs/webhooks/subscriptions/), including charged, pending, cancelled, halted, completed and activated. Use a separate webhook secret. Never include these values in an upload or client script.

An approved owner can opt into twelve monthly charges and complete authorization at the provider. An authorization link is not a receipt. The adapter checks captured payment, plan, amount and currency, deduplicates payment IDs and updates expiry on verified charges. Test provider webhooks, declines, expiry, refunds, plan changes, cancellation and settlement reconciliation before considering any live switch. Refunds, disputes, missing notifications and interrupted authorizations require manual reconciliation. A suspended account or paused menu does not cancel a provider mandate. Check cancellation in the provider dashboard separately.
