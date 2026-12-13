import * as THREE from 'three';
import { BiomeKind, GUARDIANS, GuardianId } from './guardians';
import { LANE_WIDTH } from './rules';
import { createBuildingFacadeTexture, createGlowSpriteTexture } from './textures';

export interface AnimatedWorldProp {
  mesh: THREE.Object3D;
  kind: 'spin_y' | 'spin_z' | 'equalizer' | 'float_y' | 'glide_x';
  baseY: number;
  phase: number;
  speed: number;
}

export interface SceneryChunkBuild {
  group: THREE.Group;
  animatedProps: AnimatedWorldProp[];
}

const facadeCache = new Map<string, THREE.CanvasTexture>();
let glowSpriteTex: THREE.CanvasTexture | null = null;

function getFacadeTex(
  biome: BiomeKind,
  primaryHex: number,
  secondaryHex: number,
  accentHex: number,
): THREE.CanvasTexture {
  const key = `${biome}_${primaryHex}_${secondaryHex}_${accentHex}`;
  let tex = facadeCache.get(key);
  if (!tex) {
    tex = createBuildingFacadeTexture(biome, primaryHex, secondaryHex, accentHex);
    facadeCache.set(key, tex);
  }
  return tex;
}

function getGlowTex(): THREE.CanvasTexture {
  if (!glowSpriteTex) {
    glowSpriteTex = createGlowSpriteTexture(
      'rgba(255, 240, 180, 0.85)',
      'rgba(100, 220, 255, 0.25)',
    );
  }
  return glowSpriteTex;
}

/**
 * Stylized cartoon urban tree tailored per biome (rounded lush multi-crown canopy, never a bare cone).
 */
export function createStylizedTree(
  biome: BiomeKind,
  foliageHex: number,
  accentHex: number,
): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: biome === 'tech_city' ? 0x5c6d8a : 0x6b462b,
    roughness: biome === 'tech_city' ? 0.35 : 0.88,
    metalness: biome === 'tech_city' ? 0.45 : 0.04,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageHex,
    roughness: 0.72,
    metalness: 0.04,
  });
  const highlightLeafMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(foliageHex).lerp(new THREE.Color(0xd9ff7a), 0.3),
    roughness: 0.65,
  });
  const planterMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    roughness: 0.6,
  });

  // Grounded stone/urban planter box
  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.85, 0.42, 8),
    planterMat,
  );
  planter.position.y = 0.21;
  group.add(planter);

  // Trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 1.8, 8),
    trunkMat,
  );
  trunk.position.y = 1.2;
  group.add(trunk);

  // Lush 3-cluster stylized cartoon canopy
  const puffOffsets = [
    { x: 0, y: 2.7, z: 0, r: 1.15, mat: leafMat },
    { x: -0.58, y: 2.35, z: 0.32, r: 0.78, mat: highlightLeafMat },
    { x: 0.56, y: 2.42, z: -0.28, r: 0.82, mat: leafMat },
    { x: 0.08, y: 3.35, z: 0.12, r: 0.74, mat: highlightLeafMat },
  ];
  for (const p of puffOffsets) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 1), p.mat);
    puff.position.set(p.x, p.y, p.z);
    group.add(puff);
  }

  // Tech city & Eco city luminous energy fruit / blossom orbs
  if (biome === 'tech_city' || biome === 'eco_city' || biome === 'music_city') {
    const podMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    const podGeo = new THREE.SphereGeometry(0.14, 8, 8);
    for (const [px, py, pz] of [
      [-0.7, 2.55, 0.6],
      [0.65, 2.65, 0.45],
      [0, 3.2, 0.72],
    ]) {
      const pod = new THREE.Mesh(podGeo, podMat);
      pod.position.set(px, py, pz);
      group.add(pod);
    }
  }

  return group;
}

/**
 * Stylized modern urban street lamp & transit bollard per biome.
 */
export function createStreetLamp(biome: BiomeKind, accentHex: number): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: biome === 'basque_world' ? 0x263242 : 0x3b4d70,
    roughness: 0.35,
    metalness: 0.65,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: biome === 'tech_city' ? accentHex : 0xffd166,
    emissiveIntensity: 1.3,
    roughness: 0.15,
  });

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.26, 0.4, 8),
    poleMat,
  );
  plinth.position.y = 0.2;
  group.add(plinth);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 3.9, 8),
    poleMat,
  );
  post.position.y = 2.15;
  group.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.14), poleMat);
  arm.position.set(0.45, 4.05, 0);
  group.add(arm);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.16, 0.3),
    lampMat,
  );
  head.position.set(0.82, 3.94, 0);
  group.add(head);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTex(),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.position.set(0.82, 3.85, 0);
  halo.scale.set(2.4, 2.4, 1);
  group.add(halo);

  return group;
}

