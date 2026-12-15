/* Utilidades comuns dos jogos de Ciências */
window.Jogo = {
    $(id) { return document.getElementById(id); },
    show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); },
    hideAll() { document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); },
    // Recorde salvo no navegador (pode falhar em modo privado)
    best(key, value) {
        try {
            const k = 'rodnil-' + key, old = parseFloat(localStorage.getItem(k)) || 0;
            if (value !== undefined && value > old) { localStorage.setItem(k, value); return value; }
            return old;
        } catch (e) { return value || 0; }
    },
    _toastT: 0,
    toast(msg, kind = '', ms = 1800) {
        let t = document.querySelector('.toast');
        if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
        t.textContent = msg; t.className = 'toast on ' + kind;
        clearTimeout(this._toastT); this._toastT = setTimeout(() => t.classList.remove('on'), ms);
    },
    // Sons curtos gerados na hora
    muted: false,
    _ac: null,
    beep(freq = 440, dur = 0.12, type = 'sine', vol = 0.15) {
        if (this.muted) return;
        try {
            this._ac = this._ac || new (window.AudioContext || window.webkitAudioContext)();
            const ac = this._ac, o = ac.createOscillator(), g = ac.createGain();
            o.type = type; o.frequency.value = freq;
            g.gain.setValueAtTime(vol, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
        } catch (e) { /* sem áudio */ }
    },
    good() { this.beep(660, .1, 'triangle'); setTimeout(() => this.beep(990, .14, 'triangle'), 90); },
    bad() { this.beep(200, .22, 'square', .08); },
    // Canvas com resolução real; desenhe em unidades lógicas (lw × lh)
    fit(canvas, lw, lh) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth || lw, scale = w / lw;
        canvas.width = Math.round(lw * scale * dpr);
        canvas.height = Math.round(lh * scale * dpr);
        canvas.style.aspectRatio = lw + ' / ' + lh;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        return { ctx, scale };
    },
    // Posição do ponteiro em unidades lógicas
    pos(canvas, e, lw) {
        const r = canvas.getBoundingClientRect(), k = lw / r.width;
        return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
    },
    INK: '#25203d',
    line(ctx, w = 3, c = '#25203d') { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; },
    rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); },
    fs(ctx, fill, w = 3) { ctx.fillStyle = fill; ctx.fill(); if (w) { Jogo.line(ctx, w); ctx.stroke(); } },
    circle(ctx, x, y, r, fill, w = 3) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); Jogo.fs(ctx, fill, w); },
    text(ctx, s, x, y, size = 20, color = '#25203d', align = 'center', weight = 600) {
        ctx.font = `${weight} ${size}px Fredoka, sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
    }
};
