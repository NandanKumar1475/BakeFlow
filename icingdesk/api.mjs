// Keep one source of truth for bakeries, sessions and replica writes.
const brand = "https://icingdesk.bakeflowindia.workers.dev";
const backend = "https://bakeflow.bakeflowindia.workers.dev";
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (
      url.origin !== brand ||
      !["/api/workspace", "/api/enquiry"].includes(url.pathname)
    )
      return new Response(null, { status: 404 });
    if (!["POST", "GET"].includes(request.method))
      return new Response(null, { status: 405 });
    const origin = request.headers.get("origin");
    if ((request.method === "POST" || origin) && origin !== brand)
      return new Response(null, { status: 403 });
    const target = new Request(backend + url.pathname + url.search, request);
    if (origin) target.headers.set("origin", backend);
    return env.ORIGIN.fetch(target);
  },
};
