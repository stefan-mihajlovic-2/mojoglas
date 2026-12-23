
import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

import authHandler from './api/auth.js';
import oglasiHandler from './api/oglasi.js';
import porukeHandler from './api/poruke.js';
import korisnikHandler from './api/korisnik.js';
import sacuvaniOglasiHandler from './api/sacuvani-oglasi.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Prosledi serverske environment promenljive API handlerima.
app.use((req, res, next) => {
    req.env = process.env;
    next();
});

// Privremeni SEO logovi: proveravamo da li Google i drugi klijenti stižu do servera.
app.use((req, res, next) => {
    if (req.path === '/robots.txt' || req.path === '/sitemap.xml') {
        const userAgent = req.get('user-agent') || 'unknown';
        console.log(`[SEO REQUEST] ${req.method} ${req.originalUrl} | UA: ${userAgent}`);
        res.on('finish', () => {
            console.log(`[SEO RESPONSE] ${req.method} ${req.originalUrl} | status: ${res.statusCode}`);
        });
    }
    next();
});

app.use(express.static(__dirname));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/sitemap.xml', async (req, res) => {
    try {
        const { createClient } = await import('@libsql/client/web');
        const client = createClient({
            url: process.env.TURSO_DATABASE_URL,
            authToken: process.env.TURSO_AUTH_TOKEN
        });
        const result = await client.execute({
            sql: 'SELECT id, kreiran_u FROM oglasi WHERE status = ? ORDER BY id DESC',
            args: ['aktivan']
        });
        const base = 'https://www.oglasnaklik.iz.rs';
        const urls = [
            '/', '/oglasi/',
            '/oglasi/?kategorija=racunari',
            '/oglasi/?kategorija=telefoni',
            '/oglasi/?kategorija=kuca',
            '/oglasi/?kategorija=odeca',
            '/oglasi/?kategorija=sport',
            '/oglasi/?kategorija=vozila',
            '/oglasi/?kategorija=ostalo'
        ].map(loc => ({ loc: base + loc }));
        for (const row of result.rows) {
            const datum = row.kreiran_u ? new Date(row.kreiran_u) : null;
            urls.push({
                loc: base + '/oglas/?id=' + encodeURIComponent(row.id),
                lastmod: datum && !Number.isNaN(datum.getTime()) ? datum.toISOString().slice(0, 10) : null
            });
        }
        const escapeXml = value => String(value ?? '').replace(/[<>&'"]/g, ch => ({
            '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
        })[ch]);
        const xml = '<?xml version="1.0" encoding="UTF-8"?>' +
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            urls.map(item => '<url><loc>' + escapeXml(item.loc) + '</loc>' +
                (item.lastmod ? '<lastmod>' + escapeXml(item.lastmod) + '</lastmod>' : '') +
                '</url>').join('') +
            '</urlset>';
        res.status(200).type('application/xml').set('Cache-Control', 'public, max-age=300').send(xml);
    } catch (error) {
        console.error('Sitemap error:', error);
        res.status(503).type('text/plain').send('Sitemap trenutno nije dostupan.');
    }
});

app.all('/api/auth', authHandler);
app.all('/api/oglasi', oglasiHandler);
app.all('/api/poruke', porukeHandler);
app.all('/api/korisnik', korisnikHandler);
app.all('/api/sacuvani-oglasi', sacuvaniOglasiHandler);

if (!process.env.NETLIFY && process.env.NODE_ENV !== 'production') {
    app.listen(process.env.PORT || 3000, () => {
        console.log('Oglas na klik radi na http://localhost:3000');
    });
}

export default app;
