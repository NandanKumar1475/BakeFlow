# Operating the local pilot

## Roles and privacy

The public demo and editor use a sample menu. Editing /edit changes only the current browser’s draft. Store changes for a real signed-in bakery go through its Store tab. Enter business details intended for publication only. Never put a home address in the public pickup field unless the baker knowingly chooses to publish it.

- Anonymous users see the enabled menu, including public prices, contact fields, visible products and calendar restrictions. An active bakery link is discoverable through the sitemap. The site and one-file exports are independent snapshots. Replacing the hosted copy does not revoke a previously sent file.
- Owners can edit their own records and storefront. Record enquiries after receiving them. No WhatsApp webhook, message delivery receipt, payment processor or automatic confirmation is connected. When recording a customer, verify spelling and phone. Records without a phone are grouped by name, which may be ambiguous.
- Administrators manage profiles, access, stock availability, export UI, the custom cake shortcut and manual subscriptions. Disabling export controls is a UI convenience. Public menu information remains public. Clients cannot turn on a protected stock feature with their own save requests. Only enabled accounts can authenticate.
- Dashboard access follows the current login across tabs. Use separate browser profiles to test different roles. Changing passwords removes sessions. The access file is a first-run record and becomes stale after password changes. No email recovery is configured.
- Users review an enquiry locally. Choosing WhatsApp passes the message to WhatsApp in a URL, which may remain in browser history. Send is a separate customer action. A copied message, order CSV, backup, printed summary or WhatsApp chat must be protected separately. Delete unnecessary records, including expired backups. The demo contact inbox prunes records over 30 days old when opened. Avoid entering any card, UPI PIN, OTP or bank credentials.

## Architecture

The browser UI uses React, TypeScript, CSS, locally packaged fonts, QRCode, Lucide and fflate. Shared rules validate profiles, calendar data and estimates. The API runs in Node and binds only to loopback. It relies on SQLite with one profile and ledger per account. The server chooses the tenant from the signed-in session. Updates carry an expected revision. Reload after a conflict. There are no external DB credentials or shared cloud accounts. The administrator can see order counts but the client list omits ledger rows.

New passwords use scrypt with N=131072, r=8, p=1 and a random salt. Initial development hashes are upgraded on login. Random session tokens are hashed in storage. Cookies use HttpOnly, Strict same-site, eight-hour expiry and Secure for HTTPS origins. Writes require an exact origin and JSON. There are process-local request limits. Client photos are rasterised to WebP. The backend checks changed images and uses Sharp to decode them. Each request is capped at 12 MB, each image URL at 1.8 million characters, each ledger list at 5,000 rows and each menu at 100 items. Keep images small. One set of hours, weights, flavours and recipe choices applies across custom cakes. Delivery is a flat fee.

References used for security settings include [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). For browser-specific installation behaviour see [MDN on installable PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).

## Before hosting the dashboards

The local implementation is a single-machine pilot. Before offering hosted access, arrange an independent review and apply HTTPS, per-client request limits at a trusted proxy, nonblocking authentication under load, restrictive script policies, account recovery, auditable support actions, encrypted backups, monitoring, staff permissions and a client-approved privacy/retention process. Current whole-ledger writes and client-list image transfers suit a small local installation. For scale migrate orders, catalogue and stock into separately indexed tenant tables. Keep the dashboard private until the chosen deployment is reviewed.

## Daily checks

1. Review holidays and unavailable slots before opening. Customers can request a time without reserving it. Change hosted menus after editing a static site.
2. Match incoming chats to the correct customer. Verify feasibility, allergen concerns, delivery area, fees and advances independently. Only then set the appropriate status.
3. Balance due excludes enquiries, pending and cancelled orders. Delivered sales use the manually entered order date and amount. Profit is delivered order value less recorded expenses. It is not an accounting statement. Manually reconcile cash, cancellations and refunds.
4. For erasure, verify the exact person first. Customers → Order history → Erase customer and orders removes their matching records and alters totals. Check for duplicates and handle separately retained copies according to the agreed retention policy.
5. Create a backup after work and test recovery periodically. Keep configuration backups and secrets in separate private locations.
