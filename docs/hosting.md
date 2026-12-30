# BakeFlow hosting

[Netlify](https://bakeflowindia.netlify.app/) is the primary site. [Cloudflare](https://bakeflow.bakeflowindia.workers.dev/) is a secondary frontend. Share the Netlify URL with customers. Both frontends depend on Netlify Functions, Blobs and Forms. An outage or an exhausted Netlify credit allocation will affect both apps.

## Reproducible builds

Use Node 24 and the repository lockfile. Run `npm ci` from the project root. The project uses React, TypeScript, esbuild and Sharp. The Windows SQLite pilot, local data and operator credentials stay outside the upload directories.

| Destination | Build | Publish |
| --- | --- | --- |
| Existing Netlify project | `npm run cloud` | `cloud-public` and `cloud-functions` per `netlify.toml` |
| Existing bakeflow Worker | `npm run build:worker` | `npx wrangler deploy` per `wrangler.jsonc` |

For native continuous deployment connect each existing project to the same GitHub repository. Set production to `main` and avoid branch previews for this deployment. Limit the provider installations to BakeFlow. The Cloudflare build command and deploy command are separate settings in [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/). The [Netlify Git integration](https://docs.netlify.com/build/git-workflows/repo-permissions-linking/) reads the committed build settings. Connecting a repository can trigger a production build. Confirm the provider deployment histories show the same source revision before declaring automatic publishing active.

A manual Worker release uses `npm run deploy:worker` with an authorized Wrangler profile, or the same built module and [Static Assets Direct Upload API](https://developers.cloudflare.com/workers/static-assets/direct-upload/) in the connected account. The two control files become asset configuration on direct uploads. Never publish the repository root, source maps, local login files, test output or the function source as assets. The existing manual Netlify procedure is in [cloud.md](cloud.md).

## Routing, caching and privacy

- Assets serve the homepage, demo, registration, recovery, owner and admin screens. The storefront rewrite serves the workspace shell without changing the bakery URL. Unknown addresses return 404. Export downloads resolve the stable JS and CSS URLs to the current hashed assets.
- The Worker accepts only the configured production origin and known operations. It passes the host-only bakery session to the fixed Netlify workspace endpoint and relays its secure cookie. A user signs in separately on each host. Forms forward only expected enquiry fields. The payment webhook stays on Netlify. Keep billing secrets and the production origin on Netlify. Cloudflare requires no app secrets.
- Worker responses and workspace HTML are not cached. Fingerprinted bundles and WebP images are immutable for one year. Public HTML revalidates. Cloudflare pages carry noindex and canonical references to Netlify. A future domain change must update the origin check, canonical URLs, redirects and tests together.
- Account rate limits use the IP observed by Netlify. Some proxied visitors can share a limit. Watch for 429 responses. Do not trust a client-provided forwarding header.

## Verification and rollback

Use `npm run test:hosting` for a read-only Edge smoke test of both production URLs. Pass browser names after `--` to expand coverage. Use `npm run measure:hosting` for the live homepage comparison. Both commands write local evidence under the ignored test-output directory. Performance runs need an idle machine. Keep them separate from functional checks.

Run `npm run test:worker`, `npm run typecheck`, `node tests/cloud.mjs` and `node tests/public.mjs`. The last two use local test services and Edge. For live checks run `node tests/hosting-live.mjs msedge chrome firefox webkit` with the corresponding Playwright browsers installed. The default skips login. Keep the practice account opt-in local. `node tests/hosting-performance.mjs` records three mobile Lighthouse runs per host in `test-output`.

For a bad Worker release, use Deployments in the Cloudflare dashboard or `npx wrangler rollback <known-good-version-id>` with an authorized profile. This restores code and assets. On a first release without an earlier version, direct visitors to Netlify and disable only the new Worker's workers.dev route in Settings if needed. Do not delete the Worker or alter DNS. For a bad Netlify release, use Deploys to publish a known-good production deploy. Revert the faulty source change before the next automatic build. Rolling back code does not restore or delete bakery records. Check the homepage, demo, sign-in, private-store response and logout after any rollback.
