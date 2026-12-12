document.addEventListener('DOMContentLoaded', () => {
    // --- Tabs Navigation ---
    const tabBtns = document.querySelectorAll('.tab-btn');
    const modules = document.querySelectorAll('.module');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            modules.forEach(m => m.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(btn.dataset.target).classList.add('active');
            
            if(btn.dataset.target === 'penetration') resizeCanvas();
        });
    });

    // --- Módulo: Poder de Penetração ---
    const canvas = document.getElementById('radiationCanvas');
    const ctx = canvas.getContext('2d');
    const barrier = document.getElementById('barrier');
    const materialBtns = document.querySelectorAll('.material-btn');

    let particles = [];
    let currentMaterial = 'none';
    let barrierX = 0;

    function resizeCanvas() {
        const container = canvas.parentElement;
        if (!container) return;
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        
        // Atualiza a posição da barreira em relação ao canvas
        const barrierRect = barrier.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        barrierX = barrierRect.left - canvasRect.left;
    }

    window.addEventListener('resize', () => {
        resizeCanvas();
    });

    class Particle {
        constructor(type) {
            this.type = type;
            this.x = 0;
            this.y = (Math.random() * 0.7 + 0.15) * canvas.height;
            this.active = true;
            this.stopped = false;

            if (type === 'alpha') {
                this.speed = 2.5;
                this.size = 6;
                this.color = '#ff3e3e';
            } else if (type === 'beta') {
                this.speed = 4.5;
                this.size = 3;
                this.color = '#3eabff';
            } else {
                this.speed = 7;
                this.size = 2;
                this.color = '#b520ff';
            }
        }

        update() {
            if (!this.active || this.stopped) return;

            this.x += this.speed;

            // Verificação de colisão com a barreira
            if (currentMaterial !== 'none' && this.x >= barrierX) {
                let canPass = false;
                if (currentMaterial === 'paper') {
                    if (this.type !== 'alpha') canPass = true;
                } else if (currentMaterial === 'aluminum') {
                    if (this.type === 'gamma') canPass = true;
                } else if (currentMaterial === 'lead') {
                    // Gamma tem chance de ser barrada pelo chumbo
                    if (this.type === 'gamma' && Math.random() > 0.4) canPass = true;
                } else if (currentMaterial === 'concrete') {
                    // Concreto bloqueia Alpha e Beta, mas Gamma é atenuada
                    if (this.type === 'gamma' && Math.random() > 0.7) canPass = true;
                }

                if (!canPass) {
                    this.stopped = true;
                    this.active = false;
                    this.x = barrierX + (Math.random() * 5); // Gruda na barreira
                }
            }

            if (this.x > canvas.width + 10) this.active = false;
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.shadowBlur = this.stopped ? 5 : 12;
            ctx.shadowColor = this.color;
            ctx.fill();
            ctx.shadowBlur = 0; // Limpa o shadow para o próximo desenho
        }
    }

    materialBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            materialBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMaterial = btn.dataset.material;
            barrier.className = 'barrier ' + currentMaterial;
            
            // Recalcula o X da barreira já que ela pode ter mudado de largura
            setTimeout(resizeCanvas, 50);
        });
    });

    function animateRadiations() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Lógica de Emissão
        if (document.getElementById('btn-alpha').checked && Math.random() < 0.08) particles.push(new Particle('alpha'));
        if (document.getElementById('btn-beta').checked && Math.random() < 0.12) particles.push(new Particle('beta'));
        if (document.getElementById('btn-gamma').checked && Math.random() < 0.15) particles.push(new Particle('gamma'));

        particles = particles.filter(p => p.active || (p.stopped && currentMaterial !== 'none'));
        
        particles.forEach(p => {
            p.update();
            p.draw();
        });

        requestAnimationFrame(animateRadiations);
    }

    // Inicialização forçada
    setTimeout(() => {
        resizeCanvas();
        animateRadiations();
    }, 100);

    // --- Módulo: Decaimento (Modelo Ideal) ---
    const atomsContainer = document.getElementById('atomsContainer');
    const statUnstable = document.getElementById('stat-unstable');
    const statStable = document.getElementById('stat-stable');
    const statCycles = document.getElementById('stat-cycles');
    const TOTAL_ATOMS = 100;
    
    let atoms = [];
    let cycleCount = 0;

    function initAtoms() {
        atomsContainer.innerHTML = '';
        atoms = [];
        cycleCount = 0;
        updateStats();
        
        for (let i = 0; i < TOTAL_ATOMS; i++) {
            const atomDiv = document.createElement('div');
            atomDiv.className = 'atom unstable';
            atomsContainer.appendChild(atomDiv);
            atoms.push({ element: atomDiv, unstable: true });
        }
        updateChart([TOTAL_ATOMS], [0]);
    }

    function advanceCycle() {
        const unstableIndices = atoms
            .map((a, i) => a.unstable ? i : -1)
            .filter(i => i !== -1);

        if (unstableIndices.length === 0) return;

        // Modelo Ideal: Exatamente metade decai (ceil para garantir que chegue a zero)
        const toDecayCount = Math.ceil(unstableIndices.length / 2);
        
        // Embaralha para o efeito visual ser natural
        const shuffled = unstableIndices.sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, toDecayCount);

        selected.forEach(idx => {
            atoms[idx].unstable = false;
            atoms[idx].element.classList.remove('unstable');
            atoms[idx].element.classList.add('decaying');
        });

        cycleCount++;
        updateStats();
        addToChart();
    }

    // --- Chart.js ---
    let decayChart;
    function initChart() {
        const ctxChart = document.getElementById('decayChart').getContext('2d');
        decayChart = new Chart(ctxChart, {
            type: 'line',
            data: {
                labels: ['0'],
                datasets: [{
                    label: 'Núcleos Instáveis',
                    data: [TOTAL_ATOMS],
                    borderColor: '#00f0ff',
                    backgroundColor: 'rgba(0, 240, 255, 0.1)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#889ec4' } },
                    x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#889ec4' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    }

    function addToChart() {
        const unstableCount = atoms.filter(a => a.unstable).length;
        decayChart.data.labels.push(cycleCount.toString());
        decayChart.data.datasets[0].data.push(unstableCount);
        decayChart.update();
    }

    function updateChart(data, labels) {
        if (!decayChart) { initChart(); return; }
        decayChart.data.labels = labels.map(String);
        decayChart.data.datasets[0].data = data;
        decayChart.update();
    }

    function updateStats() {
        const unstable = atoms.filter(a => a.unstable).length;
        statUnstable.textContent = unstable;
        statStable.textContent = TOTAL_ATOMS - unstable;
        statCycles.textContent = cycleCount;
    }

    document.getElementById('btn-cycle').addEventListener('click', advanceCycle);
    document.getElementById('btn-reset').addEventListener('click', initAtoms);

    initAtoms(); 
});
