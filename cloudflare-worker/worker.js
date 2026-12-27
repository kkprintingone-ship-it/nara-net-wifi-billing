/**
 * NARA NET CORS bridge for Cloudflare Workers.
 *
 * Set Worker variable/secret GAS_WEB_APP_URL to the Apps Script /exec URL.
 * Deploy this Worker and use its https://...workers.dev URL in NARA NET.
 */
const ALLOWED_ORIGIN = "https://kkprintingone-ship-it.github.io";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ ok: false, error: "Gunakan metode POST." }), {
        status: 405,
        headers: { ...headers, "Content-Type": "application/json; charset=utf-8" }
      });
    }

    if (!env.GAS_WEB_APP_URL || !env.GAS_WEB_APP_URL.startsWith("https://script.google.com/macros/s/")) {
      return new Response(JSON.stringify({ ok: false, error: "GAS_WEB_APP_URL belum dikonfigurasi pada Worker." }), {
        status: 500,
        headers: { ...headers, "Content-Type": "application/json; charset=utf-8" }
      });
    }

    try {
      const body = await request.text();
      const upstream = await fetch(env.GAS_WEB_APP_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body,
        redirect: "follow"
      });
      const text = await upstream.text();
      return new Response(text, {
        status: upstream.ok ? 200 : upstream.status,
        headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ ok: false, error: "Tidak dapat menghubungi Google Apps Script: " + String(error) }), {
        status: 502,
        headers: { ...headers, "Content-Type": "application/json; charset=utf-8" }
      });
    }
  }
};
