(() => {
    'use strict';

    const NAVIGATION_MIN_TIME = 350;
    const REQUEST_SHOW_DELAY = 180;
    const REQUEST_MIN_VISIBLE = 260;

    const init = () => {
        if (document.getElementById('global-loading')) return;

        // Učitava se i na stranicama koje nemaju direktno dodat loading.css.
        if (!document.querySelector('link[href*="loading.css"]')) {
            const stylesheet = document.createElement('link');
            stylesheet.rel = 'stylesheet';
            stylesheet.href = '/loading.css';
            document.head.appendChild(stylesheet);
        }

        const loading = document.createElement('div');
        loading.id = 'global-loading';
        loading.setAttribute('role', 'status');
        loading.setAttribute('aria-live', 'polite');
        loading.innerHTML = `
            <div class="lds-ripple" aria-hidden="true"><div></div><div></div></div>
            <p>Учитавање...</p>
        `;
        document.body.appendChild(loading);

        let visibleSince = 0;
        let hideTimer = null;
        let requestShowTimer = null;
        let activeRequests = 0;
        let navigationInProgress = false;

        const activate = (message) => {
            if (hideTimer) {
                clearTimeout(hideTimer);
                hideTimer = null;
            }
            loading.querySelector('p').textContent = message;
            if (!loading.classList.contains('active')) {
                visibleSince = Date.now();
                loading.classList.add('active');
            }
        };

        window.showLoading = (message = 'Учитавање...') => activate(message);

        window.hideLoading = () => {
            const elapsed = Date.now() - visibleSince;
            const wait = loading.classList.contains('active')
                ? Math.max(0, REQUEST_MIN_VISIBLE - elapsed)
                : 0;

            if (hideTimer) clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
                if (activeRequests > 0 || navigationInProgress) return;
                loading.classList.remove('active');
                navigationInProgress = false;
                hideTimer = null;
            }, wait);
        };

        const isDatabaseRequest = (input) => {
            try {
                const rawUrl = typeof input === 'string' ? input : input.url;
                const url = new URL(rawUrl, window.location.href);
                return url.origin === window.location.origin &&
                    (url.pathname === '/api' || url.pathname.startsWith('/api/'));
            } catch {
                return false;
            }
        };

        // Svaki zahtev ka MojOglas API-ju automatski prikazuje loader.
        // Zahtevi ka Cloudinary-ju i drugim servisima ne prikazuju ga.
        if (typeof window.fetch === 'function') {
            const originalFetch = window.fetch.bind(window);

            window.fetch = (...args) => {
                const input = args[0];
                const options = args[1] || {};
                const headers = new Headers(
                    options.headers || (input && input.headers) || {}
                );
                const silent = headers.get('X-Loader-Silent') === '1';
                const shouldTrack = !silent && isDatabaseRequest(input);

                if (!shouldTrack) return originalFetch(...args);

                activeRequests++;

                if (requestShowTimer) clearTimeout(requestShowTimer);
                requestShowTimer = setTimeout(() => {
                    if (activeRequests > 0 && !navigationInProgress) {
                        activate('Обрада података...');
                    }
                    requestShowTimer = null;
                }, REQUEST_SHOW_DELAY);

                return originalFetch(...args).finally(() => {
                    activeRequests = Math.max(0, activeRequests - 1);

                    if (activeRequests === 0) {
                        if (requestShowTimer) {
                            clearTimeout(requestShowTimer);
                            requestShowTimer = null;
                        }
                        if (!navigationInProgress) window.hideLoading();
                    }
                });
            };
        }

        // Ako je prethodna stranica pokrenula navigaciju, prikaži loader odmah.
        if (sessionStorage.getItem('globalLoading') === '1') {
            activate('Учитавање странице...');
        }

        window.addEventListener('load', () => {
            sessionStorage.removeItem('globalLoading');
            if (activeRequests === 0) window.hideLoading();
        });

        // Navigacija preko internih linkova.
        document.addEventListener('click', (event) => {
            const link = event.target.closest('a');
            if (!link || event.defaultPrevented || event.button !== 0) return;
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if (link.target === '_blank' || link.hasAttribute('download')) return;
            if (link.hasAttribute('data-no-loading')) return;

            let url;
            try {
                url = new URL(link.href, window.location.href);
            } catch {
                return;
            }

            if (url.origin !== window.location.origin) return;
            if (url.pathname === location.pathname && url.search === location.search && url.hash === location.hash) return;
            if (navigationInProgress) {
                event.preventDefault();
                return;
            }

            event.preventDefault();
            navigationInProgress = true;
            activate('Учитавање странице...');
            sessionStorage.setItem('globalLoading', '1');

            setTimeout(() => {
                window.location.href = url.href;
            }, 100);
        });

        // Klasični formulari koji nisu obrađeni preko fetch-a.
        document.addEventListener('submit', (event) => {
            if (event.defaultPrevented) return;
            const form = event.target;
            if (!form || form.hasAttribute('data-no-loading') || form.target === '_blank') return;
            activate('Обрада података...');
        });

        window.addEventListener('pageshow', (event) => {
            if (event.persisted) {
                sessionStorage.removeItem('globalLoading');
                navigationInProgress = false;
                activeRequests = 0;
                window.hideLoading();
            }
        });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
