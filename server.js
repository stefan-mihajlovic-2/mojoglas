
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

app.use(express.static(__dirname));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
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
