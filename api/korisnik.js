import { createClient } from '@libsql/client/web';
import crypto from 'crypto';

function db(req) {
    return createClient({
        url: req.env.TURSO_DATABASE_URL,
        authToken: req.env.TURSO_AUTH_TOKEN
    });
}

function hashLozinka(lozinka) {
    return crypto.createHash('sha256').update(lozinka).digest('hex');
}

export default async function handler(req, res) {
    if (req.method === 'GET') {
        try {
            const { id } = req.query;
            if (!id) return res.status(400).json({ greska: 'Недостаје ID.' });

            const rez = await db(req).execute({
                sql: `SELECT id, username, ime, prezime, slika_url, telefon, mesto,
                             adresa_ime, adresa_mesto, adresa_grad, adresa_postanski, adresa_telefon
                      FROM korisnici WHERE id = ?`,
                args: [Number(id)]
            });

            if (rez.rows.length === 0) return res.status(404).json({ greska: 'Корисник није пронађен.' });
            return res.status(200).json({ korisnik: rez.rows[0] });
        } catch (err) {
            return res.status(500).json({ greska: err.message });
        }
    }

    if (req.method === 'POST') {
        const { akcija, id } = req.body;
        if (!id) return res.status(400).json({ greska: 'Недостаје ID корисника.' });

        try {
            if (akcija === 'sacuvaj_adresu') {
                const { adresa_ime, adresa_mesto, adresa_grad, adresa_postanski, adresa_telefon } = req.body;
                await db(req).execute({
                    sql: `UPDATE korisnici
                          SET adresa_ime = ?, adresa_mesto = ?, adresa_grad = ?, adresa_postanski = ?, adresa_telefon = ?
                          WHERE id = ?`,
                    args: [
                        (adresa_ime || '').trim(),
                        (adresa_mesto || '').trim(),
                        (adresa_grad || '').trim(),
                        (adresa_postanski || '').trim(),
                        (adresa_telefon || '').trim(),
                        Number(id)
                    ]
                });
                return res.status(200).json({ uspeh: true });
            }

            if (akcija === 'azuriraj_profil') {
                const { ime, prezime, telefon, mesto, slika_url, nova_lozinka } = req.body;
                if (nova_lozinka && nova_lozinka.trim() !== '') {
                    await db(req).execute({
                        sql: 'UPDATE korisnici SET ime = ?, prezime = ?, telefon = ?, mesto = ?, slika_url = ?, lozinka = ? WHERE id = ?',
                        args: [ime.trim(), prezime.trim(), telefon.trim(), mesto.trim(), slika_url.trim(), hashLozinka(nova_lozinka), Number(id)]
                    });
                } else {
                    await db(req).execute({
                        sql: 'UPDATE korisnici SET ime = ?, prezime = ?, telefon = ?, mesto = ?, slika_url = ? WHERE id = ?',
                        args: [ime.trim(), prezime.trim(), telefon.trim(), mesto.trim(), slika_url.trim(), Number(id)]
                    });
                }
                return res.status(200).json({ uspeh: true });
            }

            return res.status(400).json({ greska: 'Непозната акција.' });
        } catch (err) {
            return res.status(500).json({ greska: err.message });
        }
    }

    return res.status(405).json({ greska: 'Метода није подржана.' });
}
