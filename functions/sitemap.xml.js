import { createClient } from "@libsql/client/web";

const SITE = "https://www.oglasnaklik.iz.rs";

function xmlEscape(value) {
  return String(value ?? "").replace(/[<>&'"]/g, (char) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;"
  })[char]);
}

export async function onRequest(context) {
  try {
    const env = context.env ?? (typeof process !== "undefined" ? process.env : {});
    if (!env?.TURSO_DATABASE_URL || !env?.TURSO_AUTH_TOKEN) {
      return new Response("Sitemap trenutno nije dostupan.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
      });
    }

    const db = createClient({
      url: env.TURSO_DATABASE_URL,
      authToken: env.TURSO_AUTH_TOKEN
    });
    const result = await db.execute({
      sql: "SELECT id, kreiran_u FROM oglasi WHERE status = ? ORDER BY id DESC",
      args: ["aktivan"]
    });

    const staticUrls = [
      ["/", "daily", "1.0"],
      ["/oglasi/", "daily", "0.9"],
      ["/oglasi/?kategorija=racunari", "daily", "0.8"],
      ["/oglasi/?kategorija=telefoni", "daily", "0.8"],
      ["/oglasi/?kategorija=kuca", "weekly", "0.7"],
      ["/oglasi/?kategorija=odeca", "weekly", "0.7"],
      ["/oglasi/?kategorija=sport", "weekly", "0.7"],
      ["/oglasi/?kategorija=vozila", "weekly", "0.7"],
      ["/oglasi/?kategorija=ostalo", "weekly", "0.7"]
    ].map(([path, changefreq, priority]) => ({ loc: SITE + path, changefreq, priority }));

    const adUrls = result.rows.map((row) => {
      const date = row.kreiran_u ? new Date(row.kreiran_u) : null;
      return {
        loc: SITE + "/oglas/?id=" + encodeURIComponent(row.id),
        lastmod: date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : undefined,
        changefreq: "weekly",
        priority: "0.6"
      };
    });

    const entries = [...staticUrls, ...adUrls].map((item) => `  <url>
    <loc>${xmlEscape(item.loc)}</loc>
    ${item.lastmod ? `<lastmod>${xmlEscape(item.lastmod)}</lastmod>` : ""}
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`).join("\n");

    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=900"
      }
    });
  } catch (error) {
    console.error("Sitemap generation error:", error);
    return new Response("Sitemap trenutno nije dostupan.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
}
