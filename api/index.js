
import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

import authHandler from './auth.js';
import oglasiHandler from './oglasi.js';
import porukeHandler from './poruke.js';
import korisnikHandler from './korisnik.js';
import sacuvaniOglasiHandler from './sacuvani-oglasi.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, '..')));

app.all('/api/auth', (req, res) => authHandler(req, res));
app.all('/api/oglasi', (req, res) => oglasiHandler(req, res));
app.all('/api/poruke', (req, res) => porukeHandler(req, res));
app.all('/api/korisnik', (req, res) => korisnikHandler(req, res));
app.all('/api/sacuvani-oglasi', (req, res) => sacuvaniOglasiHandler(req, res));

export default app;
