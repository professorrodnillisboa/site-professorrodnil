/**
 * Universo das Funções - Prof. Rodnil Lisbôa
 * Jogo de plataforma em canvas. Os personagens são desenhados com código (sem imagens).
 * Arquivos: levels.js (fases), questions.js (perguntas), main.js (este, o motor do jogo).
 */
(() => {
'use strict';

// ======================================================================= Configuração
const T = 48;                 // tamanho do bloco
const VW = 960, VH = 528;     // tela lógica (20 x 11 blocos)
const G = 2100;               // gravidade
const RUN = 285;              // velocidade de corrida
const JUMP = 800, JUMP2 = 700;
const STEP = 1 / 120;         // passo fixo da física
const MAX_LIVES = 3;
const OUT = '#25203d';        // cor do contorno

const $ = s => document.querySelector(s);
const canvas = $('#game');
const ctx = canvas.getContext('2d');

// ======================================================================= Tela que se ajusta
let scale = 1;
function resize() {
    const stage = $('#stage');
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    scale = canvas.width / VW;
}
window.addEventListener('resize', resize);

// ======================================================================= Som (beeps simples)
let AC = null, muted = false;
try { muted = localStorage.getItem('udf-mute') === '1'; } catch (e) { /* sem armazenamento */ }
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); }
function tone(f, d, type = 'square', vol = 0.05, slide = 0, delay = 0) {
    if (!AC || muted) return;
    try {
        const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
    } catch (e) { /* ignora */ }
}
const sfx = {
    jump: () => tone(420, .12, 'square', .04, 760),
    chalk: () => tone(900, .06, 'triangle', .04, 500),
    stomp: () => tone(300, .12, 'square', .06, 120),
    book: () => { tone(988, .07, 'square', .04); tone(1318, .12, 'square', .04, 0, .06); },
    hurt: () => tone(220, .3, 'sawtooth', .06, 80),
    right: () => { tone(660, .12, 'square', .05); tone(880, .12, 'square', .05, 0, .1); tone(1320, .25, 'square', .05, 0, .2); },
    wrong: () => tone(200, .35, 'sawtooth', .06, 110),
    bump: () => tone(160, .1, 'square', .05),
    boss: () => tone(140, .2, 'square', .07, 70),
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'square', .05, 0, i * .14))
};

// ======================================================================= Estado do jogo
const S = {
    mode: 'title',            // title | intro | play | quiz | done | over | victory | pause
    phase: 0,
    score: 0, phaseStartScore: 0,
    lives: MAX_LIVES,
    books: 0, right: 0, wrong: 0,
    phaseRight: 0, phaseWrong: 0, phaseBooks: 0, phaseTime: 0,
    level: null, grid: null,
    cam: 0, shake: 0, time: 0,
    respawnX: 0,
    students: [], flyers: [], chalks: [], papers: [], books_: [], parts: [], floats: [],
    checks: [], door: null, boss: null, bumps: [],
    quizFrom: null
};
let best = 0;
try { best = +(localStorage.getItem('udf-best') || 0); } catch (e) { /* ok */ }

const P = {};   // professor (jogador)
function resetPlayer(x, y) {
    Object.assign(P, {
        x, y, w: 30, h: 60, vx: 0, vy: 0, onGround: false, coyote: 0, jumpBuf: 0, jumps: 0,
        facing: 1, inv: 1.2, aura: 0, throwCd: 0, throwAnim: 0, walkT: 0, dead: false, deadT: 0, prevBottom: y + 60
    });
}

// ======================================================================= Mapa
const tileAt = (c, r) => (r < 0 ? '.' : (r >= S.grid.length || c < 0 || c >= S.level.map.width) ? (r >= S.grid.length ? '.' : '#') : S.grid[r][c]);
const isSolid = ch => ch === '#' || ch === 'F' || ch === 'X';

function loadPhase(i) {
    const L = window.LEVELS[i];
    S.phase = i; S.level = L;
    S.grid = L.map.grid.map(row => row.slice());
    S.students = []; S.flyers = []; S.chalks = []; S.papers = []; S.books_ = []; S.parts = []; S.floats = []; S.bumps = [];
    S.phaseRight = 0; S.phaseWrong = 0; S.phaseBooks = 0; S.phaseTime = 0;
    S.phaseStartScore = S.score;
    // livros saem do mapa e viram objetos
    for (let r = 0; r < S.grid.length; r++) for (let c = 0; c < L.map.width; c++) {
        if (S.grid[r][c] === 'B') { S.grid[r][c] = '.'; S.books_.push({ x: c * T + 10, y: r * T + 8, t: Math.random() * 6, got: false }); }
    }
    const surface = c => { for (let r = 0; r < S.grid.length; r++) if (isSolid(S.grid[r][c])) return r * T; return VH; };
    L.map.students.forEach(c => S.students.push({ x: c * T + 9, y: surface(c) - 46, w: 30, h: 46, vx: -62, vy: 0, mood: 'grumpy', t: Math.random() * 5, hue: ['#e8a33d', '#3d2a20', '#c4542c', '#2b2b33', '#f0d264'][S.students.length % 5], shirt: ['#3d6ff0', '#3fcf8e', '#b77bff', '#ff8a3d', '#ff6b8a'][S.students.length % 5] }));
    L.map.flyers.forEach(f => S.flyers.push({ x: f.x * T, baseY: (S.grid.length - 1 - f.y) * T, y: 0, w: 60, h: 46, x0: (f.x - f.range) * T, x1: (f.x + f.range) * T, dir: -1, t: Math.random() * 6, mood: 'grumpy' }));
    S.checks = L.map.checks.map(c => ({ x: c * T + 16, y: surface(c), on: false }));
    S.door = L.map.door != null ? { x: L.map.door * T, y: surface(L.map.door) - 96, w: 64, h: 96 } : null;
    S.boss = null;
    if (L.map.boss) {
        const gy = surface(L.map.boss.x1);
        S.boss = { x: L.map.boss.x1 * T - 90, y: gy - 128, w: 90, h: 128, x0: L.map.boss.x0 * T, x1: L.map.boss.x1 * T - 90, dir: -1, hp: 12, maxHp: 12, throwT: 2.2, hitT: 0, stun: 0, asked: 0, mood: 'angry', defeated: 0, walkT: 0, rage: 0 };
    }
    S.respawnX = L.map.start * T;
    resetPlayer(S.respawnX, surface(L.map.start) - 60);
    S.cam = Math.max(0, P.x - VW * 0.4);
}

// ======================================================================= Entrada
const keys = {};
const touch = { left: false, right: false, jump: false, chalk: false };
let jumpHeld = false;
window.addEventListener('keydown', e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) { keys[e.code] = true; return; }
    keys[e.code] = true;
    audio();
    if (S.mode === 'play') {
        if (['ArrowUp', 'KeyW', 'KeyZ'].includes(e.code)) pressJump();
        if (['Space', 'KeyX', 'KeyJ'].includes(e.code)) throwChalk();
        if (['KeyP', 'Escape'].includes(e.code)) pause(true);
    } else if (S.mode === 'pause' && ['KeyP', 'Escape'].includes(e.code)) pause(false);
    else if (S.mode === 'quiz') {
        const k = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyB: 1, KeyC: 2, KeyD: 3 }[e.code];
        const btns = document.querySelectorAll('#q-options button');
        if (k != null && btns[k] && !btns[k].disabled) btns[k].click();
        if (e.code === 'Enter' && !$('#q-next').hidden) $('#q-next').click();
    } else if (e.code === 'Enter' || e.code === 'Space') {
        const btn = document.querySelector('.screen:not([hidden]) .go');
        if (btn) btn.click();
    }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function bindHold(id, key, onDown) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', e => {
        e.preventDefault(); audio(); touch[key] = true; el.classList.add('on');
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
        if (onDown && S.mode === 'play') onDown();
    });
    const off = () => { touch[key] = false; el.classList.remove('on'); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, off));
}
bindHold('t-left', 'left'); bindHold('t-right', 'right');
bindHold('t-jump', 'jump', pressJump); bindHold('t-chalk', 'chalk', throwChalk);
document.addEventListener('contextmenu', e => { if (e.target.closest('#stage')) e.preventDefault(); });

