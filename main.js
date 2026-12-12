// ==========================================================================
// Site Oficial do Prof. Rodnil Lisbôa - Main JavaScript
// ==========================================================================

// E-mail mostrado como alternativa caso o envio falhe.
const CONTACT_EMAIL = 'rodnil.lisboa@fecap.br';

// Supabase: onde as mensagens do formulário ficam guardadas.
const SUPABASE_URL = 'https://tvnblchzlqlyjysddtly.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Q5Odz_s-pss5aZeHqo2Vzw_cz6hek7U';

document.addEventListener('DOMContentLoaded', () => {
    const html = document.documentElement;
    const body = document.body;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ----------------------------------------------------------------------
    // 1. Tema claro / escuro (salvo no navegador; na primeira visita segue o sistema)
    // ----------------------------------------------------------------------
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = themeToggle ? themeToggle.querySelector('i') : null;

    function storedTheme() {
        try { return localStorage.getItem('theme'); } catch (e) { return null; }
    }

    const initialTheme = storedTheme() || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    html.setAttribute('data-theme', initialTheme);
    updateThemeIcon(initialTheme);

    if (themeToggle) {
        themeToggle.setAttribute('role', 'button');
        themeToggle.setAttribute('tabindex', '0');
        themeToggle.setAttribute('aria-label', 'Alternar modo claro ou escuro');
        const toggleTheme = () => {
            const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            html.setAttribute('data-theme', newTheme);
            try { localStorage.setItem('theme', newTheme); } catch (e) { /* sem armazenamento */ }
            updateThemeIcon(newTheme);
        };
        themeToggle.addEventListener('click', toggleTheme);
        themeToggle.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleTheme(); }
        });
    }

    function updateThemeIcon(theme) {
        if (!themeIcon) return;
        themeIcon.classList.toggle('fa-sun', theme === 'dark');
        themeIcon.classList.toggle('fa-moon', theme !== 'dark');
    }

    // ----------------------------------------------------------------------
    // 2. Menu mobile
    // ----------------------------------------------------------------------
    const mobileToggle = document.getElementById('mobile-toggle');
    const navLinks = document.getElementById('nav-links');

    function setMenu(open) {
        if (!navLinks || !mobileToggle) return;
        navLinks.classList.toggle('mobile-open', open);
        mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        const icon = mobileToggle.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-xmark', open);
            icon.classList.toggle('fa-bars', !open);
        }
    }

    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('mobile-open')));
        navLinks.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', () => setMenu(false)));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
        document.addEventListener('click', e => {
            if (navLinks.classList.contains('mobile-open') && !navLinks.contains(e.target) && !mobileToggle.contains(e.target)) setMenu(false);
        });
    }

    // ----------------------------------------------------------------------
    // 3. Header que muda ao rolar + barra de leitura + botão "voltar ao topo"
    // ----------------------------------------------------------------------
    const header = document.querySelector('.header');
    const firstSection = document.querySelector('main > section');
    if (firstSection && (firstSection.classList.contains('hero-carousel') || firstSection.classList.contains('hero-mini'))) {
        body.classList.add('on-dark');
    }

    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    body.appendChild(progress);

    const toTop = document.createElement('button');
    toTop.className = 'to-top';
    toTop.setAttribute('aria-label', 'Voltar ao topo');
    toTop.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
    body.appendChild(toTop);

    const timelines = document.querySelectorAll('.timeline');

    let ticking = false;
    function onScroll() {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (header) header.classList.toggle('scrolled', y > 30);
        progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
        toTop.classList.toggle('show', y > window.innerHeight * 0.9);

        // Trilho da linha do tempo acompanha o meio da tela
        timelines.forEach(t => {
            const r = t.getBoundingClientRect();
            const mid = window.innerHeight * 0.6;
            const pct = Math.max(0, Math.min(1, (mid - r.top) / r.height));
            t.style.setProperty('--fill', (pct * 100).toFixed(1) + '%');
        });
        ticking = false;
    }
    window.addEventListener('scroll', () => {
        if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    // ----------------------------------------------------------------------
    // 4. Carrossel da página inicial
    // ----------------------------------------------------------------------
    const carousel = document.getElementById('hero-carousel');
    if (carousel) {
        const slides = carousel.querySelectorAll('.carousel-slide');
        const dots = carousel.querySelectorAll('.carousel-dot');
        const prevBtn = document.getElementById('carousel-prev');
        const nextBtn = document.getElementById('carousel-next');
        const progressBar = document.getElementById('carousel-progress-bar');

        const INTERVAL = 7000; // ms por slide
        let current = 0;
        let autoTimer = null;

        function goTo(index) {
            if (!slides.length) return;
            const next = (index + slides.length) % slides.length;
            if (next === current) return;
            slides[current].classList.remove('active');
            slides[current].classList.add('leaving');
            const old = slides[current];
            setTimeout(() => old.classList.remove('leaving'), 1000);
            if (dots[current]) dots[current].classList.remove('active');
            current = next;
            slides[current].classList.add('active');
            if (dots[current]) dots[current].classList.add('active');
            resetProgress();
        }

        const next = () => goTo(current + 1);
        const prev = () => goTo(current - 1);

        function startAuto() {
            clearInterval(autoTimer);
            if (!reduceMotion) autoTimer = setInterval(next, INTERVAL);
            resetProgress();
        }

        function stopAuto() {
            clearInterval(autoTimer);
            if (progressBar) {
                const w = getComputedStyle(progressBar).width;
                progressBar.style.transition = 'none';
                progressBar.style.width = w;
            }
        }

        function resetProgress() {
            if (!progressBar || reduceMotion) return;
            progressBar.style.transition = 'none';
            progressBar.style.width = '0%';
            void progressBar.offsetWidth;
            progressBar.style.transition = `width ${INTERVAL}ms linear`;
            progressBar.style.width = '100%';
        }

        if (prevBtn) prevBtn.addEventListener('click', () => { prev(); startAuto(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { next(); startAuto(); });
        dots.forEach((dot, i) => dot.addEventListener('click', () => { goTo(i); startAuto(); }));

        carousel.addEventListener('mouseenter', stopAuto);
        carousel.addEventListener('mouseleave', startAuto);
        document.addEventListener('visibilitychange', () => document.hidden ? stopAuto() : startAuto());
        document.addEventListener('keydown', e => {
            const r = carousel.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            if (e.key === 'ArrowRight') { next(); startAuto(); }
            if (e.key === 'ArrowLeft') { prev(); startAuto(); }
        });

        let touchStartX = 0;
        carousel.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
        carousel.addEventListener('touchend', e => {
            const diff = touchStartX - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); startAuto(); }
        }, { passive: true });

        startAuto();
    }

    // ----------------------------------------------------------------------
    // 5. Elementos aparecem ao rolar (em sequência dentro do mesmo grupo)
    // ----------------------------------------------------------------------
    const revealSelector = '.card, .article-card, .project-card, .timeline-item, .stat-card, .section-header, .profile-intro-card, .spotlight-card, .quote-card';
    const revealEls = Array.from(document.querySelectorAll(revealSelector))
        .filter(el => !el.closest('.hero-mini') && !el.closest('.hero-carousel') && !el.parentElement.closest(revealSelector));

    if ('IntersectionObserver' in window && !reduceMotion) {
        revealEls.forEach(el => {
            const siblings = Array.from(el.parentElement.children).filter(c => revealEls.includes(c));
            const i = siblings.indexOf(el);
            el.style.setProperty('--d', `${(i % 4) * 0.09}s`);
            el.classList.add('reveal');
        });
        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
        revealEls.forEach(el => io.observe(el));
    }

    // ----------------------------------------------------------------------
    // 6. Números de impacto contam até o valor final
    // ----------------------------------------------------------------------
    const counters = document.querySelectorAll('.stat-number');
    if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
        const countIO = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                countIO.unobserve(entry.target);
                const el = entry.target;
                const text = el.textContent.trim();
                const m = text.match(/^(\D*)([\d.,]+)(.*)$/);
                if (!m) return;
                const target = parseFloat(m[2].replace(/\./g, '').replace(',', '.'));
                if (!isFinite(target)) return;
                const start = performance.now();
                const dur = 1600;
                const tick = now => {
                    const t = Math.min(1, (now - start) / dur);
                    const eased = 1 - Math.pow(1 - t, 3);
                    el.textContent = m[1] + Math.round(target * eased) + m[3];
                    if (t < 1) requestAnimationFrame(tick); else el.textContent = text;
                };
                requestAnimationFrame(tick);
            });
        }, { threshold: 0.5 });
        counters.forEach(c => countIO.observe(c));
    }

    // ----------------------------------------------------------------------
    // 7. Brilho que acompanha o mouse nos cards
    // ----------------------------------------------------------------------
    if (window.matchMedia('(hover: hover)').matches) {
        document.querySelectorAll('.card, .article-card, .project-card, .stat-card, .timeline-content').forEach(el => {
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                el.style.setProperty('--mx', `${e.clientX - r.left}px`);
                el.style.setProperty('--my', `${e.clientY - r.top}px`);
            });
        });
    }

    // ----------------------------------------------------------------------
    // 8. Filtros da página de Publicações
    // ----------------------------------------------------------------------
    const filterBtns = document.querySelectorAll('.filter-btn');
    const articleCards = document.querySelectorAll('.article-card[data-category]');

    if (filterBtns.length && articleCards.length) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const filter = btn.getAttribute('data-filter');
                articleCards.forEach(card => {
                    const show = filter === 'todos' || card.getAttribute('data-category') === filter;
                    card.style.display = show ? '' : 'none';
                    if (show) card.classList.add('in');
                });
                onScroll();
            });
        });
    }

    // ----------------------------------------------------------------------
    // 9. Formulário de contato: grava a mensagem no Supabase
    // ----------------------------------------------------------------------
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        const note = document.createElement('p');
        note.className = 'form-note';
        note.setAttribute('role', 'status');
        note.setAttribute('aria-live', 'polite');
        contactForm.appendChild(note);

        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const originalBtn = submitBtn ? submitBtn.innerHTML : '';
        let sending = false;

        contactForm.addEventListener('submit', async e => {
            e.preventDefault();
            if (sending) return;
            const get = id => ((contactForm.querySelector('#' + id) || {}).value || '').trim();

            // Campo escondido: só robô preenche. Finge que deu certo e não grava nada.
            if (get('site')) {
                contactForm.reset();
                note.textContent = 'Mensagem enviada! Obrigado pelo contato.';
                return;
            }

            const select = contactForm.querySelector('#assunto');
            const dados = {
                nome: get('nome'),
                email: get('email'),
                assunto: select && select.selectedIndex > 0 ? select.options[select.selectedIndex].text : null,
                mensagem: get('mensagem')
            };

            sending = true;
            note.textContent = '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Enviando...';
            }

            try {
                const resp = await fetch(`${SUPABASE_URL}/rest/v1/contatos`, {
                    method: 'POST',
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=minimal'
                    },
                    body: JSON.stringify(dados)
                });
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                contactForm.reset();
                note.textContent = 'Mensagem enviada! Obrigado pelo contato, respondo assim que possível.';
            } catch (err) {
                note.innerHTML = `Não foi possível enviar agora. Tente de novo em instantes ou escreva direto para <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.`;
            } finally {
                sending = false;
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtn;
                }
            }
        });
    }
});


// Botão "Copiar" dos blocos de código das páginas de projeto
window.copyCode = function (btn) {
    const container = btn.closest('.code-section');
    const code = container ? container.querySelector('code').innerText : '';
    const done = ok => {
        const originalText = btn.innerText;
        btn.innerText = ok ? 'Copiado!' : 'Não foi possível copiar';
        btn.style.background = ok ? '#10b981' : '#ef4444';
        btn.style.color = 'white';
        setTimeout(() => {
            btn.innerText = originalText;
            btn.style.background = '';
            btn.style.color = '';
        }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => done(true), () => done(false));
    } else {
        try {
            const ta = document.createElement('textarea');
            ta.value = code;
            document.body.appendChild(ta);
            ta.select();
            done(document.execCommand('copy'));
            ta.remove();
        } catch (e) { done(false); }
    }
};