/**
 * Architectural hero building tailored per biome:
 * - tech_city: Modern sunlit tower with recessed balconies, glowing circuit trim, spinning rooftop gear/radar
 * - music_city: Art-deco conservatory with golden roof dome & pulsing acoustic equalizer bars
 * - basque_world: Authentic whitewashed & red-timber Basque baserri with terracotta gable roof & balcony flowers
 * - eco_city: Terraced wooden-and-plaster eco-tower with rooftop garden pergola
 */
function createBiomeBuilding(
  biome: BiomeKind,
  guardianId: GuardianId,
  variant: number,
  side: -1 | 1,
  animatedProps: AnimatedWorldProp[],
): THREE.Group {
  const p = GUARDIANS[guardianId].palette;
  const group = new THREE.Group();

  const width = 4.6 + (variant % 3) * 0.9;
  const depth = 5.4 + ((variant + 1) % 3) * 0.8;
  const height =
    biome === 'basque_world'
      ? 4.4 + (variant % 2) * 1.2
      : 6.2 + (variant % 3) * 2.1;

  const facadeTex = getFacadeTex(
    biome,
    p.buildingPrimary,
    p.buildingSecondary,
    p.accent,
  );
  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    color: 0xffffff,
    roughness: biome === 'tech_city' ? 0.36 : 0.72,
    metalness: biome === 'tech_city' ? 0.16 : 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: p.buildingSecondary,
    roughness: 0.45,
    metalness: 0.25,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: p.roofHex,
    roughness: 0.55,
    metalness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: p.accent,
    emissive: p.glow,
    emissiveIntensity: 0.68,
    roughness: 0.22,
    metalness: 0.42,
  });

  // 1. Grounded architectural base plinth
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.4, 0.75, depth + 0.4),
    trimMat,
  );
  base.position.y = 0.375;
  group.add(base);

  // 2. Main multi-story body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    wallMat,
  );
  body.position.y = 0.75 + height * 0.5;
  body.receiveShadow = true;
  group.add(body);

  // 3. Street-facing cantilevered balcony / awning + glowing ground-floor storefront!
  const streetX = -side * (width * 0.5 + 0.28);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.22, depth * 0.72),
    roofMat,
  );
  awning.position.set(streetX, 2.55, 0);
  group.add(awning);

  const storefrontMat = new THREE.MeshStandardMaterial({
    color: biome === 'basque_world' ? 0xffe09c : 0x8ae8ff,
    emissive: biome === 'basque_world' ? 0xffa94d : p.glow,
    emissiveIntensity: 0.42,
    roughness: 0.15,
    metalness: 0.45,
  });
  const storefrontWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.35, depth * 0.62),
    storefrontMat,
  );
  storefrontWin.position.set(-side * (width * 0.5 + 0.04), 1.52, 0);
  group.add(storefrontWin);

  const shopGlowStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, depth * 0.7),
    accentMat,
  );
  shopGlowStrip.position.set(-side * (width * 0.5 + 0.14), 2.38, 0);
  group.add(shopGlowStrip);

  // Rooftop luminous urban billboard sign on select city towers
  if ((biome === 'tech_city' || biome === 'music_city') && variant % 3 === 1) {
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.65, depth * 0.74),
      trimMat,
    );
    boardFrame.position.set(-side * (width * 0.44), 0.75 + height + 1.45, 0);
    group.add(boardFrame);

    const boardFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.32, depth * 0.64),
      accentMat,
    );
    boardFace.position.set(-side * (width * 0.44), 0.75 + height + 1.45, 0);
    group.add(boardFace);
  }

  if (biome === 'tech_city') {
    // Sleek rooftop cornice + glowing neon perimeter ring + spinning holo-gear or satellite dish!
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.45, 0.38, depth + 0.45),
      trimMat,
    );
    cornice.position.y = 0.75 + height + 0.18;
    group.add(cornice);

    const neonBand = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.5, 0.16, depth + 0.5),
      accentMat,
    );
    neonBand.position.y = 0.75 + height + 0.42;
    group.add(neonBand);

    // Rooftop penthouse lab module
    const pent = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.62, 1.5, depth * 0.58),
      roofMat,
    );
    pent.position.set(0, 0.75 + height + 1.15, 0);
    group.add(pent);

    // Animated rooftop kinetic sculpture (spinning geometric gear / floating octahedron)
    if (variant % 2 === 0) {
      const gearGroup = new THREE.Group();
      gearGroup.position.set(-side * 0.4, 0.75 + height + 2.65, 0);
      const gearRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.16, 8, 16),
        accentMat,
      );
      gearGroup.add(gearRing);
      for (let t = 0; t < 6; t++) {
        const ang = (t / 6) * Math.PI * 2;
        const tooth = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.38, 0.24),
          trimMat,
        );
        tooth.position.set(Math.cos(ang) * 1.0, Math.sin(ang) * 1.0, 0);
        tooth.rotation.z = ang;
        gearGroup.add(tooth);
      }
      group.add(gearGroup);
      animatedProps.push({
        mesh: gearGroup,
        kind: 'spin_z',
        baseY: gearGroup.position.y,
        phase: variant * 1.3,
        speed: 1.1,
      });
    } else {
      const holo = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.75, 0),
        accentMat,
      );
      holo.position.set(0, 0.75 + height + 2.55, 0);
      group.add(holo);
      animatedProps.push({
        mesh: holo,
        kind: 'spin_y',
        baseY: holo.position.y,
        phase: variant * 0.9,
        speed: 1.4,
      });
    }
  } else if (biome === 'music_city') {
    // Musical conservatory golden dome + animated pulsing equalizer pillars!
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(width * 0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      accentMat,
    );
    dome.position.y = 0.75 + height;
    group.add(dome);

    const eqColors = [0xff5e7e, 0xffd859, 0x52f2df];
    for (let b = 0; b < 3; b++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 2.2, 0.45),
        new THREE.MeshStandardMaterial({
          color: eqColors[b],
          emissive: eqColors[b],
          emissiveIntensity: 0.7,
          roughness: 0.25,
        }),
      );
      bar.position.set(streetX, 0.75 + height + 0.9, (b - 1) * 1.1);
      group.add(bar);
      animatedProps.push({
        mesh: bar,
        kind: 'equalizer',
        baseY: bar.position.y,
        phase: variant + b * 1.1,
        speed: 4.2,
      });
    }
  } else if (biome === 'basque_world') {
    // Classic wide low-pitched Basque terracotta gable roof + stone chimney + flower box!
    const halfW = width * 0.6;
    const roofH = 2.0 + (variant % 2) * 0.35;
    const gable = new THREE.Shape();
    gable.moveTo(-halfW, 0);
    gable.lineTo(halfW, 0);
    gable.lineTo(0, roofH);
    gable.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(gable, {
      depth: depth + 0.8,
      bevelEnabled: false,
    });
    roofGeo.translate(0, 0, -(depth + 0.8) * 0.5);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 0.75 + height - 0.1;
    group.add(roof);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.4, 0.75),
      new THREE.MeshStandardMaterial({ color: 0xded6c8, roughness: 0.85 }),
    );
    chimney.position.set(width * 0.18, 0.75 + height + roofH * 0.55, -depth * 0.2);
    group.add(chimney);

    // Lush red geranium flower box on the street-facing balcony
    const flowers = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.32, depth * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.65 }),
    );
    flowers.position.set(streetX, 2.78, 0);
    group.add(flowers);
  } else {
    // Eco-city verdant terrace roof + timber pergola
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.35, 0.35, depth + 0.35),
      new THREE.MeshStandardMaterial({ color: 0x3bb258, roughness: 0.7 }),
    );
    deck.position.y = 0.75 + height + 0.16;
    group.add(deck);

    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.4, 1),
      new THREE.MeshStandardMaterial({ color: 0x4cc963, roughness: 0.68 }),
    );
    canopy.position.set(0, 0.75 + height + 1.15, 0);
    group.add(canopy);
  }

  return group;
}

