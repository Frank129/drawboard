const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const brushSizeInput = document.getElementById('brushSize');
const undoBtn = document.getElementById('undoBtn');
const clearBtn = document.getElementById('clearBtn');
const exportBtn = document.getElementById('exportBtn');

let tool = 'pen';
let color = '#f5f5f0';
let brushSize = 4;
let drawing = false;
let lastX = 0;
let lastY = 0;
let history = [];
let historyIndex = -1;

function resizeCanvas() {
  const wrap = canvas.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const w = wrap.clientWidth;
  const h = Math.round(w * 9 / 16);
  const imageData = historyIndex >= 0 ? history[historyIndex] : null;

  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  drawBoardBg();
  if (imageData) {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, w, h);
    };
    img.src = imageData;
  }
}

function drawBoardBg() {
  const w = canvas.width / (window.devicePixelRatio || 1);
  const h = canvas.height / (window.devicePixelRatio || 1);
  ctx.fillStyle = '#1e3a2f';
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = 0.04;
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#fff' : '#000';
    ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
  }
  ctx.globalAlpha = 1;
}

function saveState() {
  history = history.slice(0, historyIndex + 1);
  history.push(canvas.toDataURL('image/png'));
  if (history.length > 50) history.shift();
  historyIndex = history.length - 1;
}

function restoreState(index) {
  if (index < 0) {
    drawBoardBg();
    return;
  }
  const img = new Image();
  img.onload = () => {
    const w = canvas.width / (window.devicePixelRatio || 1);
    const h = canvas.height / (window.devicePixelRatio || 1);
    drawBoardBg();
    ctx.drawImage(img, 0, 0, w, h);
  };
  img.src = history[index];
}

function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: clientX - rect.left,
    y: clientY - rect.top
  };
}

function startDraw(e) {
  e.preventDefault();
  drawing = true;
  const pos = getPos(e);
  lastX = pos.x;
  lastY = pos.y;
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = brushSize;
  if (tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = brushSize * 0.3;
  }
  ctx.lineTo(lastX, lastY);
  ctx.stroke();
}

function draw(e) {
  if (!drawing) return;
  e.preventDefault();
  const pos = getPos(e);
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
  lastX = pos.x;
  lastY = pos.y;
}

function endDraw() {
  if (!drawing) return;
  drawing = false;
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = 'source-over';
  saveState();
}

document.querySelectorAll('.tool-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    tool = btn.dataset.tool;
  });
});

document.querySelectorAll('.color-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    color = btn.dataset.color;
    tool = 'pen';
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-tool="pen"]').classList.add('active');
  });
});

brushSizeInput.addEventListener('input', () => {
  brushSize = +brushSizeInput.value;
});

undoBtn.addEventListener('click', () => {
  if (historyIndex > 0) {
    historyIndex--;
    restoreState(historyIndex);
  } else if (historyIndex === 0) {
    historyIndex = -1;
    restoreState(-1);
  }
});

clearBtn.addEventListener('click', () => {
  drawBoardBg();
  saveState();
});

exportBtn.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = 'blackboard-' + Date.now() + '.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
});

canvas.addEventListener('mousedown', startDraw);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', endDraw);
canvas.addEventListener('mouseleave', endDraw);
canvas.addEventListener('touchstart', startDraw, { passive: false });
canvas.addEventListener('touchmove', draw, { passive: false });
canvas.addEventListener('touchend', endDraw);

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
saveState();
