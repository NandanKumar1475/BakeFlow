// Identical optimistic concurrency API on both compute platforms.
import { timingSafeEqual } from "node:crypto";
export const edge = "https://bakeflow.bakeflowindia.workers.dev";
export const primary = "https://bakeflowindia.netlify.app";
export function authorized(request, key) {
  if (!key || key.length < 40) return false;
  const a = Buffer.from(request.headers.get("Authorization") || "");
  const b = Buffer.from("Bearer " + key);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const internal = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
export async function transmit(destination, key, payload, send = fetch) {
  if (!key || key.length < 40) throw Error("Store not configured");
  const res = await send(destination, {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(9000),
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (
    !res.ok ||
    !res.headers.get("content-type")?.startsWith("application/json")
  )
    throw Error("Replica unavailable");
  return res.json();
}
export function storage(call) {
  const read = (key) => call({ action: "read", key });
  const save = (key, data, condition) =>
    call({ action: "save", key, data, condition });
  return {
    getWithMetadata: read,
    get: async (key) => (await read(key))?.data ?? null,
    set: (key, value, condition) => save(key, JSON.parse(value), condition),
    setJSON: save,
    list: () => call({ action: "list" }),
  };
}
// The original Blobs records are retained intact for rollback. Each replica has a monotonic version.
export async function receiveBackup(blobs, { key, version, data }) {
  if (
    !/^(shops\/[a-z][a-z0-9-]{2,39}|platform-admin|merchant|receipt\/[a-f0-9]{64})$/.test(
      key,
    ) ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    !data
  )
    throw Error("Invalid replica");
  const path = "standby/" + key;
  for (let i = 0; i < 3; i++) {
    const previous = await blobs.getWithMetadata(path, { type: "json" });
    if (previous?.data.version >= version) return { ok: true };
    const result = await blobs.setJSON(
      path,
      { version, data, at: Date.now() },
      previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true },
    );
    if (result.modified) return { ok: true };
  }
  throw Error("Retry replica");
}
export async function initialize(blobs, store) {
  if (await store.get("ready")) return;
  // Never bootstrap from old data following a database reset or namespace change.
  if (await blobs.get("migration/complete", { type: "json" }))
    throw Error("Existing deployment needs recovery");
  const admin = await blobs.get("platform-admin", { type: "json" });
  if (admin?.slug !== "admin" || !admin.secret) throw Error("Missing source");
  const keys = (await blobs.list({ prefix: "shops/" })).blobs
    .map(({ key }) => key)
    .filter((k) => /^shops\/[a-z][a-z0-9-]{2,39}$/.test(k));
  for (const key of ["platform-admin", ...keys]) {
    const data =
      key === "platform-admin" ? admin : await blobs.get(key, { type: "json" });
    if (
      !data?.secret ||
      (key !== "platform-admin" && "shops/" + data.slug !== key)
    )
      throw Error("Missing source account");
    const result = await store.setJSON(key, data, { onlyIfNew: true });
    if (!result.modified && !(await store.get(key)))
      throw Error("Incomplete import");
  }
  await store.setJSON(
    "ready",
    { at: Date.now(), accounts: keys.length },
    { onlyIfNew: true },
  );
  await blobs.setJSON(
    "migration/complete",
    { at: Date.now() },
    { onlyIfNew: true },
  );
}
