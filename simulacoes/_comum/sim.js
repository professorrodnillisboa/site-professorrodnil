/* Utilidades comuns das simulações novas */
window.SimKit = {
    // Ajusta o canvas à largura real e devolve o contexto já escalado (desenhe em px de CSS)
    fit(canvas, ratio = 10 / 16) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth, h = Math.round(w * ratio);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx, w, h };
    },
    // Liga um slider a uma <output> e a uma função
    bind(id, fmt, onChange) {
        const el = document.getElementById(id);
        const out = document.querySelector(`output[for="${id}"]`);
        const upd = () => { const v = parseFloat(el.value); if (out) out.textContent = fmt(v); onChange(v); };
        el.addEventListener('input', upd);
        upd();
        return el;
    },
    // Botões de escolha (aria-pressed)
    seg(containerId, onPick) {
        const box = document.getElementById(containerId);
        box.addEventListener('click', e => {
            const b = e.target.closest('button');
            if (!b) return;
            box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
            onPick(b.dataset.v, b);
        });
        const on = box.querySelector('[aria-pressed=true]') || box.querySelector('button');
        if (on) onPick(on.dataset.v, on);
    },
    num(v, d = 1) { return v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); },
    INK: '#25203d',
    line(ctx, w = 3) { ctx.strokeStyle = '#25203d'; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; },
    rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); },
    fs(ctx, fill, w = 3) { ctx.fillStyle = fill; ctx.fill(); SimKit.line(ctx, w); ctx.stroke(); },
    circle(ctx, x, y, r, fill, w = 3) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); SimKit.fs(ctx, fill, w); }
};