function pressJump() { P.jumpBuf = 0.13; }
function throwChalk() {
    if (P.dead || P.throwCd > 0 || S.chalks.length >= 3) return;
    P.throwCd = 0.3; P.throwAnim = 0.18;
    S.chalks.push({ x: P.x + P.w / 2 + P.facing * 18, y: P.y + 22, vx: P.facing * 600 + P.vx * 0.3, life: 0.85 });
    sfx.chalk();
}

// ======================================================================= Física do professor
function rectHitsSolid(x, y, w, h) {
    const c0 = Math.floor(x / T), c1 = Math.floor((x + w - 0.01) / T);
    const r0 = Math.floor(y / T), r1 = Math.floor((y + h - 0.01) / T);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (isSolid(tileAt(c, r))) return { c, r };
    return null;
}

function moveBody(b, dt, opts = {}) {
    // eixo x
    b.x += b.vx * dt;
    let hit = rectHitsSolid(b.x, b.y, b.w, b.h);
    if (hit) {
        if (b.vx > 0) b.x = hit.c * T - b.w; else if (b.vx < 0) b.x = (hit.c + 1) * T;
        b.hitWall = true; b.vx = opts.bounceX ? -b.vx : 0;
    } else b.hitWall = false;
    // eixo y
    const prevBottom = b.y + b.h;
    b.y += b.vy * dt;
    b.onGround = false;
    if (b.vy >= 0) {
        const c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + b.w - 0.01) / T);
        const r = Math.floor((b.y + b.h) / T);
        for (let c = c0; c <= c1; c++) {
            const ch = tileAt(c, r);
            if (isSolid(ch) || (ch === '-' && prevBottom <= r * T + 0.5 && !b.dropping)) {
                b.y = r * T - b.h; b.vy = 0; b.onGround = true; break;
            }
        }
    } else {
        const c0 = Math.floor((b.x + 4) / T), c1 = Math.floor((b.x + b.w - 4.01) / T);
        const r = Math.floor(b.y / T);
        for (let c = c0; c <= c1; c++) {
            const ch = tileAt(c, r);
            if (isSolid(ch)) {
                b.y = (r + 1) * T; b.vy = 0;
                if (opts.onHead) opts.onHead(c, r, ch);
                break;
            }
        }
    }
}

function updatePlayer(dt) {
    if (P.dead) {
        P.deadT -= dt; P.vy += G * dt; P.y += P.vy * dt;
        if (P.deadT <= 0) respawn();
        return;
    }
    const left = keys.ArrowLeft || keys.KeyA || touch.left;
    const right = keys.ArrowRight || keys.KeyD || touch.right;
    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    jumpHeld = keys.ArrowUp || keys.KeyW || keys.KeyZ || touch.jump;
    if (dir) P.facing = dir;

    const speed = RUN * (P.aura > 0 ? 1.15 : 1);
    const accel = P.onGround ? 2600 : 1700;
    const target = dir * speed;
    if (P.vx < target) P.vx = Math.min(target, P.vx + accel * dt);
    else if (P.vx > target) P.vx = Math.max(target, P.vx - accel * dt);

    if (P.onGround) { P.coyote = 0.1; P.jumps = 0; } else P.coyote -= dt;
    if (P.jumpBuf > 0) {
        P.jumpBuf -= dt;
        if (P.coyote > 0) { P.vy = -JUMP; P.coyote = 0; P.jumps = 1; P.jumpBuf = 0; sfx.jump(); dust(P.x + P.w / 2, P.y + P.h, 6); }
        else if (P.jumps < 2) { P.vy = -JUMP2; P.jumps = 2; P.jumpBuf = 0; sfx.jump(); dust(P.x + P.w / 2, P.y + P.h, 4); }
    }
    const grav = P.vy < 0 && !jumpHeld ? G * 1.8 : G;
    P.vy = Math.min(P.vy + grav * dt, 950);

    P.prevBottom = P.y + P.h;
    moveBody(P, dt, { onHead: hitHead });
    P.x = Math.max(0, Math.min(P.x, S.level.map.width * T - P.w));
    if (dir && P.onGround) P.walkT += dt * 11; else if (P.onGround) P.walkT = 0;
    if (P.inv > 0) P.inv -= dt;
    if (P.aura > 0) { P.aura -= dt; if (Math.random() < .5) spark(P.x + Math.random() * P.w, P.y + Math.random() * P.h); }
    if (P.throwCd > 0) P.throwCd -= dt;
    if (P.throwAnim > 0) P.throwAnim -= dt;
    if (P.y > VH + 80) hurt(true);
}

function hitHead(c, r, ch) {
    if (ch === 'F') {
        S.grid[r][c] = 'X';
        S.bumps.push({ c, r, t: 0.25 });
        sfx.bump();
        openQuiz('block');
    } else if (ch === 'X') sfx.bump();
}

function hurt(fell) {
    if (P.dead) return;
    if (!fell && (P.inv > 0 || P.aura > 0)) return;
    S.lives--;
    sfx.hurt(); S.shake = 0.35;
    if (fell || S.lives <= 0) {
        P.dead = true; P.deadT = fell ? 0.6 : 1.1; P.vy = fell ? 0 : -600; P.vx = 0;
        return;
    }
    P.inv = 1.6; P.vy = -480; P.vx = -P.facing * 240;
}

function respawn() {
    if (S.lives <= 0) { gameOver(); return; }
    const L = S.level;
    let surfaceY = VH;
    const c = Math.floor(S.respawnX / T);
    for (let r = 0; r < S.grid.length; r++) if (isSolid(S.grid[r][c])) { surfaceY = r * T; break; }
    resetPlayer(S.respawnX, surfaceY - 60);
    P.inv = 1.8;
    S.papers = [];
    if (L.map.boss && S.boss) S.boss.throwT = 2;
}

// ======================================================================= Inimigos
function updateStudents(dt) {
    for (const s of S.students) {
        s.t += dt;
        if (s.mood === 'happy') { s.y -= 40 * dt; s.fade = (s.fade || 1) - dt * 0.8; continue; }
        if (Math.abs(s.x - P.x) > VW * 1.2) continue;   // longe da câmera: espera
        s.vy = Math.min(s.vy + G * dt, 900);
        // vira na beirada
        const frontX = s.vx < 0 ? s.x - 2 : s.x + s.w + 2;
        const below = tileAt(Math.floor(frontX / T), Math.floor((s.y + s.h + 4) / T));
        if (s.onGround && !isSolid(below) && below !== '-') s.vx = -s.vx;
        moveBody(s, dt, { bounceX: true });
        if (s.y > VH + 100) s.dead = true;
    }
    S.students = S.students.filter(s => !s.dead && (s.mood !== 'happy' || s.fade > 0));
}

