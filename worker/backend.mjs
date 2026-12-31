import { DurableObject } from "cloudflare:workers";
import { handle as previousBackend } from "./index.mjs";
import { workspace } from "../cloud/workspace.mjs";
import {
  authorized,
  edge,
  primary,
  internal,
  storage,
  transmit,
} from "../cloud/storage.mjs";
import seed from "../dist/cloud-seed.json";
import { digest } from "../cloud/accounts.mjs";

// Partition by stable key. Never change this count without migrating the existing data.
const partitions = 4;
const bucket = (env, n) => env.BAKERY.getByName("records-v1-" + n);
async function run(env, command) {
  if (command.action === "list") {
    const keys = await Promise.all(
      Array.from({ length: partitions }, (_, n) => bucket(env, n).shops()),
    );
    return { blobs: keys.flat().map((key) => ({ key })) };
  }
  const key = command.key;
  if (
    typeof key !== "string" ||
    key.length > 128 ||
    !/^(platform-admin|shops\/[a-z][a-z0-9-]{2,39}|limits\/[a-z-]+\/[a-f0-9]{5}|ready|merchant|receipt\/[a-f0-9]{64})$/.test(
      key,
    )
  )
    throw Error("Invalid record");
  const target = bucket(
    env,
    parseInt(digest(key).slice(0, 2), 16) % partitions,
  );
  if (command.action === "read") return target.readRecord(key);
  if (command.action === "save")
    return target.writeRecord(key, command.data, command.condition);
  throw Error("Invalid command");
}

export class Bakery extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS records (k TEXT PRIMARY KEY,v INTEGER NOT NULL, body TEXT NOT NULL, dirty INTEGER NOT NULL)",
    );
    this.sql.exec(
      "CREATE INDEX IF NOT EXISTS pending ON records(dirty) WHERE dirty=1",
    );
  }
  shops() {
    return this.sql
      .exec("SELECT k FROM records WHERE k GLOB 'shops/*'")
      .toArray()
      .map((r) => r.k);
  }
  readRecord(key) {
    const row = this.sql
      .exec("SELECT v,body FROM records WHERE k=?", key)
      .toArray()[0];
    return row ? { data: JSON.parse(row.body), etag: String(row.v) } : null;
  }
  async writeRecord(key, data, condition) {
    // One synchronous conditional SQL statement. A stale submission cannot overwrite a newer revision.
    const body = JSON.stringify(data);
    if (Buffer.byteLength(body) > 3900000) throw Error("Record too large");
    const durable = !(key.startsWith("limits/") || key === "ready");
    let changed;
    if (condition?.onlyIfNew === true) {
      changed = this.sql
        .exec(
          "INSERT OR IGNORE INTO records(k,v,body,dirty) VALUES(?,1,?,?) RETURNING v",
          key,
          body,
          +durable,
        )
        .toArray();
    } else if (condition?.onlyIfMatch) {
      changed = this.sql
        .exec(
          "UPDATE records SET body=?,v=v+1,dirty=? WHERE k=? AND v=? RETURNING v",
          body,
          +durable,
          key,
          Number(condition.onlyIfMatch),
        )
        .toArray();
    } else throw Error("A write precondition is required");
    if (!changed.length) return { modified: false };
    if (durable && !(await this.ctx.storage.getAlarm()))
      await this.ctx.storage.setAlarm(Date.now() + 1500);
    return { modified: true, etag: String(changed[0].v) };
  }
  async alarm() {
    const jobs = this.sql
      .exec("SELECT k,v FROM records WHERE dirty=1 LIMIT 5")
      .toArray();
    if (!jobs.length) return;
    // Retry even after extended outages. Clear only the exact version acknowledged by Netlify.
    await this.ctx.storage.setAlarm(Date.now() + 300000);
    for (const { k, v } of jobs) {
      const row = this.readRecord(k);
      if (row.etag !== String(v)) continue;
      try {
        const result = await transmit(
          primary + "/.netlify/functions/workspace?op=replica",
          this.env.BAKE_REPLICA_KEY,
          { key: k, version: v, data: row.data },
        );
        if (!result.ok) return;
        this.sql.exec("UPDATE records SET dirty=0 WHERE k=? AND v=?", k, v);
      } catch {
        return;
      }
    }
    if (
      this.sql.exec("SELECT 1 FROM records WHERE dirty=1 LIMIT 1").toArray()
        .length
    )
      await this.ctx.storage.setAlarm(Date.now() + 2000);
    else await this.ctx.storage.deleteAlarm();
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/storage") {
      if (
        !authorized(request, this.env.BAKE_REPLICA_KEY) ||
        request.method !== "POST"
      )
        return internal({}, 404);
      return internal(await run(this.env, await request.json()));
    }
    const store = storage((command) => run(this.env, command));
    // Before the first import only. A failed read throws and must never redirect a mutation.
    if (!(await store.get("ready"))) return previousBackend(request);
    const response = await workspace(request, {
      store,
      base: seed,
      origin: edge,
      ip: request.headers.get("x-bake-client") || "unknown",
      env: {},
      testCollection: this.env.LOCAL_TEST_MODE === "payments",
    });
    response.headers.set("X-BakeFlow-Backend", "cloudflare");
    response.headers.set("X-Robots-Tag", "noindex");
    return response;
  }
}
export async function backend(request, env) {
  const url = new URL(request.url);
  if (url.origin !== edge) return internal({}, 404);
  const service = url.pathname === "/api/storage";
  if (service && !authorized(request, env.BAKE_REPLICA_KEY))
    return internal({}, 404);
  if (!service && !["GET", "POST"].includes(request.method))
    return internal({}, 405);
  const length = Number(request.headers.get("content-length"));
  if (length > (service ? 4250000 : 4200000))
    return internal({ error: "Request too large." }, 413);
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const req = new Request(request);
  req.headers.set("x-bake-client", ip);
  // Separate compute instances keep password checks off the static-assets Worker.
  const engine = env.BAKERY.getByName("runtime-" + digest(ip).slice(0, 2));
  return engine.fetch(req);
}
