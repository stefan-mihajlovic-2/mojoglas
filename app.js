
document.addEventListener('DOMContentLoaded', () => {
    proveriPrijavu();
    ucitajOglase();

    const formaPretraga = document.getElementById('forma-pretraga');
    const sortiranjeSelect = document.getElementById('sortiranje');
    const dugmeOdjava = document.getElementById('dugme-odjava');

    const params = new URLSearchParams(window.location.search);
    const pocetnaPretraga = params.get('pretraga');
    const poljePretraga = document.getElementById('polje-pretraga');

    if (pocetnaPretraga && poljePretraga) {
        poljePretraga.value = pocetnaPretraga;
    }

    if (formaPretraga) {
        formaPretraga.addEventListener('submit', (e) => {
            e.preventDefault();

            const pojam = poljePretraga
                ? poljePretraga.value.trim()
                : '';

            window.location.href =
                `/oglasi/?pretraga=${encodeURIComponent(pojam)}`;
        });
    }

    if (sortiranjeSelect) {
        sortiranjeSelect.addEventListener('change', ucitajOglase);
    }

    if (dugmeOdjava) {
        dugmeOdjava.addEventListener('click', () => {
            localStorage.removeItem('prijavljen_korisnik');
            window.location.href = '/';
        });
    }
});


// ==========================================
// PROVERA PRIJAVE
// ==========================================

function proveriPrijavu() {
    const sacuvano = localStorage.getItem('prijavljen_korisnik');
    const gostBlok = document.getElementById('gost-blok');
    const korisnikBlok = document.getElementById('korisnik-blok');
    const headerGost = document.getElementById('header-gost-akcije');
    const dugmePostavi = document.getElementById('dugme-postavi-oglas');

    if (sacuvano) {
        let korisnik;

        try {
            korisnik = JSON.parse(sacuvano);
        } catch {
            korisnik = null;
        }

        if (!korisnik) return;

        if (gostBlok) gostBlok.classList.add('skriveno');
        if (headerGost) headerGost.classList.add('skriveno');
        if (korisnikBlok) korisnikBlok.classList.remove('skriveno');
        if (dugmePostavi) dugmePostavi.classList.remove('skriveno');

        const imeEl = document.getElementById('korisnik-ime-prezime');
        const userEl = document.getElementById('korisnik-username');
        const slikaEl = document.getElementById('korisnik-slika');

        const podrazumevanaSlika =
            'https://img.magnific.com/premium-vector/default-avatar-profile-icon-social-media-user-image-gray-avatar-icon-blank-profile-silhouette-vector-illustration_561158-3485.jpg?semt=ais_hybrid&w=740&q=80';

        if (imeEl) {
            imeEl.textContent = `${korisnik.ime} ${korisnik.prezime}`;
        }

        if (userEl) {
            userEl.textContent = `@${korisnik.username}`;
        }

        if (slikaEl) {
            slikaEl.src =
                (korisnik.slika_url && korisnik.slika_url !== '/default-avatar.png')
                    ? korisnik.slika_url
                    : podrazumevanaSlika;
        }

    } else {
        if (gostBlok) gostBlok.classList.remove('skriveno');
        if (headerGost) headerGost.classList.remove('skriveno');
        if (korisnikBlok) korisnikBlok.classList.add('skriveno');
        if (dugmePostavi) dugmePostavi.classList.add('skriveno');
    }
}


// ==========================================
// SAČUVANI OGLASI
// ==========================================

let sacuvaniOglasi = new Set();

async function ucitajSacuvaneID() {
    let korisnik;

    try {
        korisnik = JSON.parse(
            localStorage.getItem('prijavljen_korisnik') || 'null'
        );
    } catch {
        korisnik = null;
    }

    if (!korisnik || !korisnik.id) {
        sacuvaniOglasi = new Set();
        return;
    }

    try {
        const odgovor = await fetch(
            `/api/sacuvani-oglasi?korisnik_id=${encodeURIComponent(korisnik.id)}`,
            { cache: 'no-store' }
        );

        if (!odgovor.ok) {
            throw new Error('Не могу да учитам сачуване огласе.');
        }

        const podaci = await odgovor.json();

        sacuvaniOglasi = new Set(
            (podaci.ids || []).map(Number)
        );

    } catch (greska) {
        console.error('Greška pri učitavanju sačuvanih oglasa:', greska);
    }
}


