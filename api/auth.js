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
    if (req.method !== 'POST') {
        return res.status(405).json({ greska: 'Дозвољен је само POST захтев.' });
    }

    const { akcija, username, lozinka, ime, prezime, telefon, mesto } = req.body;

    try {
        if (akcija === 'register') {
            if (!username || !lozinka || !ime || !prezime) {
                return res.status(400).json({ greska: 'Попуните сва обавезна поља.' });
            }

            const provera = await db(req).execute({
                sql: 'SELECT id FROM korisnici WHERE username = ?',
                args: [username.trim()]
            });

            if (provera.rows.length > 0) {
                return res.status(400).json({ greska: 'Ово корисничко име је већ заузето.' });
            }

            const rezultat = await db(req).execute({
                sql: 'INSERT INTO korisnici (username, ime, prezime, lozinka, telefon, mesto) VALUES (?, ?, ?, ?, ?, ?)',
                args: [
                    username.trim(),
                    ime.trim(),
                    prezime.trim(),
                    hashLozinka(lozinka),
                    telefon ? telefon.trim() : '',
                    mesto ? mesto.trim() : ''
                ]
            });

            return res.status(200).json({
                uspeh: true,
                korisnik: {
                    id: Number(rezultat.lastInsertRowid),
                    username: username.trim(),
                    ime: ime.trim(),
                    prezime: prezime.trim(),
                    slika_url: 'https://img.magnific.com/premium-vector/default-avatar-profile-icon-social-media-user-image-gray-avatar-icon-blank-profile-silhouette-vector-illustration_561158-3467.jpg?semt=ais_hybrid&w=740&q=80'
                }
            });
        }

        if (akcija === 'login') {
            if (!username || !lozinka) {
                return res.status(400).json({ greska: 'Унесите корисничко име и лозинку.' });
            }

            const rezultat = await db(req).execute({
                sql: 'SELECT id, username, ime, prezime, slika_url FROM korisnici WHERE username = ? AND lozinka = ?',
                args: [username.trim(), hashLozinka(lozinka)]
            });

            if (rezultat.rows.length === 0) {
                return res.status(401).json({ greska: 'Погрешно корисничко име или лозинка.' });
            }

            return res.status(200).json({
                uspeh: true,
                korisnik: rezultat.rows[0]
            });
        }

        return res.status(400).json({ greska: 'Непозната акција.' });
    } catch (err) {
        return res.status(500).json({ greska: 'Грешка на серверу: ' + err.message });
    }
}
