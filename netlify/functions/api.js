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

export async function handler(event) {
  const parts = (event.path || "").split("/").filter(Boolean);
  const route = parts[parts.length - 1];
  const apiHandler = handlers[route];

  if (!apiHandler) {
    return { statusCode: 404, headers: { "content-type": "application/json" }, body: JSON.stringify({ greska: "API ruta nije pronađena." }) };
  }

  let body = {};
  if (event.body) {
    try {
      const raw = event.isBase64Encoded
        ? Buffer.from(event.body, "base64").toString("utf8")
        : event.body;
      body = JSON.parse(raw);
    } catch {
      return { statusCode: 400, headers: { "content-type": "application/json" }, body: JSON.stringify({ greska: "Neispravan JSON zahtev." }) };
    }
  }

  const req = {
    method: event.httpMethod,
    query: event.queryStringParameters || {},
    body,
    env: process.env,
  };

  let statusCode = 200;
  let responseBody = {};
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
    await apiHandler(req, res);
    return {
      statusCode,
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify(responseBody ?? {}),
    };
  } catch (error) {
    console.error("Netlify API error:", error);
    return {
      statusCode: 500,
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ greska: "Greška na serveru." }),
    };
  }
}
