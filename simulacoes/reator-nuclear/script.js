document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const rodControl = document.getElementById('rod-control');
    const rodPercent = document.getElementById('rod-percent');
    const tempValue = document.getElementById('temp-value');
    const powerValue = document.getElementById('power-value');
    const neutronValue = document.getElementById('neutron-value');
    const tempBar = document.getElementById('temp-bar');
    const powerBar = document.getElementById('power-bar');
    const stabilityStatus = document.getElementById('stability-status');
    const logContent = document.getElementById('log-content');
    const alarmOverlay = document.getElementById('alarm-overlay');
    const cherenkovGlow = document.getElementById('cherenkov-glow');
    const rods = document.querySelectorAll('.rod');
    const tempCard = document.getElementById('temp-card');

    // Simulation Variables
    let temperature = 300; // Celsius
    let targetTemp = 300;
    let power = 0; // Megawatts
    let neutronFlux = 1.0; // k-effective
    let isMeltdown = false;
    let rodPosition = 10; // 0 (in) to 100 (out)

    // Operation Log
    function addLog(msg, type = 'system') {
        const div = document.createElement('div');
        div.className = `log-entry ${type}`;
        div.textContent = `> ${msg}`;
        logContent.prepend(div);
        
        // Keep logs clean
        if (logContent.children.length > 15) {
            logContent.removeChild(logContent.lastChild);
        }
    }

    function updateSimulation() {
        if (isMeltdown) return;

        rodPosition = parseInt(rodControl.value);
        rodPercent.textContent = `${rodPosition}%`;

        // Update Rod Visuals (TranslateY 0 to -100%)
        rods.forEach(rod => {
            rod.style.transform = `translateY(${-rodPosition}%)`;
        });

        // 1. Neutron Physics (Simple K-eff model)
        // Equilibrium usually around rodPosition 50%
        neutronFlux = 0.8 + (rodPosition / 50) * 0.4; // Ranges from 0.8 to 1.6
        neutronValue.textContent = `${neutronFlux.toFixed(3)} k`;
        
        // Cherenkov Glow intensity based on neutron flux
        const glowOpacity = Math.max(0.1, (neutronFlux - 0.8) / 0.8);
        cherenkovGlow.style.opacity = glowOpacity;

        // 2. Heat Generation (Física de Acidente)
        // Sem barras (rodPosition alta), o calor deve subir sem parar.
        const heatProduction = (neutronFlux - 1.05) * 60; // Aumentado de 25 para 60
        const cooling = temperature > 300 ? (temperature - 100) / 80 : 0; // Resfriamento reduzido pela metade
        
        temperature += heatProduction - cooling;
        if (temperature < 150) temperature = 150; // Mínimo ambiente

        // 3. Power Generation (Output)
        // Optimized range 700 - 1000 °C
        if (temperature > 500) {
            power = Math.floor((temperature - 500) * 1.5);
        } else {
            power = 0;
        }
        
        // Maximum safety limits
        if (temperature > 1500 && !isMeltdown) triggerMeltdown();

        // 4. Update UI
        tempValue.textContent = `${Math.floor(temperature)}°C`;
        powerValue.textContent = `${power} MW`;

        const tempPercent = Math.min(100, (temperature / 1500) * 100);
        tempBar.style.width = `${tempPercent}%`;
        
        const powerPercent = Math.min(100, (power / 1500) * 100);
        powerBar.style.width = `${powerPercent}%`;

        // UI States
        if (temperature > 1000) {
            tempCard.classList.add('critical');
            stabilityStatus.textContent = "CRÍTICO";
            stabilityStatus.className = "status-tag critical";
            alarmOverlay.style.display = "block";
            if (Math.random() < 0.1) addLog("ALERTA: Superaquecimento do núcleo!", "crit");
        } else {
            tempCard.classList.remove('critical');
            stabilityStatus.textContent = temperature > 600 ? "ESTÁVEL" : "BAIXA CARGA";
            stabilityStatus.className = "status-tag stable";
            alarmOverlay.style.display = "none";
        }
    }

    function triggerMeltdown() {
        isMeltdown = true;
        addLog("CRÍTICO: DERRETIMENTo Do NÚCLEo!", "crit");
        addLog("FoRE EVACUAR IMEDIATAMENTE!", "crit");
        document.body.classList.add('meltdown');
        alarmOverlay.style.animation = "alarm-pulse 0.2s infinite alternate";
        
        setTimeout(() => {
            alert("MELTDOWN DO REATOR! A usina foi perdida.");
            location.reload();
        }, 3000);
    }

    // Controls
    rodControl.addEventListener('input', () => {
        const pos = rodControl.value;
        if (pos > 80) addLog("Aviso: Fluxo neutrônico positivo.", "warn");
        if (pos < 20) addLog("Aviso: Scram parcial detectado.");
    });

    // Run interval
    setInterval(updateSimulation, 100);
    addLog("Comando Rod-System online.");
    addLog("Sensores térmicos recalibrados.");
});
