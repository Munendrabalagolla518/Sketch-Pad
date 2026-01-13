const container = document.getElementById('container');
const mainCanvas = document.getElementById('main-canvas');
const tempCanvas = document.getElementById('temp-canvas');
const mainCtx = mainCanvas.getContext('2d');
const tempCtx = tempCanvas.getContext('2d');

let isDrawing = false;
let startX, startY;
let currentTool = 'brush';
let history = [];
const MAX_HISTORY = 20;

const config = {
    color: '#000000',
    size: 5,
};

function init() {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    container.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    setupToolButtons();
    setupInputs();
    setupActionButtons();
}

function resizeCanvas() {
    const rect = container.getBoundingClientRect();
    const savedImage = mainCanvas.toDataURL();

    [mainCanvas, tempCanvas].forEach(canvas => {
        canvas.width = rect.width;
        canvas.height = rect.height;
    });

    mainCtx.fillStyle = '#ffffff';
    mainCtx.fillRect(0, 0, mainCanvas.width, mainCanvas.height);

    const img = new Image();
    img.src = savedImage;
    img.onload = () => mainCtx.drawImage(img, 0, 0);

    saveState();
}

function handlePointerDown(e) {
    isDrawing = true;

    const rect = mainCanvas.getBoundingClientRect();
    startX = e.clientX - rect.left;
    startY = e.clientY - rect.top;

    mainCtx.beginPath();
    mainCtx.moveTo(startX, startY);
}

function handlePointerMove(e) {
    if (!isDrawing) return;

    const rect = mainCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const pressure = e.pressure || 0.5;
    const brushSize = currentTool === 'brush'
        ? config.size * (pressure * 2)
        : config.size;

    tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);

    if (currentTool === 'brush' || currentTool === 'eraser') {
        mainCtx.globalCompositeOperation =
            currentTool === 'eraser' ? 'destination-out' : 'source-over';

        mainCtx.strokeStyle = config.color;
        mainCtx.lineWidth = brushSize;
        mainCtx.lineCap = 'round';
        mainCtx.lineJoin = 'round';

        mainCtx.lineTo(x, y);
        mainCtx.stroke();
    }
    else if (currentTool === 'rect') {
        tempCtx.strokeStyle = config.color;
        tempCtx.lineWidth = config.size;
        tempCtx.strokeRect(startX, startY, x - startX, y - startY);
    }
    else if (currentTool === 'circle') {
        const radius = Math.sqrt(
            Math.pow(x - startX, 2) + Math.pow(y - startY, 2)
        );

        tempCtx.strokeStyle = config.color;
        tempCtx.lineWidth = config.size;
        tempCtx.beginPath();
        tempCtx.arc(startX, startY, radius, 0, Math.PI * 2);
        tempCtx.stroke();
    }
}

function handlePointerUp() {
    if (!isDrawing) return;

    isDrawing = false;

    if (currentTool === 'rect' || currentTool === 'circle') {
        mainCtx.globalCompositeOperation = 'source-over';
        mainCtx.drawImage(tempCanvas, 0, 0);
        tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
    }

    saveState();
}

function saveState() {
    if (history.length >= MAX_HISTORY) history.shift();
    history.push(mainCanvas.toDataURL());
}

function undo() {
    if (history.length > 1) {
        history.pop();
        const img = new Image();
        img.src = history[history.length - 1];

        img.onload = () => {
            mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
            mainCtx.drawImage(img, 0, 0);
        };
    }
}

function setupToolButtons() {
    const tools = ['btn-brush', 'btn-eraser', 'btn-rect', 'btn-circle'];

    tools.forEach(id => {
        document.getElementById(id).onclick = (e) => {
            tools.forEach(t => document.getElementById(t).classList.remove('active'));
            e.target.classList.add('active');
            currentTool = id.replace('btn-', '');
        };
    });
}

function setupInputs() {
    document.getElementById('color-picker').oninput =
        e => config.color = e.target.value;

    document.getElementById('size-slider').oninput = e => {
        config.size = e.target.value;
        document.getElementById('size-val').innerText = e.target.value;
    };
}

function setupActionButtons() {
    document.getElementById('btn-undo').onclick = undo;

    document.getElementById('btn-clear').onclick = () => {
        mainCtx.fillStyle = '#ffffff';
        mainCtx.fillRect(0, 0, mainCanvas.width, mainCanvas.height);
        saveState();
    };

    document.getElementById('btn-save').onclick = () => {
        const link = document.createElement('a');
        link.download = 'sketch.png';
        link.href = mainCanvas.toDataURL('image/png');
        link.click();
    };
}

init();
