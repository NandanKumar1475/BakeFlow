# BakeFlow 0.2

[Compare five competitors](docs/competition-v02.md) · [Run the interactive pitch](http://127.0.0.1:4321/business#walkthrough) · [Try an offline menu](docs/Demo.html)

**New in this release.** Choose delivery areas and fees by PIN, check availability before choosing a cake, paste an English or Hindi BakeFlow WhatsApp message into a private draft and print an estimate. The connected menu checks booking limits before review. Independent exports rely on manually configured dates. See [the operator guide](docs/operations.md) for the full workflow.

React and TypeScript storefront, local Node.js service and SQLite workspace for a bakery pilot. The standalone customer menu is the first commercial deliverable. No API account or paid service required.

## Windows

1. Extract the ZIP to its own folder. Install Node.js 24 LTS or newer with npm if missing. Tested here with Node 26 and Edge.
2. Double-click **Start-BakeFlow.cmd**. Keep its console open. First installation needs internet. Alternatively run npm ci and npm start from PowerShell using npm.cmd.
3. Visit [the demo](http://127.0.0.1:4321/), [editor](http://127.0.0.1:4321/edit), [marketing](http://127.0.0.1:4321/business), [owner](http://127.0.0.1:4321/owner) or [admin](http://127.0.0.1:4321/admin). Use this exact host for sign-in.
4. On first startup the server writes unique credentials for admin and bloom in data/access.txt. Move these to a password manager and remove the plaintext file. Keep the data directory private. Stop with Ctrl+C. If port 4321 is occupied check for a running instance first. To change it copy .env.example to .env and edit both PORT and PUBLIC_ORIGIN.

## Deliver a menu

In /edit select a demo preset or start from the sample. Supply the baker’s own photos, number without +91, contact terms, prices and availability. All bakery profile fields are public. Save stores one browser-local draft in IndexedDB. Use Back up or restore a menu to keep a separate JSON file. The three presets only replace the open draft until you save. Preview, then Export HTML. The resulting index.html contains the visible menu and photos. Use Site ZIP to add a manifest, offline cache, icons and share image for an installable site. Enter the intended root HTTPS address before exporting for social previews and a sitemap. No private ledger or sessions are needed. Open it in Edge without a server. An internet connection is required for WhatsApp. A blank phone disables sending. Verify costs and recipient independently. Use the share icon with the final HTTPS address for a downloadable QR.

In /admin create a client with a unique lowercase ID and a strong temporary password. Start with an empty catalogue and replace the demo branding. The owner uses /owner, Store, Save. The active link is /s/ID. Owner and platform sessions share one login per browser profile. Use separate browser profiles. Prices are estimates. Payments, orders and subscription changes are manual. Expiry is informational. Suspension does not disable independent exported copies.

## Deployment

### Live BakeFlow demo

[BakeFlow India](https://bakeflowindia.netlify.app/) · [Butter & Bloom sample bakery](https://bakeflowindia.netlify.app/demo/) · [Homepage QR](docs/BakeFlow-QR.png) · [Bakery QR](docs/BakeFlow-Demo-QR.png) · [Website enquiry QR](docs/BakeFlow-Enquiry-QR.png)

The [website enquiry form](https://bakeflowindia.netlify.app/#request) accepts real requests for a bakery website. Netlify stores them in the [private submissions inbox](https://app.netlify.com/projects/bakeflowindia/manage/forms/submissions) and emails the BakeFlow business inbox. The sample bakery has a blank WhatsApp destination and accepts no real cake orders or payments. The editor, owner and admin tools still run locally. See [handling enquiries](docs/operations.md#website-enquiries) for follow-up.

1. Run `npm.cmd run netlify` from the project folder. It creates `netlify-public/` and `BakeFlow-Netlify.zip` from the bundled sample. The build checks the sample contact fields and rejects unexpected files in the output folder.
2. Run `node tests/public.mjs` with Edge installed to check the demo at mobile width. Keep a copy of the last working public ZIP before publishing a replacement.
3. To release an approved update, upload only `BakeFlow-Netlify.zip` to the existing **bakeflowindia** app in [Netlify](https://app.netlify.com/teams/bakeflow/projects). Git commits and local edits do not update the live site automatically. Check the free credit balance first.
4. Open both public links in a signed-out window. Check the menu, pricing and disabled cake message preview. Check that Netlify Forms lists `website-enquiry`. Keep form detection enabled and include `__forms.html` when publishing. The notification recipient is configured privately under Forms → Notifications. If the address changes, replace the affected QR images before sharing them again.

### Client storefronts

For an approved standalone pilot, extract the editor’s storefront.zip to its own folder with index.html at the root, or place just the one-file HTML export in a new folder. Never deploy the full source ZIP. The site package assumes a dedicated domain or subdomain. Serve it over HTTPS, open it online first and use the browser installation option if offered. A previously loaded device may still display a cached menu offline. In a client-owned [Netlify Free account](https://www.netlify.com/solutions/web-applications/) use manual deploy for that folder after permission. Commercial use is allowed within [plan limits](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/). Research snapshot showed 300 monthly credits, hard cap, no auto-recharge, 15 credits per published production deploy and 20 per GB bandwidth plus other metered usage. Check the dashboard and current terms before launch. Use the free subdomain. Verify HTTPS, phone, mobile layout and QR, then keep a previous export for rollback. Never upload this project, database, .env, test files or account list to static hosting.

The service binds to loopback. Do not expose it directly. Multi-user online hosting is outside this pilot. Before deploying it use a managed persistent host with TLS reverse proxy, strict body and request limits, protected secrets, monitoring, tested encrypted backups and independent security review. Configure PUBLIC_ORIGIN for the external HTTPS origin. There is no verified zero-cost hosted backend included.

## Operations and recovery

- db/001.sql is the idempotent startup migration. Access is enforced by the server using the session account, parameterised queries and a single account row per bakery. SQLite has no external user access here. No PostgreSQL RLS. The profile is public, the ledger private. Session tokens are hashed and expire after eight hours. Passwords use salted scrypt. Uploaded photos are resized in the browser and stored as WebP data URLs.
- Run npm.cmd run backup daily and before upgrades. The snapshot command uses the SQLite backup API, removes sessions from the copy and verifies database integrity. Copy the resulting data/snapshots/*.db file to encrypted offline storage. To test a restore run `node db/snapshot.mjs restore data/snapshots/FILE.db recovery-test` using your filename. The destination must be new. You can set BAKE_DATA to that recovered folder before restarting. Keep access.txt separate. For a restore stop the service, preserve the existing data directory, restore the snapshot into an empty data directory, remove stored sessions with the command below, restart and check counts and one storefront. Test on a separate copy first. Maintain retention and erasure records. Browser drafts require separate exports.
- Clear sessions from the project directory with Node using the default path
  `node -e "new (require('node:sqlite').DatabaseSync)('data/bake.db').exec('DELETE FROM sessions')"`
- Run npm.cmd ci, npm.cmd run typecheck, npm.cmd test, npm.cmd audit and node tests/performance.mjs after updates. Tests use Edge, temporary accounts under test-output and local ports 4319, 4328, 4329, 4337, 4341 and 9235. Keep test outputs private. Review dependency changes before applying them.
- Password changes are available in both dashboards. They invalidate existing sessions. Admin can also reset a bakery password. Read [security and limits](docs/operations.md) before handling names, addresses or payments.
- See [progress and limitations](PROGRESS.md), [market and pricing](docs/market.md), [sales kit](docs/sales.md), [prospects](docs/prospects.md) and [brochure](docs/brochure.html). Photo URLs in docs/photos.txt are from [Unsplash](https://unsplash.com/license). They illustrate demo products only. Font and library notices are in docs/NOTICE.txt and included in exported HTML.