async function promeniSacuvaniOglas(oglasId, dugme) {
    let korisnik;

    try {
        korisnik = JSON.parse(
            localStorage.getItem('prijavljen_korisnik') || 'null'
        );
    } catch {
        korisnik = null;
    }

    if (!korisnik || !korisnik.id) {
        window.location.href = '/prijava/';
        return;
    }

    const id = Number(oglasId);
    const vecSacuvan = sacuvaniOglasi.has(id);
    const akcija = vecSacuvan ? 'ukloni' : 'sacuvaj';

    dugme.disabled = true;

    try {
        const odgovor = await fetch('/api/sacuvani-oglasi', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                akcija,
                korisnik_id: korisnik.id,
                oglas_id: id
            })
        });

        const podaci = await odgovor.json();

        if (!odgovor.ok || !podaci.uspeh) {
            throw new Error(
                podaci.greska || 'Грешка при чувању огласа.'
            );
        }

        if (podaci.sacuvan) {
            sacuvaniOglasi.add(id);
        } else {
            sacuvaniOglasi.delete(id);
        }

        prikaziStanjeSrca(
            dugme,
            sacuvaniOglasi.has(id)
        );

        if (
            !podaci.sacuvan &&
            window.location.pathname.replace(/\/$/, '') === '/sacuvani-oglasi'
        ) {
            dugme.closest('.oglas-kartica')?.remove();
        }

    } catch (greska) {
        console.error(greska);
        alert(greska.message);

    } finally {
        dugme.disabled = false;
    }
}


function prikaziStanjeSrca(dugme, sacuvan) {
    dugme.classList.toggle('srce-sacuvano', sacuvan);

    dugme.innerHTML = sacuvan ? '♥' : '♡';

    dugme.setAttribute(
        'aria-label',
        sacuvan
            ? 'Уклони из сачуваних огласа'
            : 'Сачувај оглас'
    );

    dugme.setAttribute(
        'aria-pressed',
        String(sacuvan)
    );

    dugme.title = sacuvan
        ? 'Уклони из сачуваних'
        : 'Сачувај оглас';
}


