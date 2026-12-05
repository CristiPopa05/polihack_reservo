import { handleAuth, cleanupExpiredAuth } from "./modules/auth/src/index.ts";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/auth" || pathname.startsWith("/auth/") ||
        pathname === "/api/auth" || pathname.startsWith("/api/auth/")) {
      if (!env.DB) {
        return Response.json(
          { error: { code: "DATABASE_NOT_CONFIGURED", message: "Baza de date nu este configurată." } },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        );
      }
      const url = new URL(request.url);
      if (pathname.startsWith("/api/")) url.pathname = pathname.slice(4);
      return handleAuth(new Request(url, request), { ...env, AUTH_DB: env.DB });
    }
    if (pathname !== "/health" && pathname !== "/api/venues") {
      return Response.json({ error: "Ruta nu există." }, { status: 404 });
    }

    if (request.method !== "GET") {
      return Response.json(
        { error: "Folosește GET." },
        { status: 405, headers: { Allow: "GET" } },
      );
    }

    if (pathname === "/health") {
      return Response.json({ status: "ok" });
    }

    if (!env.DB) {
      return Response.json(
        { error: "Baza de date nu este configurată." },
        { status: 503 },
      );
    }

    try {
      const { results } = await env.DB
        .prepare("SELECT id, name FROM venues ORDER BY name LIMIT 50")
        .all();
      return Response.json(results);
    } catch (error) {
      console.error("Citirea locațiilor a eșuat", error);
      return Response.json({ error: "Eroare la citirea locațiilor." }, { status: 500 });
    }
  },
  async scheduled(_event, env) {
    await cleanupExpiredAuth({ ...env, AUTH_DB: env.DB });
  },
};
