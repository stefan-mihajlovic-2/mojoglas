
(() => {
    const MIN_LOADING_TIME = 1200;

    const init = () => {
        if (document.getElementById('global-loading')) return;

        const loading = document.createElement('div');
        loading.id = 'global-loading';

        loading.innerHTML = `
            <div class="loader"></div>
            <p>Учитавање...</p>
        `;

        document.body.appendChild(loading);

        let navigacijaUToku = false;
        let loadingStartTime = Date.now();

        window.showLoading = (message = 'Учитавање...') => {
            loadingStartTime = Date.now();
            loading.querySelector('p').textContent = message;
            loading.classList.add('active');
        };

        window.hideLoading = () => {
            const proteklo = Date.now() - loadingStartTime;
            const preostalo = Math.max(0, MIN_LOADING_TIME - proteklo);

            setTimeout(() => {
                loading.classList.remove('active');
                navigacijaUToku = false;
            }, preostalo);
        };

        // Loader prenet sa prethodne stranice
        if (sessionStorage.getItem('globalLoading') === '1') {
            showLoading('Учитавање странице...');
        }

        // Sakrivanje nakon učitavanja stranice
        window.addEventListener('load', () => {
            sessionStorage.removeItem('globalLoading');
            hideLoading();
        });

        // Navigacija preko internih linkova
        document.addEventListener('click', (event) => {
            const link = event.target.closest('a');

            if (!link) return;
            if (event.defaultPrevented) return;
            if (event.button !== 0) return;

            if (
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
            ) return;

            if (link.target === '_blank') return;
            if (link.hasAttribute('download')) return;
            if (link.hasAttribute('data-no-loading')) return;

            const url = new URL(link.href, location.href);

            if (url.origin !== location.origin) return;

            if (
                url.pathname === location.pathname &&
                url.search === location.search
            ) return;

            if (navigacijaUToku) {
                event.preventDefault();
                return;
            }

            event.preventDefault();

            navigacijaUToku = true;

            showLoading('Учитавање странице...');

            sessionStorage.setItem('globalLoading', '1');

            setTimeout(() => {
                window.location.href = url.href;
            }, 150);
        });

        // Formulari
        document.addEventListener('submit', (event) => {
            if (event.defaultPrevented) return;

            const forma = event.target;

            if (forma.hasAttribute('data-no-loading')) return;
            if (forma.target === '_blank') return;

            showLoading('Обрада података...');
        });

        // Povratak na prethodnu stranicu
        window.addEventListener('pageshow', (event) => {
            if (event.persisted) {
                sessionStorage.removeItem('globalLoading');
                hideLoading();
            }
        });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
