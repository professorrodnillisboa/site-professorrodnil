/**
 * Bohr Model Atom Builder
 * Ciência Maker
 */

// --- Periodic Table Data (1-20) ---
const ELEMENTS = [
    { z: 1, name: "Hidrogênio", symbol: "H" },
    { z: 2, name: "Hélio", symbol: "He" },
    { z: 3, name: "Lítio", symbol: "Li" },
    { z: 4, name: "Berílio", symbol: "Be" },
    { z: 5, name: "Boro", symbol: "B" },
    { z: 6, name: "Carbono", symbol: "C" },
    { z: 7, name: "Nitrogênio", symbol: "N" },
    { z: 8, name: "Oxigênio", symbol: "O" },
    { z: 9, name: "Flúor", symbol: "F" },
    { z: 10, name: "Neônio", symbol: "Ne" },
    { z: 11, name: "Sódio", symbol: "Na" },
    { z: 12, name: "Magnésio", symbol: "Mg" },
    { z: 13, name: "Alumínio", symbol: "Al" },
    { z: 14, name: "Silício", symbol: "Si" },
    { z: 15, name: "Fósforo", symbol: "P" },
    { z: 16, name: "Enxofre", symbol: "S" },
    { z: 17, name: "Cloro", symbol: "Cl" },
    { z: 18, name: "Argônio", symbol: "Ar" },
    { z: 19, name: "Potássio", symbol: "K" },
    { z: 20, name: "Cálcio", symbol: "Ca" }
];

// --- State ---
const state = {
    protons: 0,
    neutrons: 0,
    electrons: [0, 0, 0, 0, 0, 0, 0], // K, L, M, N, O, P, Q
    layerLimits: [2, 8, 18, 32, 32, 18, 8],
    layerColors: ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#fb923c', '#f59e0b', '#10b981'],
    rotation: 0
};

// --- DOM Elements ---
const canvas = document.getElementById('bohrCanvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('container-canvas');
const feedbackMsg = document.getElementById('layer-feedback');

const statProton = document.querySelector('.badge.proton');
const statNeutron = document.querySelector('.badge.neutron');
const statElectron = document.querySelector('.badge.electron');

const elName = document.getElementById('element-name');
const elSymbol = document.querySelector('.element-symbol');
const elStatus = document.getElementById('element-status');
const valCharge = document.getElementById('val-charge');
const valMass = document.getElementById('val-mass');

// --- Initialization ---

function resize() {
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    draw();
}

window.addEventListener('resize', resize);
resize();

// --- Core Logic ---

function addParticle(type) {
    if (type === 'proton') {
        if (state.protons < 20) state.protons++;
        else showFeedback("Máximo atingido nesta versão!");
    } else if (type === 'neutron') {
        state.neutrons++;
    }
    updateUI();
    draw();
}

// Global scope for HTML onclick
window.addParticle = addParticle;

document.querySelectorAll('.btn-layer').forEach(btn => {
    btn.addEventListener('click', () => {
        const layerIdx = parseInt(btn.dataset.layer);
        const limit = state.layerLimits[layerIdx];
        
        if (state.electrons[layerIdx] < limit) {
            state.electrons[layerIdx]++;
            updateUI();
            draw();
        } else {
            showFeedback(`A camada ${"KLMNOPQ"[layerIdx]} está cheia! (máx ${limit})`);
        }
    });
});

document.getElementById('btn-reset').addEventListener('click', () => {
    state.protons = 0;
    state.neutrons = 0;
    state.electrons = [0, 0, 0, 0, 0, 0, 0];
    updateUI();
    draw();
});

function showFeedback(msg) {
    feedbackMsg.textContent = msg;
    feedbackMsg.classList.add('show');
    setTimeout(() => feedbackMsg.classList.remove('show'), 3000);
}

function updateUI() {
    statProton.textContent = `P: ${state.protons}`;
    statNeutron.textContent = `N: ${state.neutrons}`;
    const totalElectrons = state.electrons.reduce((a, b) => a + b, 0);
    statElectron.textContent = `E: ${totalElectrons}`;

    // Element Info
    const element = ELEMENTS.find(e => e.z === state.protons);
    if (element) {
        elName.textContent = element.name;
        elSymbol.textContent = element.symbol;
        elStatus.textContent = `Z = ${element.z}`;
    } else {
        elName.textContent = "Vazio";
        elSymbol.textContent = "?";
        elStatus.textContent = "Adicione prótons";
    }

    // Charge
    const charge = state.protons - totalElectrons;
    if (charge === 0) {
        valCharge.textContent = "Neutro";
        valCharge.style.color = "inherit";
    } else {
        valCharge.textContent = charge > 0 ? `+${charge} (Cátion)` : `${charge} (Ânion)`;
        valCharge.style.color = charge > 0 ? "var(--proton)" : "var(--electron)";
    }

    // Mass
    valMass.textContent = state.protons + state.neutrons;
}

// --- Drawing ---

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // 1. Draw Orbits
    state.electrons.forEach((count, i) => {
        const radius = 60 + i * 35;
        
        // Draw path
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Label Layer
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.font = '10px JetBrains Mono';
        ctx.fillText("KLMNOPQ"[i], centerX + radius + 5, centerY);

        // Draw Electrons on this orbit
        if (count > 0) {
            for (let j = 0; j < count; j++) {
                const angle = (j * (Math.PI * 2) / count) + state.rotation * (1 / (i + 1));
                const ex = centerX + Math.cos(angle) * radius;
                const ey = centerY + Math.sin(angle) * radius;

                // Glowing Electron
                ctx.beginPath();
                ctx.arc(ex, ey, 5, 0, Math.PI * 2);
                ctx.fillStyle = state.layerColors[i];
                ctx.fill();
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        }
    });

    // 2. Draw Nucleus
    const nucleusRadius = 25;
    ctx.beginPath();
    ctx.arc(centerX, centerY, nucleusRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.stroke();

    // Nucleus Particles (simplified cluster)
    const particleCount = state.protons + state.neutrons;
    if (particleCount > 0) {
        const pSize = 6;
        const seed = 123; // Fixed "randomness"
        for (let i = 0; i < particleCount; i++) {
            const angle = (i * 137.5) * (Math.PI / 180); // Vogel spiral
            const r = Math.sqrt(i) * 2.5;
            const px = centerX + Math.cos(angle) * r;
            const py = centerY + Math.sin(angle) * r;

            ctx.beginPath();
            ctx.arc(px, py, pSize, 0, Math.PI * 2);
            ctx.fillStyle = i < state.protons ? 'var(--proton)' : 'var(--neutron)';
            ctx.fill();
        }
    }
}

function animate() {
    state.rotation += 0.01;
    draw();
    requestAnimationFrame(animate);
}

// Start
updateUI();
requestAnimationFrame(animate);
