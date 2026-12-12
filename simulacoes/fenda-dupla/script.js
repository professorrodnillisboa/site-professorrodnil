/**
 * Double Slit Experiment Simulation
 * Ciência Maker
 */

const state = {
    particleType: 'photon',
    slits: 2,
    wavelength: 550, // nm
    slitDist: 50,    // um
    slitWidth: 10,  // um
    isFiring: false,
    particles: [],
    hits: new Array(200).fill(0), // Screen bins
    totalHits: 0,
    lastFireTime: 0
};

// --- DOM Elements ---
const mainCanvas = document.getElementById('mainCanvas');
const mCtx = mainCanvas.getContext('2d');
const graphCanvas = document.getElementById('graphCanvas');
const gCtx = graphCanvas.getContext('2d');
const container = document.querySelector('.canvas-wrapper');

const btnFire = document.getElementById('btn-fire');
const btnReset = document.getElementById('btn-reset');
const slitToggles = document.querySelectorAll('#slit-toggle .btn-toggle');
const particleToggles = document.querySelectorAll('[data-particle]');

const wlSlider = document.getElementById('wavelength');
const distSlider = document.getElementById('slit-dist');
const widthSlider = document.getElementById('slit-width');

const badgeCount = document.getElementById('particle-count-badge');
const valFreq = document.getElementById('val-freq');
const valEnergy = document.getElementById('val-energy');

// --- Initialization ---

function resize() {
    mainCanvas.width = container.clientWidth;
    mainCanvas.height = container.clientHeight;
    graphCanvas.width = document.querySelector('.v-distribution').clientWidth;
    graphCanvas.height = document.querySelector('.v-distribution').clientHeight;
}

window.addEventListener('resize', resize);
resize();

// --- Physics Logic ---

function getIntensity(yNorm) {
    // yNorm is from -1 to 1 (screen center is 0)
    const L = 1000; // Distance to screen (scale)
    const wavelength = state.wavelength * 1e-9;
    const d = state.slitDist * 1e-6;
    const a = state.slitWidth * 1e-6;
    
    const theta = Math.atan(yNorm * 0.2); // Angular spread
    
    // Single slit envelope (diffraction)
    const beta = (Math.PI * a / wavelength) * Math.sin(theta);
    let envelope = beta === 0 ? 1 : Math.pow(Math.sin(beta) / beta, 2);
    
    // Double slit interference
    let interference = 1;
    if (state.slits === 2) {
        const alpha = (Math.PI * d / wavelength) * Math.sin(theta);
        interference = Math.pow(Math.cos(alpha), 2);
    }
    
    return envelope * interference;
}

function getRandomY() {
    // Rejection sampling
    let y, p;
    do {
        y = Math.random() * 2 - 1;
        p = getIntensity(y);
    } while (Math.random() > p);
    return y;
}

function updateData() {
    // E = h*c/lambda
    const h = 6.626e-34;
    const c = 3e8;
    const lambda = state.wavelength * 1e-9;
    const freq = c / lambda;
    const energyEv = (h * freq) / 1.602e-19;
    
    valFreq.textContent = `${(freq / 1e14).toFixed(1)} × 10¹⁴ Hz`;
    valEnergy.textContent = `${energyEv.toFixed(2)} eV`;
}

// --- Animation & Drawing ---

