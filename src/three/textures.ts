import * as THREE from 'three';

export function createStoneTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Deep obsidian slate radial base (brighter center arena, darker outer abyss)
  const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.54);
  bgGrad.addColorStop(0, '#272f42');
  bgGrad.addColorStop(0.55, '#1b2232');
  bgGrad.addColorStop(1, '#111622');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Mineral grain & subtle slate marbling
  for (let i = 0; i < 9000; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 3.5;
    const h = 1 + Math.random() * 3.5;
    const v = 18 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgba(${v}, ${v + 5}, ${v + 16}, 0.55)`;
    ctx.fillRect(x, y, w, h);
  }

  // Subtle fractured stone veins
  ctx.strokeStyle = 'rgba(8, 11, 18, 0.42)';
  ctx.lineWidth = 1.6;
  for (let v = 0; v < 26; v += 1) {
    let vx = Math.random() * size;
    let vy = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 5; s += 1) {
      vx += (Math.random() - 0.5) * 90;
      vy += (Math.random() - 0.5) * 90;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // Concentric carved stone rings with bevel highlight + dark mortar shadow
  [112, 212, 316, 412, 476].forEach((radius, idx) => {
    ctx.strokeStyle = 'rgba(6, 9, 15, 0.85)';
    ctx.lineWidth = idx === 2 ? 7 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 155, 210, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Staggered radial flagstone masonry seams
  const ringRadii = [112, 212, 316, 412, 496];
  for (let rIdx = 0; rIdx < ringRadii.length - 1; rIdx += 1) {
    const rInner = ringRadii[rIdx];
    const rOuter = ringRadii[rIdx + 1];
    const segments = rIdx === 0 ? 8 : rIdx === 1 ? 12 : 16;
    const offset = rIdx % 2 === 1 ? Math.PI / segments : 0;

    for (let i = 0; i < segments; i += 1) {
      const a = (i / segments) * Math.PI * 2 + offset;
      ctx.strokeStyle = 'rgba(7, 10, 16, 0.82)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
      ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 175, 225, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a + 0.008) * rInner, cy + Math.sin(a + 0.008) * rInner);
      ctx.lineTo(cx + Math.cos(a + 0.008) * rOuter, cy + Math.sin(a + 0.008) * rOuter);
      ctx.stroke();
    }
  }

  // Central Spire Sanctuary Compass Star & Brass Inlay Ring
  ctx.strokeStyle = 'rgba(217, 168, 78, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 112, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 168, 78, 0.35)' : 'rgba(99, 152, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, -104);
    ctx.lineTo(10, -48);
    ctx.lineTo(0, -24);
    ctx.lineTo(-10, -48);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer Arcane Rune Glyph Band (between r=316 and r=412)
  ctx.strokeStyle = 'rgba(94, 152, 255, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 364, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 364;
    const ry = cy + Math.sin(a) * 364;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(245, 185, 80, 0.48)' : 'rgba(116, 175, 255, 0.42)';
    ctx.fillRect(-3, -10, 6, 20);
    ctx.fillRect(-8, -3, 16, 4);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createStoneBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#888888';
  ctx.fillRect(0, 0, size, size);

  // Subtle pitted stone relief
  for (let i = 0; i < 6000; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 105 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2.5, 2.5);
  }

  // Deep recessed mortar rings
  ctx.strokeStyle = '#1f1f1f';
  [112, 212, 316, 412, 476].forEach((radius, idx) => {
    ctx.lineWidth = idx === 2 ? 8 : 6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Recessed radial joints
  const ringRadii = [112, 212, 316, 412, 496];
  for (let rIdx = 0; rIdx < ringRadii.length - 1; rIdx += 1) {
    const rInner = ringRadii[rIdx];
    const rOuter = ringRadii[rIdx + 1];
    const segments = rIdx === 0 ? 8 : rIdx === 1 ? 12 : 16;
    const offset = rIdx % 2 === 1 ? Math.PI / segments : 0;

    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 4.5;
    for (let i = 0; i < segments; i += 1) {
      const a = (i / segments) * Math.PI * 2 + offset;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
      ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
      ctx.stroke();
    }
  }

  // Raised rune notches
  ctx.fillStyle = '#d4d4d4';
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 364, cy + Math.sin(a) * 364);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillRect(-3, -10, 6, 20);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  // Linear data texture: do NOT set SRGBColorSpace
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
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.76)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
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
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#202636';
  ctx.fillRect(0, 0, 512, 512);

  // Vertical stone fluting shading
  for (let x = 0; x < 512; x += 32) {
    const flute = ctx.createLinearGradient(x, 0, x + 32, 0);
    flute.addColorStop(0, 'rgba(8, 10, 16, 0.45)');
    flute.addColorStop(0.5, 'rgba(72, 86, 118, 0.14)');
    flute.addColorStop(1, 'rgba(8, 10, 16, 0.45)');
    ctx.fillStyle = flute;
    ctx.fillRect(x, 0, 32, 512);
  }

  // Horizontal masonry bands & brass seams
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = 'rgba(6, 9, 14, 0.72)';
    ctx.fillRect(0, y, 512, 6);
    ctx.fillStyle = 'rgba(180, 140, 70, 0.25)';
    ctx.fillRect(0, y + 6, 512, 2);
  }

  // Twin glowing rune columns
  [128, 384].forEach((cx) => {
    for (let y = 36; y < 480; y += 44) {
      ctx.fillStyle = 'rgba(99, 155, 255, 0.55)';
      ctx.fillRect(cx - 5, y, 10, 22);
      ctx.fillRect(cx - 13, y + 8, 26, 4);
      ctx.fillStyle = 'rgba(245, 195, 95, 0.42)';
      ctx.fillRect(cx - 3, y + 26, 6, 6);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createMagicCircleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer arcane aura band (keeps central arena clear)
  const ringGlow = ctx.createRadialGradient(cx, cy, 340, cx, cy, 500);
  ringGlow.addColorStop(0, 'rgba(56, 189, 248, 0)');
  ringGlow.addColorStop(0.45, 'rgba(59, 130, 246, 0.22)');
  ringGlow.addColorStop(0.75, 'rgba(96, 165, 250, 0.34)');
  ringGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = ringGlow;
  ctx.fillRect(0, 0, size, size);

  // Double concentric sanctuary circles
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 466, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 444, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 384, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = 'rgba(191, 219, 254, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 362, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 48 Radial calibration ticks & 12 cardinal rune glyphs
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    const isMajor = i % 4 === 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.strokeStyle = isMajor ? 'rgba(252, 211, 77, 0.85)' : 'rgba(147, 197, 253, 0.45)';
    ctx.lineWidth = isMajor ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, isMajor ? -464 : -458);
    ctx.lineTo(0, isMajor ? -442 : -446);
    ctx.stroke();

    if (isMajor) {
      ctx.fillStyle = 'rgba(191, 219, 254, 0.88)';
      ctx.beginPath();
      ctx.moveTo(0, -432);
      ctx.lineTo(9, -414);
      ctx.lineTo(0, -396);
      ctx.lineTo(-9, -414);
      ctx.closePath();
      ctx.fill();
    } else if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(96, 165, 250, 0.6)';
      ctx.fillRect(-2.5, -424, 5, 16);
      ctx.fillRect(-7, -418, 14, 3);
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createArmorBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle brushed metal streaks & battle wear
  for (let i = 0; i < 420; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 8 + Math.random() * 28;
    const v = 105 + Math.floor(Math.random() * 48);
    ctx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }

  // Engraved plate border seams
  ctx.strokeStyle = '#3c3c3c';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.strokeStyle = '#bdbdbd';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createShieldCrestTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Deep crimson & steel quartered heraldry
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#7f1d1d');
  grad.addColorStop(0.5, '#450a0a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Gold border & cross filigree
  ctx.strokeStyle = '#d4a44a';
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(size / 2, 24);
  ctx.lineTo(size / 2, size - 24);
  ctx.moveTo(24, size * 0.42);
  ctx.lineTo(size - 24, size * 0.42);
  ctx.stroke();

  // Golden sunflare diamond emblem
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(size / 2, size * 0.24);
  ctx.lineTo(size * 0.68, size * 0.42);
  ctx.lineTo(size / 2, size * 0.62);
  ctx.lineTo(size * 0.32, size * 0.42);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createDragonScaleTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181416';
  ctx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 8;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = -1; r <= rows; r += 1) {
    for (let c = -1; c <= cols; c += 1) {
      const cx = (c + (r % 2 === 0 ? 0.5 : 0)) * cellW;
      const cy = r * cellH;
      const scaleGrad = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy, cellW * 0.65);
      scaleGrad.addColorStop(0, '#3a2c2e');
      scaleGrad.addColorStop(0.7, '#1c181a');
      scaleGrad.addColorStop(1, '#090709');
      ctx.fillStyle = scaleGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy + cellH * 0.62);
      ctx.quadraticCurveTo(cx + cellW * 0.52, cy + cellH * 0.12, cx + cellW * 0.48, cy - cellH * 0.38);
      ctx.lineTo(cx - cellW * 0.48, cy - cellH * 0.38);
      ctx.quadraticCurveTo(cx - cellW * 0.52, cy + cellH * 0.12, cx, cy + cellH * 0.62);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(234, 88, 12, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

export function createIroncladPlateTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#363b47');
  grad.addColorStop(0.5, '#252832');
  grad.addColorStop(1, '#191b22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Hammered dark-iron grain
  for (let i = 0; i < 360; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 6;
    const v = 24 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 8},0.28)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Diagonal battle scratches
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const dx = 18 + Math.random() * 42;
    const dy = -12 + Math.random() * 24;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }

  // Subtle crimson/rust patina & demon-forge ember seam
  ctx.strokeStyle = 'rgba(153, 27, 27, 0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createIroncladShieldTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Weathered oxblood-crimson over dark iron base
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.45, 18, size * 0.5, size * 0.5, size * 0.72);
  grad.addColorStop(0, '#991b1b');
  grad.addColorStop(0.65, '#450a0a');
  grad.addColorStop(1, '#18181b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Heavy forged gunmetal border
  ctx.strokeStyle = '#3f3f46';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, size - 22, size - 22);
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  // Iron rivets along border
  ctx.fillStyle = '#a1a1aa';
  for (let i = 0; i < 8; i += 1) {
    const t = 28 + (i / 7) * (size - 56);
    [12, size - 12].forEach((edge) => {
      ctx.beginPath();
      ctx.arc(t, edge, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(edge, t, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Fiery demon-horn sigil in center
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.52, 42, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.5 - 48, size * 0.34);
  ctx.quadraticCurveTo(size * 0.5 - 26, size * 0.55, size * 0.5, size * 0.62);
  ctx.quadraticCurveTo(size * 0.5 + 26, size * 0.55, size * 0.5 + 48, size * 0.34);
  ctx.stroke();

  // Battle-worn sword slash gouges
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(42, 68);
  ctx.lineTo(195, 162);
  ctx.moveTo(64, 188);
  ctx.lineTo(165, 118);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCrimsonClothTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#991b1b');
  grad.addColorStop(0.7, '#6b1115');
  grad.addColorStop(1, '#260709');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Coarse cloth weave & soot wear
  ctx.strokeStyle = 'rgba(24, 6, 8, 0.24)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  for (let i = 0; i < 180; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = `rgba(15, 5, 6, ${0.08 + Math.random() * 0.14})`;
    ctx.fillRect(x, y, 4 + Math.random() * 14, 2 + Math.random() * 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}


