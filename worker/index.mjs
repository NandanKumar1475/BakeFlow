// Only this host may use the production bridge. Preview deployments fail closed.
const site = "https://bakeflow.bakeflowindia.workers.dev";
const upstream = "https://bakeflowindia.netlify.app";
const operations = new Set([
  "session",
  "login",
  "logout",
  "register",
  "recover",
  "password",
  "me",
  "save",
  "publish",
  "subscribe",
  "cancel-subscription",
  "clients",
  "client",
  "manage",
  "reset",
  "create",
]);
const responseHeaders = {
  "Cache-Control": "private, no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "X-Robots-Tag": "noindex",
};
const error = (status, msg) =>
  Response.json({ error: msg }, { status, headers: responseHeaders });

export async function handle(request, send = fetch) {
  const url = new URL(request.url);
  const form = url.pathname === "/api/enquiry";
  if (url.origin !== site || (!form && url.pathname !== "/api/workspace"))
    return error(404, "Not found.");
  const op = url.searchParams.get("op");
  const method = request.method;
  const target = new URL(
    form ? "/" : "/.netlify/functions/workspace",
    upstream,
  );
  const headers = new Headers();
  let body;
  if (!form) target.searchParams.set("op", op);
  if (method === "GET" && !form) {
    const id = url.searchParams.get("id");
    if (
      !["shop", "slots"].includes(op) ||
      !/^[a-z][a-z0-9-]{2,39}$/.test(id || "")
    )
      return error(404, "Store unavailable.");
    target.searchParams.set("id", id);
  } else if (method === "POST") {
    if (request.headers.get("origin") !== site)
      return error(403, "Origin rejected.");
    if (!form && !operations.has(op)) return error(404, "Unknown operation.");
    const type = form
      ? "application/x-www-form-urlencoded"
      : "application/json";
    if (request.headers.get("content-type")?.split(";")[0] !== type)
      return error(415, "Unsupported request.");
    const cap = form
      ? 16000
      : ["save", "manage"].includes(op)
        ? 4200000
        : 64000;
    if (Number(request.headers.get("content-length")) > cap)
      return error(413, "Request too large.");
    headers.set("Content-Type", type);
    headers.set("Origin", upstream);
    if (form) {
      const bytes = new Uint8Array(cap);
      let used = 0;
      if (!request.body) return error(400, "Check your enquiry.");
      for await (const chunk of request.body) {
        if (used + chunk.length > cap) return error(413, "Request too large.");
        bytes.set(chunk, used);
        used += chunk.length;
      }
      const data = new URLSearchParams(
        new TextDecoder().decode(bytes.subarray(0, used)),
      );
      if (
        data.get("form-name") !== "website-enquiry" ||
        data.get("bot-field") ||
        !data.get("bakery")?.trim() ||
        !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.get("email") || "")
      )
        return error(400, "Check your enquiry.");
      const fields = new URLSearchParams();
      for (const key of [
        "form-name",
        "bakery",
        "email",
        "package",
        "message",
        "bot-field",
      ])
        fields.set(key, data.get(key) || "");
      body = fields.toString();
      if (body.length > cap) return error(413, "Request too large.");
    } else {
      // The Netlify function enforces the size and schema again, including for streamed bodies.
      body = request.body;
      const session = request.headers
        .get("cookie")
        ?.match(/(?:^|;\s*)(__Host-bf=[a-z0-9-]+\.[a-zA-Z0-9_-]{43})(?:;|$)/);
      if (session) headers.set("Cookie", session[1]);
    }
  } else return error(405, "Method not allowed.");

  try {
    const res = await send(target.href, {
      method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
    });
    if (form) {
      if (res.ok)
        return Response.json({ ok: true }, { headers: responseHeaders });
      return error(502, "Could not confirm delivery.");
    }
    if (!res.headers.get("content-type")?.startsWith("application/json"))
      return error(502, "Workspace unavailable. Please retry.");
    const out = new Headers(responseHeaders);
    const cookie = res.headers.get("set-cookie");
    if (
      cookie &&
      /^__Host-bf=(?:[a-z0-9-]+\.[a-zA-Z0-9_-]{43})?; Path=\/; Max-Age=\d+; SameSite=Strict; Secure; HttpOnly$/i.test(
        cookie,
      )
    )
      out.set("Set-Cookie", cookie);
    return new Response(res.body, { status: res.status, headers: out });
  } catch {
    return error(502, "Service unavailable. Please retry.");
  }
}

export default {
  fetch(request) {
    return handle(request);
  },
};
