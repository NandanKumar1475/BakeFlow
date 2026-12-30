import { getStore } from "@netlify/blobs";
import { workspace } from "./workspace.mjs";
import seed from "../dist/cloud-seed.json" with { type: "json" };

export default async (req, context) => {
  const env = process.env;
  return workspace(req, {
    store: getStore({ name: "bakeflow-workspaces", consistency: "strong" }),
    base: seed,
    ip: context.ip || "unknown",
    env,
    origin: env.BAKE_ORIGIN || "https://bakeflowindia.netlify.app",
  });
};
