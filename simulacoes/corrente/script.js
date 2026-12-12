document.addEventListener('DOMContentLoaded', () => {
    const macroView = document.getElementById('macro-view');
    const microView = document.getElementById('micro-view');
    const interactableWires = document.querySelectorAll('.interactable');
    const backButton = document.getElementById('back-button');
    const electronsContainer = document.getElementById('electrons-container');

    // Estado da Aplicação
    let isZoomed = false;
    let spawnIntervals = [];

    // Funções de Transição de Visualização
    const showMicroView = () => {
        if (isZoomed) return;
        isZoomed = true;
        
        // Transição CSS
        macroView.classList.add('hidden');
        macroView.classList.remove('macro-active');
        microView.classList.remove('hidden');
        
        // Iniciar fluxo de elétrons
        setTimeout(() => {
            startElectrons();
        }, 500); 
    };

    const showMacroView = () => {
        if (!isZoomed) return;
        isZoomed = false;
        
        // Transição CSS
        microView.classList.add('hidden');
        macroView.classList.remove('hidden');
        
        setTimeout(() => {
            macroView.classList.add('macro-active');
        }, 50);

        // Parar elétrons para economizar processamento
        stopElectrons();
    };

    // Assinar Eventos de Clique
    interactableWires.forEach(wire => {
        wire.addEventListener('click', showMicroView);
    });

    backButton.addEventListener('click', showMacroView);

    // Sistema de Animação de Elétrons via JS/WAAPI
    const createElectron = (initialX = null) => {
        if (!isZoomed) return;

        const electron = document.createElement('div');
        electron.classList.add('electron');
        
        const marginY = 20; 
        const containerHeight = electronsContainer.clientHeight;
        const eSize = 24; 
        
        const randomY = marginY + Math.random() * (containerHeight - eSize - (marginY * 2));
        
        electron.style.top = `${randomY}px`;
        
        const startX = initialX !== null ? initialX : -50;
        electron.style.left = `${startX}px`;
        
        const distanceToTravel = electronsContainer.clientWidth - startX + 50;
        
        const speed = 0.3 + (Math.random() * 0.05); 
        const duration = distanceToTravel / speed;
        
        const animation = electron.animate([
            { transform: 'translateX(0)' },
            { transform: `translateX(${distanceToTravel}px)` }
        ], {
            duration: duration,
            easing: 'linear',   
            fill: 'forwards'
        });

        animation.onfinish = () => {
            if(electronsContainer.contains(electron)) {
                electron.remove();
            }
        };

        electronsContainer.appendChild(electron);
    };

    const startElectrons = () => {
        electronsContainer.innerHTML = '';
        
        const numInitialEl = (window.innerWidth < 768) ? 15 : 30; 
        for (let i = 0; i < numInitialEl; i++) {
            const randomX = Math.random() * electronsContainer.clientWidth;
            createElectron(randomX);
        }

        const spawner = setInterval(() => {
            createElectron();
            setTimeout(() => createElectron(), 20); 
        }, 120);
        
        spawnIntervals.push(spawner);
    };

    const stopElectrons = () => {
        spawnIntervals.forEach(clearInterval);
        spawnIntervals = [];
        
        const currentElectrons = electronsContainer.querySelectorAll('.electron');
        currentElectrons.forEach(e => {
            e.style.transition = "opacity 0.3s";
            e.style.opacity = "0";
            setTimeout(() => e.remove(), 300);
        });
    };
});
