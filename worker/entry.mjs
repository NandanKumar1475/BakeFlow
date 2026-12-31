import { backend } from "./backend.mjs";
import { handle } from "./index.mjs";
import { internal } from "../cloud/storage.mjs";
export { Bakery } from "./backend.mjs";
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (["/api/storage", "/api/workspace"].includes(url.pathname))
        return await backend(request, env);
      if (url.pathname === "/api/enquiry") return await handle(request);
      return internal({ error: "Not found." }, 404);
    } catch {
      return internal({ error: "Service unavailable. Please retry." }, 503);
    }
  },
};
