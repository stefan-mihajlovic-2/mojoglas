// GLOBALNI SIDEBAR — dostupan na svim stranicama
(() => {
    const stariKorisnikBlok = document.getElementById('korisnik-blok');
    const stariGostBlok = document.getElementById('gost-blok');
    if (stariKorisnikBlok) stariKorisnikBlok.remove();
    if (stariGostBlok) stariGostBlok.remove();

    if (!document.getElementById('font-awesome-css')) {
        const fa = document.createElement('link');
        fa.id = 'font-awesome-css';
        fa.rel = 'stylesheet';
        fa.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css';
        document.head.appendChild(fa);
    }

    if (!document.getElementById('mojoglas-sidebar')) {
        const sidebar = document.createElement('aside');
        sidebar.id = 'mojoglas-sidebar';
        sidebar.className = 'mojoglas-sidebar';
        sidebar.innerHTML = `
            <div class="sidebar-brand">
                <a href="/" class="sidebar-logo">Мој<span>Оглас</span></a>
                <button type="button" class="sidebar-collapse" aria-label="Suzi meni" title="Suzi meni">
                    <i class="fa-solid fa-angles-left"></i>
                </button>
            </div>
            <div class="sidebar-user">
                <div id="korisnik-blok" class="sidebar-profile skriveno">
                    <img id="korisnik-slika" class="sidebar-avatar" alt="Профил">
                    <div class="sidebar-user-info">
                        <strong id="korisnik-ime-prezime"></strong>
                        <span id="korisnik-username"></span>
                    </div>
                </div>
                <div id="gost-blok" class="sidebar-guest">
                    <i class="fa-regular fa-user"></i>
                    <span>Прегледате као гост</span>
                    <a href="/prijava/">Пријавите се</a>
                </div>
            </div>
            <nav class="sidebar-nav" aria-label="Glavna navigacija">
                <a href="/" class="sidebar-link"><i class="fa-solid fa-house"></i><span>Почетна</span></a>
                <a href="/oglasi/?kategorija=sve" class="sidebar-link"><i class="fa-solid fa-layer-group"></i><span>Сви огласи</span></a>
                <a href="/novi-oglas/" class="sidebar-link sidebar-postavi"><i class="fa-solid fa-circle-plus"></i><span>Поставите оглас</span></a>
                <div class="sidebar-separator"></div>
                <a href="/moji-oglasi/" class="sidebar-link"><i class="fa-solid fa-rectangle-list"></i><span>Моји огласи</span></a>
                <a href="/poruke/" class="sidebar-link"><i class="fa-solid fa-envelope"></i><span>Поруке</span></a>
                <a href="/sacuvani-oglasi/" class="sidebar-link"><i class="fa-solid fa-heart"></i><span>Сачувани огласи</span></a>
                <div class="sidebar-separator"></div>
                <a href="/podesavanja-naloga/" class="sidebar-link"><i class="fa-solid fa-gear"></i><span>Подешавања налога</span></a>
                <button type="button" id="dugme-odjava" class="sidebar-link sidebar-logout"><i class="fa-solid fa-right-from-bracket"></i><span>Одјави се</span></button>
            </nav>
            <div class="sidebar-footer"><i class="fa-solid fa-shield-halved"></i><span>МојОглас</span></div>
        `;
        document.body.appendChild(sidebar);

        const overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        document.body.appendChild(overlay);

        const saved = localStorage.getItem('mojoglas_sidebar_suzен') === '1';
        if (saved) document.body.classList.add('sidebar-suzен');

        sidebar.querySelector('.sidebar-collapse').addEventListener('click', () => {
            const collapsed = document.body.classList.toggle('sidebar-suzен');
            localStorage.setItem('mojoglas_sidebar_suzен', collapsed ? '1' : '0');
        });

        overlay.addEventListener('click', () => document.body.classList.remove('sidebar-mobile-open'));

        const path = location.pathname.replace(/\\/$/, '') || '/';
        sidebar.querySelectorAll('.sidebar-link[href]').forEach(link => {
            const href = new URL(link.href).pathname.replace(/\\/$/, '') || '/';
            if (href === path || (href !== '/' && path.startsWith(href + '/'))) {
                link.classList.add('active');
            }
        });
    }
})();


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

            if (window.matchMedia('(max-width: 760px)').matches) {
                document.body.classList.toggle('sidebar-mobile-open');
            }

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
