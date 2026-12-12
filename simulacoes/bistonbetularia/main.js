document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const pollutionSlider = document.getElementById('pollution-slider');
    const pollutionValue = document.getElementById('pollution-value');
    const generationCounter = document.getElementById('generation-counter');
    const timerDisplay = document.getElementById('timer-display');
    const totalPopEl = document.getElementById('total-pop');
    const countClaraEl = document.getElementById('count-clara');
    const countEscuraEl = document.getElementById('count-escura');
    const barClara = document.getElementById('bar-clara');
    const barEscura = document.getElementById('bar-escura');
    const startBtn = document.getElementById('start-btn');
    const forest = document.getElementById('forest');
    const overlay = document.getElementById('overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayStats = document.getElementById('overlay-stats');
    const nextGenBtn = document.getElementById('next-gen-btn');

    // Constantes
    const TOTAL_POPULATION = 40;
    const HUNT_TIME = 8; // Segundos

    // Estado local
    let state = {
        generation: 0,
        pollution: 0,
        isHunting: false,
        timeLeft: HUNT_TIME,
        moths: [],
        timerInterval: null
    };

    // Inicializar simulação
    function init() {
        state.moths = [];
        for(let i=0; i<TOTAL_POPULATION; i++){
            state.moths.push({
                id: i,
                type: i < TOTAL_POPULATION / 2 ? 'clara' : 'escura',
                alive: true
            });
        }
        updateUI();
        renderMoths();
        
        // Listeners
        pollutionSlider.addEventListener('input', (e) => {
            state.pollution = e.target.value;
            updatePollutionVisuals();
        });
        
        startBtn.addEventListener('click', startHunt);
        nextGenBtn.addEventListener('click', startNextGen);
    }

    // Alterar visual conforme barra de poluição do CSS custom property
    function updatePollutionVisuals() {
        pollutionValue.textContent = `${state.pollution}%`;
        const lightness = 80 - (state.pollution * 0.6); // 80% (limpo) a 20% (poluido)
        document.documentElement.style.setProperty('--bark-lightness', `${lightness}%`);
    }

    // Renderizar mariposas no canvas da floresta
    function renderMoths() {
        forest.innerHTML = '';
        state.moths.forEach(m => {
            if(!m.alive) return;
            
            const mothEl = document.createElement('div');
            mothEl.classList.add('moth', m.type);
            
            // Posição Aleatória (considerando limites do CSS)
            const x = Math.random() * 90; 
            const y = Math.random() * 90;
            const rot = Math.random() * 360;
            
            mothEl.style.left = `${x}%`;
            mothEl.style.top = `${y}%`;
            mothEl.style.transform = `rotate(${rot}deg)`;
            
            // Mecânica de Clique (Caçar)
            mothEl.addEventListener('click', () => {
                if(!state.isHunting) return;
                eatMoth(m, mothEl);
            });
            
            forest.appendChild(mothEl);
        });
    }

    function eatMoth(mothData, element) {
        mothData.alive = false;
        element.classList.add('eaten');
        updatePopulationStats();
    }

    // Atualiza Painel Esquerdo com Barras
    function updatePopulationStats() {
        const vivas = state.moths.filter(m => m.alive);
        const claras = vivas.filter(m => m.type === 'clara').length;
        const escuras = vivas.filter(m => m.type === 'escura').length;
        const total = vivas.length;

        totalPopEl.textContent = total;
        countClaraEl.textContent = claras;
        countEscuraEl.textContent = escuras;

        if (total > 0) {
            const percClara = (claras / total) * 100;
            const percEscura = (escuras / total) * 100;
            barClara.style.flexGrow = percClara;
            barEscura.style.flexGrow = percEscura;
        } else {
            barClara.style.flexGrow = 50;
            barEscura.style.flexGrow = 50;
        }
    }

    function startHunt() {
        if(state.isHunting) return;
        state.isHunting = true;
        startBtn.disabled = true;
        pollutionSlider.disabled = true;
        state.timeLeft = HUNT_TIME;
        
        timerDisplay.textContent = state.timeLeft + "s";
        timerDisplay.style.color = 'var(--text-main)';
        
        state.timerInterval = setInterval(() => {
            state.timeLeft--;
            timerDisplay.textContent = state.timeLeft + "s";
            if(state.timeLeft <= 3) {
                timerDisplay.style.color = '#ef4444'; // Fica vermelho no stress timer
            }
            if(state.timeLeft <= 0) {
                endHunt();
            }
        }, 1000);
    }

    function endHunt() {
        clearInterval(state.timerInterval);
        state.isHunting = false;
        
        const vivas = state.moths.filter(m => m.alive);
        const claras = vivas.filter(m => m.type === 'clara').length;
        const escuras = vivas.filter(m => m.type === 'escura').length;
        
        if(vivas.length === 0) {
            overlayTitle.textContent = "Extinção!";
            overlayStats.textContent = "Você devorou todas as mariposas. O ciclo encerrou.";
            nextGenBtn.textContent = "Recomeçar Experimento";
        } else {
            overlayTitle.textContent = "Fim do Turno";
            overlayStats.textContent = `Sobreviveram ${claras} brancas e ${escuras} pretas.`;
            nextGenBtn.textContent = "Avançar Geração";
        }
        
        overlay.classList.remove('hidden');
    }

    // Calcula a nova população com base nos genes sobreviventes
    function startNextGen() {
        overlay.classList.add('hidden');
        
        const vivas = state.moths.filter(m => m.alive);
        
        if(vivas.length > 0) {
            // A taxa de sobrevivência define a probabilidade de um filhote ser claro
            const clarasRate = vivas.filter(m => m.type === 'clara').length / vivas.length;
            
            let newMoths = [];
            for(let i=0; i<TOTAL_POPULATION; i++){
                // Pequena chance (1%) de mutação para garantir que a cor nunca suma para sempre
                let type;
                if(Math.random() < 0.01) {
                    type = Math.random() < 0.5 ? 'clara' : 'escura';
                } else {
                    type = Math.random() < clarasRate ? 'clara' : 'escura';
                }
                
                newMoths.push({
                    id: state.generation * 1000 + i,
                    type: type,
                    alive: true
                });
            }
            state.moths = newMoths;
            state.generation++;
        } else {
            // Se ocorreu extinção, reseta as variáveis
            state.generation = 0;
            init();
            return;
        }
        
        updateUI();
        renderMoths();
        
        startBtn.disabled = false;
        pollutionSlider.disabled = false;
        timerDisplay.textContent = '--';
        timerDisplay.style.color = 'var(--text-main)';
    }

    function updateUI() {
        generationCounter.textContent = state.generation;
        updatePollutionVisuals();
        updatePopulationStats();
    }

    init();
});
