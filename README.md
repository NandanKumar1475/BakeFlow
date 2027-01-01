# IcingDesk 0.4 · Hosted pilot

[First 10 bakeries pilot kit](docs/pilot.md) · [Blank tracker](docs/pilot-tracker.csv)

[Live site](https://icingdesk.bakeflowindia.workers.dev/) · [Register](https://icingdesk.bakeflowindia.workers.dev/register) · [Owner](https://icingdesk.bakeflowindia.workers.dev/owner) · [Admin](https://icingdesk.bakeflowindia.workers.dev/admin) · [Market comparison](docs/market-cloud.md) · [Try an offline menu](docs/Demo.html)

[Studio guide](docs/studio.md) · [Backup site](https://bakeflowindia.netlify.app/)

New self-service accounts start on the free tier. They can publish eight available products after approval, save private recipes and request a plan change or account removal. Live membership payments are paused in both production APIs. Existing domains, login accounts, backup formats and internal storage names are intentionally preserved. Use the [release checklist](docs/beta.md) and [market research](docs/research.md).

**Read [launch and recovery](docs/launch.md) before collecting payments.** **Start with the [hosted workspace guide](docs/cloud.md).** It covers your first sign-in, onboarding, publishing, backups, limits, deployments and billing. Netlify Functions and Cloudflare Durable Objects support private registration, owner recovery, admin approval, unique menu URLs, expiry and payment records. Independent bakers can request UPI advances, save backups and export calendar alerts. Automatic charging is disabled. See [testing](docs/testing.md) for the checks and limitations.

The Windows application uses an independent local SQLite workspace. Its users and data do not automatically appear online. The downloadable customer menu also runs independently.

## Windows local pilot

1. Extract the ZIP to its own folder. Install Node.js 24 LTS or newer with npm if missing. Tested here with Node 26 and Edge.
2. Double-click **Start-IcingDesk.cmd**. Keep its console open. First installation needs internet. Alternatively run npm ci and npm start from PowerShell using npm.cmd.
3. Visit [the demo](http://127.0.0.1:4321/), [editor](http://127.0.0.1:4321/edit), [marketing](http://127.0.0.1:4321/business), [owner](http://127.0.0.1:4321/owner) or [admin](http://127.0.0.1:4321/admin). Use this exact host for sign-in.
4. On first startup the server writes unique credentials for admin and bloom in data/access.txt. Move these to a password manager and remove the plaintext file. Keep the data directory private. Stop with Ctrl+C. If port 4321 is occupied check for a running instance first. To change it copy .env.example to .env and edit both PORT and PUBLIC_ORIGIN.

## Deliver a menu

In /edit select a demo preset or start from the sample. Supply the baker’s own photos, number without +91, contact terms, prices and availability. All bakery profile fields are public. Save stores one browser-local draft in IndexedDB. Use Back up or restore a menu to keep a separate JSON file. The three presets only replace the open draft until you save. Preview, then Export HTML. The resulting index.html contains the visible menu and photos. Use Site ZIP to add a manifest, offline cache, icons and share image for an installable site. Enter the intended root HTTPS address before exporting for social previews and a sitemap. No private ledger or sessions are needed. Open it in Edge without a server. An internet connection is required for WhatsApp. A blank phone disables sending. Verify costs and recipient independently. Use the share icon with the final HTTPS address for a downloadable QR.

In /admin create a client with a unique lowercase ID and a strong temporary password. Start with an empty catalogue and replace the demo branding. The owner uses /owner, Store, Save. The active link is /s/ID. Owner and platform sessions share one login per browser profile. Use separate browser profiles. Prices are estimates. Payments, orders and subscription changes are manual. Expiry is informational. Suspension does not disable independent exported copies.

## Deployment

### Hosted IcingDesk

[IcingDesk India](https://icingdesk.bakeflowindia.workers.dev/) · [Butter & Bloom sample bakery](https://icingdesk.bakeflowindia.workers.dev/demo/) · [Homepage QR](docs/IcingDesk-QR.png) · [Bakery QR](docs/IcingDesk-Demo-QR.png) · [Website enquiry QR](docs/IcingDesk-Enquiry-QR.png)

The [website enquiry form](https://icingdesk.bakeflowindia.workers.dev/#request) accepts real requests for a bakery website. Netlify stores them in the [private submissions inbox](https://app.netlify.com/projects/bakeflowindia/manage/forms/submissions) and emails the IcingDesk business inbox. The public sample has a blank WhatsApp destination and accepts no real cake orders or payments. See [handling enquiries](docs/operations.md#website-enquiries) for follow-up.

1. Run `npm.cmd run test:cloud` to prepare the site and server function, then test the workspace against Netlify’s local storage emulator.
2. Run `node tests/public.mjs` with Edge installed to check the demo and enquiry form.
3. Follow the [release procedure](docs/cloud.md#repeatable-releases) to publish both cloud folders together. The older `IcingDesk-Netlify.zip` contains the static demo only. Uploading it to the production site would remove the live backend. Pushing main triggers both production builds.
4. Open both public links in a signed-out window. Check the menu, pricing and disabled cake message preview. Check that Netlify Forms lists `website-enquiry`. Keep form detection enabled and include `__forms.html` when publishing. The notification recipient is configured privately under Forms → Notifications. If the address changes, replace the affected QR images before sharing them again.

### Client storefronts

For an approved standalone pilot, extract the editor’s storefront.zip to its own folder with index.html at the root, or place just the one-file HTML export in a new folder. Never deploy the full source ZIP. The site package assumes a dedicated domain or subdomain. Serve it over HTTPS, open it online first and use the browser installation option if offered. A previously loaded device may still display a cached menu offline. In a client-owned [Netlify Free account](https://www.netlify.com/solutions/web-applications/) use manual deploy for that folder after permission. Commercial use is allowed within [plan limits](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/). Research snapshot showed 300 monthly credits, hard cap, no auto-recharge, 15 credits per published production deploy and 20 per GB bandwidth plus other metered usage. Check the dashboard and current terms before launch. Use the free subdomain. Verify HTTPS, phone, mobile layout and QR, then keep a previous export for rollback. Never upload this project, database, .env, test files or account list to static hosting.

The local service binds to loopback. Keep it private. The online release uses a separate server-side function and a shared Cloudflare record store with a Netlify standby.

## Local operations and recovery

- db/001.sql is the idempotent startup migration. Access is enforced by the server using the session account, parameterised queries and a single account row per bakery. SQLite has no external user access here. No PostgreSQL RLS. The profile is public, the ledger private. Session tokens are hashed and expire after eight hours. Passwords use salted scrypt. Uploaded photos are resized in the browser and stored as WebP data URLs.
- Run npm.cmd run backup daily and before upgrades. The snapshot command uses the SQLite backup API, removes sessions from the copy and verifies database integrity. Copy the resulting data/snapshots/*.db file to encrypted offline storage. To test a restore run `node db/snapshot.mjs restore data/snapshots/FILE.db recovery-test` using your filename. The destination must be new. You can set BAKE_DATA to that recovered folder before restarting. Keep access.txt separate. For a restore stop the service, preserve the existing data directory, restore the snapshot into an empty data directory, remove stored sessions with the command below, restart and check counts and one storefront. Test on a separate copy first. Maintain retention and erasure records. Browser drafts require separate exports.
- Clear sessions from the project directory with Node using the default path
  `node -e "new (require('node:sqlite').DatabaseSync)('data/bake.db').exec('DELETE FROM sessions')"`
- Run npm.cmd ci, npm.cmd run typecheck, npm.cmd test, npm.cmd audit and node tests/performance.mjs after updates. Tests use Edge, temporary accounts under test-output and local ports 4319, 4328, 4329, 4337, 4341 and 9235. Keep test outputs private. Review dependency changes before applying them.
- Password changes are available in both dashboards. They invalidate existing sessions. Admin can also reset a bakery password. Read [security and limits](docs/operations.md) before handling names, addresses or payments.
- See [progress and limitations](PROGRESS.md), [market and pricing](docs/market.md), [sales kit](docs/sales.md), [prospects](docs/prospects.md) and [brochure](docs/brochure.html). Photo URLs in docs/photos.txt are from [Unsplash](https://unsplash.com/license). They illustrate demo products only. Font and library notices are in docs/NOTICE.txt and included in exported HTML.