const IKONA_NEMA_SLIKE = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 20a4 4 0 0 1 4-4h9l4-6h14l4 6h9a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V20Z" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="33" r="9" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M8 8 56 56" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>`;

function izvuciSlikeOglasa(vrednost) {
    if (!vrednost) return [];
    if (Array.isArray(vrednost)) return vrednost.flatMap(izvuciSlikeOglasa);
    if (typeof vrednost !== 'string') return [];
    const tekst = vrednost.trim();
    if (!tekst) return [];
    if (tekst.startsWith('[') || tekst.startsWith('"')) {
        try {
            const parsirano = JSON.parse(tekst);
            if (parsirano !== tekst) return izvuciSlikeOglasa(parsirano);
        } catch {}
    }
    return [tekst];
}

// ==========================================
// UČITAVANJE OGLASA
// ==========================================

async function ucitajOglase() {
    const listaEl = document.getElementById('lista-oglasa');

    if (!listaEl) return;

    const params = new URLSearchParams(window.location.search);

    const kategorija = params.get('kategorija') || '';
    const pretragaUrl = params.get('pretraga') || '';
    const korisnikFilter = params.get('korisnik') || '';

    const poljePretraga = document.getElementById('polje-pretraga');
    const sortiranjeSelect = document.getElementById('sortiranje');
    const naslovRezultata = document.getElementById('naslov-rezultata');

    const pretraga = pretragaUrl ||
        (poljePretraga ? poljePretraga.value.trim() : '');

    const sortiranje = sortiranjeSelect
        ? sortiranjeSelect.value
        : 'najnoviji';

    const naziviKategorija = {
        sve: 'Сви огласи',
        racunari: 'Рачунари',
        telefoni: 'Телефони',
        kuca: 'Кућа и двориште',
        odeca: 'Одећа и обућа',
        sport: 'Спорт и бицикли',
        vozila: 'Возила и делови',
        tehnika: 'Техника и телефони',
        ostalo: 'Остало'
    };

    if (naslovRezultata) {
        if (pretraga) {
            naslovRezultata.textContent =
                `Резултати претраге за: "${pretraga}"`;

        } else if (kategorija && naziviKategorija[kategorija]) {
            naslovRezultata.textContent =
                naziviKategorija[kategorija];

        } else {
            naslovRezultata.textContent = 'Сви огласи';
        }
    }

    const query = new URLSearchParams();

    if (kategorija) query.append('kategorija', kategorija);
    if (pretraga) query.append('pretraga', pretraga);
    if (korisnikFilter) query.append('korisnik', korisnikFilter);
    if (sortiranje) query.append('sortiranje', sortiranje);

    try {
        await ucitajSacuvaneID();

        const odgovor = await fetch(
            `/api/oglasi?${query.toString()}`
        );

        const podaci = await odgovor.json();

        if (naslovRezultata && podaci.oglasi) {
            naslovRezultata.textContent +=
                ` (${podaci.oglasi.length})`;
        }

        if (!podaci.oglasi || podaci.oglasi.length === 0) {
            listaEl.innerHTML =
                '<p id="status-poruka">Тренутно нема активних огласа за овај приказ.</p>';

            return;
        }

        listaEl.innerHTML = '';

        podaci.oglasi.forEach((oglas) => {
            const kartica = document.createElement('div');

            kartica.className = 'oglas-kartica';

            const slikeOglasa = izvuciSlikeOglasa(oglas.slika_url);
            const imaSlika = slikeOglasa.length > 0;
            const slika = imaSlika ? slikeOglasa[0] : '';

            const sacuvan = sacuvaniOglasi.has(
                Number(oglas.id)
            );

            kartica.innerHTML = `
                <div class="oglas-slika-omotac">
                    <a href="/oglas/?id=${oglas.id}" class="oglas-slika-link">
                        ${imaSlika
                            ? `<img src="${slika}" alt="${oglas.naslov}" class="oglas-slika">`
                            : `<div class="oglas-slika-prazna" aria-label="Oglas nema fotografiju">${IKONA_NEMA_SLIKE}</div>`}
                    </a>

                    <button
                        type="button"
                        class="dugme-srce ${sacuvan ? 'srce-sacuvano' : ''}"
                        aria-label="${sacuvan ? 'Уклони из сачуваних огласа' : 'Сачувај оглас'}"
                        aria-pressed="${sacuvan}"
                        title="${sacuvan ? 'Уклони из сачуваних' : 'Сачувај оглас'}"
                    >${sacuvan ? '♥' : '♡'}</button>
                </div>

                <a href="/oglas/?id=${oglas.id}" class="oglas-link-sadrzaj">
                    <div class="oglas-telo">
                        <div class="oglas-naslov">${oglas.naslov}</div>
                        <div class="oglas-mesto">${oglas.mesto}</div>
                        <div class="oglas-cena">${oglas.cena} ${oglas.valuta}</div>
                    </div>
                </a>
            `;

            const slikaEl = kartica.querySelector('.oglas-slika');
            if (slikaEl) {
                slikaEl.addEventListener('error', () => {
                    slikaEl.remove();
                    const prazno = document.createElement('div');
                    prazno.className = 'oglas-slika-prazna';
                    prazno.setAttribute('aria-label', 'Oglas nema fotografiju');
                    prazno.innerHTML = IKONA_NEMA_SLIKE;
                    kartica.querySelector('.oglas-slika-link')?.appendChild(prazno);
                }, { once: true });
            }

            const dugmeSrce = kartica.querySelector(
                '.dugme-srce'
            );

            dugmeSrce.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                promeniSacuvaniOglas(
                    oglas.id,
                    dugmeSrce
                );
            });

            listaEl.appendChild(kartica);
        });

    } catch (greska) {
        console.error('Greška pri učitavanju oglasa:', greska);

        listaEl.innerHTML =
            '<p id="status-poruka">Грешка при повезивању са базом података.</p>';
    }
}


// ==========================================
// GLOBALNA OBAVEŠTENJA ZA NOVE PORUKE
// ==========================================

let brojNeprocitanihPoruka = null;
let intervalObavestenjaPoruke = null;

function pokreniGlobalnaObavestenjaPoruka() {
    let korisnik;

    try {
        korisnik = JSON.parse(
            localStorage.getItem('prijavljen_korisnik') || 'null'
        );

    } catch {
        korisnik = null;
    }

    if (!korisnik || !korisnik.id) return;

    const linkoviPoruka = Array.from(
        document.querySelectorAll('a[href]')
    ).filter((link) => {
        const putanja = new URL(
            link.href,
            window.location.origin
        ).pathname.replace(/\/$/, '');

        return putanja === '/poruke' ||
            putanja === '/messages';
    });

    linkoviPoruka.forEach((link) => {
        link.classList.add('ima-obavestenje-poruke');

        if (!link.querySelector('.broj-novih-poruka')) {
            const oznaka = document.createElement('span');

            oznaka.className =
                'broj-novih-poruka skriveno';

            oznaka.setAttribute(
                'aria-label',
                'Nepročitane poruke'
            );

            link.appendChild(oznaka);
        }
    });

    async function osveziBrojPoruka() {
        try {
            const res = await fetch(
                `/api/poruke?korisnik_id=${encodeURIComponent(korisnik.id)}&akcija=neprocitano`,
                { cache: 'no-store', headers: { 'X-Loader-Silent': '1' } }
            );

            if (!res.ok) return;

            const data = await res.json();

            const noviBroj = Math.max(
                0,
                Number(data.neprocitano) || 0
            );

            linkoviPoruka.forEach((link) => {
                const oznaka = link.querySelector(
                    '.broj-novih-poruka'
                );

                if (!oznaka) return;

                oznaka.textContent =
                    noviBroj > 99 ? '99+' : String(noviBroj);

                oznaka.classList.toggle(
                    'skriveno',
                    noviBroj === 0
                );

                link.classList.toggle(
                    'ima-neprocitane',
                    noviBroj > 0
                );
            });

            const naslovOsnovni = document.title
                .replace(/^\(\d+\)!?\s*/, '')
                .replace(/^!\s*/, '');

            document.title = noviBroj > 0
                ? `(${noviBroj})! ${naslovOsnovni}`
                : naslovOsnovni;

            if (
                brojNeprocitanihPoruka !== null &&
                noviBroj > brojNeprocitanihPoruka &&
                document.visibilityState === 'visible'
            ) {
                prikaziObavestenjeNovePoruke(
                    noviBroj - brojNeprocitanihPoruka
                );
            }

            brojNeprocitanihPoruka = noviBroj;

        } catch (greska) {
            console.error(
                'Greška pri proveri novih poruka:',
                greska
            );
        }
    }

    osveziBrojPoruka();

    if (intervalObavestenjaPoruke) {
        clearInterval(intervalObavestenjaPoruke);
    }

    intervalObavestenjaPoruke = setInterval(
        osveziBrojPoruka,
        7000
    );

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            osveziBrojPoruka();
        }
    });
}


// ==========================================
// PRIKAZ OBAVEŠTENJA O NOVOJ PORUCI
// ==========================================

function prikaziObavestenjeNovePoruke(broj) {
    let obavestenje = document.getElementById(
        'globalno-obavestenje-poruke'
    );

    if (!obavestenje) {
        obavestenje = document.createElement('button');

        obavestenje.type = 'button';
        obavestenje.id = 'globalno-obavestenje-poruke';
        obavestenje.className =
            'globalno-obavestenje-poruke';

        obavestenje.addEventListener('click', () => {
            window.location.href = '/poruke/';
        });

        document.body.appendChild(obavestenje);
    }

    obavestenje.textContent =
        `! Имате ${broj === 1 ? 'нову поруку' : `${broj} нове поруке`} — погледајте`;

    obavestenje.classList.add('prikazano');

    clearTimeout(obavestenje._tajmer);

    obavestenje._tajmer = setTimeout(() => {
        obavestenje.classList.remove('prikazano');
    }, 6500);
}

document.addEventListener(
    'DOMContentLoaded',
    pokreniGlobalnaObavestenjaPoruka
);
