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
  // Cloudflare Pages prosleđuje promenljive kroz context.env,
  // dok Wasmer Edge za JavaScript aplikacije koristi process.env.
  const runtimeEnv = env ?? (typeof process !== "undefined" ? process.env : {});

  if (!runtimeEnv?.TURSO_DATABASE_URL || !runtimeEnv?.TURSO_AUTH_TOKEN) {
    return Response.json(
      { greska: "Nedostaju TURSO_DATABASE_URL ili TURSO_AUTH_TOKEN u podešavanjima servera." },
      { status: 500 }
    );
  }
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
    env: runtimeEnv,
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