function draw() {
    mCtx.fillStyle = '#05070a';
    mCtx.fillRect(0, 0, mainCanvas.width, mainCanvas.height);
    
    const midY = mainCanvas.height / 2;
    const barrierX = 150;
    const screenX = mainCanvas.width - 40;

    // 1. Draw Gun
    mCtx.fillStyle = '#334155';
    mCtx.fillRect(10, midY - 20, 40, 40);
    mCtx.fillStyle = state.particleType === 'photon' ? getColor(state.wavelength) : '#a855f7';
    mCtx.beginPath();
    mCtx.arc(50, midY, 10, 0, Math.PI * 2);
    mCtx.fill();

    // 2. Draw Barrier
    mCtx.fillStyle = '#1f2937';
    mCtx.fillRect(barrierX, 0, 10, mainCanvas.height);
    
    // Slits (Visual gaps)
    mCtx.clearRect(barrierX - 1, midY - (state.slitDist / 2) - (state.slitWidth / 2), 12, state.slitWidth);
    if (state.slits === 2) {
        mCtx.clearRect(barrierX - 1, midY + (state.slitDist / 2) - (state.slitWidth / 2), 12, state.slitWidth);
    }

    // 3. Draw Hits on Screen
    state.particles.forEach(p => {
        mCtx.beginPath();
        mCtx.arc(screenX, midY + p.yNorm * (mainCanvas.height * 0.4), 2, 0, Math.PI * 2);
        mCtx.fillStyle = p.color;
        mCtx.globalAlpha = 0.6;
        mCtx.fill();
        mCtx.globalAlpha = 1.0;
    });

    // 4. Update Graph
    gCtx.clearRect(0, 0, graphCanvas.width, graphCanvas.height);
    const maxVal = Math.max(...state.hits, 1);
    const binH = graphCanvas.height / state.hits.length;

    state.hits.forEach((count, i) => {
        const barW = (count / maxVal) * (graphCanvas.width - 10);
        gCtx.fillStyle = state.particleType === 'photon' ? getColor(state.wavelength) : '#a855f7';
        gCtx.globalAlpha = 0.8;
        gCtx.fillRect(0, i * binH, barW, binH - 1);
    });
}

function loop(time) {
    if (state.isFiring && time - state.lastFireTime > 20) {
        // Fire 5 particles per tick
        for(let i=0; i<5; i++) {
            const yNorm = getRandomY();
            const color = state.particleType === 'photon' ? getColor(state.wavelength) : '#a855f7';
            
            state.particles.push({ yNorm, color });
            state.totalHits++;
            
            // Map to bins
            const binIdx = Math.floor((yNorm + 1) / 2 * state.hits.length);
            if (binIdx >= 0 && binIdx < state.hits.length) {
                state.hits[binIdx]++;
            }
        }
        
        badgeCount.textContent = `Partículas: ${state.totalHits}`;
        state.lastFireTime = time;
        
        // Performance limit
        if (state.particles.length > 5000) state.particles.shift();
    }
    
    draw();
    requestAnimationFrame(loop);
}

// --- Utils ---

function getColor(wave) {
    // RGB approximation for visible spectrum (400-700)
    if (wave < 440) return "#8b5cf6"; // Violet
    if (wave < 490) return "#3b82f6"; // Blue
    if (wave < 510) return "#22d3ee"; // Cyan
    if (wave < 580) return "#22c55e"; // Green
    if (wave < 645) return "#eab308"; // Yellow
    return "#ef4444"; // Red
}

// --- Events ---

btnFire.addEventListener('click', () => {
    state.isFiring = !state.isFiring;
    btnFire.innerHTML = state.isFiring ? 
        '<i class="fa-solid fa-pause"></i> Parar Disparo' : 
        '<i class="fa-solid fa-bolt"></i> Disparar Partículas';
});

btnReset.addEventListener('click', () => {
    state.particles = [];
    state.hits.fill(0);
    state.totalHits = 0;
    badgeCount.textContent = `Partículas: 0`;
});

slitToggles.forEach(btn => {
    btn.addEventListener('click', () => {
        slitToggles.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.slits = parseInt(btn.dataset.slits);
    });
});

particleToggles.forEach(btn => {
    btn.addEventListener('click', () => {
        particleToggles.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.particleType = btn.dataset.particle;
    });
});

wlSlider.addEventListener('input', () => { state.wavelength = parseInt(wlSlider.value); updateData(); });
distSlider.addEventListener('input', () => { state.slitDist = parseInt(distSlider.value); });
widthSlider.addEventListener('input', () => { state.slitWidth = parseInt(widthSlider.value); });

// Start
updateData();
requestAnimationFrame(loop);
