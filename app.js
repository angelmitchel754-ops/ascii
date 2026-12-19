const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const upload = document.getElementById("upload");
const detailSlider = document.getElementById("detail");
const speedSlider = document.getElementById("speed");
const colorPicker = document.getElementById("color");
const asciiEl = document.getElementById("ascii");

let particles = [];
let lastImg = null;
let showAscii = false;
let color = "#ffffff";
let usePhotoColor = true; // <-- NEW: keep real photo colors

function resizeCanvas() {
  canvas.width = canvas.clientWidth * 2;
  canvas.height = canvas.clientHeight * 2;
  if (lastImg) buildParticles(lastImg);
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

upload.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => { lastImg = img; buildParticles(img); };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById("replay").onclick = () => lastImg && buildParticles(lastImg);
colorPicker.onchange = () => { color = colorPicker.value; asciiEl.style.color = color; usePhotoColor = false; };
detailSlider.addEventListener("input", () => lastImg && buildParticles(lastImg));

function buildParticles(img) {
  const imgRatio = img.width / img.height;
  const canvasRatio = canvas.width / canvas.height;
  let drawW, drawH, offsetX, offsetY;
  if (imgRatio > canvasRatio) {
    drawW = canvas.width; drawH = canvas.width / imgRatio;
    offsetX = 0; offsetY = (canvas.height - drawH) / 2;
  } else {
    drawH = canvas.height; drawW = canvas.height * imgRatio;
    offsetX = (canvas.width - drawW) / 2; offsetY = 0;
  }

  const W = 280;
  const H = Math.floor(W / imgRatio);
  const off = document.createElement("canvas");
  off.width = W; off.height = H;
  const octx = off.getContext("2d");
  octx.drawImage(img, 0, 0, W, H);
  let data = octx.getImageData(0, 0, W, H).data;

  let min = 255, max = 0;
  let grays = [];
  let colors = []; // <-- NEW: save real colors
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i+1], b = data[i+2];
    const gray = (r + g + b) / 3;
    grays.push(gray);
    colors.push([r, g, b]); // <-- save it
    if (gray < min) min = gray;
    if (gray > max) max = gray;
  }
  const range = Math.max(1, max - min);
  for (let i = 0; i < grays.length; i++) {
    grays[i] = Math.min(255, (grays[i] - min) / range * 255 * 1.4 + 35);
  }

  const sorted = [...grays].sort((a, b) => a-b);
  const threshold = sorted[Math.floor(sorted.length * 0.78)];

  let targets = [];
  const maxP = parseInt(detailSlider.value);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      const gray = grays[idx];
      if (gray > threshold) {
        const strength = (gray - threshold) / (255 - threshold);
        const tx = offsetX + (x / W) * drawW;
        const ty = offsetY + (y / H) * drawH;
        // Brighten the REAL color same as gray
        let [r, g, b] = colors[idx];
        r = Math.min(255, r * 1.4 + 35);
        g = Math.min(255, g * 1.4 + 35);
        b = Math.min(255, b * 1.4 + 35);
        targets.push({
          x: tx, y: ty,
          size: 0.8 + strength * 3.0,
          alpha: 0.25 + strength * 0.75,
          color: `rgb(${r|0},${g|0},${b|0})`
        });
      }
    }
  }

  if (targets.length < 1000) {
    targets = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const gray = grays[idx];
        const tx = offsetX + (x / W) * drawW;
        const ty = offsetY + (y / H) * drawH;
        let [r, g, b] = colors[idx];
        r = Math.min(255, r * 1.4 + 35);
        g = Math.min(255, g * 1.4 + 35);
        b = Math.min(255, b * 1.4 + 35);
        targets.push({ x: tx, y: ty, size: 0.4 + (gray/255)*2.8, alpha: 0.25 + (gray/255)*0.75, color: `rgb(${r|0},${g|0},${b|0})` });
      }
    }
  }

  targets.sort(() => Math.random() - 0.5);
  targets = targets.slice(0, maxP);

  particles = targets.map(t => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    tx: t.x, ty: t.y,
    size: t.size, alpha: t.alpha,
    color: t.color,
    vx: 0, vy: 0,
    delay: Math.random() * 6
  }));

  const CHARS = " .:-=+*#%@";
  let art = "";
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const g = grays[y * W + x];
      art += CHARS[Math.floor(g * CHARS.length / 256)];
    }
    art += "\n";
  }
  asciiEl.textContent = art;
  asciiEl.style.color = color;
}

function animate() {
  requestAnimationFrame(animate);
  ctx.fillStyle = "rgba(0,0,0,0.9)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const speed = parseInt(speedSlider.value) / 10;

  for (let p of particles) {
    if (p.delay > 0) { p.delay--; continue; }
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
        p.x = p.tx; p.y = p.ty;
        p.vx = 0; p.vy = 0;
    } else {
    p.vx = p.vx * 0.78 + dx * 0.18 * speed;
    p.vy = p.vy * 0.78 + dy * 0.18 * speed;
    p.x += p.vx * 5;
    p.y += p.vy * 5;
    }
    // Use REAL photo color, unless user picked a color
    const c = usePhotoColor ? p.color : color;
    ctx.fillStyle = c;
    ctx.shadowBlur = 8;
    ctx.shadowColor = c;
    ctx.globalAlpha = (0.7 + Math.random() * 0.3) * (p.alpha || 1);
    ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}
animate();

document.getElementById("toAscii").onclick = () => {
  showAscii = !showAscii;
  canvas.style.display = showAscii ? "none" : "block";
  asciiEl.style.display = showAscii ? "inline-block" : "none";
  document.getElementById("toAscii").textContent = showAscii ? "Back to Particles" : "Switch to ASCII Text";
};