/**
 * Grand overhead pedestrian sky-bridge / viaduct / musical arch spanning the boulevard
 * for Subway Surfers City vertical depth & spatial framing!
 */
function createOverheadSkyBridge(
  biome: BiomeKind,
  guardianId: GuardianId,
): THREE.Group {
  const p = GUARDIANS[guardianId].palette;
  const group = new THREE.Group();
  const spanHalf = LANE_WIDTH * 1.5 + 2.4;

  const pillarMat = new THREE.MeshStandardMaterial({
    color: biome === 'basque_world' ? 0xcfc6b8 : p.buildingSecondary,
    roughness: 0.55,
    metalness: biome === 'tech_city' ? 0.35 : 0.08,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: p.buildingPrimary,
    roughness: 0.35,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: p.accent,
    emissive: p.glow,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.5,
  });

  // Solid side support piers outside the playable curbs
  for (const sx of [-spanHalf, spanHalf]) {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 7.6, 1.4),
      pillarMat,
    );
    pier.position.set(sx, 3.8, 0);
    group.add(pier);
  }

  // Elevated overhead span (clearance y = 6.2m so tall jumps & elevated platforms easily clear!)
  const bridgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(spanHalf * 2 + 1.2, 0.95, 2.2),
    deckMat,
  );
  bridgeBeam.position.set(0, 6.75, 0);
  group.add(bridgeBeam);

  // Glowing side ribbon / glass rail along the overhead bridge
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(spanHalf * 2 + 0.6, 0.36, 2.34),
    glassMat,
  );
  rail.position.set(0, 7.25, 0);
  group.add(rail);

  if (biome === 'music_city') {
    // Golden acoustic harp strings / arches rising above the bridge
    for (let k = -3; k <= 3; k++) {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 1.8 - Math.abs(k) * 0.22, 8),
        glassMat,
      );
      pipe.position.set(k * 1.2, 8.1 - Math.abs(k) * 0.11, 0);
      group.add(pipe);
    }
  } else if (biome === 'basque_world') {
    // Terracotta tiled roof over the Basque covered stone bridge
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(spanHalf * 2 + 1.4, 0.42, 2.6),
      new THREE.MeshStandardMaterial({ color: p.roofHex, roughness: 0.72 }),
    );
    roof.position.set(0, 7.65, 0);
    group.add(roof);
  }

  return group;
}

