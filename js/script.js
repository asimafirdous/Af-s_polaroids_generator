// Simple Polaroid generator (client-side only)
const photo1Input = document.getElementById('photo1');
const photo2Input = document.getElementById('photo2');
const generateBtn = document.getElementById('generate');
const downloadBtn = document.getElementById('download');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const presetSelect = document.getElementById('preset');
const blurSlider = document.getElementById('blur');
const grainSlider = document.getElementById('grain');

let img1 = new Image();
let img2 = new Image();
let loaded1 = false;
let loaded2 = false;

function loadFile(file, img, cb){
  if(!file) return cb && cb(false);
  const reader = new FileReader();
  reader.onload = (e) => {
    img.src = e.target.result;
    img.onload = ()=> cb && cb(true);
  };
  reader.readAsDataURL(file);
}

photo1Input.addEventListener('change', e => {
  loadFile(e.target.files[0], img1, ok => loaded1 = ok);
});
photo2Input.addEventListener('change', e => {
  loadFile(e.target.files[0], img2, ok => loaded2 = ok);
});

presetSelect.addEventListener('change', applyPreset);
function applyPreset(){
  // Only polaroid preset remains
  const p = presetSelect.value;
  if(p === 'polaroid'){ 
    blurSlider.value = 0.6; 
    grainSlider.value = 0.35; 
  }
}

// utility: draw image with "cover" cropping behavior
function drawImageCover(image, dx, dy, dWidth, dHeight){
  if(!image || !image.naturalWidth) return;
  const sw = image.naturalWidth;
  const sh = image.naturalHeight;
  const sRatio = sw/sh;
  const dRatio = dWidth/dHeight;
  if(sRatio > dRatio){
    const newSw = sh * dRatio;
    const sx = (sw - newSw)/2;
    ctx.drawImage(image, sx, 0, newSw, sh, dx, dy, dWidth, dHeight);
  } else {
    const newSh = sw / dRatio;
    const sy = (sh - newSh)/2;
    ctx.drawImage(image, 0, sy, sw, newSh, dx, dy, dWidth, dHeight);
  }
}

function addGrain(w, h, intensity){
  const small = document.createElement('canvas');
  const s = 256;
  small.width = s; small.height = s;
  const gctx = small.getContext('2d');
  const id = gctx.createImageData(s,s);
  for(let i=0;i<id.data.length;i+=4){
    const v = Math.random()*255;
    id.data[i] = v;
    id.data[i+1] = v;
    id.data[i+2] = v;
    id.data[i+3] = Math.random()*255*0.12;
  }
  gctx.putImageData(id,0,0);
  ctx.globalAlpha = intensity;
  ctx.drawImage(small, 0,0, w,h);
  ctx.globalAlpha = 1;
}

function addLightLeak(cx, cy, maxRadius){
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRadius);
  grad.addColorStop(0, 'rgba(255,120,100,0.12)');
  grad.addColorStop(0.5, 'rgba(255,120,180,0.06)');
  grad.addColorStop(1, 'rgba(255,120,180,0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-over';
}

function addScratches(w,h){
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  for(let i=0;i<10;i++){
    ctx.beginPath();
    const y = Math.random()*h;
    ctx.moveTo(0,y);
    const x2 = w;
    ctx.bezierCurveTo(w*0.25, y+(Math.random()*40-20), w*0.75, y+(Math.random()*40-20), x2, y+(Math.random()*4-2));
    ctx.stroke();
  }
  ctx.restore();
}

function generatePolaroid(){
  if(!loaded1 && !loaded2){
    alert('Please upload at least one photo.');
    return;
  }

  const W = 1200;
  const H = 1500;
  canvas.width = W;
  canvas.height = H;

  const left = 60, right = 60, top = 60, bottom = 200;
  const innerX = left, innerY = top;
  const innerW = W - left - right;
  const innerH = H - top - bottom;

  ctx.fillStyle = '#f6f6f4';
  ctx.fillRect(0,0,W,H);

  const g = ctx.createLinearGradient(innerX, innerY, innerX, innerY + innerH);
  g.addColorStop(0, '#e9e7e8');
  g.addColorStop(1, '#d8d6d9');
  ctx.fillStyle = g;
  ctx.fillRect(innerX, innerY, innerW, innerH);

  const gap = 12;
  const eachW = (innerW - gap) / 2;
  const eachH = innerH;
  ctx.save();

  const blur = Number(blurSlider.value || 0.6);
  ctx.filter = `blur(${blur}px) saturate(1.05) contrast(1.02)`;
  if(loaded1){
    drawImageCover(img1, innerX, innerY, eachW, eachH);
  } else {
    ctx.fillStyle = '#bbb';
    ctx.fillRect(innerX, innerY, eachW, eachH);
  }
  if(loaded2){
    drawImageCover(img2, innerX + eachW + gap, innerY, eachW, eachH);
  } else {
    ctx.fillStyle = '#bfbfbf';
    ctx.fillRect(innerX + eachW + gap, innerY, eachW, eachH);
  }
  ctx.filter = 'none';
  ctx.restore();

  const vg = ctx.createRadialGradient(W/2, innerY + innerH/2, 0, W/2, innerY + innerH/2, Math.max(W,H)*0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(innerX, innerY, innerW, innerH);

  addScratches(W, H);
  addLightLeak(innerX + 60, innerY + 40, Math.min(W,H)*0.6);

  ctx.fillStyle = '#ff2a7c';
  ctx.font = '700 36px sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('Never let you go', innerX + 20, innerY + 12);
  ctx.font = '600 20px sans-serif';
  ctx.fillText('Forever & Ever', innerX + 20, innerY + 56);

  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 1;
  ctx.strokeRect(innerX + 0.5, innerY + 0.5, innerW - 1, innerH - 1);
  ctx.restore();

  addGrain(W, H, Number(grainSlider.value || 0.35));

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0)';
  ctx.strokeRect(6, 6, W-12, H-12);
  ctx.restore();

  downloadBtn.disabled = false;
}

generateBtn.addEventListener('click', () => {
  if((photo1Input.files.length && !loaded1) || (photo2Input.files.length && !loaded2)){
    setTimeout(() => {
      generatePolaroid();
    }, 150);
  } else {
    generatePolaroid();
  }
});

downloadBtn.addEventListener('click', () => {
  const data = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = data;
  a.download = 'polaroid.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
});