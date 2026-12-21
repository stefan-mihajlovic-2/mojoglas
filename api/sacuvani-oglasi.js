
import { createClient } from '@libsql/client/web';

function db(req) {
    return createClient({
        url: req.env.TURSO_DATABASE_URL,
        authToken: req.env.TURSO_AUTH_TOKEN
    });
}

export default async function handler(req, res) {
    try {
        // =====================================
        // GET - SAČUVANI OGLASI
        // =====================================

        if (req.method === 'GET') {
            const korisnikId = Number(req.query.korisnik_id);

            if (!Number.isSafeInteger(korisnikId) || korisnikId <= 0) {
                return res.status(400).json({
                    greska: 'Неисправан ID корисника.'
                });
            }

            const rezultat = await db(req).execute({
                sql: `
                    SELECT
                        s.oglas_id,
                        o.id,
                        o.naslov,
                        o.cena,
                        o.valuta,
                        o.kategorija,
                        o.mesto,
                        o.slika_url,
                        o.kreiran_u
                    FROM sacuvani_oglasi s
                    JOIN oglasi o ON o.id = s.oglas_id
                    WHERE s.korisnik_id = ?
                      AND o.status = 'aktivan'
                    ORDER BY s.id DESC
                `,
                args: [korisnikId]
            });

            const oglasi = rezultat.rows.map(oglas => ({
                ...oglas,
                slika_url: oglas.slika_url || ''
            }));

            console.log(
                'SAČUVANI OGLASI - SLIKE:',
                oglasi.map(o => ({
                    id: o.id,
                    naslov: o.naslov,
                    slika_url: o.slika_url
                }))
            );

            return res.status(200).json({
                oglasi,
                ids: oglasi.map(o => Number(o.oglas_id))
            });
        }

        // =====================================
        // POST - ČUVANJE I UKLANJANJE
        // =====================================

        if (req.method === 'POST') {
            let body = req.body || {};

            if (typeof body === 'string') {
                body = JSON.parse(body);
            }

            const korisnikId = Number(body.korisnik_id);
            const oglasId = Number(body.oglas_id);
            const akcija = body.akcija;

            if (
                !Number.isSafeInteger(korisnikId) || korisnikId <= 0 ||
                !Number.isSafeInteger(oglasId) || oglasId <= 0
            ) {
                return res.status(400).json({
                    greska: 'Неисправан ID корисника или огласа.'
                });
            }

            if (!['sacuvaj', 'ukloni'].includes(akcija)) {
                return res.status(400).json({
                    greska: 'Непозната акција.'
                });
            }

            const provera = await db(req).execute({
                sql: `
                    SELECT id
                    FROM oglasi
                    WHERE id = ? AND status = 'aktivan'
                `,
                args: [oglasId]
            });

            if (provera.rows.length === 0) {
                return res.status(404).json({
                    greska: 'Оглас није пронађен или више није активан.'
                });
            }

            if (akcija === 'sacuvaj') {
                await db(req).execute({
                    sql: `
                        INSERT OR IGNORE INTO sacuvani_oglasi
                        (korisnik_id, oglas_id)
                        VALUES (?, ?)
                    `,
                    args: [korisnikId, oglasId]
                });

                return res.status(200).json({
                    uspeh: true,
                    sacuvan: true
                });
            }

            await db(req).execute({
                sql: `
                    DELETE FROM sacuvani_oglasi
                    WHERE korisnik_id = ? AND oglas_id = ?
                `,
                args: [korisnikId, oglasId]
            });

            return res.status(200).json({
                uspeh: true,
                sacuvan: false
            });
        }

        return res.status(405).json({
            greska: 'Метода није подржана.'
        });

    } catch (err) {
        console.error('Sačuvani oglasi:', err);

        return res.status(500).json({
            greska: 'Грешка са сачуваним огласима: ' + err.message
        });
    }
}