/**
 * Builds one seamless 28m city block chunk containing flanking architecture,
 * stylized trees, street lamps, curb railings, and periodic overhead sky-bridges.
 */
export function createWorldChunk(
  guardianId: GuardianId,
  chunkIndex: number,
  chunkLength: number,
): SceneryChunkBuild {
  const cfg = GUARDIANS[guardianId];
  const p = cfg.palette;
  const biome = cfg.biome;
  const group = new THREE.Group();
  const animatedProps: AnimatedWorldProp[] = [];
  const curbX = LANE_WIDTH * 1.5 + 1.15;

  const curbRailMat = new THREE.MeshStandardMaterial({
    color: p.curbHex,
    roughness: 0.55,
  });

  for (const side of [-1, 1] as const) {
    // Front & back hero buildings on each block with staggered silhouettes
    const b1 = createBiomeBuilding(
      biome,
      guardianId,
      chunkIndex + (side > 0 ? 1 : 0),
      side,
      animatedProps,
    );
    b1.position.set(side * (curbX + 3.6), 0, -5.2);
    group.add(b1);

    const b2 = createBiomeBuilding(
      biome,
      guardianId,
      chunkIndex + 2 + (side > 0 ? 0 : 1),
      side,
      animatedProps,
    );
    b2.position.set(side * (curbX + 4.1), 0, -19.2);
    group.add(b2);

    // Stylized urban park tree nestled in the courtyard between buildings
    const tree = createStylizedTree(biome, p.foliageHex, p.accent);
    tree.position.set(side * (curbX + 1.85), 0, -12.4);
    const scale = 0.88 + ((chunkIndex * 3 + (side > 0 ? 1 : 2)) % 3) * 0.12;
    tree.scale.setScalar(scale);
    group.add(tree);

    // Street lamp illuminating the sidewalk
    const lamp = createStreetLamp(biome, p.accent);
    lamp.position.set(side * (curbX + 0.35), 0, -12.2);
    lamp.rotation.y = side > 0 ? Math.PI : 0;
    group.add(lamp);

    // Sleek raised sidewalk curb plinth with luminous energy accent strip
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.24, chunkLength),
      curbRailMat,
    );
    sidewalk.position.set(side * (curbX + 0.35), 0.12, -chunkLength * 0.5);
    group.add(sidewalk);

    const curbGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.09, chunkLength),
      new THREE.MeshStandardMaterial({
        color: p.accent,
        emissive: p.glow,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      }),
    );
    curbGlow.position.set(side * (curbX - 0.18), 0.22, -chunkLength * 0.5);
    group.add(curbGlow);

    // Street-side urban bench & glowing safety bollard for sidewalk life!
    const benchWoodMat = new THREE.MeshStandardMaterial({
      color: biome === 'tech_city' ? 0x3b4d70 : 0x9c6644,
      roughness: 0.65,
    });
    const benchSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.1, 1.85),
      benchWoodMat,
    );
    benchSeat.position.set(side * (curbX + 0.45), 0.56, -6.2);
    group.add(benchSeat);
    const benchBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.42, 1.85),
      benchWoodMat,
    );
    benchBack.position.set(side * (curbX + 0.66), 0.78, -6.2);
    group.add(benchBack);

    const bollard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.72, 8),
      curbRailMat,
    );
    bollard.position.set(side * (curbX + 0.12), 0.52, -20.5);
    group.add(bollard);
    const bollardCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({
        color: p.accent,
        emissive: p.glow,
        emissiveIntensity: 0.9,
      }),
    );
    bollardCap.position.set(side * (curbX + 0.12), 0.9, -20.5);
    group.add(bollardCap);
  }

  // Every 3rd city block features a dramatic overhead sky-bridge + animated Sky-Monorail tram!
  if (chunkIndex % 3 === 1) {
    const bridge = createOverheadSkyBridge(biome, guardianId);
    bridge.position.set(0, 0, -chunkLength * 0.5);
    group.add(bridge);

    // Sleek animated Sky-Tram gliding smoothly across the viaduct!
    const tram = new THREE.Group();
    const tramBodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.3,
    });
    const tramStripeMat = new THREE.MeshStandardMaterial({
      color: p.accent,
      emissive: p.glow,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    const tramWinMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a6e,
      roughness: 0.15,
      metalness: 0.7,
    });
    const car = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.15, 1.05), tramBodyMat);
    tram.add(car);
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 1.1), tramWinMat);
    win.position.y = 0.12;
    tram.add(win);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.18, 1.12), tramStripeMat);
    stripe.position.y = -0.28;
    tram.add(stripe);

    tram.position.set(0, 7.85, -chunkLength * 0.5);
    group.add(tram);
    animatedProps.push({
      mesh: tram,
      kind: 'glide_x',
      baseY: 7.85,
      phase: chunkIndex * 1.9,
      speed: 0.55,
    });
  }

  // Every 4th block features a floating sunlit Sky-Blimp / Dirigible drifting high overhead!
  if (chunkIndex % 4 === 2) {
    const blimp = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 14, 10),
      new THREE.MeshStandardMaterial({
        color: p.buildingPrimary,
        roughness: 0.35,
      }),
    );
    hull.scale.set(2.3, 0.9, 0.9);
    blimp.add(hull);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(1.28, 1.28, 1.1, 14),
      new THREE.MeshStandardMaterial({
        color: p.accent,
        emissive: p.glow,
        emissiveIntensity: 0.65,
      }),
    );
    band.rotation.z = Math.PI / 2;
    blimp.add(band);
    const gondola = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.55, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x243b6b, roughness: 0.4 }),
    );
    gondola.position.y = -1.25;
    blimp.add(gondola);

    blimp.position.set(0, 15.5, -chunkLength * 0.5);
    group.add(blimp);
    animatedProps.push({
      mesh: blimp,
      kind: 'glide_x',
      baseY: 15.5,
      phase: chunkIndex * 2.7 + 1.1,
      speed: 0.28,
    });
  }

  // Every 5th block features an illuminated glass & neon Covered Transit Arcade spanning high above the track!
  if (chunkIndex % 5 === 3) {
    const spanHalf = LANE_WIDTH * 1.5 + 1.9;
    const archRibMat = new THREE.MeshStandardMaterial({
      color: p.buildingSecondary,
      roughness: 0.35,
      metalness: 0.45,
    });
    const neonRibMat = new THREE.MeshStandardMaterial({
      color: p.accent,
      emissive: p.glow,
      emissiveIntensity: 0.95,
      roughness: 0.15,
    });
    for (let r = 0; r < 3; r++) {
      const rz = -4 - r * 8.5;
      for (const sx of [-spanHalf, spanHalf]) {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 6.7, 0.55),
          archRibMat,
        );
        col.position.set(sx, 3.35, rz);
        group.add(col);
      }
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(spanHalf * 2 + 0.5, 0.38, 0.6),
        archRibMat,
      );
      beam.position.set(0, 6.75, rz);
      group.add(beam);

      const neon = new THREE.Mesh(
        new THREE.BoxGeometry(spanHalf * 1.85, 0.14, 0.2),
        neonRibMat,
      );
      neon.position.set(0, 6.52, rz);
      group.add(neon);
    }
  }

  return { group, animatedProps };
}

