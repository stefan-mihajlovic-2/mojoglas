import { createClient } from "@libsql/client";

const SITE = "https://www.oglasnaklik.iz.rs";

function xmlEscape(value) {
  return String(value ?? "").replace(/[<>&'"]/g, (char) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;"
  })[char]);
}

export async function handler() {
  try {
    const db = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN
    });

    const result = await db.execute({
      sql: "SELECT id, kreiran_u FROM oglasi WHERE status = ? ORDER BY id DESC",
      args: ["aktivan"]
    });

    const staticUrls = [
      { loc: SITE + "/", changefreq: "daily", priority: "1.0" },
      { loc: SITE + "/oglasi/", changefreq: "daily", priority: "0.9" },
      { loc: SITE + "/oglasi/?kategorija=racunari", changefreq: "daily", priority: "0.8" },
      { loc: SITE + "/oglasi/?kategorija=telefoni", changefreq: "daily", priority: "0.8" },
      { loc: SITE + "/oglasi/?kategorija=kuca", changefreq: "weekly", priority: "0.7" },
      { loc: SITE + "/oglasi/?kategorija=odeca", changefreq: "weekly", priority: "0.7" },
      { loc: SITE + "/oglasi/?kategorija=sport", changefreq: "weekly", priority: "0.7" },
      { loc: SITE + "/oglasi/?kategorija=vozila", changefreq: "weekly", priority: "0.7" },
      { loc: SITE + "/oglasi/?kategorija=ostalo", changefreq: "weekly", priority: "0.7" }
    ];

    const adUrls = result.rows.map((row) => ({
      loc: SITE + "/oglas/?id=" + encodeURIComponent(row.id),
      lastmod: row.kreiran_u && !Number.isNaN(new Date(row.kreiran_u).getTime())
        ? new Date(row.kreiran_u).toISOString().slice(0, 10)
        : undefined,
      changefreq: "weekly",
      priority: "0.6"
    }));

    const urls = [...staticUrls, ...adUrls];
    const body = urls.map((item) => `  <url>
    <loc>${xmlEscape(item.loc)}</loc>
    ${item.lastmod ? `<lastmod>${xmlEscape(item.lastmod)}</lastmod>` : ""}
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`).join("\n");

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=900"
      },
      body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`
    };
  } catch (error) {
    console.error("Sitemap generation error:", error);
    return {
      statusCode: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      body: "Sitemap trenutno nije dostupan."
    };
  }
}
