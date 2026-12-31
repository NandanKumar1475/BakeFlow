# IcingDesk 0.4 · private beta release

## Launch criteria

- Build both deployable directories from the lockfile. Typecheck and run the desktop, hosted, public, resilience and launch tests. Run npm audit. Keep all production billing mutations disabled.
- Check the hosted registration, account recovery, approval, plan change, deletion request, recipe storage, publishing, backup, permissions and sign-out paths with isolated records. Check widths 320, 390, 768 and 1440. Confirm exports and version conflicts.
- Publish the same change through main to both existing projects. Confirm the public pages, refreshed routes, matching release assets, support address, noindex on the secondary, protected account data and standby copy. Production smoke checks can use the private practice account. Never register or submit real customer data for testing.
- Before onboarding a real bakery, change the initial admin password privately. Check access to the support inbox, confirm the pilot conditions and ensure the baker can recover access. Keep private exports separate from the standby copy.

## Owner workflow

1. Create a free private workspace. Save the one-time recovery code securely. Add a phone number, availability, fees, realistic preparation time, photos you have permission to use and a priced product. New workspaces start with pickup and no extra fees.
2. In Overview select **Request menu approval**. An administrator checks the number and menu and approves in Manage. Refresh the workspace and publish. The owner controls when the link is live. Changing the saved WhatsApp number as owner requires another review.
3. The Free plan can publish eight available items. Hidden items and private order records stay available. Existing plan assignments remain in place. An administrator may record an agreed trial end date using Expiry. A plan request alone grants no access. No timed trial, charge or mandate starts at registration.
4. Use **Paste enquiry** to convert a customer message to a draft. Verify pricing, slot, delivery and payment independently. In Overview save a costing worksheet, edit it from Saved recipes and download a month summary. Figures use recorded order dates and expenses. They are management estimates, not statutory accounting statements.
5. Use Plan for backup, support, deletion and change requests. Backups contain sensitive order and recipe data. Keep them encrypted and test restore only with a disposable copy. Withdraw a pending request before submitting a different one.

## Operator workflow

Review requests are attached to the signed-in workspace. Look for them at the top of Admin. Check identity independently. The admin must change the plan or approve the listing to fulfil a matching request. Changing a plan does not imply a payment. If a request is declined, explain why to the verified business contact and have the owner withdraw it.

A deletion request requires the owner's password and a private storefront. It records intent only. Do not treat suspension as deletion. Verify scope and ownership privately. Identify primary, standby, original migration records, enquiry submissions and offline copies. Obtain authorisation and agree a retention schedule before removal. The application does not offer automated purge. Confirm the outcome to the owner. Do not invite the public until a documented and tested retention and erasure process is in place.

Payment operations remain blocked by default. Local tests enable isolated fixtures. A bakery generating its own order QR is a separate, pre-existing feature. An order QR is never evidence of settlement. The signup agreement, service terms and privacy information need qualified review. No trademark, compliance or payment certification is implied.

## Release and recovery

Run `npm run typecheck`, `npm test`, `npm run test:launch` and `npm audit`. The test suite regenerates sample screenshots and demo assets. For production use `npm run test:hosting -- msedge chrome firefox webkit`, `node tests/hosting-fallback.mjs` and `npm run measure:hosting`. Do not commit test logs, service credentials or private fixtures.

The primary hosts remain on their original free addresses. Internal names, cookies, IndexedDB, legacy workspace backup markers and the original service secret remain compatible. The new free plan, private recipes and review fields are additive. **Do not restore the old release after new-format records exist**. Roll forward with a corrected build which preserves those fields, billing restrictions and Durable Object names. For a UI problem restore only compatible UI changes in a new commit, test in an isolated environment first, then verify both deployments. If a provider fails, use the [recovery procedure](launch.md). Keep the original SQLite and Blobs copies private.

[Market and naming research](research.md) · [Product priorities](priorities.md) · [Hosting notes](hosting.md)
