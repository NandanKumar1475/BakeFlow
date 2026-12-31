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
export async function runNetlify(req, { blobs, base, env, ip, send = fetch }) {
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
  try {
    const store = storage((payload) =>
      transmit(edge + "/api/storage", key, payload, send),
    );
    // The marker is written after all legacy records exist. Imports are create-only and safe to retry.
    await initialize(blobs, store);
    const response = await workspace(req, { store, base, ip, env, origin });
    response.headers.set("X-BakeFlow-Backend", "netlify");
    if (response.status !== 503 || op !== "shop") return response;
  } catch {
    /* Never replay a write after a lost response. */
  }
  // Only short-lived public menu snapshots may be served during a coordination outage.
  // Sessions, availability and every mutation require a current, authoritative read.
  const id = url.searchParams.get("id");
  if (req.method === "GET" && op === "shop" && validId(id)) {
    try {
      const row = await blobs.get("standby/shops/" + id, { type: "json" });
      if (row && Date.now() - row.at < 600000) {
        const r = internal({ ...publicData(row.data), readOnly: true });
        r.headers.set("X-BakeFlow-Backend", "netlify-snapshot");
        return r;
      }
    } catch {}
  }
  return unavailable();
}
