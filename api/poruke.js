
import { createClient } from '@libsql/client/web';

function db(req) {
    return createClient({
        url: req.env.TURSO_DATABASE_URL,
        authToken: req.env.TURSO_AUTH_TOKEN
    });
}


async function cloudinaryPotpis(params, secret) {
    const tekst = Object.keys(params).sort()
        .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
        .map(k => `${k}=${params[k]}`)
        .join('&') + secret;
    const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(tekst));
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export default async function handler(req, res) {
    // Dodajemo kolonu za priloge ako je postojeća Turso tabela još nema.
    try {
        await db(req).execute("ALTER TABLE poruke ADD COLUMN prilozi TEXT NOT NULL DEFAULT '[]'");
    } catch (err) {
        if (!/duplicate column name/i.test(String(err.message || err))) throw err;
    }

    // ==========================================
    // GET - PORUKE
    // ==========================================

    if (req.method === 'GET') {
        try {
            const {
                korisnik_id,
                oglas_id,
                sagovornik_id,
                akcija
            } = req.query;

            if (!korisnik_id || !Number.isInteger(Number(korisnik_id))) {
                return res.status(400).json({
                    greska: 'Недостаје ID корисника.'
                });
            }

            const mojId = Number(korisnik_id);

            // NEPROCITANE PORUKE
            if (akcija === 'neprocitano') {
                const rezultat = await db(req).execute({
                    sql: `SELECT COUNT(*) AS broj
                          FROM poruke
                          WHERE primalac_id = ? AND procitano = 0`,
                    args: [mojId]
                });

                return res.status(200).json({
                    neprocitano: Number(rezultat.rows[0]?.broj || 0)
                });
            }

            // ==================================
            // KONKRETAN RAZGOVOR
            // ==================================

            if (oglas_id && sagovornik_id) {
                const oglasId = Number(oglas_id);
                const drugiId = Number(sagovornik_id);

                await db(req).execute({
                    sql: `UPDATE poruke
                          SET procitano = 1
                          WHERE oglas_id = ?
                          AND posiljalac_id = ?
                          AND primalac_id = ?
                          AND procitano = 0`,
                    args: [oglasId, drugiId, mojId]
                });

                const [
                    porukeRez,
                    oglasRez,
                    korisnikRez,
                    blokJaNjega,
                    blokOnMene
                ] = await Promise.all([

                    db(req).execute({
                        sql: `SELECT id, posiljalac_id, primalac_id,
                                     tekst, prilozi, poslato_u
                              FROM poruke
                              WHERE oglas_id = ?
                              AND (
                                  (posiljalac_id = ? AND primalac_id = ?)
                                  OR
                                  (posiljalac_id = ? AND primalac_id = ?)
                              )
                              ORDER BY id ASC`,
                        args: [oglasId, mojId, drugiId, drugiId, mojId]
                    }),

                    db(req).execute({
                        sql: `SELECT id, naslov, cena, valuta, mesto, slika_url
                              FROM oglasi WHERE id = ?`,
                        args: [oglasId]
                    }),

                    db(req).execute({
                        sql: `SELECT id, ime, prezime, username,
                                     slika_url, kreiran_u
                              FROM korisnici WHERE id = ?`,
                        args: [drugiId]
                    }),

                    db(req).execute({
                        sql: `SELECT id FROM blokirani_korisnici
                              WHERE blokirao_id = ? AND blokirani_id = ?`,
                        args: [mojId, drugiId]
                    }),

                    db(req).execute({
                        sql: `SELECT id FROM blokirani_korisnici
                              WHERE blokirao_id = ? AND blokirani_id = ?`,
                        args: [drugiId, mojId]
                    })
                ]);

                return res.status(200).json({
                    poruke: porukeRez.rows,
                    oglas: oglasRez.rows[0] || null,
                    sagovornik: korisnikRez.rows[0] || null,
                    ja_blokirao: blokJaNjega.rows.length > 0,
                    mene_blokirao: blokOnMene.rows.length > 0
                });
            }

            // ==================================
            // LISTA RAZGOVORA
            // ==================================

            const razgovoriRez = await db(req).execute({
                sql: `SELECT
                        p.id,
                        p.oglas_id,
                        p.posiljalac_id,
                        p.primalac_id,
                        p.tekst,
                        p.poslato_u,
                        p.procitano,

                        o.naslov AS oglas_naslov,
                        o.slika_url AS oglas_slika,

                        k.ime AS sagovornik_ime,
                        k.prezime AS sagovornik_prezime,
                        k.username AS sagovornik_username,
                        k.slika_url AS sagovornik_slika,

                        CASE
                            WHEN p.posiljalac_id = ?
                            THEN p.primalac_id
                            ELSE p.posiljalac_id
                        END AS sagovornik_id,

                        (
                            SELECT COUNT(*)
                            FROM poruke np
                            WHERE np.oglas_id = p.oglas_id
                            AND np.posiljalac_id =
                                CASE
                                    WHEN p.posiljalac_id = ?
                                    THEN p.primalac_id
                                    ELSE p.posiljalac_id
                                END
                            AND np.primalac_id = ?
                            AND np.procitano = 0
                        ) AS broj_neprocitanih

                      FROM poruke p

                      JOIN oglasi o
                      ON p.oglas_id = o.id

                      LEFT JOIN korisnici k
                      ON k.id = CASE
                          WHEN p.posiljalac_id = ?
                          THEN p.primalac_id
                          ELSE p.posiljalac_id
                      END

                      WHERE p.posiljalac_id = ?
                      OR p.primalac_id = ?

                      ORDER BY p.id DESC`,
                args: [mojId, mojId, mojId, mojId, mojId, mojId]
            });

            const mapa = new Map();

            for (const red of razgovoriRez.rows) {
                const kljuc = `${red.oglas_id}_${red.sagovornik_id}`;

                if (!mapa.has(kljuc)) {
                    mapa.set(kljuc, {
                        oglas_id: red.oglas_id,
                        oglas_naslov: red.oglas_naslov,
                        oglas_slika: red.oglas_slika,

                        sagovornik_id: red.sagovornik_id,

                        sagovornik_ime:
                            `${red.sagovornik_ime || 'Корисник'} ${red.sagovornik_prezime || ''}`.trim(),

                        sagovornik_username: red.sagovornik_username || '',
                        sagovornik_slika: red.sagovornik_slika,

                        poslednja_poruka: red.tekst,
                        poslato_u: red.poslato_u,

                        neprocitano:
                            Number(red.broj_neprocitanih || 0) > 0,

                        broj_neprocitanih:
                            Number(red.broj_neprocitanih || 0)
                    });
                }
            }

            return res.status(200).json({
                razgovori: Array.from(mapa.values())
            });

        } catch (err) {
            console.error('GET poruke:', err);

            return res.status(500).json({
                greska: err.message
            });
        }
    }

    // ==========================================
    // POST - SLANJE I BLOKIRANJE
    // ==========================================

    if (req.method === 'POST') {
        try {
            const { akcija } = req.body || {};

            // Potpis za bezbedan direktan upload na Cloudinary.
            if (akcija === 'cloudinary_potpis') {
                const korisnikId = Number(req.body?.korisnik_id);
                if (!Number.isInteger(korisnikId) || korisnikId <= 0) return res.status(400).json({ greska: 'Недостаје корисник.' });
                const korisnikPostoji = await db(req).execute({ sql: 'SELECT id FROM korisnici WHERE id = ?', args: [korisnikId] });
                if (!korisnikPostoji.rows.length) return res.status(403).json({ greska: 'Корисник није пронађен.' });
                const cloud = req.env?.CLOUDINARY_CLOUD_NAME;
                const apiKey = req.env?.CLOUDINARY_API_KEY;
                const apiSecret = req.env?.CLOUDINARY_API_SECRET;
                if (!cloud || !apiKey || !apiSecret) {
                    return res.status(500).json({ greska: 'Cloudinary nije podešen na serveru.' });
                }
                const timestamp = Math.floor(Date.now() / 1000);
                const params = { folder: 'mojoglas/poruke', timestamp };
                const signature = await cloudinaryPotpis(params, apiSecret);
                return res.status(200).json({ cloud_name: cloud, api_key: apiKey, timestamp, folder: params.folder, signature });
            }

            // BLOKIRANJE
            if (akcija === 'blokiraj') {
                const { blokirao_id, blokirani_id } = req.body;

                await db(req).execute({
                    sql: `INSERT OR IGNORE INTO blokirani_korisnici
                          (blokirao_id, blokirani_id)
                          VALUES (?, ?)`,
                    args: [Number(blokirao_id), Number(blokirani_id)]
                });

                return res.status(200).json({ uspeh: true });
            }

            // ODBLOKIRANJE
            if (akcija === 'odblokiraj') {
                const { blokirao_id, blokirani_id } = req.body;

                await db(req).execute({
                    sql: `DELETE FROM blokirani_korisnici
                          WHERE blokirao_id = ? AND blokirani_id = ?`,
                    args: [Number(blokirao_id), Number(blokirani_id)]
                });

                return res.status(200).json({ uspeh: true });
            }

            // SLANJE PORUKE
            const {
                oglas_id,
                posiljalac_id,
                primalac_id,
                tekst,
                prilozi = []
            } = req.body || {};

            if (
                !oglas_id ||
                !posiljalac_id ||
                !primalac_id ||
                typeof tekst !== 'string' ||
                (!tekst.trim() && (!Array.isArray(prilozi) || prilozi.length === 0)) ||
                !Array.isArray(prilozi) || prilozi.length > 5 ||
                prilozi.some(p => !p || typeof p.url !== 'string' || !p.url.startsWith('https://res.cloudinary.com/') || !['image','video'].includes(p.type))
            ) {
                return res.status(400).json({
                    greska: 'Порука не може бити празна.'
                });
            }

            const blokProvera = await db(req).execute({
                sql: `SELECT id FROM blokirani_korisnici
                      WHERE
                      (blokirao_id = ? AND blokirani_id = ?)
                      OR
                      (blokirao_id = ? AND blokirani_id = ?)`,
                args: [
                    Number(posiljalac_id),
                    Number(primalac_id),
                    Number(primalac_id),
                    Number(posiljalac_id)
                ]
            });

            if (blokProvera.rows.length > 0) {
                return res.status(403).json({
                    greska: 'Слање порука је онемогућено јер је један од корисника блокиран.'
                });
            }

            const rezultat = await db(req).execute({
                sql: `INSERT INTO poruke
                      (oglas_id, posiljalac_id, primalac_id, tekst, prilozi)
                      VALUES (?, ?, ?, ?, ?)`,
                args: [
                    Number(oglas_id),
                    Number(posiljalac_id),
                    Number(primalac_id),
                    tekst.trim(),
                    JSON.stringify(prilozi)
                ]
            });

            return res.status(200).json({
                uspeh: true,
                poruka_id: Number(rezultat.lastInsertRowid)
            });

        } catch (err) {
            console.error('POST poruke:', err);

            return res.status(500).json({
                greska: err.message
            });
        }
    }

    // ==========================================
    // DELETE - BRISANJE PORUKE
    // ==========================================

    if (req.method === 'DELETE') {
        try {
            const { poruka_id, korisnik_id } = req.body || {};

            if (!poruka_id || !korisnik_id) {
                return res.status(400).json({
                    greska: 'Недостају подаци за брисање.'
                });
            }

            const rezultat = await db(req).execute({
                sql: `DELETE FROM poruke
                      WHERE id = ? AND posiljalac_id = ?`,
                args: [
                    Number(poruka_id),
                    Number(korisnik_id)
                ]
            });

            if (Number(rezultat.rowsAffected) === 0) {
                return res.status(404).json({
                    greska: 'Порука није пронађена или није ваша.'
                });
            }

            return res.status(200).json({
                uspeh: true
            });

        } catch (err) {
            console.error('DELETE poruke:', err);

            return res.status(500).json({
                greska: err.message
            });
        }
    }

    return res.status(405).json({
        greska: 'Метода није подржана.'
    });
}
