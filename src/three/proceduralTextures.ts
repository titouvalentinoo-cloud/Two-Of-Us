import * as THREE from 'three';

interface TextureBundle {
  woodPlank: THREE.CanvasTexture;
  darkWood: THREE.CanvasTexture;
  brushedMetal: THREE.CanvasTexture;
  stoneConcrete: THREE.CanvasTexture;
  ruler: THREE.CanvasTexture;
}

let cachedBundle: TextureBundle | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function wrapTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWoodTexture(baseHex: string, grainHex: string, plankCount: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const plankH = 256 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    // Slight per-plank tint
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y0, 256, plankH);

    // Wood grain streaks
    ctx.strokeStyle = grainHex;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 18; i++) {
      const gy = y0 + (i / 18) * plankH;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 256; x += 32) {
        const wave = Math.sin(x * 0.04 + i + p * 2) * 2.2;
        ctx.lineTo(x, gy + wave);
      }
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(20,10,4,0.55)';
    ctx.fillRect(0, y0, 256, 2);
  }
  return wrapTexture(canvas, 2, 1);
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 140; i++) {
    const y = Math.random() * 256;
    const alpha = 0.04 + Math.random() * 0.08;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(15,23,42,${alpha})`;
    ctx.fillRect(0, y, 256, 1 + Math.random() * 1.5);
  }

  // Subtle corner rivets
  ctx.fillStyle = 'rgba(30,41,59,0.45)';
  [16, 240].forEach((x) => {
    [16, 240].forEach((y) => {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  return wrapTexture(canvas, 1, 1);
}

function createStoneTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#57534e';
  ctx.fillRect(0, 0, 256, 256);

  // Brick/stone mortar lines
  ctx.strokeStyle = 'rgba(28,25,23,0.55)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = row % 2 === 0 ? 0 : 64;
    for (let col = 0; col < 3; col++) {
      const x = (col * 128 + offset) % 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }

  // Speckle noise
  for (let i = 0; i < 600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  return wrapTexture(canvas, 4, 2);
}

function createRulerTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#422006';
  for (let i = 0; i < 32; i++) {
    const x = i * 8;
    const h = i % 4 === 0 ? 22 : i % 2 === 0 ? 15 : 9;
    ctx.fillRect(x, 0, 2, h);
  }
  return wrapTexture(canvas, 2, 1);
}

export function getWorkshopTextures(): TextureBundle {
  if (!cachedBundle) {
    cachedBundle = {
      woodPlank: createWoodTexture('#9a5b25', 'rgba(62,30,10,0.32)', 4),
      darkWood: createWoodTexture('#4c2b18', 'rgba(24,12,6,0.45)', 6),
      brushedMetal: createBrushedMetalTexture(),
      stoneConcrete: createStoneTexture(),
      ruler: createRulerTexture(),
    };
  }
  return cachedBundle;
}