function updateFlyers(dt) {
    for (const f of S.flyers) {
        f.t += dt;
        if (f.mood === 'happy') { f.x += 160 * dt * f.dir; f.y -= 120 * dt; f.fade = (f.fade || 1) - dt * 0.7; continue; }
        f.x += f.dir * 85 * dt;
        if (f.x < f.x0) { f.x = f.x0; f.dir = 1; }
        if (f.x > f.x1) { f.x = f.x1; f.dir = -1; }
        f.y = f.baseY + Math.sin(f.t * 2.2) * 26;
    }
    S.flyers = S.flyers.filter(f => f.mood !== 'happy' || f.fade > 0);
}

function convince(e, pts, label) {
    e.mood = 'happy';
    S.score += pts;
    floatText(e.x + e.w / 2, e.y - 6, label || '+' + pts, '#ffd23f');
    for (let i = 0; i < 10; i++) spark(e.x + Math.random() * e.w, e.y + Math.random() * e.h);
}

function overlap(a, b, pad = 0) {
    return a.x + pad < b.x + b.w && a.x + a.w - pad > b.x && a.y + pad < b.y + b.h && a.y + a.h - pad > b.y;
}

function interactions() {
    if (P.dead) return;
    const enemies = [...S.students, ...S.flyers].filter(e => e.mood !== 'happy');
    for (const e of enemies) {
        if (!overlap(P, e, 4)) continue;
        const stomp = P.vy > 0 && P.prevBottom <= e.y + 14;
        if (P.aura > 0) { convince(e, 150, 'Convencido!'); sfx.stomp(); }
        else if (stomp) { convince(e, 100); P.vy = -560; P.jumps = 1; sfx.stomp(); }
        else hurt(false);
    }
    for (const c of S.chalks) {
        for (const e of enemies) if (e.mood !== 'happy' && overlap({ x: c.x - 8, y: c.y - 4, w: 16, h: 8 }, e)) { convince(e, 100); c.life = 0; sfx.stomp(); }
    }
    for (const b of S.books_) {
        if (!b.got && overlap(P, { x: b.x, y: b.y, w: 28, h: 30 })) {
            b.got = true; S.score += 50; S.books++; S.phaseBooks++; sfx.book();
            floatText(b.x + 14, b.y, '+50', '#ffffff');
        }
    }
    for (const ck of S.checks) {
        if (!ck.on && P.x + P.w > ck.x) { ck.on = true; S.respawnX = ck.x - 8; floatText(ck.x, ck.y - 110, 'Checkpoint!', '#7dffb2'); sfx.book(); }
    }
    if (S.door && overlap(P, { x: S.door.x + 14, y: S.door.y, w: 36, h: S.door.h })) phaseDone();
    for (const p of S.papers) if (overlap(P, { x: p.x - 14, y: p.y - 14, w: 28, h: 28 }, 2)) { p.life = 0; hurt(false); }
    const B = S.boss;
    if (B && !B.defeated) {
        for (const c of S.chalks) if (c.life > 0 && overlap({ x: c.x - 8, y: c.y - 4, w: 16, h: 8 }, B)) { c.life = 0; hitBoss(B.stun > 0 ? 2 : 1); }
        if (overlap(P, B, 8)) {
            const stomp = P.vy > 0 && P.prevBottom <= B.y + 24;
            if (stomp) { hitBoss(2); P.vy = -700; P.jumps = 1; }
            else if (P.aura > 0) { hitBoss(1); P.vx = -P.facing * 300; P.vy = -400; }
            else if (B.stun <= 0) hurt(false);
        }
    }
}

// ======================================================================= Chefão
function updateBoss(dt) {
    const B = S.boss; if (!B) return;
    B.t = (B.t || 0) + dt;
    if (B.defeated) { B.defeated += dt; if (B.defeated > 2.2 && S.mode === 'play') victory(); return; }
    if (B.hitT > 0) B.hitT -= dt;
    if (B.stun > 0) { B.stun -= dt; return; }
    // anda devagar
    const speed = 55 + (B.maxHp - B.hp) * 6;
    B.x += B.dir * speed * dt; B.walkT += dt * 5;
    if (B.x < B.x0) { B.x = B.x0; B.dir = 1; } if (B.x > B.x1) { B.x = B.x1; B.dir = -1; }
    // arremessa papéis
    B.throwT -= dt;
    if (B.throwT <= 0) {
        const n = B.rage > 0 ? 3 : 1;
        for (let i = 0; i < n; i++) throwPaper(B, i * 0.18, i);
        if (B.rage > 0) B.rage--;
        B.throwT = Math.max(1.0, 2.1 - (B.maxHp - B.hp) * 0.08);
        B.throwAnim = 0.4;
    }
    if (B.throwAnim > 0) B.throwAnim -= dt;
}
function throwPaper(B, delay, i) {
    const sx = B.x + B.w * 0.3, sy = B.y + 30;
    const tx = P.x + P.w / 2 + (i - 1) * 70, ty = P.y + 20;
    const time = 1.05 + i * 0.12, g = 900;
    S.papers.push({ x: sx, y: sy, vx: (tx - sx) / time, vy: (ty - sy - 0.5 * g * time * time) / time, g, life: 4, rot: 0, delay });
}
function hitBoss(dmg) {
    const B = S.boss; if (!B || B.hitT > 0 || B.defeated) return;
    B.hp = Math.max(0, B.hp - dmg); B.hitT = 0.35; sfx.boss(); S.shake = 0.2;
    S.score += 80 * dmg;
    floatText(B.x + B.w / 2, B.y - 10, '−' + dmg, '#ff5a5f');
    if (B.hp <= 0) {
        B.defeated = 0.001; B.mood = 'happy'; S.papers = [];
        S.score += 2000; floatText(B.x + B.w / 2, B.y - 40, 'Convencido!', '#ffd23f');
        for (let i = 0; i < 40; i++) spark(B.x + Math.random() * B.w, B.y + Math.random() * B.h);
        sfx.win();
        return;
    }
    // perguntas do Diretor em 2/3 e 1/3 da vida
    const marks = [Math.ceil(B.maxHp * 2 / 3), Math.ceil(B.maxHp / 3)];
    if (B.asked < marks.length && B.hp <= marks[B.asked]) { B.asked++; setTimeout(() => { if (S.mode === 'play') openQuiz('boss'); }, 350); }
}

// ======================================================================= Projéteis e efeitos
function updateShots(dt) {
    for (const c of S.chalks) {
        c.x += c.vx * dt; c.life -= dt;
        if (isSolid(tileAt(Math.floor(c.x / T), Math.floor(c.y / T)))) { c.life = 0; dust(c.x, c.y, 5); }
        if (Math.random() < .6) S.parts.push({ x: c.x, y: c.y, vx: -c.vx * .05, vy: rnd(20), life: .3, max: .3, r: 3, c: '#ffffff' });
    }
    S.chalks = S.chalks.filter(c => c.life > 0);
    for (const p of S.papers) {
        if (p.delay > 0) { p.delay -= dt; continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 8; p.life -= dt;
        if (isSolid(tileAt(Math.floor(p.x / T), Math.floor(p.y / T)))) { p.life = 0; dust(p.x, p.y, 6); }
    }
    S.papers = S.papers.filter(p => p.life > 0);
    for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.life -= dt; }
    S.parts = S.parts.filter(p => p.life > 0);
    for (const f of S.floats) { f.y -= 50 * dt; f.life -= dt; }
    S.floats = S.floats.filter(f => f.life > 0);
    for (const b of S.bumps) b.t -= dt;
    S.bumps = S.bumps.filter(b => b.t > 0);
    for (const b of S.books_) b.t += dt;
}
const rnd = a => (Math.random() * 2 - 1) * a;
function dust(x, y, n) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: rnd(90), vy: -Math.random() * 90, g: 300, life: .4, max: .4, r: 4 + Math.random() * 3, c: '#f3efe6' }); }
function spark(x, y) { S.parts.push({ x, y, vx: rnd(60), vy: -40 - Math.random() * 80, life: .6, max: .6, r: 3 + Math.random() * 3, c: ['#ffd23f', '#7dffb2', '#ffffff', '#ff9ad5'][Math.floor(Math.random() * 4)], star: true }); }
function floatText(x, y, text, color) { S.floats.push({ x, y, text, color, life: 1.1 }); }

