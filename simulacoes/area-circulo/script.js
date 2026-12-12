document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('simulationCanvas');
    const ctx = canvas.getContext('2d');
    
    // UI Elements
    const slider = document.getElementById('trianglesSlider');
    const nValueDisplay = document.getElementById('nValueDisplay');
    const lblN = document.getElementById('lblN');
    const valBase = document.getElementById('valBase');
    const valHeight = document.getElementById('valHeight');
    const valSumBases = document.getElementById('valSumBases');
    const valCircumference = document.getElementById('valCircumference');
    const valPolyArea = document.getElementById('valPolyArea');
    const valCircleArea = document.getElementById('valCircleArea');
    const valRadiusCalc = document.getElementById('valRadiusCalc');
    const accuracyBar = document.getElementById('accuracyBar');
    const accuracyText = document.getElementById('accuracyText');

    // Canvas Configuration
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const R_PIXELS = 220; // Raio em pixels para desenho no canvas

    // Unit Configuration (para cálculos na tela, assumimos r = 1)
    const R_UNIT = 1;
    const CIRCLE_AREA = Math.PI * R_UNIT * R_UNIT;
    const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * R_UNIT;

    // Inicializa valores estáticos
    valCircumference.innerText = CIRCLE_CIRCUMFERENCE.toFixed(4);
    valCircleArea.innerText = CIRCLE_AREA.toFixed(4);
    valRadiusCalc.innerText = R_UNIT.toFixed(2);

    function draw() {
        const n = parseInt(slider.value);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 1. Desenhar a Circunferência de Fundo
        ctx.beginPath();
        ctx.arc(cx, cy, R_PIXELS, 0, 2 * Math.PI);
        ctx.strokeStyle = 'rgba(236, 72, 153, 0.4)'; // Pink translúcido
        ctx.lineWidth = 2;
        ctx.stroke();

        // 2. Desenhar os N triângulos
        const angleStep = (2 * Math.PI) / n;
        
        for (let i = 0; i < n; i++) {
            const angle1 = i * angleStep - Math.PI / 2; // Rotação inicial para alinhar
            const angle2 = (i + 1) * angleStep - Math.PI / 2;

            const p1x = cx + R_PIXELS * Math.cos(angle1);
            const p1y = cy + R_PIXELS * Math.sin(angle1);

            const p2x = cx + R_PIXELS * Math.cos(angle2);
            const p2y = cy + R_PIXELS * Math.sin(angle2);

            ctx.beginPath();
            ctx.moveTo(cx, cy); // Vértice no centro
            ctx.lineTo(p1x, p1y);
            ctx.lineTo(p2x, p2y);
            ctx.closePath();

            // Alternar cores ligeiramente para visualizar os triângulos
            if (i % 2 === 0) {
                ctx.fillStyle = 'rgba(6, 182, 212, 0.15)'; // Cyan
            } else {
                ctx.fillStyle = 'rgba(6, 182, 212, 0.25)'; // Cyan um pouco mais forte
            }
            ctx.fill();

            ctx.strokeStyle = 'rgba(6, 182, 212, 0.8)'; // Borda do triângulo
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Desenhar apenas os raios destacando o primeiro triângulo
        const highlightAngle1 = -Math.PI / 2;
        const highlightAngle2 = angleStep - Math.PI / 2;
        
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R_PIXELS * Math.cos(highlightAngle1), cy + R_PIXELS * Math.sin(highlightAngle1));
        ctx.lineTo(cx + R_PIXELS * Math.cos(highlightAngle2), cy + R_PIXELS * Math.sin(highlightAngle2));
        ctx.closePath();
        ctx.fillStyle = 'rgba(236, 72, 153, 0.3)'; // Destaca um triângulo em rosa
        ctx.fill();
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 2;
        ctx.stroke();

        updateCalculations(n);
    }

    function updateCalculations(n) {
        // Atualizar textos simples
        nValueDisplay.innerText = n;
        lblN.innerText = n;

        // Cálculos Matemáticos na Escala de Unidade (r = 1)
        // O ângulo central de um triângulo = 2π / n
        // Considerando que a altura corta o ângulo ao meio: (π / n)
        const halfAngle = Math.PI / n;
        
        // Base = 2 * r * sin(π/n)
        const base = 2 * R_UNIT * Math.sin(halfAngle);
        // Altura = r * cos(π/n)
        const height = R_UNIT * Math.cos(halfAngle);
        
        // Área do Polígono = n * (base * altura / 2)
        const polyArea = n * (base * height) / 2;
        
        // Soma das Bases (Perímetro do polígono)
        const perimeter = n * base;

        // Atualizar Interface
        valBase.innerText = base.toFixed(4);
        valHeight.innerText = height.toFixed(4);
        valSumBases.innerText = perimeter.toFixed(4);
        valPolyArea.innerText = polyArea.toFixed(4);

        // Barra de Precisão (%)
        const accuracy = (polyArea / CIRCLE_AREA) * 100;
        accuracyBar.style.width = accuracy + '%';
        accuracyText.innerText = accuracy.toFixed(2) + '%';
    }

    // Listeners
    slider.addEventListener('input', draw);

    const btnOpenProof = document.getElementById('btnOpenProof');
    const modal = document.getElementById('algebraModal');
    const closeModal = document.getElementById('closeModal');

    const btnOpenProofPi = document.getElementById('btnOpenProofPi');
    const piModal = document.getElementById('piModal');
    const closePiModal = document.getElementById('closePiModal');

    const passwordModal = document.getElementById('passwordModal');
    const closePasswordModal = document.getElementById('closePasswordModal');
    const passwordInput = document.getElementById('passwordInput');
    const btnSubmitPassword = document.getElementById('btnSubmitPassword');
    const passwordError = document.getElementById('passwordError');
    
    let targetModal = null;
    const SECRET_PASSWORD = '4607';

    function openPasswordGateway(target) {
        targetModal = target;
        passwordInput.value = '';
        passwordError.style.display = 'none';
        passwordInput.classList.remove('shake');
        passwordModal.classList.add('active');
        // Usar setTimeout para garantir que o input receba o foco após a transição de display
        setTimeout(() => passwordInput.focus(), 50);
    }

    if (btnOpenProof) {
        btnOpenProof.addEventListener('click', () => openPasswordGateway(modal));
    }

    if (btnOpenProofPi) {
        btnOpenProofPi.addEventListener('click', () => openPasswordGateway(piModal));
    }

    function checkPassword() {
        if (passwordInput.value === SECRET_PASSWORD) {
            passwordModal.classList.remove('active');
            if (targetModal) targetModal.classList.add('active');
        } else {
            passwordError.style.display = 'block';
            passwordInput.classList.remove('shake');
            void passwordInput.offsetWidth; // trigger reflow para reiniciar animação
            passwordInput.classList.add('shake');
            passwordInput.value = '';
            passwordInput.focus();
        }
    }

    if (btnSubmitPassword) {
        btnSubmitPassword.addEventListener('click', checkPassword);
        passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') checkPassword();
        });
    }

    // Arrays genéricos para tratar os modais
    const allModals = [modal, piModal, passwordModal];
    const allCloseBtns = [closeModal, closePiModal, closePasswordModal];

    // Lógica universal para fechar modais no X
    allCloseBtns.forEach((btn, index) => {
        if (btn) {
            btn.addEventListener('click', () => {
                if (allModals[index]) allModals[index].classList.remove('active');
            });
        }
    });

    // Lógica universal para fechar modais ao clicar fora
    allModals.forEach(m => {
        if (m) {
            m.addEventListener('click', (e) => {
                if (e.target === m) m.classList.remove('active');
            });
        }
    });


    // Initial Draw
    draw();

    // ==========================================
    // PARTE 2: SIMULAÇÃO DA CORDA (DESENROLAR)
    // ==========================================
    const unrollCanvas = document.getElementById('unrollCanvas');
    const uctx = unrollCanvas.getContext('2d');
    const unrollSlider = document.getElementById('unrollSlider');
    const lblUnrollPercent = document.getElementById('unrollPercent');
    const valUnrolled = document.getElementById('valUnrolled');
    const valUnrollPi = document.getElementById('valUnrollPi');

    const UR_RADIUS = 90; // Raio para a animação do barbante
    const UR_START_X = 120;
    const UR_START_Y = 120; // Centro Y da roda

    function drawUnroll() {
        const percent = parseInt(unrollSlider.value);
        lblUnrollPercent.innerText = percent;

        // Cálculos
        const fraction = percent / 100;
        const angle = fraction * 2 * Math.PI; // Ângulo girado (0 a 2PI)
        const distance = angle * UR_RADIUS; // Distância linear rolada
        
        const currentX = UR_START_X + distance;
        
        uctx.clearRect(0, 0, unrollCanvas.width, unrollCanvas.height);

        // 1. Chão e Trilha
        const groundY = UR_START_Y + UR_RADIUS;
        uctx.beginPath();
        uctx.moveTo(UR_START_X - 50, groundY);
        uctx.lineTo(unrollCanvas.width - 50, groundY);
        uctx.strokeStyle = 'rgba(255,255,255,0.2)';
        uctx.lineWidth = 2;
        uctx.stroke();

        // Marcadores de Raio (1R, 2R, 3R... 6R) e 2PI R
        uctx.fillStyle = 'rgba(255,255,255,0.6)';
        uctx.font = '14px Outfit';
        uctx.textAlign = 'center';
        
        for(let i=0; i<=6; i++) {
            const markX = UR_START_X + (i * UR_RADIUS);
            uctx.beginPath();
            uctx.moveTo(markX, groundY - 5);
            uctx.lineTo(markX, groundY + 15);
            uctx.strokeStyle = 'rgba(255,255,255,0.4)';
            uctx.stroke();
            uctx.fillText(i + 'R', markX, groundY + 30);
        }

        // Marcador Especial 2 * PI * R
        const piMarkX = UR_START_X + (2 * Math.PI * UR_RADIUS);
        uctx.beginPath();
        uctx.moveTo(piMarkX, groundY - 10);
        uctx.lineTo(piMarkX, groundY + 20);
        uctx.strokeStyle = '#ec4899';
        uctx.lineWidth = 2;
        uctx.stroke();
        uctx.fillStyle = '#ec4899';
        uctx.font = 'bold 14px Outfit';
        uctx.fillText('2πR', piMarkX, groundY + 35);

        // 2. O Barbante no chão (comprimento esticado)
        if (distance > 0) {
            uctx.beginPath();
            uctx.moveTo(UR_START_X, groundY - 2); // Levemente acima do chão para destaque
            uctx.lineTo(currentX, groundY - 2);
            uctx.strokeStyle = '#06b6d4'; // Cyan
            uctx.lineWidth = 4;
            uctx.stroke();
        }

        // 3. O Círculo Rodando
        uctx.beginPath();
        uctx.arc(currentX, UR_START_Y, UR_RADIUS, 0, 2 * Math.PI);
        uctx.fillStyle = 'rgba(139, 92, 246, 0.15)'; // Purple transp
        uctx.fill();
        uctx.strokeStyle = '#8b5cf6';
        uctx.lineWidth = 2;
        uctx.stroke();

        // 4. Raios internos do círculo para visualizarmos a rotação
        uctx.save();
        uctx.translate(currentX, UR_START_Y);
        uctx.rotate(angle); // Rotação da roda (positiva para a direita)
        
        // Desenha uma cruz central
        uctx.beginPath();
        uctx.moveTo(0, -UR_RADIUS);
        uctx.lineTo(0, UR_RADIUS);
        uctx.moveTo(-UR_RADIUS, 0);
        uctx.lineTo(UR_RADIUS, 0);
        uctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
        uctx.lineWidth = 1;
        uctx.stroke();
        
        // Indicador principal (ponto de contato original com o chão)
        // Inicialmente ele estava no chão (ângulo Math.PI/2)
        // Como o sistema rodou `angle`, esse ponto estaria em Math.PI/2 relative to the un-rotated frame.
        // Wait, if it rolls, the point that WAS at the bottom rotates by -angle relative to the wheel, 
        // to stay at the contact point it would be stationary. But the wheel rotates physically.
        // Let's just draw a red dot at the "start" point of the string.
        uctx.beginPath();
        uctx.arc(0, Math.PI + UR_RADIUS, 5, 0, 0); // This isn't right math for the point.
        uctx.restore();

        // Vamos desenhar o ponto original (o "nó" do barbante na roda)
        // O nó começa no chão: ângulo relativo na roda é PI/2
        // Quando roda 'angle', a posição do nó no mundo gira 'angle' ou '-angle'? 
        // Se ela rola pra frente, a roda gira no sentido horário positivo (se x avança e y é pra baixo).
        // Assim o ponto que estava embaixo (PI/2) vai recuando. 
        // A posição do nó no mundo:
        const nodeAngle = (Math.PI / 2) + angle; 
        const nodeX = currentX + UR_RADIUS * Math.cos(nodeAngle);
        const nodeY = UR_START_Y + UR_RADIUS * Math.sin(nodeAngle);
        
        // Barbante preso à roda (arco do que ainda falta desenrolar)
        // O barbante não desenrolado vai do `nodeAngle` até o ponto de contato atual (Math.PI/2)
        if (fraction < 1) {
            uctx.beginPath();
            // Desenha do ponto de contato (PI/2) até o nó, seguindo o contorno da roda pela frente
            uctx.arc(currentX, UR_START_Y, UR_RADIUS, Math.PI / 2, nodeAngle);
            uctx.strokeStyle = '#06b6d4'; // Cyan - barbante sobrando
            uctx.lineWidth = 4;
            uctx.stroke();
        }

        uctx.beginPath();
        uctx.arc(nodeX, nodeY, 6, 0, 2*Math.PI);
        uctx.fillStyle = '#ec4899';
        uctx.fill();

        // 5. Atualizar Textos
        const distEmRaios = (fraction * 2 * Math.PI).toFixed(2);
        valUnrolled.innerText = distEmRaios;
        
        if (fraction === 1) {
            valUnrollPi.innerText = "2π × R (Completo!)";
        } else {
            valUnrollPi.innerText = (fraction * 2).toFixed(2) + "π × R";
        }
    }

    unrollSlider.addEventListener('input', drawUnroll);
    drawUnroll();
});
