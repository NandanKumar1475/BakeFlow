import {
  authorized,
  internal,
  storage,
  receiveBackup,
  initialize,
  edge,
  primary,
  transmit,
} from "./storage.mjs";
import { workspace } from "./workspace.mjs";
import { validId, publicData } from "./accounts.mjs";
const freshness = 10 * 60 * 1000;
const recheck = 4 * 60 * 1000;
// Only a successful authoritative read can renew the exact version on standby.
// Store the observation separately so menu traffic never rewrites a full account.
async function noteVersion(blobs, id, version, at) {
  const key = "verified/shops/" + id;
  const last = await blobs.getWithMetadata(key, { type: "json" });
  if (
    last &&
    (last.data.version > version ||
      (last.data.version === version && at - last.data.at < recheck))
  )
    return;
  await blobs.setJSON(
    key,
    { version, at },
    last ? { onlyIfMatch: last.etag } : { onlyIfNew: true },
  );
}
export async function runNetlify(
  req,
  { blobs, base, env, ip, send = fetch, defer, testCollection = false },
) {
  const url = new URL(req.url);
  const origin = env.BAKE_ORIGIN || primary;
  if (url.origin !== origin)
    return internal({ error: "Use the production site." }, 403);
  const op = url.searchParams.get("op");
  const unavailable = () =>
    internal(
      { error: "Workspace temporarily unavailable. Please retry shortly." },
      503,
    );
  const key = env.BAKE_REPLICA_KEY;
  if (!key || key.length < 40) return unavailable();
  if (op === "replica") {
    if (req.method !== "POST" || !authorized(req, key))
      return internal({}, 404);
    try {
      return internal(await receiveBackup(blobs, await req.json()));
    } catch {
      return unavailable();
    }
  }
  const id = url.searchParams.get("id");
  const menu = req.method === "GET" && op === "shop" && validId(id);
  try {
    let observation;
    const store = storage(async (payload) => {
      const at = Date.now();
      const result = await transmit(edge + "/api/storage", key, payload, send);
      if (
        menu &&
        payload.action === "read" &&
        payload.key === "shops/" + id &&
        result?.etag
      ) {
        observation = { version: Number(result.etag), at };
      }
      return result;
    });
    // The marker is written after all legacy records exist. Imports are create-only and safe to retry.
    await initialize(blobs, store);
    const response = await workspace(req, {
      store,
      base,
      ip,
      env,
      origin,
      testCollection,
    });
    response.headers.set("X-BakeFlow-Backend", "netlify");
    // A private or unpublished revision also invalidates any older public version.
    if (observation && [200, 404].includes(response.status)) {
      const task = noteVersion(
        blobs,
        id,
        observation.version,
        observation.at,
      ).catch(() => {});
      if (defer) defer(task);
      else await task;
    }
    if (response.status !== 503 || op !== "shop") return response;
  } catch {
    /* Never replay a write after a lost response. */
  }
  // Only short-lived public menu snapshots may be served during a coordination outage.
  // Sessions, availability and every mutation require a current, authoritative read.
  if (menu) {
    try {
      const [row, checked] = await Promise.all([
        blobs.get("standby/shops/" + id, { type: "json" }),
        blobs.get("verified/shops/" + id, { type: "json" }),
      ]);
      if (!row || checked?.version > row.version) return unavailable();
      const at =
        checked?.version === row.version
          ? Math.max(row.at, checked.at)
          : row.at;
      if (Date.now() - at < freshness) {
        const r = internal({ ...publicData(row.data), readOnly: true });
        r.headers.set("X-BakeFlow-Backend", "netlify-snapshot");
        return r;
      }
    } catch {}
  }
  return unavailable();
}
