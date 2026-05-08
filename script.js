// Variables globales
const canvas = document.getElementById('rouletteCanvas');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spinBtn');
const resetBtn = document.getElementById('resetBtn');
const modal = document.getElementById('modal');
const closeBtn = document.getElementById('closeBtn');
const modalImage = document.getElementById('modalImage');
const audioGiro = document.getElementById('audioGiro');

let images = [];
let imagePaths = [];
let isSpinning = false;
let currentRotation = 0;

// Lista de imágenes
const imageFiles = [
    'MIJAL CONTENTA.jpg.jpeg',
    'MIJAL ENOJADA.jpg.jpeg',
    'MIJAL LLORANDO.jpg.jpeg',
    'MIJAL QUIERE.jpg.jpeg',
    'URI CANSADO.jpg.jpeg',
    'URI LLORANDO.jpg.jpeg',
    'URI RIENDO.jpg.jpeg'
];

// Colores para cada segmento
const colors = [
    '#FF6B6B',  // Rojo
    '#4ECDC4',  // Turquesa
    '#FFE66D',  // Amarillo
    '#95E1D3',  // Menta
    '#F38181',  // Rosa
    '#AA96DA',  // Púrpura
    '#FCBAD3'   // Rosa claro
];

// Inicializar canvas
function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    drawRoulette();
}

// Cargar imágenes
async function loadImages() {
    images = [];
    imagePaths = [];
    
    for (const file of imageFiles) {
        const img = new Image();
        img.src = `images/${file}`;
        await new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
        });
        images.push(img);
        imagePaths.push(`images/${file}`);
    }
    
    resizeCanvas();

}

// Dibujar la ruleta
function drawRoulette() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 5;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((currentRotation * Math.PI) / 180);

    const sliceAngle = 360 / images.length;

    images.forEach((img, index) => {
        const startAngle = index * sliceAngle;
        const endAngle = (index + 1) * sliceAngle;

        // Dibujar fondo del segmento
        ctx.beginPath();
        ctx.arc(0, 0, radius, (startAngle * Math.PI) / 180, (endAngle * Math.PI) / 180);
        ctx.lineTo(0, 0);
        ctx.fillStyle = colors[index];
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Dibujar imagen
        if (img.complete) {
            const midAngle = ((startAngle + endAngle) / 2 * Math.PI) / 180;
            const imgDistance = radius * 0.65;
            const imgX = Math.cos(midAngle) * imgDistance;
            const imgY = Math.sin(midAngle) * imgDistance;
            const imgSize = radius * 0.35;

            ctx.save();
            ctx.translate(imgX, imgY);
            ctx.rotate(midAngle + Math.PI / 2);
            ctx.drawImage(img, -imgSize / 2, -imgSize / 2, imgSize, imgSize);
            ctx.restore();
        }

    });

    ctx.restore();
}

// Girar la ruleta
async function spin() {
    if (isSpinning || images.length === 0) return;

    isSpinning = true;
    spinBtn.disabled = true;
    
    // Reproducir audio de giro
    audioGiro.volume = 1.0; // Volumen máximo
    audioGiro.currentTime = 0;
    audioGiro.play().catch(err => console.log('Audio de giro no disponible:', err));

    const spins = 5;
    const randomDegrees = Math.random() * 360;
    const totalRotation = spins * 360 + randomDegrees;

    let startRotation = currentRotation;
    let endRotation = currentRotation + totalRotation;
    let startTime = Date.now();
    const duration = 4000; // 4 segundos

    function animate() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function (ease-out)
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        
        currentRotation = startRotation + totalRotation * easeProgress;
        drawRoulette();

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            currentRotation = endRotation % 360;
            drawRoulette();
            onSpinComplete();
            isSpinning = false;
            if (images.length > 0) {
                spinBtn.disabled = false;
            }
        }
    }

    requestAnimationFrame(animate);
}

// Cuando termina el giro
function onSpinComplete() {
    const sliceAngle = 360 / images.length;
    // La flechita está en la parte superior (270° en canvas)
    let angleAtPointer = (270 - (currentRotation % 360)) % 360;
    if (angleAtPointer < 0) angleAtPointer += 360;
    const selectedIndex = Math.floor(angleAtPointer / sliceAngle) % images.length;

    // Mostrar modal con imagen
    showModal(selectedIndex);

    // Remover imagen
    setTimeout(() => {
        images.splice(selectedIndex, 1);
        imagePaths.splice(selectedIndex, 1);
        colors.splice(selectedIndex, 1);
        
        if (images.length > 0) {
            currentRotation = 0;
            drawRoulette();
            spinBtn.disabled = false;
        } else {
            spinBtn.disabled = true;
        }
    }, 1500);
}

// Mostrar modal
function showModal(index) {
    modalImage.src = imagePaths[index];
    modal.classList.add('active');
}

// Cerrar modal
function closeModal() {
    modal.classList.remove('active');
}

