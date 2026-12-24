// МОЈОГЛАС — глобална навигација и приказ менија према статусу пријаве
(() => {
    "use strict";

    const readUser = () => {
        try {
            const user = JSON.parse(localStorage.getItem("prijavljen_korisnik") || "null");
            return user && user.id ? user : null;
        } catch {
            return null;
        }
    };

    const isLoggedIn = () => Boolean(readUser());

    const addFontAwesome = () => {
        if (document.getElementById("font-awesome-css")) return;
        const link = document.createElement("link");
        link.id = "font-awesome-css";
        link.rel = "stylesheet";
        link.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css";
        document.head.appendChild(link);
    };

    const renderSidebar = () => {
        const oldSidebar = document.getElementById("mojoglas-sidebar");
        if (oldSidebar) oldSidebar.remove();

        document.querySelector(".sidebar-overlay")?.remove();
        document.getElementById("korisnik-blok")?.remove();
        document.getElementById("gost-blok")?.remove();

        const user = readUser();
        const sidebar = document.createElement("aside");
        sidebar.id = "mojoglas-sidebar";
        sidebar.className = "mojoglas-sidebar";

        const profile = user ? `
            <div class="sidebar-profile">
                <img class="sidebar-avatar" src="${user.slika_url && user.slika_url !== "/default-avatar.png" ? user.slika_url : "https://cdn-icons-png.flaticon.com/512/149/149071.png"}" alt="Профилна слика">
                <div class="sidebar-user-info">
                    <strong>${escapeText([user.ime, user.prezime].filter(Boolean).join(" ") || "Мој налог")}</strong>
                    <span>${user.username ? "@" + escapeText(user.username) : "Пријављени корисник"}</span>
                </div>
            </div>` : `
`;

        const publicLinks = `
            <a href="/" class="sidebar-link"><i class="fa-solid fa-house"></i><span>Почетна</span></a>
            <a href="/oglasi/?kategorija=sve" class="sidebar-link"><i class="fa-solid fa-layer-group"></i><span>Сви огласи</span></a>`;

        const accountLinks = user ? `
            <div class="sidebar-section-label">МОЈ НАЛОГ</div>
            <a href="/novi-oglas/" class="sidebar-link sidebar-primary-link"><i class="fa-solid fa-circle-plus"></i><span>Поставите оглас</span></a>
            <a href="/moji-oglasi/" class="sidebar-link"><i class="fa-regular fa-rectangle-list"></i><span>Моји огласи</span></a>
            <a href="/sacuvani-oglasi/" class="sidebar-link"><i class="fa-regular fa-heart"></i><span>Сачувани огласи</span></a>
            <a href="/poruke/" class="sidebar-link"><i class="fa-regular fa-envelope"></i><span>Поруке</span></a>
            <a href="/podesavanja-naloga/" class="sidebar-link"><i class="fa-solid fa-gear"></i><span>Подешавања налога</span></a>
            <button type="button" id="dugme-odjava" class="sidebar-link sidebar-logout"><i class="fa-solid fa-right-from-bracket"></i><span>Одјави се</span></button>` : `
            <div class="sidebar-auth-actions">
                <a href="/prijava/" class="sidebar-login"><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i><span>Пријавите се</span></a>
                <a href="/registracija/" class="sidebar-register"><i class="fa-solid fa-user-plus" aria-hidden="true"></i><span>Направите налог</span></a>
            </div>`;

        sidebar.innerHTML = `
            <div class="sidebar-brand">
                <a href="/" class="sidebar-logo" aria-label="Оглас на клик"><span class="sidebar-logo-mark" aria-hidden="true">О</span><span class="sidebar-logo-full"><span class="logo-oglas">ОГЛАС</span> <span class="logo-na">НА</span> <span class="logo-klik">КЛИК</span></span></a>
                <button type="button" class="sidebar-collapse" aria-label="Скупи мени" title="Скупи мени"><i class="fa-solid fa-angles-left"></i></button>
            </div>
            ${user ? `<div class="sidebar-user">${profile}</div>` : ""}
            <nav class="sidebar-nav" aria-label="Главна навигација">
                ${publicLinks}
                ${accountLinks}
            </nav>
            <div class="sidebar-footer"><i class="fa-solid fa-shield-halved"></i><span>Оглас на клик</span></div>
        `;

        document.body.appendChild(sidebar);

        const overlay = document.createElement("div");
        overlay.className = "sidebar-overlay";
        document.body.appendChild(overlay);

        if (localStorage.getItem("mojoglas_sidebar_suzen") === "1") {
            document.body.classList.add("sidebar-suzен");
        }

        sidebar.querySelector(".sidebar-collapse").addEventListener("click", () => {
            const collapsed = document.body.classList.toggle("sidebar-suzен");
            localStorage.setItem("mojoglas_sidebar_suzen", collapsed ? "1" : "0");
        });

        overlay.addEventListener("click", () => document.body.classList.remove("sidebar-mobile-open"));

        const currentPath = location.pathname.replace(/\/$/, "") || "/";
        sidebar.querySelectorAll(".sidebar-link[href]").forEach(link => {
            const linkPath = new URL(link.href).pathname.replace(/\/$/, "") || "/";
            if (linkPath === currentPath || (linkPath !== "/" && currentPath.startsWith(linkPath + "/"))) {
                link.classList.add("active");
            }
        });

        sidebar.querySelector("#dugme-odjava")?.addEventListener("click", () => {
            localStorage.removeItem("prijavljen_korisnik");
            renderSidebar();
            window.location.href = "/";
        });
    };

    const escapeText = value => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);

    const setupHeader = () => {
        document.querySelectorAll(".zaglavlje-red").forEach(header => {
            if (header.querySelector(".header-hamburger")) return;

            const logo = header.querySelector(".logo-grupa");
            const back = header.querySelector(".back-to-home");
            if (back) {
                const backLink = back.matches("a") ? back : back.querySelector("a");
                if (backLink) {
                    backLink.innerHTML = '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i>';
                    backLink.setAttribute("aria-label", "Назад");
                    backLink.setAttribute("title", "Назад");
                    backLink.classList.add("back-arrow-only");
                }
            }
            const menu = document.createElement("div");
            menu.className = "header-dropdown";

            Array.from(header.children).forEach(child => {
                if (child !== logo && child !== back) menu.appendChild(child);
            });

            const actions = menu.querySelector(".akcija-grupa") || document.createElement("div");
            actions.classList.add("akcija-grupa");
            if (!actions.parentElement) menu.appendChild(actions);

            actions.querySelectorAll(".header-gost, .header-prijavljen, .header-link-prijava, .header-dugme-registracija, .header-odjava, .dugme-postavi").forEach(el => el.remove());
            header.querySelectorAll(".dugme-postavi, .postavi-oglas, .header-postavi, a[href*='/novi-oglas']").forEach(el => el.remove());

            if (!isLoggedIn()) {
                const guest = document.createElement("div");
                guest.className = "header-gost";
                guest.innerHTML = '<a href="/prijava/" class="header-link-prijava">Пријава</a><a href="/registracija/" class="header-dugme-registracija">Регистрација</a>';
                actions.appendChild(guest);
            }

            if (!menu.querySelector(".pretraga-grupa")) {
                const search = document.createElement("div");
                search.className = "pretraga-grupa";
                search.innerHTML = '<a href="/oglasi/?kategorija=sve" class="dugme-kategorije">Све категорије</a><form class="pretraga-forma" action="/oglasi/" method="GET"><input type="text" name="pretraga" placeholder="Претражите огласе..."><button type="submit" class="dugme-lupa" aria-label="Претражи"><i class="fa-solid fa-magnifying-glass"></i></button></form>';
                menu.appendChild(search);
            }

            const dropdownToggle = document.createElement("button");
            dropdownToggle.type = "button";
            dropdownToggle.className = "header-dropdown-toggle";
            dropdownToggle.setAttribute("aria-label", "Otvori opcije zaglavlja");
            dropdownToggle.setAttribute("aria-expanded", "false");
            dropdownToggle.innerHTML = '<i class="fa-solid fa-ellipsis" aria-hidden="true"></i><span>Opcije</span>';

            const toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "header-hamburger";
            toggle.setAttribute("aria-label", "Отвори мени");
            toggle.setAttribute("aria-expanded", "false");
            toggle.innerHTML = "<span></span><span></span><span></span>";

            header.appendChild(dropdownToggle);
            header.appendChild(toggle);
            header.appendChild(menu);

            if (!header.querySelector(".header-android-app")) {
                const appLink = document.createElement("a");
                appLink.href = "/preuzmi/";
                appLink.className = "header-android-app";
                appLink.innerHTML = '<i class="fa-brands fa-android" aria-hidden="true"></i><span>Android aplikacija</span>';
                appLink.setAttribute("aria-label", "Android aplikacija");
                header.appendChild(appLink);
            }

            if (!document.getElementById("mojoglas-header-extra-styles")) {
                const style = document.createElement("style");
                style.id = "mojoglas-header-extra-styles";
                style.textContent = `
                    .back-arrow-only {
                        display: inline-flex !important;
                        align-items: center;
                        justify-content: center;
                        width: 38px;
                        height: 38px;
                        min-width: 38px;
                        padding: 0 !important;
                        font-size: 17px;
                        text-decoration: none;
                    }
                    .back-arrow-only i { pointer-events: none; }
                    .header-android-app {
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        margin-left: auto;
                        padding: 7px 10px;
                        border: 1px solid rgba(30, 64, 110, .10);
                        border-radius: 8px;
                        color: #667085;
                        background: rgba(255,255,255,.72);
                        font-size: 11px;
                        font-weight: 500;
                        text-decoration: none;
                        opacity: .78;
                        transition: opacity .18s ease, color .18s ease, background .18s ease;
                        white-space: nowrap;
                    }
                    .header-android-app:hover {
                        opacity: 1;
                        color: #287b45;
                        background: #f5fbf6;
                    }
                    .header-android-app i { font-size: 13px; }
                    @media (max-width: 700px) {
                        .header-android-app {
                            margin-left: 0;
                            padding: 6px 8px;
                            font-size: 10px;
                        }
                    }
                `;
                document.head.appendChild(style);
            }

            dropdownToggle.addEventListener("click", event => {
                event.stopPropagation();
                const opened = menu.classList.toggle("otvoren");
                dropdownToggle.classList.toggle("aktivan", opened);
                dropdownToggle.setAttribute("aria-expanded", String(opened));
            });

            // Tri crte otvaraju isključivo bočni meni. Posebno dugme otvara ovaj dropdown.
            toggle.addEventListener("click", event => {
                event.stopPropagation();
                const opened = document.body.classList.toggle("sidebar-mobile-open");
                toggle.classList.toggle("aktivan", opened);
                toggle.setAttribute("aria-expanded", String(opened));
            });

            const close = () => {
                toggle.classList.remove("aktivan");
                toggle.setAttribute("aria-expanded", "false");
                document.body.classList.remove("sidebar-mobile-open");
                menu.classList.remove("otvoren");
                dropdownToggle.classList.remove("aktivan");
                dropdownToggle.setAttribute("aria-expanded", "false");
            };

            document.addEventListener("click", event => {
                if (!header.contains(event.target)) close();
            });
            document.addEventListener("keydown", event => {
                if (event.key === "Escape") close();
            });
            menu.addEventListener("click", event => {
                if (event.target.closest("a")) close();
            });
        });
    };


    const setupBranding = () => {
        document.querySelectorAll(".naziv-sajta").forEach(logo => {
            logo.innerHTML = '<span class="logo-oglas">ОГЛАС</span> <span class="logo-na">НА</span> <span class="logo-klik">КЛИК</span>';
            logo.setAttribute("aria-label", "Оглас на клик");
        });
    };

    const setupCookieConsent = () => {
        const STORAGE_KEY = "mojoglas_cookie_consent_v1";
        const UMAMI_SCRIPT_ID = "mojoglas-umami-analytics";
        const UMAMI_WEBSITE_ID = "2a72806b-baa2-49cf-8870-a2757f994997";
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch {}

        const loadUmami = () => {
            if (document.getElementById(UMAMI_SCRIPT_ID)) return;
            const script = document.createElement("script");
            script.id = UMAMI_SCRIPT_ID;
            script.defer = true;
            script.src = "https://cloud.umami.is/script.js";
            script.dataset.websiteId = UMAMI_WEBSITE_ID;
            document.head.appendChild(script);
        };

        // Umami se učitava isključivo nakon saglasnosti za analitiku.
        if (saved && saved.necessary === true && saved.analytics === true) {
            loadUmami();
        }

        const panel = document.createElement("section");
        panel.className = "cookie-consent";
        panel.id = "mojoglas-cookie-consent";
        panel.setAttribute("aria-label", "Podešavanja kolačića");
        panel.innerHTML = `
            <div class="cookie-consent-main">
                <div class="cookie-consent-copy">
                    <div class="cookie-consent-heading"><i class="fa-solid fa-cookie-bite" aria-hidden="true"></i><strong>Vaša privatnost nam je važna</strong></div>
                    <p>Оглас на клик користи неопходне колачиће за правилан рад сајта. Уз вашу сагласност можемо користити и опционалне колачиће за памћење подешавања и анализу посећености.</p>
                </div>
                <div class="cookie-consent-actions">
                    <button type="button" class="cookie-btn cookie-btn-accept" data-cookie-action="accept">Prihvati sve</button>
                    <button type="button" class="cookie-btn cookie-btn-reject" data-cookie-action="reject">Odbij opcionalne</button>
                    <button type="button" class="cookie-btn cookie-btn-settings" data-cookie-action="settings" aria-expanded="false">Podešavanja</button>
                </div>
            </div>
            <div class="cookie-settings" hidden>
                <div class="cookie-setting-row"><div><strong>Neophodni kolačići</strong><span>Potrebni su za osnovne funkcije sajta i ne mogu se isključiti.</span></div><input type="checkbox" checked disabled aria-label="Neophodni kolačići su uvek uključeni"></div>
                <label class="cookie-setting-row"><div><strong>Funkcionalni kolačići</strong><span>Pamte dodatna podešavanja i izbore.</span></div><input type="checkbox" data-cookie-category="functional"></label>
                <label class="cookie-setting-row"><div><strong>Analitički kolačići</strong><span>Pomažu da razumemo kako se sajt koristi.</span></div><input type="checkbox" data-cookie-category="analytics"></label>
                <div class="cookie-settings-actions"><button type="button" class="cookie-btn cookie-btn-accept" data-cookie-action="save">Sačuvaj izbor</button></div>
            </div>`;
        document.body.appendChild(panel);

        const settingsButton = document.createElement("button");
        settingsButton.type = "button";
        settingsButton.className = "cookie-preferences-trigger";
        settingsButton.innerHTML = '<i class="fa-solid fa-cookie-bite" aria-hidden="true"></i><span>Podešavanja kolačića</span>';
        settingsButton.setAttribute("aria-label", "Promeni podešavanja kolačića");
        document.body.appendChild(settingsButton);

        const settings = panel.querySelector(".cookie-settings");
        const settingsToggle = panel.querySelector('[data-cookie-action="settings"]');
        const functional = panel.querySelector('[data-cookie-category="functional"]');
        const analytics = panel.querySelector('[data-cookie-category="analytics"]');

        const showPanel = () => { panel.classList.add("visible"); settingsButton.classList.remove("visible"); };
        const hidePanel = () => { panel.classList.remove("visible"); settingsButton.classList.add("visible"); };
        const setSettingsOpen = open => {
            settings.hidden = !open;
            settingsToggle.setAttribute("aria-expanded", String(open));
            settingsToggle.textContent = open ? "Zatvori podešavanja" : "Podešavanja";
        };
        const save = preferences => {
            const previousAnalytics = !!(saved && saved.analytics);
            const record = {
                necessary: true,
                functional: !!preferences.functional,
                analytics: !!preferences.analytics,
                savedAt: new Date().toISOString()
            };
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(record)); } catch {}
            saved = record;
            hidePanel();

            if (record.analytics) {
                loadUmami();
            } else if (previousAnalytics) {
                // Ponovno učitavanje uklanja Umami skriptu i njene event listenere iz aktivne stranice.
                window.location.reload();
            }
        };

        if (saved && saved.necessary === true) {
            functional.checked = !!saved.functional;
            analytics.checked = !!saved.analytics;
            hidePanel();
        } else {
            showPanel();
        }

        panel.addEventListener("click", event => {
            const action = event.target.closest("[data-cookie-action]")?.dataset.cookieAction;
            if (!action) return;
            if (action === "accept") save({ functional: true, analytics: true });
            if (action === "reject") save({ functional: false, analytics: false });
            if (action === "settings") setSettingsOpen(settings.hidden);
            if (action === "save") save({ functional: functional.checked, analytics: analytics.checked });
        });
        settingsButton.addEventListener("click", () => {
            functional.checked = !!(saved && saved.functional);
            analytics.checked = !!(saved && saved.analytics);
            setSettingsOpen(true);
            showPanel();
        });
    };

    const init = () => {
        addFontAwesome();
        renderSidebar();
        setupBranding();
        setupHeader();
        setupCookieConsent();
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }

    window.addEventListener("storage", event => {
        if (event.key === "prijavljen_korisnik") renderSidebar();
    });
})();
