import * as THREE from 'three';
import { BiomeKind } from './guardians';

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

/**
 * Biome-specific stylized 3-lane boulevard texture with Subway Surfers City readability:
 * crisp curbs, tactile lane guides, subtle transit markings, and zero visual clutter.
 */
export function createCityRoadTexture(
  biome: BiomeKind,
  roadHex: number,
  curbHex: number,
  accentHex: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const roadColor = new THREE.Color(roadHex);
  const curbColor = new THREE.Color(curbHex);
  const accentColor = new THREE.Color(accentHex);
  const darkRoad = roadColor.clone().multiplyScalar(0.8);
  const lightRoad = roadColor.clone().lerp(new THREE.Color(0xffffff), 0.12);

  // Base road deck
  ctx.fillStyle = `#${roadColor.getHexString()}`;
  ctx.fillRect(0, 0, 512, 512);

  if (biome === 'tech_city') {
    // Sleek metropolitan asphalt with subtle geometric tech panels
    for (let r = 0; r < 8; r++) {
      const y = r * 64;
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(10,18,36,0.08)';
      ctx.fillRect(46, y, 420, 62);
    }
    // Crisp urban sidewalk curbs with glowing cyan tech strips
    ctx.fillStyle = `#${curbColor.getHexString()}`;
    ctx.fillRect(0, 0, 46, 512);
    ctx.fillRect(466, 0, 46, 512);
    ctx.fillStyle = `#${accentColor.getHexString()}`;
    ctx.fillRect(42, 0, 6, 512);
    ctx.fillRect(464, 0, 6, 512);
    // Tech crosswalk accent bars
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let c = 0; c < 6; c++) {
      ctx.beginPath();
      ctx.roundRect(72 + c * 64, 240, 36, 18, 4);
      ctx.fill();
    }
  } else if (biome === 'music_city') {
    // Warm musical boulevard with golden staff lanes & piano-key crosswalk
    for (let r = 0; r < 10; r++) {
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,235,205,0.05)' : 'rgba(24,14,42,0.09)';
      ctx.fillRect(46, r * 51.2, 420, 50);
    }
    ctx.fillStyle = `#${curbColor.getHexString()}`;
    ctx.fillRect(0, 0, 46, 512);
    ctx.fillRect(466, 0, 46, 512);
    ctx.fillStyle = `#${accentColor.getHexString()}`;
    ctx.fillRect(42, 0, 6, 512);
    ctx.fillRect(464, 0, 6, 512);

    // Subtle stylized piano keys band across the boulevard
    for (let k = 0; k < 10; k++) {
      const kx = 66 + k * 38;
      ctx.fillStyle = 'rgba(255, 248, 232, 0.24)';
      ctx.beginPath();
      ctx.roundRect(kx, 224, 32, 46, 4);
      ctx.fill();
      if (k % 3 !== 2) {
        ctx.fillStyle = 'rgba(32, 18, 54, 0.45)';
        ctx.fillRect(kx + 22, 224, 16, 26);
      }
    }
  } else if (biome === 'basque_world') {
    // Sunny Basque town warm dressed-stone promenade
    ctx.fillStyle = `#${darkRoad.getHexString()}`;
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 7;
      const colW = 420 / cols;
      const shift = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const hash = Math.abs(Math.sin(r * 13.7 + c * 31.3) * 1000) % 1;
        const stone = hash < 0.35 ? lightRoad : hash < 0.7 ? roadColor : darkRoad;
        ctx.beginPath();
        ctx.roundRect(46 + c * colW + shift + 2, r * rowH + 2, colW - 4, rowH - 4, 6);
        ctx.fillStyle = `#${stone.getHexString()}`;
        ctx.fill();
      }
    }
    // Warm sandstone curbs with red-terracotta Basque trim accent
    ctx.fillStyle = `#${curbColor.getHexString()}`;
    ctx.fillRect(0, 0, 48, 512);
    ctx.fillRect(464, 0, 48, 512);
    ctx.fillStyle = '#c94f34';
    ctx.fillRect(42, 0, 6, 512);
    ctx.fillRect(464, 0, 6, 512);
  } else {
    // Botanical Eco-City parkway with warm sunlit stone pavers & leafy emerald trim
    for (let r = 0; r < 10; r++) {
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(12,34,26,0.08)';
      ctx.fillRect(46, r * 51.2, 420, 49);
    }
    ctx.fillStyle = `#${curbColor.getHexString()}`;
    ctx.fillRect(0, 0, 46, 512);
    ctx.fillRect(466, 0, 46, 512);
    ctx.fillStyle = `#${accentColor.getHexString()}`;
    ctx.fillRect(42, 0, 6, 512);
    ctx.fillRect(464, 0, 6, 512);
  }

  // Soft center ambient lighting gradient so the avenue pops with crisp depth
  const sheen = ctx.createLinearGradient(0, 0, 512, 0);
  sheen.addColorStop(0, 'rgba(10, 18, 36, 0.22)');
  sheen.addColorStop(0.16, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
  sheen.addColorStop(0.84, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(1, 'rgba(10, 18, 36, 0.22)');
  ctx.fillStyle = sheen;
  ctx.fillRect(46, 0, 420, 512);

  // Crisp 3-lane dashed track markers (high readability for Subway Surfers feel)
  const lane1X = Math.round(512 * 0.352);
  const lane2X = Math.round(512 * 0.648);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  for (let y = 12; y < 512; y += 64) {
    ctx.beginPath();
    ctx.roundRect(lane1X - 3.5, y, 7, 30, 3.5);
    ctx.roundRect(lane2X - 3.5, y, 7, 30, 3.5);
    ctx.fill();
  }

  // Subtle metallic transit rails inside each lane (inspired by urban runner tracks)
  ctx.fillStyle = 'rgba(20, 30, 52, 0.24)';
  for (const cx of [118, 256, 394]) {
    ctx.fillRect(cx - 24, 0, 4, 512);
    ctx.fillRect(cx + 20, 0, 4, 512);
  }

  // Subtle forward directional speed chevrons along each lane center for kinetic motion flow
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const cx of [118, 256, 394]) {
    for (const cy of [96, 352]) {
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 12);
      ctx.lineTo(cx, cy - 4);
      ctx.lineTo(cx + 14, cy + 12);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tactile bump texture for boulevard stones / asphalt grip.
 */
export function createRoadBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle paving slabs & curb groove relief
  ctx.fillStyle = '#999999';
  for (let r = 0; r < 12; r++) {
    ctx.fillRect(24, r * 21.3 + 2, 208, 17);
  }
  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(0, 0, 23, 256);
  ctx.fillRect(233, 0, 23, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Sunlit stylized surrounding terrain texture (urban plaza tiles or lush meadows).
 */
export function createBiomeGroundTexture(
  biome: BiomeKind,
  groundHex: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const base = new THREE.Color(groundHex);
  const alt = base.clone().multiplyScalar(0.92);

  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);

  if (biome === 'tech_city' || biome === 'music_city') {
    // Stylized sunlit city plaza paving squares
    ctx.strokeStyle = 'rgba(40, 62, 104, 0.14)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 64) {
      for (let y = 0; y < 256; y += 64) {
        if ((x / 64 + y / 64) % 2 === 0) {
          ctx.fillStyle = `#${alt.getHexString()}`;
          ctx.fillRect(x, y, 64, 64);
        }
        ctx.strokeRect(x, y, 64, 64);
      }
    }
  } else {
    // Lush sunlit Basque/Eco grass stripes with soft meadow flowers
    for (let r = 0; r < 8; r++) {
      if (r % 2 === 0) {
        ctx.fillStyle = `#${alt.getHexString()}`;
        ctx.fillRect(0, r * 32, 256, 32);
      }
    }
    for (let i = 0; i < 40; i++) {
      const fx = (i * 67 + 13) % 256;
      const fy = (i * 97 + 29) % 256;
      ctx.fillStyle = i % 3 === 0 ? '#fff6c2' : 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 26);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Bright Subway Surfers City-style daylight / golden-hour sky dome with painterly clouds.
 */
export function createBiomeSkyTexture(
  biome: BiomeKind,
  zenithHex: number,
  horizonHex: number,
  sunHex: number,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);
  const zenith = new THREE.Color(zenithHex);
  const horizon = new THREE.Color(horizonHex);
  const mid = zenith.clone().lerp(horizon, 0.55);
  const sun = new THREE.Color(sunHex);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, `#${zenith.getHexString()}`);
  grad.addColorStop(0.45, `#${mid.getHexString()}`);
  grad.addColorStop(0.82, `#${horizon.getHexString()}`);
  grad.addColorStop(1, `#${horizon.clone().lerp(new THREE.Color(0xffffff), 0.25).getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft warm atmospheric solar glow near the horizon
  const sunGlow = ctx.createRadialGradient(340, 148, 8, 340, 148, 120);
  sunGlow.addColorStop(
    0,
    `rgba(${Math.round(sun.r * 255)}, ${Math.round(sun.g * 255)}, ${Math.round(sun.b * 255)}, 0.65)`,
  );
  sunGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 512, 256);

  // Painterly cartoon cumulus clouds along the mid-sky
  const cloudFill =
    biome === 'music_city'
      ? 'rgba(255, 224, 198, 0.68)'
      : 'rgba(255, 255, 255, 0.78)';
  ctx.fillStyle = cloudFill;
  const clouds = [
    { x: 64, y: 112, s: 1.0 },
    { x: 185, y: 94, s: 1.25 },
    { x: 310, y: 108, s: 0.9 },
    { x: 432, y: 96, s: 1.15 },
  ];
  for (const c of clouds) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, 16 * c.s, 0, Math.PI * 2);
    ctx.arc(c.x + 18 * c.s, c.y - 6 * c.s, 20 * c.s, 0, Math.PI * 2);
    ctx.arc(c.x + 38 * c.s, c.y, 15 * c.s, 0, Math.PI * 2);
    ctx.roundRect(c.x - 10 * c.s, c.y, 58 * c.s, 15 * c.s, 8);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Stylized cartoon 3D architectural facade texture per biome!
 */
export function createBuildingFacadeTexture(
  biome: BiomeKind,
  primaryHex: number,
  secondaryHex: number,
  accentHex: number,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const primary = new THREE.Color(primaryHex);
  const secondary = new THREE.Color(secondaryHex);
  const accent = new THREE.Color(accentHex);

  ctx.fillStyle = `#${primary.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);

  if (biome === 'tech_city') {
    // Modern sunlit glass-and-concrete science tower facade
    ctx.fillStyle = `#${secondary.getHexString()}`;
    ctx.fillRect(0, 194, 256, 62); // Ground floor lobby dark slate

    // Clean panoramic studio windows with crisp sky reflection gradient
    const winGrad = ctx.createLinearGradient(0, 0, 256, 256);
    winGrad.addColorStop(0, '#5ee4ff');
    winGrad.addColorStop(0.5, '#2b6cb0');
    winGrad.addColorStop(1, '#1d3c78');

    for (let floor = 0; floor < 3; floor++) {
      const y = 16 + floor * 58;
      // Sleek turquoise circuit accent stripe between floors
      ctx.fillStyle = `#${accent.getHexString()}`;
      ctx.fillRect(0, y + 44, 256, 5);
      for (let col = 0; col < 3; col++) {
        const x = 16 + col * 78;
        ctx.beginPath();
        ctx.roundRect(x, y, 64, 38, 8);
        ctx.fillStyle = winGrad;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#d4e4f7';
        ctx.stroke();
        // Diagonal glossy glass highlight streak
        ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 34);
        ctx.lineTo(x + 26, y + 4);
        ctx.lineTo(x + 38, y + 4);
        ctx.lineTo(x + 20, y + 34);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Ground floor illuminated lab showcase window
    ctx.beginPath();
    ctx.roundRect(22, 206, 212, 38, 6);
    ctx.fillStyle = '#ffe899';
    ctx.fill();
  } else if (biome === 'music_city') {
    // Art-deco musical conservatory with arched golden windows & brass bands
    ctx.fillStyle = `#${secondary.getHexString()}`;
    ctx.fillRect(0, 188, 256, 68);
    ctx.fillStyle = `#${accent.getHexString()}`;
    ctx.fillRect(0, 180, 256, 10);
    ctx.fillRect(0, 90, 256, 6);

    for (let floor = 0; floor < 2; floor++) {
      const y = 18 + floor * 82;
      for (let col = 0; col < 3; col++) {
        const x = 20 + col * 76;
        ctx.beginPath();
        ctx.roundRect(x, y, 56, 60, [28, 28, 6, 6]);
        ctx.fillStyle = '#472d73';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = `#${accent.getHexString()}`;
        ctx.stroke();
        // Warm concert-hall glow
        ctx.fillStyle = 'rgba(255, 224, 130, 0.8)';
        ctx.beginPath();
        ctx.roundRect(x + 7, y + 8, 42, 44, [21, 21, 3, 3]);
        ctx.fill();
      }
    }
  } else if (biome === 'basque_world') {
    // Authentic Basque baserri whitewash with red-oxblood timber beams & sandstone base
    ctx.fillStyle = '#b9afa0';
    ctx.fillRect(0, 168, 256, 88);
    for (let r = 0; r < 4; r++) {
      const shift = (r % 2) * 20;
      for (let c = -1; c < 7; c++) {
        ctx.beginPath();
        ctx.roundRect(c * 42 + shift + 2, 172 + r * 20, 38, 16, 4);
        ctx.fillStyle = (r + c) % 2 === 0 ? '#cec5b6' : '#a89e8f';
        ctx.fill();
      }
    }
    // Classic Basque red-brown timber framing
    const beam = `#${secondary.getHexString()}`;
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 158, 256, 12);
    ctx.fillRect(0, 0, 14, 168);
    ctx.fillRect(242, 0, 14, 168);
    ctx.fillRect(122, 0, 12, 168);
    ctx.strokeStyle = beam;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(14, 160);
    ctx.lineTo(66, 12);
    ctx.moveTo(242, 160);
    ctx.lineTo(190, 12);
    ctx.stroke();

    // Shuttered Basque windows
    for (const wx of [44, 156]) {
      ctx.fillStyle = '#294c66';
      ctx.fillRect(wx, 52, 56, 62);
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(wx + 6, 58, 44, 50);
      // Shutters in Basque red
      ctx.fillStyle = beam;
      ctx.fillRect(wx - 14, 52, 12, 62);
      ctx.fillRect(wx + 58, 52, 12, 62);
    }
  } else {
    // Botanical Eco-City facade with warm timber louvers & verdant balcony planters
    ctx.fillStyle = '#d4e8d2';
    ctx.fillRect(0, 188, 256, 68);
    for (let floor = 0; floor < 2; floor++) {
      const y = 20 + floor * 82;
      for (let col = 0; col < 3; col++) {
        const x = 18 + col * 76;
        ctx.beginPath();
        ctx.roundRect(x, y, 60, 52, 10);
        ctx.fillStyle = '#2e7d6d';
        ctx.fill();
        ctx.fillStyle = '#b9f5ea';
        ctx.beginPath();
        ctx.roundRect(x + 6, y + 6, 48, 38, 6);
        ctx.fill();
      }
      // Lush leafy balcony strip
      ctx.fillStyle = '#36a853';
      ctx.fillRect(8, y + 50, 240, 14);
      ctx.fillStyle = '#8ef065';
      ctx.fillRect(14, y + 52, 228, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bright Subway Surfers-style glowing boost chevron strip for elevated platform ramps!
 */
export function createRampChevronTexture(accentHex: string = '#38e2ff'): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#1e2e4f';
  ctx.fillRect(0, 0, 256, 256);

  // Side safety rails
  ctx.fillStyle = '#ffbf3c';
  ctx.fillRect(0, 0, 20, 256);
  ctx.fillRect(236, 0, 20, 256);

  // 3 big luminous upward chevrons inviting the player up the ramp!
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const cy of [64, 140, 216]) {
    ctx.beginPath();
    ctx.moveTo(56, cy + 28);
    ctx.lineTo(128, cy - 22);
    ctx.lineTo(200, cy + 28);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGlowSpriteTexture(
  innerHex: string,
  outerRgba: string,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.35, outerRgba);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(12, 20, 42, 0.56)');
  grad.addColorStop(0.55, 'rgba(12, 20, 42, 0.24)');
  grad.addColorStop(1, 'rgba(12, 20, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodChevronTexture(
  stripeColor: string,
  baseColor: string,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 64);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = stripeColor;
  for (let x = -64; x < 320; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 20, 0);
    ctx.lineTo(x + 38, 64);
    ctx.lineTo(x + 18, 64);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(14, 22, 42, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a high-contrast commercial-grade floating answer plaque or collectible orb badge
 * supporting both numbers/short notes and multi-word Music/Euskara answers cleanly.
 */
export function createAnswerRuneTexture(
  value: string | number,
  accentHex: string = '#ffd866',
): THREE.CanvasTexture {
  const text = String(value).trim();
  const isShort = text.length <= 3;

  const width = isShort ? 256 : 384;
  const height = 256;
  const { canvas, ctx } = makeCanvas(width, height);
  ctx.clearRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;

  if (isShort) {
    const halo = ctx.createRadialGradient(cx, cy, 56, cx, cy, 126);
    halo.addColorStop(0, 'rgba(20, 44, 92, 0.98)');
    halo.addColorStop(0.72, 'rgba(14, 29, 64, 0.96)');
    halo.addColorStop(0.84, accentHex);
    halo.addColorStop(1, 'rgba(255, 224, 122, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();

    const discGrad = ctx.createLinearGradient(0, 30, 0, 226);
    discGrad.addColorStop(0, '#264f9c');
    discGrad.addColorStop(0.55, '#173166');
    discGrad.addColorStop(1, '#0e2047');
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.fillStyle = discGrad;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 84, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.stroke();

    const fontSize = text.length >= 3 ? 82 : text.length === 2 ? 106 : 128;
    ctx.font = `700 ${fontSize}px Fredoka, "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#0b152b';
    ctx.lineJoin = 'round';
    ctx.strokeText(text, cx, cy + 5);

    const numGrad = ctx.createLinearGradient(0, 66, 0, 194);
    numGrad.addColorStop(0, '#ffffff');
    numGrad.addColorStop(0.5, '#ffe78a');
    numGrad.addColorStop(1, '#f7a828');
    ctx.fillStyle = numGrad;
    ctx.fillText(text, cx, cy + 5);
  } else {
    const padX = 16;
    const padY = 40;
    const bw = width - padX * 2;
    const bh = height - padY * 2;

    ctx.save();
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.roundRect(padX, padY, bw, bh, 34);
    const bgGrad = ctx.createLinearGradient(0, padY, 0, padY + bh);
    bgGrad.addColorStop(0, '#264f9c');
    bgGrad.addColorStop(0.55, '#163063');
    bgGrad.addColorStop(1, '#0f2045');
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.roundRect(padX, padY, bw, bh, 34);
    ctx.lineWidth = 10;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(padX + 10, padY + 10, bw - 20, bh - 20, 26);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.stroke();

    const words = text.split(' ');
    const useTwoLines = words.length >= 2 && text.length > 9;
    const lines = useTwoLines
      ? [
          words.slice(0, Math.ceil(words.length / 2)).join(' '),
          words.slice(Math.ceil(words.length / 2)).join(' '),
        ]
      : [text];

    const longest = Math.max(...lines.map((l) => l.length));
    const fontSize = useTwoLines
      ? Math.min(54, Math.max(36, Math.floor(310 / Math.max(5, longest * 0.65))))
      : Math.min(64, Math.max(38, Math.floor(315 / Math.max(5, longest * 0.62))));

    ctx.font = `700 ${fontSize}px Fredoka, "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#0b152b';
    ctx.lineJoin = 'round';

    const textGrad = ctx.createLinearGradient(0, padY + 24, 0, padY + bh - 24);
    textGrad.addColorStop(0, '#ffffff');
    textGrad.addColorStop(0.55, '#ffe99c');
    textGrad.addColorStop(1, '#f7b23b');

    if (lines.length === 1) {
      ctx.strokeText(lines[0], cx, cy + 3);
      ctx.fillStyle = textGrad;
      ctx.fillText(lines[0], cx, cy + 3);
    } else {
      const lineGap = fontSize * 1.02;
      lines.forEach((line, idx) => {
        const ly = cy + (idx === 0 ? -lineGap * 0.48 : lineGap * 0.52);
        ctx.strokeText(line, cx, ly);
        ctx.fillStyle = textGrad;
        ctx.fillText(line, cx, ly);
      });
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a luminous 3D holographic banner texture for Phase / World Transition Portals.
 */
export function createPhasePortalBannerTexture(
  title: string,
  subtitle: string,
  accentHex: string = '#38e2ff',
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 160);
  const bg = ctx.createLinearGradient(0, 0, 512, 160);
  bg.addColorStop(0, '#0f234d');
  bg.addColorStop(0.5, '#193b7a');
  bg.addColorStop(1, '#0e2046');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 148, 24);
  ctx.fill();

  ctx.lineWidth = 7;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 34px Fredoka, "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#09142b';
  ctx.strokeText(title, 256, 56);
  ctx.fillStyle = '#ffe57f';
  ctx.fillText(title, 256, 56);

  ctx.font = '700 24px Fredoka, "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeText(subtitle, 256, 110);
  ctx.fillStyle = '#e6f5ff';
  ctx.fillText(subtitle, 256, 110);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
