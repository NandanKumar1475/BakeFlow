# IcingDesk hosting

[Cloudflare](https://icingdesk.bakeflowindia.workers.dev/) is the primary site and search destination. [Netlify](https://bakeflowindia.netlify.app/) is the fallback. Read the [launch and recovery guide](launch.md) before deploying or rolling back.

## Reproducible builds

Use Node 24 and the repository lockfile. Run `npm ci` from the project root. The project uses React, TypeScript, esbuild and Sharp. The Windows SQLite pilot, local data and operator credentials stay outside the upload directories.

| Destination | Build | Publish |
| --- | --- | --- |
| Existing Netlify project | `npm run cloud` | `cloud-public` and `cloud-functions` per `netlify.toml` |
| Existing bakeflow Worker | `npm run build:worker` | `npx wrangler deploy` per `wrangler.jsonc` |

For native continuous deployment connect each existing project to the same GitHub repository. Set production to `main` and avoid branch previews for this deployment. Limit the provider installations to IcingDesk. The Cloudflare build command and deploy command are separate settings in [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/). The [Netlify Git integration](https://docs.netlify.com/build/git-workflows/repo-permissions-linking/) reads the committed build settings. Connecting a repository can trigger a production build. Confirm the provider deployment histories show the same source revision before declaring automatic publishing active.

A manual Worker release uses `npm run deploy:worker` with an authorized Wrangler profile, or the same built module and [Static Assets Direct Upload API](https://developers.cloudflare.com/workers/static-assets/direct-upload/) in the connected account. The two control files become asset configuration on direct uploads. Never publish the repository root, source maps, local login files, test output or the function source as assets. The existing manual Netlify procedure is in [cloud.md](cloud.md).

## Routing, caching and privacy

- Assets serve the homepage, demo, registration, recovery, owner and admin screens. The storefront rewrite serves the workspace shell without changing the bakery URL. Unknown addresses return 404. Export downloads resolve the stable JS and CSS URLs to the current hashed assets.
- Both hosts use separate host-only cookies and the same Cloudflare Durable Objects records. Store the matching BAKE_REPLICA_KEY on both hosts. Keep payment provider secrets on Netlify. Forms and optional payment webhooks stay on Netlify.
- Worker responses and workspace HTML are not cached. Fingerprinted bundles and WebP images are immutable for one year. Public HTML revalidates. Netlify pages carry noindex headers and public canonical references to Cloudflare. Only the Cloudflare homepage and demo are listed in its sitemap. A future domain change must update the origin check, canonical URLs, redirects and tests together.
- Account rate limits use the client address provided by the host. Monitor 429s and the free allowances for requests, SQLite writes, storage and compute.

## Verification and rollback

Use `npm run test:hosting` for a read-only Edge smoke test of both production URLs. Pass browser names after `--` to expand coverage. Run `node tests/hosting-fallback.mjs` to simulate API interruptions inside an isolated browser and confirm both fallback directions. Use `npm run measure:hosting` for the live homepage comparison. Performance runs need an idle machine. Keep them separate from functional checks.

Run `npm run test:worker`, `npm run typecheck`, `node tests/cloud.mjs` and `node tests/public.mjs`. The last two use local test services and Edge. For live checks run `node tests/hosting-live.mjs msedge chrome firefox webkit` with the corresponding Playwright browsers installed. The default skips login. Keep the practice account opt-in local. `node tests/hosting-performance.mjs` records three mobile Lighthouse runs per host in `test-output`.

Roll back only to releases with the same storage model and binding. Follow [the recovery guide](launch.md) to avoid diverging records. Never roll back to the original unreplicated Blobs backend after migration.

## IcingDesk branded entry point

GitHub main builds both Workers with `npm run build:worker`. The icingdesk project deploys with `npx wrangler deploy --config icingdesk/wrangler.jsonc`. Static files are served directly. The ORIGIN binding sends the two public API paths to the existing bakeflow service. Keep that service, its Durable Objects and its workers.dev address active. Each hostname requires a separate sign-in. The original address remains usable for old links. Canonical URLs point to IcingDesk. Netlify remains the backup.

For a frontend rollback select a known working deployment in the icingdesk project. For a backend rollback check stored record compatibility before switching the bakeflow deployment. Never roll back customer data to fix a frontend issue.
