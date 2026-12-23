
import { createClient } from '@libsql/client/web';

async function cloudinaryPotpis(params, secret) { const s=Object.keys(params).sort().filter(k=>params[k]!==undefined&&params[k]!==null&&params[k]!=='').map(k=>`${k}=${params[k]}`).join('&')+secret; const h=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s)); return Array.from(new Uint8Array(h)).map(b=>b.toString(16).padStart(2,'0')).join(''); }
function db(req) {
    return createClient({
        url: req.env.TURSO_DATABASE_URL,
        authToken: req.env.TURSO_AUTH_TOKEN
    });
}

export default async function handler(req, res) {

    // ==========================================
    // GET - UČITAVANJE OGLASA
    // ==========================================

    if (req.method === 'GET') {
        try {
            const {
                id,
                pretraga,
                kategorija,
                sortiranje,
                moji,
                korisnik_id
            } = req.query;

            // ==================================
            // MOJI OGLASI
            // ==================================

            if (moji === '1') {

                if (!korisnik_id || !Number.isInteger(Number(korisnik_id))) {
                    return res.status(400).json({
                        greska: 'Недостаје исправан ID корисника.'
                    });
                }

                const rezultat = await db(req).execute({
                    sql: `
                        SELECT *
                        FROM oglasi
                        WHERE korisnik_id = ?
                        ORDER BY id DESC
                    `,
                    args: [Number(korisnik_id)]
                });

                console.log(
                    'MOJI OGLASI - SLIKE:',
                    rezultat.rows.map(o => ({
                        id: o.id,
                        naslov: o.naslov,
                        slika_url: o.slika_url
                    }))
                );

                return res.status(200).json({
                    oglasi: rezultat.rows
                });
            }

            // ==================================
            // POJEDINAČAN OGLAS
            // ==================================

            if (id) {

                if (!Number.isInteger(Number(id))) {
                    return res.status(400).json({
                        greska: 'Неисправан ID огласа.'
                    });
                }

                const oglasRez = await db(req).execute({
                    sql: `
                        SELECT o.*,
                               k.ime,
                               k.prezime,
                               k.username,
                               k.telefon,
                               k.mesto AS korisnik_mesto,
                               k.kreiran_u AS clan_od
                        FROM oglasi o
                        JOIN korisnici k ON o.korisnik_id = k.id
                        WHERE o.id = ?
                    `,
                    args: [Number(id)]
                });

                if (oglasRez.rows.length === 0) {
                    return res.status(404).json({
                        greska: 'Оглас није пронађен.'
                    });
                }

                return res.status(200).json({
                    oglas: oglasRez.rows[0]
                });
            }

            // ==================================
            // BROJ AKTIVNIH OGLASA PO KATEGORIJAMA
            // ==================================

            if (req.query.brojaci === '1') {
                const rezultat = await db(req).execute({
                    sql: `SELECT kategorija, COUNT(*) AS broj
                          FROM oglasi
                          WHERE status = ?
                          GROUP BY kategorija`,
                    args: ['aktivan']
                });

                const brojevi = {};
                for (const red of rezultat.rows) {
                    brojevi[String(red.kategorija || '').toLowerCase()] = Number(red.broj || 0);
                }

                return res.status(200).json({ brojevi });
            }

            // ==================================
            // JAVNI AKTIVNI OGLASI
            // ==================================

            let sql = `
                SELECT id, naslov, cena, valuta, kategorija,
                       mesto, slika_url, kreiran_u
                FROM oglasi
                WHERE status = ?
            `;

            const args = ['aktivan'];

            if (kategorija && kategorija !== 'sve') {
                sql += ' AND kategorija = ?';
                args.push(kategorija);
            }

            if (pretraga && pretraga.trim() !== '') {

                const reci = pretraga.trim().split(/\s+/).filter(Boolean);

                const uslovi = reci.map(() =>
                    '(naslov LIKE ? OR opis LIKE ? OR mesto LIKE ? OR kategorija LIKE ?)'
                );

                sql += ' AND (' + uslovi.join(' OR ') + ')';

                reci.forEach(rec => {
                    const pojam = `%${rec}%`;
                    args.push(pojam, pojam, pojam, pojam);
                });
            }

            if (sortiranje === 'jeftiniji') {
                sql += ' ORDER BY cena ASC';
            } else if (sortiranje === 'skuplji') {
                sql += ' ORDER BY cena DESC';
            } else {
                sql += ' ORDER BY id DESC';
            }

            const rezultat = await db(req).execute({ sql, args });

            return res.status(200).json({
                oglasi: rezultat.rows
            });

        } catch (err) {

            console.error('GET oglasi:', err);

            return res.status(500).json({
                greska: 'Грешка при учитавању огласа: ' + err.message
            });
        }
    }

    // ==========================================
    // POST - UPRAVLJANJE OGLASIMA
    // ==========================================

    if (req.method === 'POST') {
        try {

            let body = req.body || {};

            if (typeof body === 'string') {
                body = JSON.parse(body);
            }

            const {
                akcija,
                korisnik_id,
                oglas_id,
                naslov,
                opis,
                cena,
                valuta,
                kategorija,
                mesto,
                slika_url
            } = body;
            if (akcija === 'cloudinary_opis_potpis') {
                const uid = Number(korisnik_id);
                if (!Number.isSafeInteger(uid) || uid <= 0) return res.status(400).json({ greska: 'Недостаје корисник.' });
                const exists = await db(req).execute({ sql: 'SELECT id FROM korisnici WHERE id = ?', args: [uid] });
                if (!exists.rows.length) return res.status(403).json({ greska: 'Корисник није пронађен.' });
                const cloud = req.env?.CLOUDINARY_CLOUD_NAME, key = req.env?.CLOUDINARY_API_KEY, secret = req.env?.CLOUDINARY_API_SECRET;
                if (!cloud || !key || !secret) return res.status(500).json({ greska: 'Cloudinary није подешен на серверу.' });
                const timestamp = Math.floor(Date.now() / 1000), folder = 'mojoglas/opisi';
                const signature = await cloudinaryPotpis({ folder, timestamp }, secret);
                return res.status(200).json({ cloud_name: cloud, api_key: key, timestamp, folder, signature });
            }


            // ==================================
            // PROVERA ID-EVA
            // ==================================

            if (['izmeni', 'parkiraj', 'aktiviraj', 'obrisi'].includes(akcija)) {

                const korisnikId = Number(korisnik_id);
                const oglasId = Number(oglas_id);

                if (
                    !Number.isSafeInteger(korisnikId) ||
                    korisnikId <= 0 ||
                    !Number.isSafeInteger(oglasId) ||
                    oglasId <= 0
                ) {
                    return res.status(400).json({
                        greska: 'Недостаје исправан ID корисника или огласа.'
                    });
                }

                // ==================================
                // IZMENA OGLASA
                // ==================================

                if (akcija === 'izmeni') {

                    if (
                        typeof naslov !== 'string' ||
                        !naslov.trim() ||
                        typeof opis !== 'string' ||
                        !opis.trim() ||
                        opis.length > 100000 ||
                        cena === undefined ||
                        cena === '' ||
                        !Number.isFinite(Number(cena)) ||
                        Number(cena) < 0 ||
                        typeof kategorija !== 'string' ||
                        !kategorija ||
                        typeof mesto !== 'string' ||
                        !mesto.trim()
                    ) {
                        return res.status(400).json({
                            greska: 'Попуните сва обавезна поља.'
                        });
                    }

                    const rezultat = await db(req).execute({
                        sql: `
                            UPDATE oglasi
                            SET
                                naslov = ?,
                                opis = ?,
                                cena = ?,
                                valuta = ?,
                                kategorija = ?,
                                mesto = ?,
                                slika_url = ?
                            WHERE id = ?
                              AND korisnik_id = ?
                        `,
                        args: [
                            naslov.trim(),
                            opis.trim(),
                            Number(cena),
                            valuta || 'RSD',
                            kategorija,
                            mesto.trim(),
                            slika_url || '',
                            oglasId,
                            korisnikId
                        ]
                    });

                    if (Number(rezultat.rowsAffected) === 0) {

                        const provera = await db(req).execute({
                            sql: `
                                SELECT id
                                FROM oglasi
                                WHERE id = ? AND korisnik_id = ?
                            `,
                            args: [oglasId, korisnikId]
                        });

                        if (provera.rows.length === 0) {
                            return res.status(404).json({
                                greska: 'Оглас није пронађен или не припада вашем налогу.'
                            });
                        }
                    }

                    return res.status(200).json({
                        uspeh: true,
                        poruka: 'Оглас је успешно измењен.',
                        oglas_id: oglasId
                    });
                }

                // ==================================
                // PARKIRANJE
                // ==================================

                if (akcija === 'parkiraj') {

                    const rezultat = await db(req).execute({
                        sql: `
                            UPDATE oglasi
                            SET status = 'parkiran'
                            WHERE id = ? AND korisnik_id = ?
                        `,
                        args: [oglasId, korisnikId]
                    });

                    if (Number(rezultat.rowsAffected) === 0) {
                        return res.status(404).json({
                            greska: 'Оглас није пронађен или није ваш.'
                        });
                    }

                    return res.status(200).json({
                        uspeh: true,
                        poruka: 'Оглас је паркиран.'
                    });
                }

                // ==================================
                // VRAĆANJE OGLASA
                // ==================================

                if (akcija === 'aktiviraj') {

                    const rezultat = await db(req).execute({
                        sql: `
                            UPDATE oglasi
                            SET status = 'aktivan'
                            WHERE id = ? AND korisnik_id = ?
                        `,
                        args: [oglasId, korisnikId]
                    });

                    if (Number(rezultat.rowsAffected) === 0) {
                        return res.status(404).json({
                            greska: 'Оглас није пронађен или није ваш.'
                        });
                    }

                    return res.status(200).json({
                        uspeh: true,
                        poruka: 'Оглас је поново активан.'
                    });
                }

                // ==================================
                // BRISANJE
                // ==================================

                if (akcija === 'obrisi') {

                    const rezultat = await db(req).execute({
                        sql: `
                            DELETE FROM oglasi
                            WHERE id = ? AND korisnik_id = ?
                        `,
                        args: [oglasId, korisnikId]
                    });

                    if (Number(rezultat.rowsAffected) === 0) {
                        return res.status(404).json({
                            greska: 'Оглас није пронађен или није ваш.'
                        });
                    }

                    return res.status(200).json({
                        uspeh: true,
                        poruka: 'Оглас је обрисан.'
                    });
                }
            }

            // ==================================
            // OBJAVLJIVANJE NOVOG OGLASA
            // ==================================

            if (!korisnik_id || !naslov || !opis || typeof opis !== 'string' || opis.length > 100000 ||
                cena === undefined || cena === '' ||
                !kategorija || !mesto) {

                return res.status(400).json({
                    greska: 'Попуните сва обавезна поља.'
                });
            }

            const rezultat = await db(req).execute({
                sql: `
                    INSERT INTO oglasi
                    (
                        korisnik_id,
                        naslov,
                        opis,
                        cena,
                        valuta,
                        kategorija,
                        mesto,
                        slika_url,
                        status
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
                args: [
                    Number(korisnik_id),
                    naslov.trim(),
                    opis.trim(),
                    Number(cena),
                    valuta || 'RSD',
                    kategorija,
                    mesto.trim(),
                    slika_url || '',
                    'aktivan'
                ]
            });

            return res.status(200).json({
                uspeh: true,
                oglas_id: Number(rezultat.lastInsertRowid)
            });

        } catch (err) {

            console.error('POST oglasi:', err);

            return res.status(500).json({
                greska: 'Грешка при обради огласа: ' + err.message
            });
        }
    }

    return res.status(405).json({
        greska: 'Метода није подржана.'
    });
}