/**
 * Distant layered city skyline & sunlit mountains perched on the horizon
 * for true metropolitan depth and zero flat void!
 */
export function createHorizonBackdrop(guardianId: GuardianId): THREE.Group {
  const cfg = GUARDIANS[guardianId];
  const p = cfg.palette;
  const biome = cfg.biome;
  const group = new THREE.Group();

  const hillMat = new THREE.MeshStandardMaterial({
    color:
      biome === 'basque_world' || biome === 'eco_city'
        ? 0x3da864
        : new THREE.Color(p.skyZenith).lerp(new THREE.Color(p.buildingSecondary), 0.55),
    roughness: 0.9,
  });

  // Distant rolling hills / Pyrenean peaks
  const hills = [
    { x: -46, z: -116, r: 28, h: 34 },
    { x: -16, z: -126, r: 34, h: 42 },
    { x: 20, z: -124, r: 32, h: 38 },
    { x: 50, z: -114, r: 26, h: 32 },
  ];
  for (const hk of hills) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(hk.r, hk.h, 7), hillMat);
    hill.position.set(hk.x, hk.h * 0.42, hk.z);
    group.add(hill);
  }

  // Layered distant city skyline skyscrapers in Tech City & Music City!
  if (biome === 'tech_city' || biome === 'music_city' || biome === 'eco_city') {
    const towerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(p.buildingSecondary).lerp(new THREE.Color(p.skyHorizon), 0.35),
      roughness: 0.6,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: p.accent,
      emissive: p.glow,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });
    const skyline = [
      { x: -32, z: -102, w: 6, h: 28 },
      { x: -22, z: -108, w: 7.5, h: 38 },
      { x: -9, z: -112, w: 6.5, h: 32 },
      { x: 10, z: -110, w: 7, h: 42 },
      { x: 24, z: -106, w: 6.5, h: 34 },
      { x: 36, z: -100, w: 6, h: 26 },
    ];
    for (const sk of skyline) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(sk.w, sk.h, sk.w), towerMat);
      t.position.set(sk.x, sk.h * 0.5, sk.z);
      group.add(t);

      const spire = new THREE.Mesh(
        new THREE.BoxGeometry(sk.w * 0.72, 0.8, sk.w * 0.72),
        tipMat,
      );
      spire.position.set(sk.x, sk.h + 0.4, sk.z);
      group.add(spire);
    }
  }

  // Sculpted stylized 3D sunlit clouds across the horizon for layered spatial depth
  const cloudMat = new THREE.MeshStandardMaterial({
    color: biome === 'music_city' ? 0xffe4d1 : 0xf4f9ff,
    emissive: biome === 'music_city' ? 0xffb38a : 0xd6ebff,
    emissiveIntensity: 0.18,
    roughness: 0.9,
  });
  const cloudSpecs = [
    { x: -38, y: 28, z: -98, s: 2.2 },
    { x: -8, y: 34, z: -108, s: 2.6 },
    { x: 24, y: 29, z: -102, s: 2.1 },
    { x: 46, y: 32, z: -96, s: 1.9 },
  ];
  for (const cs of cloudSpecs) {
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);
    for (const [px, py, pz, pr] of [
      [-1.1, 0, 0, 0.85],
      [0, 0.35, 0.1, 1.15],
      [1.15, 0.05, -0.05, 0.88],
      [0.35, -0.15, 0.3, 0.78],
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), cloudMat);
      puff.position.set(px * cs.s, py * cs.s, pz * cs.s);
      puff.scale.setScalar(cs.s);
      cg.add(puff);
    }
    group.add(cg);
  }

  return group;
}
