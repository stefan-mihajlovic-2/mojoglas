import authHandler from "../../api/auth.js";
import korisnikHandler from "../../api/korisnik.js";
import oglasiHandler from "../../api/oglasi.js";
import porukeHandler from "../../api/poruke.js";
import sacuvaniOglasiHandler from "../../api/sacuvani-oglasi.js";

const handlers = {
  auth: authHandler,
  korisnik: korisnikHandler,
  oglasi: oglasiHandler,
  poruke: porukeHandler,
  "sacuvani-oglasi": sacuvaniOglasiHandler,
};

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const handler = handlers[parts[1]];

  if (!handler || parts.length !== 2) {
    return Response.json({ greska: "API ruta nije pronađena." }, { status: 404 });
  }

  let body = {};
  if (request.method !== "GET" && request.method !== "HEAD") {
    const raw = await request.text();
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        return Response.json({ greska: "Neispravan JSON zahtev." }, { status: 400 });
      }
    }
  }

  const req = {
    method: request.method,
    query: Object.fromEntries(url.searchParams.entries()),
    body,
    env,
  };

  let statusCode = 200;
  let responseBody = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      responseBody = data;
      return this;
    },
  };

  try {
    await handler(req, res);
    return Response.json(responseBody ?? {}, { status: statusCode });
  } catch (error) {
    console.error("Cloudflare Pages API:", error);
    return Response.json(
      { greska: "Greška na serveru." },
      { status: 500 }
    );
  }
}
