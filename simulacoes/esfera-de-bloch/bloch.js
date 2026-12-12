// Configuração da cena Three.js para a Esfera de Bloch
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

// Câmera
const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
camera.position.set(3, 2, 4);
camera.lookAt(0, 0, 0);

// Renderizador
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// Controles de Órbita (simples interação com o mouse)
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };

renderer.domElement.addEventListener('mousedown', () => { isDragging = true; });
renderer.domElement.addEventListener('mouseup', () => { isDragging = false; });
renderer.domElement.addEventListener('mouseleave', () => { isDragging = false; });
renderer.domElement.addEventListener('mousemove', (e) => {
    if (isDragging) {
        const deltaMove = {
            x: e.offsetX - previousMousePosition.x,
            y: e.offsetY - previousMousePosition.y
        };

        const rotationSpeed = 0.01;
        scene.rotation.y += deltaMove.x * rotationSpeed;
        scene.rotation.x += deltaMove.y * rotationSpeed;
    }
    previousMousePosition = { x: e.offsetX, y: e.offsetY };
});

// ----- ELEMENTOS DA ESFERA DE BLOCH -----

// 1. Esfera (Wireframe/Transparente)
const radius = 2;
const sphereGeometry = new THREE.SphereGeometry(radius, 32, 32);
const sphereMaterial = new THREE.MeshBasicMaterial({ 
    color: 0x1f6feb, 
    wireframe: true, 
    transparent: true, 
    opacity: 0.15 
});
const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
scene.add(sphere);

// Equador
const equatorGeometry = new THREE.RingGeometry(radius, radius + 0.02, 64);
const equatorMaterial = new THREE.MeshBasicMaterial({ color: 0x58a6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.5 });
const equator = new THREE.Mesh(equatorGeometry, equatorMaterial);
equator.rotation.x = Math.PI / 2;
scene.add(equator);

// Meridianos principais
const meridianGeometry = new THREE.RingGeometry(radius, radius + 0.02, 64);
const meridianMaterial = new THREE.MeshBasicMaterial({ color: 0x58a6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.3 });
const meridian1 = new THREE.Mesh(meridianGeometry, meridianMaterial);
scene.add(meridian1);

const meridian2 = new THREE.Mesh(meridianGeometry, meridianMaterial);
meridian2.rotation.y = Math.PI / 2;
scene.add(meridian2);

// 2. Eixos (X, Y, Z) - Na Esfera de Bloch, Z é para cima (|0>) e para baixo (|1>)
function createAxis(color, length, rotation) {
    const material = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.6 });
    const points = [];
    points.push(new THREE.Vector3(0, -length, 0));
    points.push(new THREE.Vector3(0, length, 0));
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geometry, material);
    
    if (rotation) {
        line.rotation.x = rotation.x || 0;
        line.rotation.y = rotation.y || 0;
        line.rotation.z = rotation.z || 0;
    }
    return line;
}

// Eixo Z (Y no Three.js) - Verde/Vermelho
const axisZ = createAxis(0x8b949e, radius * 1.2);
scene.add(axisZ);

// Eixo X (X no Three.js)
const axisX = createAxis(0x8b949e, radius * 1.2, { z: Math.PI / 2 });
scene.add(axisX);

// Eixo Y (Z no Three.js)
const axisY = createAxis(0x8b949e, radius * 1.2, { x: Math.PI / 2 });
scene.add(axisY);

// Rótulos (|0>, |1>, x, y) criados com sprites
function createLabel(text, position, colorStr) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 128;
    context.font = "Bold 60px monospace";
    context.fillStyle = colorStr;
    context.textAlign = "center";
    context.fillText(text, 128, 80);
    
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(position);
    sprite.scale.set(1, 0.5, 1);
    scene.add(sprite);
    return sprite;
}

createLabel("|0⟩", new THREE.Vector3(0, radius * 1.15, 0), "#7ee787");
createLabel("|1⟩", new THREE.Vector3(0, -radius * 1.15, 0), "#ff7b72");
createLabel("x", new THREE.Vector3(radius * 1.15, 0, 0), "#8b949e");
createLabel("y", new THREE.Vector3(0, 0, radius * 1.15), "#8b949e");

// 3. Vetor de Estado |psi>
const vectorMaterial = new THREE.LineBasicMaterial({ color: 0xd29922, linewidth: 3 });
const vectorGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, radius, 0)
]);
const stateVector = new THREE.Line(vectorGeometry, vectorMaterial);
scene.add(stateVector);

// Ponta do vetor (pequena esfera)
const pointGeometry = new THREE.SphereGeometry(0.1, 16, 16);
const pointMaterial = new THREE.MeshBasicMaterial({ color: 0xd29922 });
const statePoint = new THREE.Mesh(pointGeometry, pointMaterial);
scene.add(statePoint);

// Função de atualização exposta globalmente
window.updateBlochVector = function(theta, phi) {
    // Mapeamento:
    // Bloch Z = Three.js Y (cos(theta))
    // Bloch X = Three.js X (sin(theta) * cos(phi))
    // Bloch Y = Three.js Z (sin(theta) * sin(phi))
    
    const x = radius * Math.sin(theta) * Math.cos(phi);
    const y = radius * Math.cos(theta);
    const z = radius * Math.sin(theta) * Math.sin(phi);
    
    const endPoint = new THREE.Vector3(x, y, z);
    
    // Atualizar linha
    const positions = stateVector.geometry.attributes.position.array;
    positions[3] = x;
    positions[4] = y;
    positions[5] = z;
    stateVector.geometry.attributes.position.needsUpdate = true;
    
    // Atualizar ponta
    statePoint.position.copy(endPoint);
};

// Loop de animação
function animate() {
    requestAnimationFrame(animate);
    
    // Rotação suave da cena como um todo para dar um efeito 3D contínuo
    // scene.rotation.y += 0.002;
    
    renderer.render(scene, camera);
}

// Tratar redimensionamento
window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
});

// Iniciar animação
animate();
