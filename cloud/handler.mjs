import { getStore } from "@netlify/blobs";
import { runNetlify } from "./runtime.mjs";
import seed from "../dist/cloud-seed.json" with { type: "json" };

export default async (req, context) =>
  runNetlify(req, {
    blobs: getStore({ name: "bakeflow-workspaces", consistency: "strong" }),
    base: seed,
    env: process.env,
    ip: context.ip || "unknown",
    defer: (promise) => context.waitUntil(promise),
  });
