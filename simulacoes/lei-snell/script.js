/**
 * Snell's Law / Optics Simulator
 * Ciência Maker
 */

// --- Configuration & State ---
const state = {
    n1: 1.0003, // Ar
    n2: 1.33,   // Água
    angle1: 45, // Graus
    isDragging: false,
    showNormal: true,
    laserPos: { x: 100, y: 100 }
};

const mediums = {
    "1.0": "Vácuo",
    "1.0003": "Ar",
    "1.33": "Água",
    "1.5": "Vidro",
    "2.42": "Diamante"
};

// --- DOM Elements ---
const canvas = document.getElementById('opticsCanvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('container-canvas');
const m1Select = document.getElementById('medium1');
const m2Select = document.getElementById('medium2');
const m1Label = document.getElementById('label-m1');
const m2Label = document.getElementById('label-m2');
const angleDisplay = document.getElementById('angle-display');
const infoText = document.getElementById('theory-text');
const valCritical = document.getElementById('val-critical');
const valSpeed = document.getElementById('val-speed');
const normalBtn = document.getElementById('btn-normal');
const resetBtn = document.getElementById('btn-reset');

// --- Initialization ---

function resize() {
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    state.laserPos = { x: canvas.width / 4, y: canvas.height / 4 };
    draw();
}

window.addEventListener('resize', resize);
resize();

// --- Logic ---

function toRad(deg) { return deg * (Math.PI / 180); }
function toDeg(rad) { return rad * (180 / Math.PI); }

function updatePhysics() {
    state.n1 = parseFloat(m1Select.value);
    state.n2 = parseFloat(m2Select.value);
    
    m1Label.textContent = mediums[m1Select.value] || "Meio 1";
    m2Label.textContent = mediums[m2Select.value] || "Meio 2";

    // Speed in medium 2 (v = c/n)
    const speed = (1 / state.n2).toFixed(2);
    valSpeed.textContent = `${speed}c`;

    // Critical Angle
    if (state.n1 > state.n2) {
        const crit = toDeg(Math.asin(state.n2 / state.n1)).toFixed(1);
        valCritical.textContent = `${crit}°`;
    } else {
        valCritical.textContent = "N/A";
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const midY = canvas.height / 2;
    const midX = canvas.width / 2;

    // Draw Mediums
    // Top
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg');
    ctx.fillRect(0, 0, canvas.width, midY);
    // Bottom
    ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
    ctx.fillRect(0, midY, canvas.width, midY);
    
    // Boundary line
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(canvas.width, midY);
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Normal line
    if (state.showNormal) {
        ctx.beginPath();
        ctx.setLineDash([5, 5]);
        ctx.moveTo(midX, 0);
        ctx.lineTo(midX, canvas.height);
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // Incident Ray
    // Calculate angle based on laser position relative to (midX, midY)
    const dx = midX - state.laserPos.x;
    const dy = midY - state.laserPos.y;
    const angleRad = Math.atan2(dx, dy); // Angle relative to normal
    state.angle1 = toDeg(angleRad);

    // Filter angle to stay in top half
    if (state.laserPos.y >= midY) {
        state.laserPos.y = midY - 10;
    }

    // Draw Laser Source
    ctx.beginPath();
    ctx.arc(state.laserPos.x, state.laserPos.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#333';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Ray to Interface
    ctx.beginPath();
    ctx.moveTo(state.laserPos.x, state.laserPos.y);
    ctx.lineTo(midX, midY);
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--laser');
    ctx.lineWidth = 3;
    ctx.stroke();

    // Reflection Ray
    const reflectAngle = -angleRad;
    const reflectLen = 200;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + Math.sin(reflectAngle) * reflectLen, midY - Math.cos(reflectAngle) * reflectLen);
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--reflected');
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    // Refraction Ray (Snell's Law)
    // n1 * sin(t1) = n2 * sin(t2) => sin(t2) = (n1/n2) * sin(t1)
    const sinT2 = (state.n1 / state.n2) * Math.sin(angleRad);
    
    if (Math.abs(sinT2) <= 1) {
        // Refraction happens
        const angle2Rad = Math.asin(sinT2);
        const refractionLen = 500;
        ctx.beginPath();
        ctx.moveTo(midX, midY);
        ctx.lineTo(midX + Math.sin(angle2Rad) * refractionLen, midY + Math.cos(angle2Rad) * refractionLen);
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--refracted');
        ctx.lineWidth = 3;
        ctx.stroke();
        
        angleDisplay.textContent = `θ₁: ${Math.abs(state.angle1).toFixed(1)}° | θ₂: ${Math.abs(toDeg(angle2Rad)).toFixed(1)}°`;
        
        if (state.n1 < state.n2) {
            infoText.innerHTML = "<strong>Refração:</strong> A luz passa para um meio mais denso e se aproxima da normal.";
        } else {
            infoText.innerHTML = "<strong>Refração:</strong> A luz passa para um meio menos denso e se afasta da normal.";
        }
    } else {
        // Total Internal Reflection
        infoText.innerHTML = "<strong>Reflexão Interna Total!</strong> O ângulo limite foi ultrapassado e toda a luz é refletida.";
        angleDisplay.textContent = `θ₁: ${Math.abs(state.angle1).toFixed(1)}° | REFLEXÃO TOTAL`;
        
        // Brighter reflection ray
        ctx.beginPath();
        ctx.moveTo(midX, midY);
        ctx.lineTo(midX + Math.sin(reflectAngle) * 500, midY - Math.cos(reflectAngle) * 500);
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--reflected');
        ctx.lineWidth = 4;
        ctx.stroke();
    }
}

// --- Interaction ---

canvas.addEventListener('mousedown', (e) => {
    state.isDragging = true;
});

window.addEventListener('mouseup', () => {
    state.isDragging = false;
});

canvas.addEventListener('mousemove', (e) => {
    if (state.isDragging) {
        const rect = canvas.getBoundingClientRect();
        state.laserPos.x = e.clientX - rect.left;
        state.laserPos.y = e.clientY - rect.top;
        draw();
    }
});

m1Select.addEventListener('change', () => { updatePhysics(); draw(); });
m2Select.addEventListener('change', () => { updatePhysics(); draw(); });

normalBtn.addEventListener('click', () => {
    state.showNormal = !state.showNormal;
    normalBtn.innerHTML = state.showNormal ? 
        '<i class="fa-solid fa-lines-leaning"></i> Ocultar Normal' : 
        '<i class="fa-solid fa-lines-leaning"></i> Mostrar Normal';
    draw();
});

resetBtn.addEventListener('click', () => {
    m1Select.value = "1.0003";
    m2Select.value = "1.33";
    state.laserPos = { x: canvas.width / 4, y: canvas.height / 4 };
    updatePhysics();
    draw();
});

// Start
updatePhysics();
draw();