// ======================================================================= Loop
let last = performance.now(), acc = 0;
function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S.mode === 'play') {
        acc += dt;
        while (acc >= STEP) { step(STEP); acc -= STEP; }
    } else acc = 0;
    S.time += dt;
    render();
}
function step(dt) {
    S.phaseTime += dt;
    updatePlayer(dt);
    updateStudents(dt);
    updateFlyers(dt);
    updateBoss(dt);
    updateShots(dt);
    interactions();
    const maxCam = S.level.map.width * T - VW;
    const target = Math.max(0, Math.min(maxCam, P.x + P.w / 2 - VW * 0.42 + P.facing * 40));
    S.cam += (target - S.cam) * Math.min(1, dt * 6);
    if (S.shake > 0) S.shake -= dt;
}

// ======================================================================= Desenho: utilidades
function outline(w = 3) { ctx.strokeStyle = OUT; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function fillStroke(fill, w = 3) { ctx.fillStyle = fill; ctx.fill(); outline(w); ctx.stroke(); }
function circle(x, y, r, fill, w = 3) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fillStroke(fill, w); }

// ======================================================================= Personagens
function drawTeacher(x, y, facing, t, opts = {}) {
    // x,y = centro dos pés
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    const swing = Math.sin(t) * (opts.moving ? 0.55 : 0);
    const bob = opts.moving ? Math.abs(Math.sin(t)) * -2 : 0;
    ctx.translate(0, bob);
    // capa
    const flap = Math.sin(S.time * 9) * 4 + (opts.moving ? 6 : 0);
    ctx.beginPath(); ctx.moveTo(-8, -46); ctx.quadraticCurveTo(-26 - flap, -26, -24 - flap, -6); ctx.lineTo(-6, -14); ctx.closePath();
    fillStroke('#ff5a5f');
    // pernas
    for (const [s, col] of [[-1, '#24307a'], [1, '#2d3a8c']]) {
        ctx.save(); ctx.translate(s * 5, -22); ctx.rotate(swing * s);
        rr(-5, 0, 10, 20, 4); fillStroke(col);
        rr(-6, 16, 15, 7, 3); fillStroke('#33302f');
        ctx.restore();
    }
    // corpo
    rr(-13, -46, 26, 28, 8); fillStroke('#ffffff');
    ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(-4, -32); ctx.lineTo(0, -25); ctx.lineTo(4, -32); ctx.closePath(); fillStroke('#ff5a5f', 2);
    // braço de trás
    ctx.save(); ctx.translate(-10, -42); ctx.rotate(-swing * .8 + .2);
    rr(-4, 0, 8, 18, 4); fillStroke('#f2f2f2'); circle(0, 19, 4.5, '#f4c4a0', 2.5); ctx.restore();
    // braço da frente (joga giz)
    ctx.save(); ctx.translate(10, -42);
    ctx.rotate(opts.throwing ? -1.6 : swing * .8 - .2);
    rr(-4, 0, 8, 18, 4); fillStroke('#ffffff'); circle(0, 19, 4.5, '#f4c4a0', 2.5);
    if (opts.throwing) { rr(-2, 20, 4, 10, 2); fillStroke('#ffffff', 2); }
    ctx.restore();
    // cabeça
    circle(0, -58, 13, '#f4c4a0');
    ctx.beginPath(); ctx.moveTo(-13, -60); ctx.quadraticCurveTo(-12, -76, 1, -74); ctx.quadraticCurveTo(14, -74, 13, -61);
    ctx.quadraticCurveTo(6, -68, -2, -67); ctx.quadraticCurveTo(-8, -67, -13, -60); ctx.closePath(); fillStroke('#3a2a22', 2.5);
    // óculos
    outline(2);
    ctx.beginPath(); ctx.arc(1, -58, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(10, -58, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(2.5, -57.5, 1.6, 0, 7); ctx.arc(11.5, -57.5, 1.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3, -50); ctx.quadraticCurveTo(7, opts.hurt ? -52 : -47, 11, -50); outline(2); ctx.stroke();
    ctx.restore();
}

function drawStudent(s) {
    const x = s.x + s.w / 2, y = s.y + s.h;
    ctx.save();
    ctx.globalAlpha = s.mood === 'happy' ? Math.max(0, s.fade) : 1;
    ctx.translate(x, y); ctx.scale(s.vx > 0 ? 1 : -1, 1);
    const sw = s.mood === 'happy' ? 0 : Math.sin(s.t * 9) * 0.5;
    for (const k of [-1, 1]) { ctx.save(); ctx.translate(k * 4, -16); ctx.rotate(sw * k); rr(-4, 0, 8, 14, 3); fillStroke('#3a3f63'); rr(-5, 11, 12, 6, 3); fillStroke('#ffffff', 2.5); ctx.restore(); }
    rr(-15, -36, 10, 20, 4); fillStroke('#ff9f3d');        // mochila
    rr(-10, -38, 21, 24, 7); fillStroke(s.shirt);
    circle(1, -46, 12, '#e9b48f');
    ctx.beginPath(); ctx.arc(1, -49, 12, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(13, -46); ctx.lineTo(9, -52); ctx.lineTo(-11, -46); ctx.closePath(); fillStroke(s.hue, 2.5);
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(6, -45, 1.8, 0, 7); ctx.fill();
    outline(2);
    if (s.mood === 'happy') {
        ctx.beginPath(); ctx.arc(5, -40, 4, 0.1, Math.PI - 0.1); ctx.stroke();
        // lâmpada da ideia
        ctx.save(); ctx.translate(2, -70); circle(0, 0, 8, '#ffe066', 2.5); rr(-4, 7, 8, 5, 2); fillStroke('#c9c9d6', 2); ctx.restore();
    } else {
        ctx.beginPath(); ctx.moveTo(2, -51); ctx.lineTo(9, -49); ctx.stroke();   // sobrancelha brava
        ctx.beginPath(); ctx.moveTo(3, -39); ctx.lineTo(9, -40); ctx.stroke();
    }
    ctx.restore();
}

function drawFlyer(f) {
    ctx.save();
    ctx.globalAlpha = f.mood === 'happy' ? Math.max(0, f.fade) : 1;
    ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
    ctx.scale(f.dir > 0 ? 1 : -1, 1);
    ctx.rotate(Math.sin(f.t * 2.2) * 0.06);
    // aviãozinho de papel
    ctx.beginPath(); ctx.moveTo(34, 8); ctx.lineTo(-34, -4); ctx.lineTo(-20, 12); ctx.closePath(); fillStroke('#ffffff');
    ctx.beginPath(); ctx.moveTo(34, 8); ctx.lineTo(-20, 12); ctx.lineTo(-26, 22); ctx.closePath(); fillStroke('#dfe6f5');
    // coordenadora
    rr(-12, -22, 22, 22, 7); fillStroke('#8b5cf6');
    rr(8, -20, 12, 16, 2); fillStroke('#f3d99b', 2.5);        // prancheta
    circle(0, -32, 11, '#f0c7a6');
    circle(-7, -42, 7, '#a7a3b3', 2.5);                         // coque
    ctx.beginPath(); ctx.arc(0, -35, 11, Math.PI * 1.1, Math.PI * 1.95); ctx.lineTo(11, -32); ctx.lineTo(-11, -33); ctx.closePath(); fillStroke('#a7a3b3', 2.5);
    outline(2); ctx.strokeRect(1, -35, 6, 5); ctx.strokeRect(8, -35, 5, 5);
    if (f.mood === 'happy') { ctx.beginPath(); ctx.arc(5, -27, 3.5, 0.1, Math.PI - 0.1); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(2, -25); ctx.lineTo(9, -25); ctx.stroke(); }
    ctx.restore();
}

function drawBoss(B) {
    ctx.save();
    const x = B.x + B.w / 2, y = B.y + B.h;
    ctx.translate(x, y);
    ctx.scale(B.dir > 0 ? 1 : -1, 1);
    if (B.hitT > 0 && Math.floor(B.hitT * 20) % 2) ctx.globalAlpha = 0.5;
    const sw = B.defeated || B.stun > 0 ? 0 : Math.sin(B.walkT) * 0.35;
    for (const k of [-1, 1]) { ctx.save(); ctx.translate(k * 14, -40); ctx.rotate(sw * k); rr(-10, 0, 20, 36, 6); fillStroke('#3b3d4a'); rr(-12, 30, 26, 10, 4); fillStroke('#1f1d1c'); ctx.restore(); }
    // corpo com barriga
    ctx.beginPath(); ctx.moveTo(-34, -40); ctx.quadraticCurveTo(-46, -86, -28, -104); ctx.lineTo(28, -104); ctx.quadraticCurveTo(52, -80, 34, -40); ctx.closePath(); fillStroke('#4a4d5c');
    ctx.beginPath(); ctx.moveTo(-10, -104); ctx.lineTo(0, -60); ctx.lineTo(10, -104); ctx.closePath(); fillStroke('#ffffff', 2.5);
    ctx.beginPath(); ctx.moveTo(0, -100); ctx.lineTo(-5, -80); ctx.lineTo(0, -66); ctx.lineTo(5, -80); ctx.closePath(); fillStroke('#c62828', 2.5);
    // braço com papéis
    const raise = B.throwAnim > 0 ? -1.9 : -0.2 + sw * .4;
    ctx.save(); ctx.translate(26, -96); ctx.rotate(raise); rr(-7, 0, 14, 36, 6); fillStroke('#4a4d5c'); circle(0, 38, 8, '#f0c09a');
    if (!B.defeated) { ctx.save(); ctx.translate(0, 44); ctx.rotate(.2); rr(-12, -6, 24, 16, 2); fillStroke('#ffffff', 2.5); ctx.restore(); }
    ctx.restore();
    ctx.save(); ctx.translate(-28, -96); ctx.rotate(.25); rr(-7, 0, 14, 36, 6); fillStroke('#4a4d5c'); circle(0, 38, 8, '#f0c09a'); ctx.restore();
    // cabeça
    circle(4, -122, 24, '#f0c09a');
    ctx.beginPath(); ctx.arc(-18, -122, 7, Math.PI * .5, Math.PI * 1.5); fillStroke('#9a9aa6', 2.5);
    outline(2.5); ctx.fillStyle = '#ffffff';
    if (B.defeated) {
        ctx.beginPath(); ctx.arc(10, -126, 4, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(22, -126, 4, Math.PI, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(16, -108, 7, 0.1, Math.PI - 0.1); ctx.stroke();
    } else if (B.stun > 0) {
        for (const ex of [10, 22]) { ctx.beginPath(); ctx.moveTo(ex - 4, -130); ctx.lineTo(ex + 4, -122); ctx.moveTo(ex + 4, -130); ctx.lineTo(ex - 4, -122); ctx.stroke(); }
        // estrelinhas girando
        for (let i = 0; i < 3; i++) { const a = S.time * 4 + i * 2.1; drawStar(4 + Math.cos(a) * 26, -152 + Math.sin(a) * 6, 6, '#ffd23f'); }
    } else {
        ctx.beginPath(); ctx.arc(11, -125, 4.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(23, -125, 4.5, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(12, -124, 2, 0, 7); ctx.arc(24, -124, 2, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(4, -136); ctx.lineTo(15, -131); ctx.moveTo(30, -136); ctx.lineTo(20, -131); ctx.stroke();
    }
    // bigode
    ctx.beginPath(); ctx.moveTo(4, -112); ctx.quadraticCurveTo(16, -122, 28, -112); ctx.quadraticCurveTo(16, -114, 4, -112); fillStroke('#6b6b76', 2.5);
    ctx.restore();
    // barra de vida
    if (!B.defeated) {
        const bx = B.x + B.w / 2 - 60, by = B.y - 70;
        rr(bx, by, 120, 14, 7); fillStroke('#2a2540', 2.5);
        rr(bx + 2, by + 2, 116 * B.hp / B.maxHp, 10, 5); ctx.fillStyle = B.stun > 0 ? '#ffd23f' : '#ff5a5f'; ctx.fill();
    }
}

function drawStar(x, y, r, fill) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    ctx.closePath(); fillStroke(fill, 2);
}

// ======================================================================= Cenários
const THEMES = {
    corredor: { wall: '#f6e7c4', wall2: '#efd9ad', floor: '#b98a5e', floorTop: '#d9a874', body: '#9a6d48' },
    patio: { wall: '#9fd8ff', wall2: '#c6ebff', floor: '#7cc76a', floorTop: '#9be082', body: '#8a6a4a' },
    biblioteca: { wall: '#e8d5bb', wall2: '#dcc4a3', floor: '#8a5a3c', floorTop: '#b07a52', body: '#6e452d' },
    diretor: { wall: '#d6e1f2', wall2: '#c3d1ea', floor: '#7f5a8c', floorTop: '#a27bb0', body: '#5e406a' }
};
const BOOK_COLORS = ['#ff6b6b', '#4aa8ff', '#3fcf8e', '#ffd23f', '#b77bff', '#ff9f3d'];

function drawBackground(theme, cam) {
    const th = THEMES[theme];
    ctx.fillStyle = th.wall; ctx.fillRect(0, 0, VW, VH);
    if (theme === 'patio') {
        for (let i = 0; i < 6; i++) {
            const cx = ((i * 260 - cam * 0.15) % 1560 + 1560) % 1560 - 200, cy = 60 + (i % 3) * 40;
            ctx.beginPath(); ctx.ellipse(cx, cy, 60, 22, 0, 0, 7); ctx.ellipse(cx + 40, cy - 12, 40, 20, 0, 0, 7); fillStroke('#ffffff', 3);
        }
        // prédio da escola ao fundo
        const off = -((cam * 0.35) % 640);
        for (let k = -1; k < 3; k++) {
            const bx = off + k * 640;
            rr(bx + 40, 150, 520, 300, 6); fillStroke('#f4c27a');
            rr(bx + 250, 110, 100, 60, 4); fillStroke('#ff8a6b');
            for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { rr(bx + 70 + i * 82, 180 + j * 80, 50, 50, 6); fillStroke('#bfe6ff', 2.5); }
        }
        // árvores perto
        const off2 = -((cam * 0.6) % 420);
        for (let k = -1; k < 4; k++) {
            const tx = off2 + k * 420 + 120;
            rr(tx - 8, 330, 16, 120, 4); fillStroke('#9a6a45');
            circle(tx, 320, 46, '#4cc36a'); circle(tx - 34, 346, 30, '#4cc36a'); circle(tx + 34, 346, 30, '#4cc36a');
        }
        return;
    }
    // faixas da parede
    ctx.fillStyle = th.wall2; ctx.fillRect(0, 330, VW, VH - 330);
    ctx.strokeStyle = 'rgba(37,32,61,.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 330); ctx.lineTo(VW, 330); ctx.stroke();
    if (theme === 'corredor') {
        const off = -((cam * 0.4) % 720);
        for (let k = -1; k < 3; k++) {
            const bx = off + k * 720;
            // quadro verde com fórmulas
            rr(bx + 60, 70, 260, 150, 8); fillStroke('#2f6b4f');
            rr(bx + 52, 216, 276, 12, 4); fillStroke('#b98a5e');
            ctx.fillStyle = '#eafff2'; ctx.font = '600 22px Fredoka, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('f(x) = 2x + 1', bx + 84, 118); ctx.fillText('f(3) = 7', bx + 84, 156); ctx.fillText('y = x²', bx + 210, 190);
            // armários
            for (let i = 0; i < 4; i++) {
                rr(bx + 380 + i * 66, 120, 60, 210, 4); fillStroke(['#4aa8ff', '#ff7a8a', '#3fcf8e', '#ffd23f'][i]);
                ctx.fillStyle = 'rgba(37,32,61,.35)'; for (let v = 0; v < 4; v++) ctx.fillRect(bx + 395 + i * 66, 140 + v * 9, 30, 3);
                circle(bx + 428 + i * 66, 230, 4, '#ffffff', 2);
            }
        }
    } else if (theme === 'biblioteca') {
        const off = -((cam * 0.4) % 600);
        for (let k = -1; k < 3; k++) {
            const bx = off + k * 600;
            rr(bx + 40, 60, 260, 270, 6); fillStroke('#9a6d48');
            for (let sh = 0; sh < 4; sh++) {
                const sy = 76 + sh * 62;
                rr(bx + 52, sy + 50, 236, 8, 2); fillStroke('#7a5236', 2.5);
                let px = bx + 58;
                for (let b = 0; b < 11; b++) {
                    const bw = 14 + ((b * 7 + sh * 3 + k) % 4) * 3, bh = 36 + ((b * 5 + sh) % 3) * 6;
                    if (px + bw > bx + 284) break;
                    rr(px, sy + 50 - bh, bw, bh, 2); fillStroke(BOOK_COLORS[(b + sh) % 6], 2); px += bw + 2;
                }
            }
            // janela redonda
            circle(bx + 450, 150, 62, '#bfe6ff', 4);
            ctx.beginPath(); ctx.moveTo(bx + 388, 150); ctx.lineTo(bx + 512, 150); ctx.moveTo(bx + 450, 88); ctx.lineTo(bx + 450, 212); outline(4); ctx.stroke();
        }
    } else if (theme === 'diretor') {
        // diplomas e janela
        rr(120, 70, 120, 90, 4); fillStroke('#fff6d6'); rr(136, 86, 88, 58, 2); fillStroke('#ffffff', 2);
        ctx.fillStyle = OUT; ctx.font = '600 16px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('DIPLOMA', 180, 120);
        rr(300, 60, 220, 170, 8); fillStroke('#9fd8ff');
        ctx.beginPath(); ctx.moveTo(410, 60); ctx.lineTo(410, 230); ctx.moveTo(300, 145); ctx.lineTo(520, 145); outline(4); ctx.stroke();
        rr(600, 80, 200, 120, 6); fillStroke('#2f6b4f');
        ctx.fillStyle = '#eafff2'; ctx.font = '600 20px Fredoka, sans-serif'; ctx.fillText('META: 100%', 700, 130); ctx.fillText('aprovação', 700, 160);
    }
}

function drawTiles(theme) {
    const th = THEMES[theme];
    const c0 = Math.max(0, Math.floor(S.cam / T) - 1), c1 = Math.min(S.level.map.width - 1, Math.floor((S.cam + VW) / T) + 1);
    for (let r = 0; r < S.grid.length; r++) for (let c = c0; c <= c1; c++) {
        const ch = S.grid[r][c];
        const x = c * T - S.cam, y = r * T;
        if (ch === '#') {
            const top = tileAt(c, r - 1) !== '#';
            ctx.fillStyle = top ? th.floor : th.body; ctx.fillRect(x, y, T + 0.5, T + 0.5);
            if (top) { ctx.fillStyle = th.floorTop; ctx.fillRect(x, y, T + 0.5, 12); }
            else { ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(x + ((r % 2) ? 0 : T / 2) - 1, y, 2, T); ctx.fillRect(x, y, T, 2); }
            outline(3); ctx.beginPath();
            if (top) { ctx.moveTo(x, y); ctx.lineTo(x + T, y); }
            if (tileAt(c - 1, r) !== '#' && c > 0) { ctx.moveTo(x, y); ctx.lineTo(x, y + T); }
            if (tileAt(c + 1, r) !== '#' && c < S.level.map.width - 1) { ctx.moveTo(x + T, y); ctx.lineTo(x + T, y + T); }
            ctx.stroke();
        } else if (ch === '-') {
            // carteira
            rr(x + 1, y + 2, T - 2, 14, 4); fillStroke('#d9a874', 3);
            ctx.fillStyle = '#c08a5a'; ctx.fillRect(x + 4, y + 12, T - 8, 3);
            if (tileAt(c - 1, r) !== '-') { rr(x + 6, y + 15, 6, 16, 2); fillStroke('#8b8f9c', 2.5); }
            if (tileAt(c + 1, r) !== '-') { rr(x + T - 12, y + 15, 6, 16, 2); fillStroke('#8b8f9c', 2.5); }
        } else if (ch === 'F' || ch === 'X') {
            const bump = S.bumps.find(b => b.c === c && b.r === r);
            const dy = bump ? -Math.sin((1 - bump.t / 0.25) * Math.PI) * 10 : 0;
            const used = ch === 'X';
            rr(x + 2, y + 2 + dy, T - 4, T - 4, 9); fillStroke(used ? '#b8b3c8' : '#ffd23f', 3);
            if (!used) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + 8, y + 8 + dy, 12, 4); }
            ctx.fillStyle = used ? '#6e6a80' : OUT; ctx.font = `700 ${used ? 24 : 18}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(used ? '✓' : 'f(x)', x + T / 2, y + T / 2 + 1 + dy + (used ? 0 : Math.sin(S.time * 4 + c) * 1.5));
            ctx.textBaseline = 'alphabetic';
        }
    }
}

function drawBook(b) {
    if (b.got) return;
    const x = b.x - S.cam, y = b.y + Math.sin(b.t * 3) * 4;
    ctx.save(); ctx.translate(x + 14, y + 15); ctx.rotate(Math.sin(b.t * 2) * 0.12);
    rr(-12, -14, 24, 28, 4); fillStroke(BOOK_COLORS[Math.floor(b.x / T) % 6]);
    rr(-12, 8, 24, 6, 2); fillStroke('#ffffff', 2);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-6, -8, 10, 3);
    ctx.restore();
}

function drawWorld() {
    const th = S.level.theme;
    ctx.save();
    if (S.shake > 0) ctx.translate(rnd(4), rnd(4));
    drawBackground(th, S.cam);
    drawTiles(th);
    // checkpoints
    for (const ck of S.checks) {
        const x = ck.x - S.cam;
        rr(x - 3, ck.y - 100, 6, 100, 3); fillStroke('#d0d4de', 2.5);
        const wave = Math.sin(S.time * 6) * 4;
        ctx.beginPath(); ctx.moveTo(x + 3, ck.y - 98); ctx.quadraticCurveTo(x + 24, ck.y - 92 + wave, x + 44, ck.y - 86); ctx.lineTo(x + 3, ck.y - 70); ctx.closePath();
        fillStroke(ck.on ? '#3fcf8e' : '#ff7a8a', 2.5);
    }
    // porta
    if (S.door) {
        const d = S.door, x = d.x - S.cam;
        rr(x - 6, d.y - 6, d.w + 12, d.h + 6, 6); fillStroke('#7a5236');
        rr(x, d.y, d.w, d.h, 4); fillStroke('#c98a52');
        rr(x + 14, d.y + 12, 36, 30, 4); fillStroke('#bfe6ff', 2.5);
        circle(x + d.w - 12, d.y + 56, 4, '#ffd23f', 2);
        rr(x - 4, d.y - 40, d.w + 8, 26, 6); fillStroke('#ffffff', 2.5);
        ctx.fillStyle = OUT; ctx.font = '700 15px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PRÓXIMA SALA', x + d.w / 2, d.y - 22);
    }
    for (const b of S.books_) drawBook(b);
    ctx.save(); ctx.translate(-S.cam, 0);
    for (const s of S.students) drawStudent(s);
    for (const f of S.flyers) drawFlyer(f);
    if (S.boss) drawBoss(S.boss);
    // giz
    for (const c of S.chalks) { rr(c.x - 8, c.y - 3, 16, 6, 3); fillStroke('#ffffff', 2); }
    // papéis do Diretor
    for (const p of S.papers) {
        if (p.delay > 0) continue;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        circle(0, 0, 13, '#ffffff', 2.5);
        outline(1.6); ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(2, -8); ctx.moveTo(-6, 5); ctx.lineTo(7, 1); ctx.moveTo(-2, -1); ctx.lineTo(6, 8); ctx.stroke();
        ctx.restore();
    }
    // professor
    if (!(P.inv > 0 && !P.dead && Math.floor(P.inv * 12) % 2)) {
        if (P.aura > 0) {
            ctx.beginPath(); ctx.ellipse(P.x + P.w / 2, P.y + P.h / 2, 36, 46, 0, 0, 7);
            ctx.fillStyle = `hsla(${(S.time * 200) % 360},90%,65%,.28)`; ctx.fill();
        }
        drawTeacher(P.x + P.w / 2, P.y + P.h, P.facing, P.walkT, { moving: Math.abs(P.vx) > 20 && P.onGround, throwing: P.throwAnim > 0, hurt: P.dead || P.inv > 1.3 });
    }
    // partículas e textos
    for (const p of S.parts) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        if (p.star) drawStar(p.x, p.y, p.r * 1.4, p.c);
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fillStyle = p.c; ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const f of S.floats) {
        ctx.globalAlpha = Math.min(1, f.life * 2);
        ctx.font = '700 22px Fredoka, sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.restore();
}

function drawHud() {
    // vidas
    for (let i = 0; i < MAX_LIVES; i++) drawHeart(26 + i * 34, 26, i < S.lives);
    // livros e pontos
    ctx.textAlign = 'left'; ctx.font = '700 22px Fredoka, sans-serif';
    const pill = (x, w, text, color) => { rr(x, 10, w, 34, 17); fillStroke('rgba(255,255,255,.92)', 2.5); ctx.fillStyle = color; ctx.fillText(text, x + 14, 35); };
    pill(122, 92, '     ' + S.books, OUT);
    ctx.save(); ctx.translate(146, 27); rr(-8, -10, 16, 20, 3); fillStroke('#4aa8ff', 2); rr(-8, 5, 16, 5, 2); fillStroke('#ffffff', 1.5); ctx.restore();
    ctx.font = '700 22px Fredoka, sans-serif'; ctx.textAlign = 'left';
    pill(224, 160, '     ' + S.score, OUT);
    drawStar(248, 27, 11, '#ffd23f');
    ctx.font = '700 22px Fredoka, sans-serif'; ctx.textAlign = 'left';
    // fase
    ctx.textAlign = 'center'; ctx.font = '700 18px Fredoka, sans-serif';
    const label = S.level.name;
    const w = ctx.measureText(label).width + 28;
    rr(VW / 2 + 70 - w / 2, 10, w, 34, 17); fillStroke('rgba(37,32,61,.85)', 2.5);
    ctx.fillStyle = '#ffffff'; ctx.fillText(label, VW / 2 + 70, 33);
    // aura
    if (P.aura > 0) {
        rr(VW / 2 - 90, 54, 180, 14, 7); fillStroke('rgba(255,255,255,.9)', 2.5);
        rr(VW / 2 - 88, 56, 176 * P.aura / 8, 10, 5); ctx.fillStyle = '#ffd23f'; ctx.fill();
        ctx.textAlign = 'center'; ctx.font = '700 16px Fredoka, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = OUT;
        ctx.strokeText('AURA DO SABER', VW / 2, 90); ctx.fillStyle = '#ffd23f'; ctx.fillText('AURA DO SABER', VW / 2, 90);
    }
}
function drawHeart(x, y, full) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-18, -2, -10, -16, 0, -7); ctx.bezierCurveTo(10, -16, 18, -2, 0, 10); ctx.closePath();
    fillStroke(full ? '#ff5a5f' : 'rgba(255,255,255,.7)', 2.5);
    ctx.restore();
}

function render() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (!S.level) { drawTitleBg(); return; }
    drawWorld();
    if (S.mode !== 'title') drawHud();
}
function drawTitleBg() {
    drawBackground('corredor', S.time * 40);
    ctx.fillStyle = THEMES.corredor.floorTop; ctx.fillRect(0, VH - 96, VW, 12);
    ctx.fillStyle = THEMES.corredor.floor; ctx.fillRect(0, VH - 84, VW, 84);
    outline(3); ctx.beginPath(); ctx.moveTo(0, VH - 96); ctx.lineTo(VW, VH - 96); ctx.stroke();
    drawTeacher(VW * 0.2, VH - 96, 1, S.time * 11, { moving: true });
}

// ======================================================================= Telas e perguntas
const screens = ['title', 'intro', 'done', 'over', 'victory', 'pause', 'quiz'];
function show(id) { screens.forEach(s => { const el = $('#s-' + s); if (el) el.hidden = s !== id; }); document.body.classList.toggle('playing', !id); }

function startGame() {
    audio();
    S.score = 0; S.lives = MAX_LIVES; S.books = 0; S.right = 0; S.wrong = 0;
    showIntro(0);
}
function showIntro(i) {
    loadPhase(i);
    const L = window.LEVELS[i];
    $('#intro-title').textContent = L.name;
    $('#intro-topic').textContent = 'Conteúdo: ' + L.topic;
    $('#intro-tip').innerHTML = L.tip;
    S.mode = 'intro'; show('intro');
}
function play() { S.mode = 'play'; show(null); last = performance.now(); }
function pause(on) {
    if (on) { S.mode = 'pause'; show('pause'); } else play();
}
function phaseDone() {
    if (S.mode !== 'play') return;
    S.mode = 'done'; sfx.win();
    if (S.lives < MAX_LIVES) S.lives++;
    $('#done-title').textContent = S.level.name.split('·')[1].trim() + ': concluída!';
    $('#done-stats').innerHTML = stats([['Acertos', S.phaseRight], ['Erros', S.phaseWrong], ['Livros', S.phaseBooks], ['Tempo', fmtTime(S.phaseTime)]]);
    $('#done-next').textContent = S.phase + 1 >= window.LEVELS.length - 1 ? 'Enfrentar o Diretor' : 'Próxima fase';
    show('done');
}
function gameOver() {
    S.mode = 'over'; show('over');
    $('#over-stats').innerHTML = stats([['Pontos', S.score], ['Acertos', S.right], ['Livros', S.books]]);
}
function retryPhase() {
    S.score = S.phaseStartScore; S.lives = MAX_LIVES;
    showIntro(S.phase);
}
function victory() {
    S.mode = 'victory';
    const total = S.right + S.wrong;
    if (S.score > best) { best = S.score; try { localStorage.setItem('udf-best', best); } catch (e) { /* ok */ } }
    $('#victory-stats').innerHTML = stats([['Pontos', S.score], ['Acertos', S.right + ' de ' + total], ['Livros', S.books], ['Recorde', best]]);
    show('victory');
}
const fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const stats = list => list.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');

// --------------------------------------------------------------- Pergunta
let currentQ = null;
function openQuiz(from) {
    S.mode = 'quiz'; S.quizFrom = from;
    const phaseKey = S.level.map.boss ? 4 : S.phase + 1;
    currentQ = window.Questions.next(phaseKey);
    $('#q-kicker').textContent = from === 'boss' ? 'Pergunta do Diretor' : 'Bloco f(x) · ' + currentQ.topic;
    $('#q-prompt').innerHTML = currentQ.prompt;
    const gc = $('#q-graph');
    gc.hidden = !currentQ.graph;
    if (currentQ.graph) drawGraph(gc, currentQ.graph);
    const box = $('#q-options');
    box.innerHTML = '';
    currentQ.options.forEach((opt, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `<span class="key">${'ABCD'[i]}</span><span class="opt">${opt}</span>`;
        b.addEventListener('click', () => answer(i));
        box.appendChild(b);
    });
    $('#q-feedback').hidden = true; $('#q-next').hidden = true;
    show('quiz');
    setTimeout(() => { const f = box.querySelector('button'); if (f) f.focus({ preventScroll: true }); }, 50);
}
function answer(i) {
    const ok = i === currentQ.correct;
    const btns = [...document.querySelectorAll('#q-options button')];
    btns.forEach((b, k) => { b.disabled = true; if (k === currentQ.correct) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    const fb = $('#q-feedback');
    fb.hidden = false; fb.className = ok ? 'ok' : 'bad';
    if (ok) {
        S.right++; S.phaseRight++; sfx.right();
        const bonus = S.quizFrom === 'boss' ? 400 : 300;
        S.score += bonus;
        fb.innerHTML = `<b>Isso!</b> +${bonus} pontos${S.quizFrom === 'boss' ? ' e o Diretor ficou sem reação!' : ' e Aura do Saber por 8 s.'}<br>${currentQ.explain}`;
    } else {
        S.wrong++; S.phaseWrong++; sfx.wrong();
        fb.innerHTML = `<b>Quase.</b> Veja a resolução:<br>${currentQ.explain}`;
    }
    currentQ.ok = ok;
    const nx = $('#q-next'); nx.hidden = false; nx.focus({ preventScroll: true });
}
$('#q-next').addEventListener('click', () => {
    if (!currentQ) return;
    if (S.quizFrom === 'boss' && S.boss) {
        if (currentQ.ok) { S.boss.stun = 4.5; hitBoss(1); } else { S.boss.rage = 2; S.boss.throwT = 0.6; }
    } else if (currentQ.ok) {
        P.aura = 8;
        if (S.lives < MAX_LIVES) { S.lives++; floatText(P.x + P.w / 2, P.y - 20, '+1 vida', '#ff9ad5'); }
    }
    currentQ = null;
    play();
});

// Desenha o gráfico da pergunta (eixos de −5 a 5)
function drawGraph(cv, g) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 320, H = 240;
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const u = 22, ox = W / 2, oy = H / 2;
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#e4dccb'; c.lineWidth = 1;
    for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(ox + i * u, 0); c.lineTo(ox + i * u, H); c.stroke(); }
    for (let j = -5; j <= 5; j++) { c.beginPath(); c.moveTo(0, oy + j * u); c.lineTo(W, oy + j * u); c.stroke(); }
    c.strokeStyle = OUT; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, oy); c.lineTo(W, oy); c.moveTo(ox, 0); c.lineTo(ox, H); c.stroke();
    c.fillStyle = OUT; c.font = '600 11px Fredoka, sans-serif'; c.textAlign = 'center';
    for (let i = -6; i <= 6; i++) if (i) { c.fillText(i < 0 ? '−' + -i : i, ox + i * u, oy + 15); c.beginPath(); c.moveTo(ox + i * u, oy - 3); c.lineTo(ox + i * u, oy + 3); c.stroke(); }
    c.textAlign = 'right';
    for (let j = -4; j <= 4; j++) if (j) { c.fillText(j < 0 ? '−' + -j : j, ox - 6, oy - j * u + 4); c.beginPath(); c.moveTo(ox - 3, oy - j * u); c.lineTo(ox + 3, oy - j * u); c.stroke(); }
    c.font = '700 13px Fredoka, sans-serif'; c.fillText('y', ox - 6, 14); c.textAlign = 'left'; c.fillText('x', W - 12, oy - 6);
    const f = g.type === 'line' ? x => g.a * x + g.b : x => g.a * (x - g.h) * (x - g.h) + g.k;
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    c.strokeStyle = '#3d6ff0'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.beginPath();
    for (let px = 0; px <= W; px += 2) { const x = (px - ox) / u, y = f(x); const py = oy - y * u; if (px === 0) c.moveTo(px, py); else c.lineTo(px, py); }
    c.stroke(); c.restore();
    if (g.mark != null) {
        const x = g.mark, py = oy - f(x) * u;
        c.setLineDash([4, 4]); c.strokeStyle = '#ff5a5f'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(ox + x * u, oy); c.lineTo(ox + x * u, py); c.stroke(); c.setLineDash([]);
    }
}

// --------------------------------------------------------------- Botões das telas
$('#b-start').addEventListener('click', startGame);
$('#b-play').addEventListener('click', play);
$('#done-next').addEventListener('click', () => showIntro(S.phase + 1));
$('#b-retry').addEventListener('click', retryPhase);
$('#b-again').addEventListener('click', startGame);
$('#b-resume').addEventListener('click', () => pause(false));
$('#b-pause').addEventListener('click', () => { if (S.mode === 'play') pause(true); else if (S.mode === 'pause') pause(false); });
const muteBtn = $('#b-mute');
function syncMute() { muteBtn.classList.toggle('off', muted); muteBtn.setAttribute('aria-label', muted ? 'Ligar som' : 'Desligar som'); }
muteBtn.addEventListener('click', () => { muted = !muted; try { localStorage.setItem('udf-mute', muted ? '1' : '0'); } catch (e) { /* ok */ } syncMute(); });
syncMute();
document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') pause(true); });
if (best) $('#title-best').textContent = 'Seu recorde: ' + best + ' pontos';

// Controles de toque aparecem em telas de toque
if (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) document.body.classList.add('touch');

resize();
show('title');
requestAnimationFrame(frame);

// Ganchos para testes automáticos
window.__UDF = { S, P, loadPhase, showIntro, play };
})();
