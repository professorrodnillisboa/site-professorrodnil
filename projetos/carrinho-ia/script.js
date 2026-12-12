// DOM Elements
const btnConnect = document.getElementById('btnConnect');
const connStatus = document.getElementById('connStatus');
const led = connStatus.querySelector('.led');
const statusText = connStatus.querySelector('span');

const btnStartAI = document.getElementById('btnStartAI');
const btnStopAI = document.getElementById('btnStopAI');
const blockDistInput = document.getElementById('blockDist');
const aiModeSelect = document.getElementById('aiMode');

const sensorVal = document.getElementById('sensorVal');
const stateVal = document.getElementById('stateVal');
const serialConsole = document.getElementById('serialConsole');
const manualControls = document.getElementById('manualControls');

// Web Serial Variables
let port;
let reader;
let writer;
let isConnected = false;
let keepReading = true;

// Variáveis da IA e Mapeamento
let isRunning = false;
let currentDistance = 400; // cm
let robotPos = { x: 250, y: 400 }; // Centro inferior do canvas (500x500)
let robotDir = 0; // 0=Norte(Cima), 90=Leste(Direita), 180=Sul, 270=Oeste
let mapCtx = document.getElementById('mazeCanvas').getContext('2d');
const stepSize = 10; // Pixels por movimento 'F'

// Desenhar o mapa base
function clearMap() {
    mapCtx.fillStyle = '#000';
    mapCtx.fillRect(0, 0, 500, 500);
    // Desenhar Grid estilo radar
    mapCtx.strokeStyle = 'rgba(0, 255, 0, 0.1)';
    mapCtx.lineWidth = 1;
    for(let i=0; i<500; i+=25) {
        mapCtx.beginPath(); mapCtx.moveTo(i, 0); mapCtx.lineTo(i, 500); mapCtx.stroke();
        mapCtx.beginPath(); mapCtx.moveTo(0, i); mapCtx.lineTo(500, i); mapCtx.stroke();
    }
    robotPos = { x: 250, y: 400 };
    robotDir = 0;
    drawRobot();
}

function drawRobot() {
    mapCtx.fillStyle = '#ec4899'; // Roxo/Pink pro robô
    mapCtx.beginPath();
    mapCtx.arc(robotPos.x, robotPos.y, 5, 0, Math.PI * 2);
    mapCtx.fill();
}

function drawWall(distance) {
    // Desenhar uma parede detectada à frente
    if (distance > 100) return; // ignora paredes muito longe (ou 400 = infinito)
    
    // Converter px
    const distPx = distance * 2; // ex: 20cm = 40px na tela
    let wx = robotPos.x;
    let wy = robotPos.y;

    if (robotDir === 0) wy -= distPx;
    if (robotDir === 90) wx += distPx;
    if (robotDir === 180) wy += distPx;
    if (robotDir === 270) wx -= distPx;

    mapCtx.fillStyle = '#06b6d4'; // Parede detectada
    mapCtx.fillRect(wx - 5, wy - 5, 10, 10);
}

function logSerial(msg, type) {
    const div = document.createElement('div');
    div.className = `log ${type}`;
    div.textContent = msg;
    serialConsole.appendChild(div);
    serialConsole.scrollTop = serialConsole.scrollHeight;
}

// ---- WEB SERIAL API ----
async function connectSerial() {
    try {
        port = await navigator.serial.requestPort();
        await port.open({ baudRate: 9600 });
        
        isConnected = true;
        led.className = 'led on';
        statusText.textContent = 'Conectado';
        btnConnect.style.display = 'none';
        btnStartAI.disabled = false;
        
        logSerial('Arduino conectado na porta serial.', 'system');
        
        // Configurar Leitura contínua
        const textDecoder = new TextDecoderStream();
        const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
        reader = textDecoder.readable.getReader();
        
        // Configurar Escrita
        const textEncoder = new TextEncoderStream();
        const writableStreamClosed = textEncoder.readable.pipeTo(port.writable);
        writer = textEncoder.writable.getWriter();

        readLoop();
    } catch (e) {
        console.error(e);
        logSerial('Erro ao conectar: ' + e, 'system');
    }
}

