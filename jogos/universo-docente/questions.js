/**
 * Universo das Funções - banco de perguntas
 * Cada gerador devolve: { topic, prompt, graph, options, correct, explain }
 *   graph: null ou { type: 'line', a, b } / { type: 'parab', a, h, k }
 * Para mudar o conteúdo, basta editar os geradores e as listas POOLS no fim do arquivo.
 */
(function () {
    const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const shuffle = arr => {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    };

    // Número com sinal de menos tipográfico
    const n = v => (v < 0 ? '−' + Math.abs(v) : String(v));
    // Número entre parênteses quando negativo: 2·(−3)
    const np = v => (v < 0 ? '(' + n(v) + ')' : String(v));
    // Termo somado: "+ 3" ou "− 3"
    const plus = v => (v < 0 ? '− ' + Math.abs(v) : '+ ' + v);

    // a·x + b escrito do jeito que o professor escreve no quadro
    function linear(a, b) {
        let s = a === 1 ? 'x' : a === -1 ? '−x' : n(a) + 'x';
        if (b !== 0) s += ' ' + plus(b);
        return s;
    }
    // x² + b·x + c (com a = 1 ou −1)
    function quad(a, b, c) {
        let s = a === 1 ? 'x²' : a === -1 ? '−x²' : n(a) + 'x²';
        if (b !== 0) s += ' ' + (b < 0 ? '− ' : '+ ') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'x';
        if (c !== 0) s += ' ' + plus(c);
        return s;
    }
    const fx = expr => `<span class="fx">f(x) = ${expr}</span>`;

    // Monta 4 alternativas numéricas sem repetição
    function numOptions(ans, wrongs, fmt = n) {
        const set = [ans];
        for (const w of wrongs) {
            if (set.length >= 4) break;
            if (Number.isFinite(w) && Number.isInteger(w) && !set.includes(w)) set.push(w);
        }
        let d = 1;
        while (set.length < 4) {
            for (const w of [ans + d, ans - d]) if (set.length < 4 && !set.includes(w)) set.push(w);
            d++;
        }
        const opts = shuffle(set.slice());
        return { options: opts.map(fmt), correct: opts.indexOf(ans) };
    }
    // Alternativas em texto (a primeira é a certa)
    function textOptions(right, wrongs) {
        const set = [right];
        for (const w of wrongs) if (set.length < 4 && !set.includes(w)) set.push(w);
        const opts = shuffle(set.slice());
        return { options: opts, correct: opts.indexOf(right) };
    }

    // ------------------------------------------------------------------ Fase 1: calcular f(x)
    function calcAfim() {
        const a = pick([-3, -2, 2, 3, 4, 5]);
        const b = pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
        const k = pick([-3, -2, -1, 2, 3, 4, 5]);
        const ans = a * k + b;
        const o = numOptions(ans, [a * k - b, a + k + b, -ans, ans + a, a * (k + b)]);
        return {
            topic: 'Calcular f(x)',
            prompt: `${fx(linear(a, b))}<br>Quanto vale <b>f(${n(k)})</b>?`,
            graph: null, ...o,
            explain: `Troque x por ${np(k)}: f(${n(k)}) = ${n(a)}·${np(k)} ${plus(b)} = ${n(a * k)} ${plus(b)} = <b>${n(ans)}</b>.`
        };
    }
    function calcQuad() {
        const kind = ri(0, 2);
        let b = 0, c = 0;
        if (kind === 0) c = pick([-9, -5, -4, -1, 1, 2, 3, 5]);
        else if (kind === 1) b = pick([-4, -3, -2, 2, 3, 4]);
        else { b = pick([-3, -2, 2, 3]); c = pick([-4, -2, 1, 3]); }
        const k = pick([-3, -2, -1, 2, 3, 4]);
        const ans = k * k + b * k + c;
        const o = numOptions(ans, [-(k * k) + b * k + c, 2 * k + b * k + c, k * k - b * k + c, ans + 2]);
        const steps = `${np(k)}² ${b ? (b < 0 ? '− ' : '+ ') + Math.abs(b) + '·' + np(k) : ''} ${c ? plus(c) : ''}`.replace(/\s+/g, ' ');
        return {
            topic: 'Calcular f(x)',
            prompt: `${fx(quad(1, b, c))}<br>Quanto vale <b>f(${n(k)})</b>?`,
            graph: null, ...o,
            explain: `f(${n(k)}) = ${steps.trim()} = ${n(k * k)}${b ? ' ' + plus(b * k) : ''}${c ? ' ' + plus(c) : ''} = <b>${n(ans)}</b>.` +
                (k < 0 ? ` Lembre: ${np(k)}² = ${k * k}, positivo.` : '')
        };
    }

    // ------------------------------------------------------------------ Fase 2: encontrar x
    function findXAfim() {
        const a = pick([-3, -2, 2, 3, 4, 5]);
        const x = pick([-4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]);
        const b = pick([-9, -7, -5, -3, -1, 1, 2, 4, 6, 8]);
        const c = a * x + b;
        const o = numOptions(x, [(c + b) / a, c - b, -x, x + 1, c]);
        return {
            topic: 'Encontrar x',
            prompt: `${fx(linear(a, b))}<br>Para qual valor de x temos <b>f(x) = ${n(c)}</b>?`,
            graph: null, ...o,
            explain: `${linear(a, b)} = ${n(c)} → ${n(a)}x = ${n(c)} ${b < 0 ? '+ ' + Math.abs(b) : '− ' + b} = ${n(c - b)} → x = ${n(c - b)} ÷ ${np(a)} = <b>${n(x)}</b>.`
        };
    }
    function rootAfim() {
        const a = pick([-4, -3, -2, 2, 3, 4, 5]);
        const r = pick([-4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
        const b = -a * r;
        const o = numOptions(r, [-r, b, -b, a]);
        return {
            topic: 'Raiz da função afim',
            prompt: `${fx(linear(a, b))}<br>Qual é a <b>raiz</b> (o zero) da função?`,
            graph: null, ...o,
            explain: `A raiz é o x que zera a função: ${linear(a, b)} = 0 → ${n(a)}x = ${n(-b)} → x = <b>${n(r)}</b>.`
        };
    }
    function quadSquare() {
        const k = pick([2, 3, 4, 5, 6, 7, 9, 10]);
        const sq = k * k;
        const o = textOptions(`x = ${k} ou x = −${k}`, [`só x = ${k}`, `x = ${sq} ou x = −${sq}`, `x = ${2 * k} ou x = −${2 * k}`]);
        return {
            topic: 'Raízes da quadrática',
            prompt: `${fx('x² − ' + sq)}<br>Quais são as <b>raízes</b> da função?`,
            graph: null, ...o,
            explain: `x² − ${sq} = 0 → x² = ${sq}. Dois números ao quadrado dão ${sq}: <b>${k} e −${k}</b>, porque (−${k})² também é ${sq}.`
        };
    }
    function quadRoots() {
        let r1, r2;
        do { r1 = ri(-4, 5); r2 = ri(-4, 6); } while (r1 === r2 || r1 === 0 || r2 === 0 || r1 === -r2);
        if (r1 > r2) [r1, r2] = [r2, r1];
        const S = r1 + r2, P = r1 * r2;
        const pair = (p, q) => `x = ${n(Math.min(p, q))} e x = ${n(Math.max(p, q))}`;
        const o = textOptions(pair(r1, r2), [pair(-r1, -r2), pair(r1, r2 + 1), pair(S, P), pair(r1 - 1, r2)]);
        return {
            topic: 'Raízes da quadrática',
            prompt: `${fx(quad(1, -S, P))}<br>Quais são as <b>raízes</b>?`,
            graph: null, ...o,
            explain: `Procure dois números com soma ${n(S)} e produto ${n(P)}: são <b>${n(r1)} e ${n(r2)}</b>. Assim, ${quad(1, -S, P)} = (x ${plus(-r1)})(x ${plus(-r2)}).`
        };
    }

    // ------------------------------------------------------------------ Fase 3: ler o gráfico
    function graphLine() {
        const v = ri(0, 3);
        const a = pick([-2, -1, 1, 2]);
        if (v === 0) {
            const b = ri(-3, 3);
            const o = numOptions(b, [-b, a, b + a, b - a]);
            return {
                topic: 'Ler o gráfico', graph: { type: 'line', a, b },
                prompt: `Onde a reta corta o <b>eixo y</b>? Esse é o coeficiente linear b.`, ...o,
                explain: `A reta cruza o eixo y no ponto (0, ${n(b)}). Então <b>b = ${n(b)}</b>, porque f(0) = a·0 + b = b.`
            };
        }
        if (v === 1) {
            const crescente = a > 0;
            const o = textOptions(crescente ? 'Crescente, então a > 0' : 'Decrescente, então a < 0',
                [crescente ? 'Decrescente, então a < 0' : 'Crescente, então a > 0', 'Constante, então a = 0']);
            return {
                topic: 'Ler o gráfico', graph: { type: 'line', a, b: ri(-2, 2) },
                prompt: `Olhando da esquerda para a direita, essa função é…`, ...o,
                explain: crescente ? `A reta <b>sobe</b> da esquerda para a direita: a função é crescente e o coeficiente angular a é positivo.`
                    : `A reta <b>desce</b> da esquerda para a direita: a função é decrescente e o coeficiente angular a é negativo.`
            };
        }
        if (v === 2) {
            let r, b;
            do { r = ri(-3, 3); b = -a * r; } while (Math.abs(b) > 4 || r === 0);
            const o = numOptions(r, [-r, b, -b]);
            return {
                topic: 'Ler o gráfico', graph: { type: 'line', a, b },
                prompt: `Qual é a <b>raiz</b> da função, isto é, onde a reta corta o eixo x?`, ...o,
                explain: `A reta encontra o eixo x em (${n(r)}, 0). Nesse ponto f(x) = 0, então a raiz é <b>x = ${n(r)}</b>.`
            };
        }
        let b, k, y;
        do { b = ri(-3, 3); k = ri(-3, 3); y = a * k + b; } while (Math.abs(y) > 4 || k === 0);
        const o = numOptions(y, [-y, k, b, y + 1]);
        return {
            topic: 'Ler o gráfico', graph: { type: 'line', a, b, mark: k },
            prompt: `Pelo gráfico, quanto vale <b>f(${n(k)})</b>?`, ...o,
            explain: `Suba (ou desça) de x = ${n(k)} até a reta: o ponto é (${n(k)}, ${n(y)}). Logo <b>f(${n(k)}) = ${n(y)}</b>.`
        };
    }
    function graphParab() {
        const v = ri(0, 3);
        const a = pick([1, -1]);
        const h = ri(-2, 2);
        const k = a > 0 ? ri(-4, 2) : ri(-2, 4);
        const g = { type: 'parab', a, h, k };
        const pt = (p, q) => `(${n(p)}, ${n(q)})`;
        if (v === 0) {
            const o = textOptions(pt(h, k), [pt(k, h), pt(-h, k), pt(h, -k), pt(h + 1, k), pt(h, k + 1), pt(h - 1, k - 1)]);
            return {
                topic: 'Ler o gráfico', graph: g,
                prompt: `Qual é o <b>vértice</b> da parábola?`, ...o,
                explain: `O vértice é o ponto de ${a > 0 ? 'mínimo' : 'máximo'} da curva: <b>${pt(h, k)}</b>. Primeiro vem o x, depois o y.`
            };
        }
        if (v === 1) {
            const o = textOptions(a > 0 ? 'a > 0, concavidade para cima' : 'a < 0, concavidade para baixo',
                [a > 0 ? 'a < 0, concavidade para baixo' : 'a > 0, concavidade para cima', 'a = 0, é uma reta']);
            return {
                topic: 'Ler o gráfico', graph: g,
                prompt: `Na função f(x) = ax² + bx + c desse gráfico, o que podemos dizer de <b>a</b>?`, ...o,
                explain: a > 0 ? `A parábola abre para cima (como um sorriso): isso acontece quando <b>a > 0</b>.`
                    : `A parábola abre para baixo: isso acontece quando <b>a < 0</b>.`
            };
        }
        if (v === 2) {
            const roots = k === 0 ? 1 : (a > 0) === (k < 0) ? 2 : 0;
            const names = ['Nenhuma raiz real', 'Uma raiz real', 'Duas raízes reais'];
            const o = textOptions(names[roots], names.filter((_, i) => i !== roots));
            return {
                topic: 'Ler o gráfico', graph: g,
                prompt: `Quantas vezes a parábola toca o eixo x? Quantas <b>raízes reais</b> a função tem?`, ...o,
                explain: roots === 2 ? `A curva corta o eixo x em dois pontos: <b>duas raízes reais</b> (Δ > 0).`
                    : roots === 1 ? `O vértice está em cima do eixo x: a curva só encosta nele, <b>uma raiz real</b> (Δ = 0).`
                        : `A curva não chega no eixo x: <b>nenhuma raiz real</b> (Δ < 0).`
            };
        }
        const o = numOptions(k, [h, -k, k + a, -h]);
        return {
            topic: 'Ler o gráfico', graph: g,
            prompt: `Qual é o valor ${a > 0 ? '<b>mínimo</b>' : '<b>máximo</b>'} que f(x) atinge?`, ...o,
            explain: `O ${a > 0 ? 'mínimo' : 'máximo'} é o y do vértice (${n(h)}, ${n(k)}): <b>${n(k)}</b>.`
        };
    }

    const POOLS = {
        1: [calcAfim, calcAfim, calcAfim, calcQuad, calcQuad],
        2: [findXAfim, findXAfim, rootAfim, quadSquare, quadRoots],
        3: [graphLine, graphLine, graphParab, graphParab],
        4: [calcAfim, calcQuad, findXAfim, rootAfim, quadRoots, graphLine, graphParab]
    };

    const recent = [];
    window.Questions = {
        next(phase) {
            const pool = POOLS[phase] || POOLS[4];
            let q;
            for (let i = 0; i < 12; i++) {
                q = pick(pool)();
                const key = q.prompt + JSON.stringify(q.graph);
                if (!recent.includes(key)) { recent.push(key); if (recent.length > 20) recent.shift(); break; }
            }
            return q;
        }
    };
})();
