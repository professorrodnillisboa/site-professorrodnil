/**
 * Universo das Funções - fases
 * Cada fase é montada com comandos simples. As alturas (y) contam de baixo para cima, em blocos.
 *   ground(x0, x1, h)  chão sólido das colunas x0 até x1-1, com h blocos de altura
 *   plat(x, y, len)    carteira (plataforma que dá para atravessar por baixo)
 *   wall(x0, x1, h)    bloco sólido do chão até a altura h
 *   q(x, y)            bloco f(x) (bata com a cabeça para abrir uma pergunta)
 *   book(x, y)         livro para coletar
 *   student(x)         aluno bagunceiro andando no chão
 *   flyer(x, y, range) coordenadora voando de um lado para o outro (range em blocos)
 *   check(x)           bandeira de checkpoint
 *   door(x)            porta da próxima sala (fim da fase)
 *   start(x)           onde o professor começa
 */
(function () {
    const ROWS = 11;

    function makeLevel(width, build) {
        const grid = Array.from({ length: ROWS }, () => Array(width).fill('.'));
        const ents = { students: [], flyers: [], checks: [], door: null, start: 2, boss: null };
        const set = (x, yb, ch) => { const r = ROWS - 1 - yb; if (x >= 0 && x < width && r >= 0 && r < ROWS) grid[r][x] = ch; };
        const api = {
            ground(x0, x1, h) { for (let x = x0; x < x1; x++) for (let y = 0; y < h; y++) set(x, y, '#'); },
            wall(x0, x1, h) { api.ground(x0, x1, h); },
            plat(x, y, len) { for (let i = 0; i < len; i++) set(x + i, y, '-'); },
            q(x, y) { set(x, y, 'F'); },
            book(x, y) { set(x, y, 'B'); },
            student(x) { ents.students.push(x); },
            flyer(x, y, range) { ents.flyers.push({ x, y, range }); },
            check(x) { ents.checks.push(x); },
            door(x) { ents.door = x; },
            start(x) { ents.start = x; },
            boss(x0, x1) { ents.boss = { x0, x1 }; }
        };
        build(api);
        return { width, rows: ROWS, grid, ...ents };
    }

    const LEVELS = [];

    // ------------------------------------------------------------ Fase 1: Corredor
    LEVELS.push({
        name: 'Fase 1 · O Corredor',
        topic: 'Calcular f(x)',
        theme: 'corredor',
        tip: 'Para calcular <b>f(3)</b>, troque o x por 3 e faça a conta.<br>Se f(x) = 2x + 1, então f(3) = 2·3 + 1 = <b>7</b>.',
        map: makeLevel(130, L => {
            L.ground(0, 22, 2); L.start(3);
            L.q(9, 5); L.book(5, 2); L.book(6, 2); L.book(12, 3); L.book(13, 3);
            L.student(16);
            L.ground(25, 48, 2);
            L.plat(29, 5, 4); L.book(30, 6); L.book(31, 6);
            L.student(34); L.q(38, 5);
            L.plat(41, 6, 3); L.book(42, 7); L.student(45);
            L.check(47);
            L.ground(48, 62, 3); L.flyer(53, 7, 4); L.q(57, 6); L.book(50, 3); L.book(60, 3);
            L.ground(65, 84, 2);
            L.plat(68, 5, 3); L.plat(73, 7, 3); L.book(74, 8); L.book(75, 8);
            L.student(71); L.student(80);
            L.wall(84, 90, 4); L.book(86, 4); L.book(87, 4);
            L.ground(90, 108, 2); L.q(95, 5); L.flyer(99, 6, 5); L.student(104);
            L.ground(108, 130, 2); L.book(112, 2); L.book(113, 2); L.door(124);
        })
    });

    // ------------------------------------------------------------ Fase 2: Pátio
    LEVELS.push({
        name: 'Fase 2 · O Pátio',
        topic: 'Encontrar x',
        theme: 'patio',
        tip: 'Agora o resultado vem pronto e você descobre o x.<br>Se 2x + 1 = 7, então 2x = 6 e <b>x = 3</b>.<br>A <b>raiz</b> é o x que deixa f(x) = 0.',
        map: makeLevel(140, L => {
            L.ground(0, 16, 2); L.start(3); L.q(10, 5); L.book(6, 2); L.book(7, 2);
            L.ground(16, 20, 3); L.ground(20, 24, 4); L.q(22, 7); L.book(18, 3);
            L.ground(27, 40, 2); L.student(31); L.student(37);
            L.plat(32, 5, 4); L.book(33, 6); L.book(34, 6);
            L.plat(41, 3, 2); L.plat(44, 4, 2); L.book(44, 5);
            L.ground(47, 64, 2); L.check(48); L.q(52, 5); L.flyer(57, 7, 5); L.student(61);
            L.ground(64, 70, 2); L.wall(70, 72, 4); L.book(70, 4); L.book(71, 4);
            L.ground(72, 90, 2); L.student(76); L.student(84);
            L.plat(78, 5, 5); L.book(79, 6); L.book(80, 6); L.book(81, 6); L.q(87, 5);
            L.ground(94, 112, 3); L.check(96); L.flyer(101, 8, 4); L.q(105, 6); L.book(108, 3);
            L.ground(112, 140, 2); L.student(118); L.student(125); L.book(129, 2); L.door(134);
        })
    });

    // ------------------------------------------------------------ Fase 3: Biblioteca
    LEVELS.push({
        name: 'Fase 3 · A Biblioteca',
        topic: 'Ler o gráfico',
        theme: 'biblioteca',
        tip: 'No gráfico da <b>reta</b>, o b é onde ela corta o eixo y e a raiz é onde corta o eixo x.<br>Na <b>parábola</b>, procure o vértice e veja se ela abre para cima (a > 0) ou para baixo (a < 0).',
        map: makeLevel(140, L => {
            L.ground(0, 18, 2); L.start(3); L.q(8, 5); L.plat(12, 4, 4); L.book(13, 5); L.book(14, 5);
            L.ground(18, 30, 2); L.plat(20, 5, 3); L.plat(25, 7, 3); L.q(26, 10); L.book(21, 6); L.student(23);
            L.ground(33, 50, 2); L.flyer(37, 7, 5); L.flyer(46, 5, 3); L.q(42, 5); L.student(48);
            L.ground(50, 66, 2); L.check(51); L.plat(54, 4, 2); L.plat(57, 6, 2); L.plat(60, 8, 2); L.book(61, 9); L.q(64, 6);
            L.plat(67, 3, 2);
            L.ground(70, 92, 2); L.student(74); L.student(80); L.student(87);
            L.plat(76, 5, 6); L.book(77, 6); L.book(78, 6); L.book(79, 6); L.flyer(84, 7, 4); L.q(89, 5);
            L.ground(92, 96, 4); L.ground(96, 100, 6); L.ground(100, 104, 4); L.book(97, 6); L.book(98, 6);
            L.ground(104, 120, 2); L.check(106); L.q(110, 5); L.flyer(114, 6, 4);
            L.ground(120, 140, 2); L.student(126); L.book(130, 2); L.door(134);
        })
    });

    // ------------------------------------------------------------ Chefão: sala do Diretor
    LEVELS.push({
        name: 'Chefão · A sala do Diretor',
        topic: 'Tudo junto',
        theme: 'diretor',
        tip: 'O Diretor só se convence com argumentos! Acerte-o com o giz ou pule na cabeça dele.<br>De vez em quando ele faz uma <b>pergunta</b>: acertando, ele fica sem reação por alguns segundos.',
        map: makeLevel(20, L => {
            L.ground(0, 20, 2); L.wall(0, 1, 11); L.wall(19, 20, 11); L.start(3);
            L.plat(3, 5, 3); L.plat(8, 7, 4); L.plat(14, 5, 3);
            L.boss(10, 17);
        })
    });

    window.LEVELS = LEVELS;
    window.LEVEL_ROWS = ROWS;
})();
