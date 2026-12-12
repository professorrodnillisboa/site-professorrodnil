let theta = 0;
let phi = 0;

// DOM Elements
const inputTheta = document.getElementById('theta');
const inputPhi = document.getElementById('phi');
const valTheta = document.getElementById('theta-val');
const valPhi = document.getElementById('phi-val');

const eqTheta = document.getElementById('eq-theta');
const eqPhi = document.getElementById('eq-phi');
const eqAlpha = document.getElementById('eq-alpha');
const eqBeta = document.getElementById('eq-beta');
const eqP0 = document.getElementById('eq-p0');
const eqP1 = document.getElementById('eq-p1');

const barP0 = document.getElementById('bar-p0');
const barP1 = document.getElementById('bar-p1');
const valP0 = document.getElementById('p0-val');
const valP1 = document.getElementById('p1-val');

const btnCollapse = document.getElementById('btn-collapse');
const collapseResult = document.getElementById('collapse-result');

function updateMath() {
    // Calcular superposição
    const thetaHalf = theta / 2;
    
    // alpha = cos(theta/2)
    const alphaReal = Math.cos(thetaHalf);
    const alphaImag = 0;
    
    // beta = e^(i*phi) * sin(theta/2) = (cos(phi) + i*sin(phi)) * sin(theta/2)
    const sinThetaHalf = Math.sin(thetaHalf);
    const betaReal = Math.cos(phi) * sinThetaHalf;
    const betaImag = Math.sin(phi) * sinThetaHalf;

    // Probabilidades
    const p0 = Math.pow(alphaReal, 2);
    const p1 = Math.pow(sinThetaHalf, 2); // |beta|^2 = sin^2(theta/2)

    // Formatadores
    const fmt = (num) => (num >= 0 ? '+' : '') + num.toFixed(3);
    const fmtProb = (num) => num.toFixed(3);

    // Atualizar UI Textos
    valTheta.innerText = `${theta.toFixed(3)} rad`;
    valPhi.innerText = `${phi.toFixed(3)} rad`;
    
    eqTheta.innerText = theta.toFixed(3);
    eqPhi.innerText = phi.toFixed(3);
    
    eqAlpha.innerText = `${fmt(alphaReal)} + ${fmt(alphaImag)}i`;
    eqBeta.innerText = `${fmt(betaReal)} ${fmt(betaImag).replace('+', '+ ')}i`;

    eqP0.innerText = fmtProb(p0);
    eqP1.innerText = fmtProb(p1);
    
    valP0.innerText = fmtProb(p0);
    valP1.innerText = fmtProb(p1);

    // Atualizar Barras
    barP0.style.height = `${p0 * 100}%`;
    barP1.style.height = `${p1 * 100}%`;

    // Resetar estado de colapso ao mover sliders
    collapseResult.innerText = '|?⟩';
    collapseResult.style.color = '#e6edf3';
    collapseResult.style.borderColor = '#d29922';

    // Atualizar visualização 3D se a função existir
    if (window.updateBlochVector) {
        window.updateBlochVector(theta, phi);
    }
}

// Listeners dos Sliders
inputTheta.addEventListener('input', (e) => {
    theta = parseFloat(e.target.value);
    updateMath();
});

inputPhi.addEventListener('input', (e) => {
    phi = parseFloat(e.target.value);
    updateMath();
});

// Listener do Botão de Colapso
btnCollapse.addEventListener('click', () => {
    // Sorteio baseado nas probabilidades
    const random = Math.random();
    const p0 = Math.cos(theta/2) * Math.cos(theta/2);
    
    if (random <= p0) {
        // Colapsa para |0>
        collapseResult.innerText = '|0⟩';
        collapseResult.style.color = '#7ee787';
        collapseResult.style.borderColor = '#7ee787';
        
        // Opcional: Atualizar sliders para o estado colapsado
        theta = 0;
        phi = 0;
    } else {
        // Colapsa para |1>
        collapseResult.innerText = '|1⟩';
        collapseResult.style.color = '#ff7b72';
        collapseResult.style.borderColor = '#ff7b72';
        
        // Opcional: Atualizar sliders para o estado colapsado
        theta = Math.PI;
        phi = 0;
    }
    
    // Atualiza interface com novos valores colapsados
    inputTheta.value = theta;
    inputPhi.value = phi;
    updateMath();
});

// Inicializar
updateMath();
