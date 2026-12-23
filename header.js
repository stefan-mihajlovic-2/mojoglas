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
            <div class="sidebar-guest">
                <span class="sidebar-guest-icon"><i class="fa-regular fa-user"></i></span>
                <div><strong>Добродошли на МојОглас</strong><span>Прегледате као гост</span></div>
            </div>`;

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
                <a href="/prijava/" class="sidebar-login">Пријавите се</a>
                <a href="/registracija/" class="sidebar-register">Направите налог</a>
            </div>`;

        sidebar.innerHTML = `
            <div class="sidebar-brand">
                <a href="/" class="sidebar-logo">Мој<span>Оглас</span></a>
                <button type="button" class="sidebar-collapse" aria-label="Скупи мени" title="Скупи мени"><i class="fa-solid fa-angles-left"></i></button>
            </div>
            <div class="sidebar-user">${profile}</div>
            <nav class="sidebar-nav" aria-label="Главна навигација">
                ${publicLinks}
                ${accountLinks}
            </nav>
            <div class="sidebar-footer"><i class="fa-solid fa-shield-halved"></i><span>МојОглас</span></div>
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

            const toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "header-hamburger";
            toggle.setAttribute("aria-label", "Отвори мени");
            toggle.setAttribute("aria-expanded", "false");
            toggle.innerHTML = "<span></span><span></span><span></span>";

            header.appendChild(toggle);
            header.appendChild(menu);

            toggle.addEventListener("click", event => {
                event.stopPropagation();
                document.body.classList.toggle("sidebar-mobile-open");
                const opened = menu.classList.toggle("otvoren");
                toggle.classList.toggle("aktivan", opened);
                toggle.setAttribute("aria-expanded", String(opened));
            });

            const close = () => {
                menu.classList.remove("otvoren");
                toggle.classList.remove("aktivan");
                toggle.setAttribute("aria-expanded", "false");
                document.body.classList.remove("sidebar-mobile-open");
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

    const init = () => {
        addFontAwesome();
        renderSidebar();
        setupHeader();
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