// Variables para el arrastre
let isDragging = false;
let dragStartAngle = 0;
let dragLastAngle = 0;
let dragLastTime = 0;
let dragVelocity = 0;
let lastRotation = 0;

// Obtener ángulo desde el centro del canvas
function getAngleFromCenter(e) {
    const rect = canvas.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const x = e.clientX - rect.left - centerX;
    const y = e.clientY - rect.top - centerY;
    return Math.atan2(y, x) * 180 / Math.PI;
}

// Mouse down - comenzar arrastre
canvas.addEventListener('mousedown', (e) => {
    if (isSpinning) return;
    isDragging = true;
    dragStartAngle = getAngleFromCenter(e);
    dragLastAngle = dragStartAngle;
    dragLastTime = Date.now();
    dragVelocity = 0;
    lastRotation = currentRotation;
    spinBtn.style.pointerEvents = 'none';
});

// Mouse move - arrastrar ruleta
document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const currentAngle = getAngleFromCenter(e);
    const angleDelta = currentAngle - dragStartAngle;
    currentRotation = lastRotation + angleDelta;
    
    const now = Date.now();
    const timeDelta = now - dragLastTime;
    
    if (timeDelta > 0) {
        const angleDelta2 = currentAngle - dragLastAngle;
        dragVelocity = (angleDelta2 / timeDelta) * 16; // Normalizar a 60fps
    }
    
    dragLastAngle = currentAngle;
    dragLastTime = now;
    
    drawRoulette();
});

// Mouse up - soltar y aplicar inercia
document.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    spinBtn.style.pointerEvents = 'auto';
    
    // Si hay velocidad suficiente, aplicar inercia
    if (Math.abs(dragVelocity) > 2) {
        applyInertia(dragVelocity);
    }
});

// Aplicar inercia (deceleración gradual)
function applyInertia(initialVelocity) {
    isSpinning = true;
    spinBtn.disabled = true;
    
    // Reproducir audio de giro
    audioGiro.currentTime = 0;
    audioGiro.play().catch(err => console.log('Audio de giro no disponible:', err));
    
    let velocity = 8; // Velocidad inicial constante para giro automático (más baja)
    const acceleration = 1.05; // Factor de aceleración (más lento)
    const maxVelocity = 20; // Velocidad máxima (mucho más baja)
    let currentRotation_start = currentRotation;
    let startTime = Date.now();
    const transitionDuration = 500; // 500ms para transición suave
    
    function animateInertia() {
        const now = Date.now();
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / transitionDuration, 1);
        
        // Transición suave: de velocidad del usuario a velocidad automática acelerada
        if (progress < 1) {
            // Durante la transición, interpolar entre velocidad del usuario y velocidad automática
            const currentVelAuto = Math.min(velocity * Math.pow(acceleration, (elapsed / 100)), maxVelocity);
            velocity = initialVelocity * (1 - progress) + currentVelAuto * progress;
        } else {
            // Después de transición, solo acelerar
            velocity = Math.min(velocity * acceleration, maxVelocity);
        }
        
        currentRotation += velocity;
        drawRoulette();
        
        // Continuar hasta alcanzar velocidad máxima y decelerar
        if (velocity < maxVelocity || progress < 1) {
            requestAnimationFrame(animateInertia);
        } else {
            // Ahora desacelerar para frenar
            decelerateSpin();
        }
    }
    
    requestAnimationFrame(animateInertia);
}

// Desacelerar el giro hasta parar
function decelerateSpin() {
    let velocity = 20; // Velocidad máxima
    const friction = 0.97; // Factor de fricción (más alto = más lento)
    const minVelocity = 0.1;
    
    function animateDeceleration() {
        velocity *= friction;
        currentRotation += velocity;
        drawRoulette();
        
        if (Math.abs(velocity) > minVelocity) {
            requestAnimationFrame(animateDeceleration);
        } else {
            currentRotation = currentRotation % 360;
            if (currentRotation < 0) currentRotation += 360;
            drawRoulette();
            onSpinComplete();
            isSpinning = false;
            if (images.length > 0) {
                spinBtn.disabled = false;
            }
        }
    }
    
    requestAnimationFrame(animateDeceleration);
}

// Event listeners
spinBtn.addEventListener('click', spin);
resetBtn.addEventListener('click', reset);
closeBtn.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

// Soporte para touch
canvas.addEventListener('touchstart', (e) => {
    if (isSpinning) return;
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
});

document.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    document.dispatchEvent(mouseEvent);
});

document.addEventListener('touchend', (e) => {
    const mouseEvent = new MouseEvent('mouseup', {});
    document.dispatchEvent(mouseEvent);
});

// Reiniciar
function reset() {
    if (isSpinning) return;
    currentRotation = 0;

    loadImages();
    spinBtn.disabled = false;
    closeModal();
}

// Redimensionar canvas al cambiar el tamaño de la ventana
window.addEventListener('resize', resizeCanvas);

// Inicializar
loadImages();
