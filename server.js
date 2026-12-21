
import 'dotenv/config';
import express from 'express';

import authHandler from './api/auth.js';
import oglasiHandler from './api/oglasi.js';
import porukeHandler from './api/poruke.js';
import korisnikHandler from './api/korisnik.js';
import sacuvaniOglasiHandler from './api/sacuvani-oglasi.js';

const app = express();

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

app.all('/api/auth', authHandler);
app.all('/api/oglasi', oglasiHandler);
app.all('/api/poruke', porukeHandler);
app.all('/api/korisnik', korisnikHandler);
app.all('/api/sacuvani-oglasi', sacuvaniOglasiHandler);

if (!process.env.NETLIFY && process.env.NODE_ENV !== 'production') {
    app.use(express.static('public'));
    app.listen(process.env.PORT || 3000, () => {
        console.log('MojOglas radi na http://localhost:3000');
    });
}

export default app;
