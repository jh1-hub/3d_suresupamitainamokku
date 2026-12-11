import * as THREE from 'three';

export function createStoneTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base obsidian slate
  ctx.fillStyle = '#1b202c';
  ctx.fillRect(0, 0, size, size);

  // Subtle mineral grain
  for (let i = 0; i < 4200; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 2.5;
    const v = 22 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
    ctx.fillRect(x, y, r, r);
  }

  // Concentric carved stone rings and radial seams
  const cx = size / 2;
  const cy = size / 2;
  ctx.strokeStyle = 'rgba(10, 12, 18, 0.78)';
  ctx.lineWidth = 4;
  [84, 156, 224].forEach((radius) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Radial masonry joints
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
    ctx.lineTo(cx + Math.cos(a) * 252, cy + Math.sin(a) * 252);
    ctx.stroke();
  }

  // Faint arcane rune ring
  ctx.strokeStyle = 'rgba(94, 136, 240, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 190, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(116, 165, 255, 0.34)';
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 190;
    const ry = cy + Math.sin(a) * 190;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillRect(-2, -6, 4, 12);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPillarRuneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1f2534';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal stone bands
  ctx.fillStyle = 'rgba(10, 12, 18, 0.5)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 256, 4);
  }

  // Carved glowing vertical glyph stripe
  ctx.fillStyle = 'rgba(99, 145, 255, 0.45)';
  for (let y = 40; y < 470; y += 44) {
    ctx.fillRect(122, y, 12, 22);
    ctx.fillRect(114, y + 8, 28, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