async function readLoop() {
    let buffer = "";
    while (port.readable && keepReading) {
        try {
            const { value, done } = await reader.read();
            if (done) break;
            
            buffer += value;
            const lines = buffer.split('\n');
            buffer = lines.pop(); // Guarda a parte incompleta
            
            for (let line of lines) {
                line = line.trim();
                if (line.length > 0) {
                    processArduinoData(line);
                }
            }
        } catch (error) {
            console.error(error);
            break;
        }
    }
}

async function sendCommand(cmd) {
    if (!isConnected || !writer) return;
    logSerial(`-> Enviando Comando: ${cmd}`, 'tx');
    await writer.write(cmd);
}

// ---- INTELIGÊNCIA ARTIFICIAL ----
let isProcessingStep = false; // flag para sincronizar leitura e ação

function processArduinoData(data) {
    const dist = parseFloat(data);
    if (!isNaN(dist)) {
        currentDistance = dist;
        sensorVal.textContent = dist.toFixed(1);
        drawWall(dist);
        logSerial(`<- Sensor: ${dist}cm`, 'rx');
        
        // Se a IA estiver ligada e não estivermos no meio de um passo, executa um "ciclo de pensamento"
        if (isRunning && !isProcessingStep) {
            aiThinkAndAct();
        }
    }
}

async function aiThinkAndAct() {
    isProcessingStep = true;
    const blockDist = parseFloat(blockDistInput.value);
    const mode = aiModeSelect.value;
    
    // Decide
    if (currentDistance <= blockDist) {
        // Objeto muito perto -> Bloqueado
        stateVal.textContent = 'Bloqueado. Girando...';
        stateVal.style.color = '#ef4444'; // vermelho
        
        if (mode === 'wall_follower') {
            await sendCommand('R'); // Gira 90 graus direita
            robotDir = (robotDir + 90) % 360;
        } else if (mode === 'random') {
            const cmd = Math.random() > 0.5 ? 'R' : 'L';
            await sendCommand(cmd);
            robotDir = (robotDir + (cmd === 'R' ? 90 : -90) + 360) % 360;
        }
    } else {
        // Caminho livre
        stateVal.textContent = 'Avançando';
        stateVal.style.color = '#10b981'; // verde
        
        await sendCommand('F');
        
        // Atualizar Posição Virtual
        if (robotDir === 0) robotPos.y -= stepSize;
        if (robotDir === 90) robotPos.x += stepSize;
        if (robotDir === 180) robotPos.y += stepSize;
        if (robotDir === 270) robotPos.x -= stepSize;
        
        // Desenha traço verde por onde andou
        drawRobot();
    }
    
    // Aguarda o robô físico terminar o movimento (o delay do arduino) + margem
    setTimeout(() => {
        isProcessingStep = false;
    }, 500); 
}

// Listeners UI
btnConnect.addEventListener('click', connectSerial);

btnStartAI.addEventListener('click', () => {
    if (aiModeSelect.value === 'manual') return;
    isRunning = true;
    btnStartAI.disabled = true;
    btnStopAI.disabled = false;
    stateVal.textContent = 'Rodando...';
    logSerial('IA Iniciada.', 'system');
});

btnStopAI.addEventListener('click', () => {
    isRunning = false;
    btnStartAI.disabled = false;
    btnStopAI.disabled = true;
    stateVal.textContent = 'Pausado';
    logSerial('IA Pausada.', 'system');
});

document.getElementById('btnClearMap').addEventListener('click', clearMap);

aiModeSelect.addEventListener('change', (e) => {
    if (e.target.value === 'manual') {
        manualControls.style.display = 'flex';
        isRunning = false;
        btnStartAI.disabled = true;
        btnStopAI.disabled = true;
        stateVal.textContent = 'Modo Manual';
    } else {
        manualControls.style.display = 'none';
        btnStartAI.disabled = !isConnected;
        btnStopAI.disabled = !isRunning;
    }
});

// Controles Manuais
document.getElementById('btnUp').addEventListener('click', () => sendCommand('F'));
document.getElementById('btnLeft').addEventListener('click', () => sendCommand('L'));
document.getElementById('btnRight').addEventListener('click', () => sendCommand('R'));

// Initialize Map
clearMap();
