
document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // PROVERA PRIJAVLJENOG KORISNIKA
    // ==========================================

    let korisnik = null;

    try {
        const sacuvano = localStorage.getItem('prijavljen_korisnik');

        if (sacuvano) {
            korisnik = JSON.parse(sacuvano);

            if (!korisnik || !korisnik.id) {
                korisnik = null;
            }
        }
    } catch (error) {
        korisnik = null;
    }

    // ==========================================
    // ZAGLAVLJE
    // ==========================================

    document.querySelectorAll('.zaglavlje-red').forEach(header => {

        if (header.querySelector('.header-hamburger')) return;

        const logo = header.querySelector('.logo-grupa');
        const nazad = header.querySelector('.back-to-home');

        // HAMBURGER DUGME

        const dugme = document.createElement('button');

        dugme.type = 'button';
        dugme.className = 'header-hamburger';
        dugme.setAttribute('aria-label', 'Otvori meni');
        dugme.setAttribute('aria-expanded', 'false');

        dugme.innerHTML = `
            <span></span>
            <span></span>
            <span></span>
        `;

        // DROPDOWN MENI

        const meni = document.createElement('div');
        meni.className = 'header-dropdown';

        // PREMEŠTANJE POSTOJEĆIH ELEMENATA

        const stavke = Array.from(header.children).filter(element => {
            return element !== logo && element !== nazad;
        });

        stavke.forEach(stavka => {
            meni.appendChild(stavka);
        });

        // ======================================
        // PRETRAGA
        // ======================================

        if (!meni.querySelector('.pretraga-grupa')) {

            const pretraga = document.createElement('div');

            pretraga.className = 'pretraga-grupa';

            pretraga.innerHTML = `
               <a href="/oglasi/?kategorija=sve" class="dugme-kategorije">
    Све категорије
</a>

                <form class="pretraga-forma" action="/" method="GET">
                    <input
                        type="text"
                        name="pretraga"
                        placeholder="Претражите огласе..."
                    >

                    <button type="submit" class="dugme-lupa"
                        aria-label="Претражи">⌕</button>
                </form>
            `;

            meni.appendChild(pretraga);
        }

        // ======================================
        // KORISNIČKE AKCIJE
        // ======================================

        let akcije = meni.querySelector('.akcija-grupa');

        if (!akcije) {

            akcije = document.createElement('div');
            akcije.className = 'akcija-grupa';

            meni.appendChild(akcije);
        }

        // UKLANJANJE SVIH STARIH KORISNIČKIH DUGMADI

        akcije.querySelectorAll(
            '.header-gost, .header-prijavljen, ' +
            '.header-link-prijava, .header-dugme-registracija, ' +
            '.header-odjava, .dugme-postavi'
        ).forEach(element => element.remove());

        // ======================================
        // AKO JE KORISNIK ULOGOVAN
        // ======================================

        if (korisnik) {

            const postavi = document.createElement('a');

            postavi.href = '/novi-oglas/';
            postavi.className = 'dugme-postavi';
            postavi.textContent = '+ Поставите оглас';

            akcije.appendChild(postavi);

        } else {

            // ==================================
            // AKO KORISNIK NIJE ULOGOVAN
            // ==================================

            const gost = document.createElement('div');

            gost.className = 'header-gost';

            gost.innerHTML = `
                <a href="/prijava/" class="header-link-prijava">
                    Пријава
                </a>

                <a href="/registracija/" class="header-dugme-registracija">
                    Регистрација
                </a>
            `;

            akcije.appendChild(gost);
        }

        // ======================================
        // DODAVANJE HAMBURGERA
        // ======================================

        header.appendChild(dugme);
        header.appendChild(meni);

        // ======================================
        // OTVARANJE MENIJA
        // ======================================

        dugme.addEventListener('click', event => {

            event.stopPropagation();

            const otvoren = meni.classList.toggle('otvoren');

            dugme.classList.toggle('aktivan', otvoren);

            dugme.setAttribute(
                'aria-expanded',
                String(otvoren)
            );

            dugme.setAttribute(
                'aria-label',
                otvoren ? 'Zatvori meni' : 'Otvori meni'
            );
        });

        // ======================================
        // ZATVARANJE MENIJA
        // ======================================

        function zatvoriMeni() {

            meni.classList.remove('otvoren');
            dugme.classList.remove('aktivan');

            dugme.setAttribute('aria-expanded', 'false');
            dugme.setAttribute('aria-label', 'Otvori meni');
        }

        document.addEventListener('click', event => {

            if (!header.contains(event.target)) {
                zatvoriMeni();
            }
        });

        document.addEventListener('keydown', event => {

            if (event.key === 'Escape') {
                zatvoriMeni();
            }
        });

        meni.addEventListener('click', event => {

            if (event.target.closest('a')) {
                zatvoriMeni();
            }
        });

    });

});
