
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
const PORT = process.env.PORT || 3000;

// Parsiranje JSON zahteva
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Statički fajlovi
app.use(express.static(__dirname));

// Početna stranica
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// API rute
app.all('/api/auth', (req, res) => authHandler(req, res));
app.all('/api/oglasi', (req, res) => oglasiHandler(req, res));
app.all('/api/poruke', (req, res) => porukeHandler(req, res));
app.all('/api/korisnik', (req, res) => korisnikHandler(req, res));
app.all('/api/sacuvani-oglasi', (req, res) => sacuvaniOglasiHandler(req, res));

// Obrada nepostojećih ruta
app.use((req, res) => {
    res.status(404).send('Stranica nije pronađena.');
});

// Lokalno pokretanje
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Сајт ради на http://localhost:${PORT}`);
    });
}

export default app;
