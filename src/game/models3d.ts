import * as THREE from 'three';
import { GUARDIANS, GuardianId } from './guardians';
import {
  createAnswerRuneTexture,
  createContactShadowTexture,
  createGlowSpriteTexture,
  createPhasePortalBannerTexture,
  createRampChevronTexture,
  createWoodChevronTexture,
} from './textures';
import { AccessoryId, LANE_WIDTH } from './rules';
import { ChallengeMechanic } from './questionEngine';

export interface GuardianRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  head: THREE.Group;
  headProp: THREE.Group;
  eyesGroup: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  accessory: THREE.Object3D;
  scarfTailL: THREE.Object3D;
  scarfTailR: THREE.Object3D;
  shieldMesh: THREE.Mesh;
  potionAuraMesh: THREE.Mesh;
  hoverboardGroup: THREE.Group;
  feverAuraMesh: THREE.Mesh;
}

let cachedWarmGlowTex: THREE.CanvasTexture | null = null;
let cachedRampTex: THREE.CanvasTexture | null = null;
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
let cachedCrateTex: THREE.CanvasTexture | null = null;

function getWarmGlowTex(): THREE.CanvasTexture {
  if (!cachedWarmGlowTex) {
    cachedWarmGlowTex = createGlowSpriteTexture(
      'rgba(255, 228, 140, 0.9)',
      'rgba(90, 210, 255, 0.32)',
    );
  }
  return cachedWarmGlowTex;
}

function getRampTex(): THREE.CanvasTexture {
  if (!cachedRampTex) {
    cachedRampTex = createRampChevronTexture('#38e2ff');
  }
  return cachedRampTex;
}

function getContactShadowTex(): THREE.CanvasTexture {
  if (!cachedContactShadowTex) {
    cachedContactShadowTex = createContactShadowTexture();
  }
  return cachedContactShadowTex;
}

function getMysteryCrateTex(): THREE.CanvasTexture {
  if (!cachedCrateTex) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, '#7c3aed');
    grad.addColorStop(1, '#4c1d95');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = '#ffe57f';
    ctx.font = '900 78px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 64, 68);
    cachedCrateTex = new THREE.CanvasTexture(canvas);
    cachedCrateTex.colorSpace = THREE.SRGBColorSpace;
  }
  return cachedCrateTex;
}

/**
 * Builds an expressive 20+ part procedural 3D IkasiGune Guardian with articulated
 * limbs, blinking eyes, fluttering scarf tails, subject backpack, springy headProp,
 * and unlockable 3D accessories (Goggles, Star Cape, Wise Crown).
 */
export function createGuardianModel(
  guardianId: GuardianId,
  cosmeticAccessory: AccessoryId = 'none',
): GuardianRig {
  const cfg = GUARDIANS[guardianId];
  const p = cfg.palette;

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torsoGroup = new THREE.Group();
  bodyGroup.add(torsoGroup);

  const matBody = new THREE.MeshStandardMaterial({
    color: p.body,
    roughness: 0.48,
    metalness: 0.1,
  });
  const matHood = new THREE.MeshStandardMaterial({
    color: p.hood,
    roughness: 0.62,
    metalness: 0.08,
  });
  const matFace = new THREE.MeshStandardMaterial({
    color: p.face,
    roughness: 0.42,
    metalness: 0.02,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: p.accent,
    emissive: p.glow,
    emissiveIntensity: 0.58,
    roughness: 0.16,
    metalness: 0.45,
  });
  const matTrim = new THREE.MeshStandardMaterial({
    color: 0xffdf78,
    roughness: 0.24,
    metalness: 0.78,
  });
  const matLeather = new THREE.MeshStandardMaterial({
    color: 0x5c3c24,
    roughness: 0.78,
  });
  const matCheek = new THREE.MeshStandardMaterial({
    color: 0xff829c,
    roughness: 0.6,
    transparent: true,
    opacity: 0.64,
  });
  const matDark = new THREE.MeshStandardMaterial({
    color: 0x101729,
    roughness: 0.12,
    metalness: 0.2,
  });
  const matHighlight = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const matSneaker = new THREE.MeshStandardMaterial({
    color: 0x1e2c4a,
    roughness: 0.45,
    metalness: 0.15,
  });
  const matSole = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
  });

  // 1. Articulated Legs + Urban Runner Sneakers with White Soles (pivoted at hip y = 0.52)
  const legGeo = new THREE.CapsuleGeometry(0.14, 0.26, 6, 12);
  const footGeo = new THREE.SphereGeometry(0.175, 12, 10);
  const bootCuffGeo = new THREE.TorusGeometry(0.145, 0.036, 6, 14);

  const makeLeg = (x: number): THREE.Group => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.52, 0);
    const leg = new THREE.Mesh(legGeo, matHood);
    leg.position.y = -0.18;
    leg.castShadow = true;
    hip.add(leg);

    const cuff = new THREE.Mesh(bootCuffGeo, matFace);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.3, 0);
    hip.add(cuff);

    const shoe = new THREE.Mesh(footGeo, matSneaker);
    shoe.scale.set(1, 0.66, 1.46);
    shoe.position.set(0, -0.38, -0.05);
    shoe.castShadow = true;
    hip.add(shoe);

    const sole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.168, 0.155, 0.065, 16),
      matSole,
    );
    sole.scale.z = 1.45;
    sole.position.set(0, -0.46, -0.05);
    hip.add(sole);
    return hip;
  };

  const leftLeg = makeLeg(-0.22);
  const rightLeg = makeLeg(0.22);
  bodyGroup.add(leftLeg, rightLeg);

  // 2. Sculpted Tunic + Belt + Gold Hem Trim
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.47, 0.74, 20),
    matBody,
  );
  torso.position.y = 0.86;
  torso.castShadow = true;
  torsoGroup.add(torso);

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.415, 0.042, 8, 22),
    matLeather,
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.74;
  torsoGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.06), matTrim);
  buckle.position.set(0, 0.74, -0.43);
  torsoGroup.add(buckle);

  const hemRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.036, 8, 24),
    matTrim,
  );
  hemRing.rotation.x = Math.PI / 2;
  hemRing.position.y = 0.51;
  torsoGroup.add(hemRing);

  // Scarf Collar + Twin Animated Fluttering Scarf Tails
  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.1, 10, 22),
    matHood,
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.2;
  scarf.castShadow = true;
  torsoGroup.add(scarf);

  const makeScarfTail = (xOff: number, len: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.16, 0.28);
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, len, 0.05),
      matAccent,
    );
    tail.position.set(0, -len * 0.48, 0.08);
    tail.rotation.x = 0.45;
    pivot.add(tail);
    return pivot;
  };
  const scarfTailL = makeScarfTail(-0.14, 0.58);
  const scarfTailR = makeScarfTail(0.14, 0.46);
  torsoGroup.add(scarfTailL, scarfTailR);

  // Front Glowing Guardian Chest Gem
  const frontGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    matAccent,
  );
  frontGem.position.set(0, 0.98, -0.37);
  torsoGroup.add(frontGem);

  // Subject-themed Backpack + Optional Star Cape Accessory
  const accessory = new THREE.Group();
  accessory.position.set(0, 1.06, 0.3);
  torsoGroup.add(accessory);

  const capeMat =
    cosmeticAccessory === 'cape'
      ? new THREE.MeshStandardMaterial({
          color: 0x3b2d94,
          emissive: 0x5c3df5,
          emissiveIntensity: 0.35,
          roughness: 0.4,
        })
      : matHood;
  const capeScaleY = cosmeticAccessory === 'cape' ? 1.38 : 1.0;
  const cape = new THREE.Mesh(
    new THREE.ConeGeometry(0.44, 0.78, 8, 1, false),
    capeMat,
  );
  cape.scale.set(1.12, capeScaleY, 0.32);
  cape.position.set(0, -0.28 * capeScaleY, 0.14);
  cape.rotation.x = 0.32;
  cape.castShadow = true;
  accessory.add(cape);

  if (cosmeticAccessory === 'cape') {
    const starBadge = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      matTrim,
    );
    starBadge.position.set(0, -0.44, 0.34);
    accessory.add(starBadge);
  }

  if (guardianId === 'ku') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.14), matLeather);
    frame.position.set(0, -0.1, 0.2);
    accessory.add(frame);
    for (let r = -1; r <= 1; r += 2) {
      for (let b = -1; b <= 1; b++) {
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(0.048, 8, 8),
          b === 0 ? matAccent : matTrim,
        );
        bead.position.set(b * 0.11, -0.1 + r * 0.075, 0.28);
        accessory.add(bead);
      }
    }
  } else if (guardianId === 'kimu') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.2), matLeather);
    pack.position.set(0, -0.12, 0.2);
    accessory.add(pack);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.22), matAccent);
    flap.position.set(0, 0.02, 0.21);
    accessory.add(flap);
  } else if (guardianId === 'doinu') {
    const lyreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.036, 8, 18, Math.PI * 1.4),
      matTrim,
    );
    lyreRing.rotation.z = -Math.PI * 0.2;
    lyreRing.position.set(0, -0.06, 0.24);
    accessory.add(lyreRing);
    const noteCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 10, 8),
      matAccent,
    );
    noteCore.position.set(0, -0.1, 0.24);
    accessory.add(noteCore);
  } else {
    const shell = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.36, 7),
      matAccent,
    );
    shell.rotation.x = Math.PI * 0.62;
    shell.position.set(0, -0.1, 0.24);
    accessory.add(shell);
  }

  // 3. Articulated Arms with Shoulder Caps & Gold Wristbands
  const armGeo = new THREE.CapsuleGeometry(0.11, 0.28, 6, 10);
  const makeArm = (side: -1 | 1): THREE.Group => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.45, 1.08, 0);

    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 10, 8),
      matHood,
    );
    shoulder.add(pauldron);

    const arm = new THREE.Mesh(armGeo, matBody);
    arm.position.y = -0.19;
    arm.rotation.z = side * 0.24;
    arm.castShadow = true;
    shoulder.add(arm);

    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.026, 6, 12),
      matTrim,
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.05, -0.3, 0);
    shoulder.add(cuff);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), matFace);
    paw.position.set(side * 0.06, -0.36, -0.02);
    shoulder.add(paw);
    return shoulder;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoGroup.add(leftArm, rightArm);

  // 4. Expressive Head + Blinking Eyes, Eyebrows, Smile & Springy HeadProp
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  torsoGroup.add(head);

  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 20, 18),
    matFace,
  );
  headSphere.scale.set(1.06, 0.96, 0.98);
  headSphere.position.z = -0.09;
  headSphere.castShadow = true;
  head.add(headSphere);

  const eyesGroup = new THREE.Group();
  head.add(eyesGroup);

  const eyeGeo = new THREE.SphereGeometry(0.072, 12, 10);
  const glintBigGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const glintSmallGeo = new THREE.SphereGeometry(0.014, 6, 6);
  const cheekGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const browGeo = new THREE.CapsuleGeometry(0.018, 0.08, 4, 6);

  for (const sx of [-0.155, 0.155]) {
    const eye = new THREE.Mesh(eyeGeo, matDark);
    eye.position.set(sx, 0.02, -0.46);
    eyesGroup.add(eye);

    const glint1 = new THREE.Mesh(glintBigGeo, matHighlight);
    glint1.position.set(sx - 0.022, 0.048, -0.52);
    eyesGroup.add(glint1);

    const glint2 = new THREE.Mesh(glintSmallGeo, matHighlight);
    glint2.position.set(sx + 0.022, 0.0, -0.518);
    eyesGroup.add(glint2);

    const brow = new THREE.Mesh(browGeo, matHood);
    brow.rotation.z = Math.PI / 2 + (sx < 0 ? 0.14 : -0.14);
    brow.position.set(sx, 0.13, -0.46);
    head.add(brow);

    const cheek = new THREE.Mesh(cheekGeo, matCheek);
    cheek.scale.set(1.35, 0.65, 0.45);
    cheek.position.set(sx * 1.52, -0.065, -0.435);
    head.add(cheek);
  }

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.016, 6, 12, Math.PI),
    matDark,
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.055, -0.505);
  head.add(smile);

  // Unlockable 3D Cosmetic: Gafas Turbo (sleek neon racing goggles resting on forehead)
  if (cosmeticAccessory === 'goggles') {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.43, 0.038, 8, 22),
      matDark,
    );
    strap.rotation.x = Math.PI / 2;
    strap.position.y = 0.16;
    head.add(strap);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x38e2ff,
      emissive: 0x1bb5ff,
      emissiveIntensity: 0.6,
      roughness: 0.1,
      metalness: 0.85,
    });
    for (const gx of [-0.15, 0.15]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), matTrim);
      rim.position.set(gx, 0.18, -0.46);
      head.add(rim);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 14), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(gx, 0.18, -0.47);
      head.add(lens);
    }
  }

  const headProp = new THREE.Group();
  headProp.position.set(0, 0.36, 0);
  head.add(headProp);

  // Unlockable 3D Cosmetic: Corona Sabia (golden crown perched atop the guardian)
  if (cosmeticAccessory === 'crown') {
    const crownBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.16, 8),
      matTrim,
    );
    crownBand.position.set(0, 0.22, -0.04);
    headProp.add(crownBand);
    for (let c = 0; c < 5; c++) {
      const ang = (c / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), matTrim);
      tip.position.set(Math.cos(ang) * 0.21, 0.35, -0.04 + Math.sin(ang) * 0.21);
      headProp.add(tip);
    }
  }

  // Guardian-specific sculpted headgear
  if (guardianId === 'ku') {
    const hoodDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      matHood,
    );
    hoodDome.position.y = 0.04;
    hoodDome.castShadow = true;
    head.add(hoodDome);

    const hoodPeak = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.38, 8),
      matHood,
    );
    hoodPeak.position.set(0, 0.1, 0.04);
    hoodPeak.rotation.x = 0.14;
    hoodPeak.castShadow = true;
    headProp.add(hoodPeak);

    const earGeo = new THREE.ConeGeometry(0.16, 0.36, 4);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, matBody);
      ear.position.set(side * 0.43, 0.16, 0.02);
      ear.rotation.z = -side * 0.95;
      ear.castShadow = true;
      head.add(ear);
    }

    const browGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.105, 0),
      matAccent,
    );
    browGem.position.set(0, 0.255, -0.407);
    head.add(browGem);
  } else if (guardianId === 'kimu') {
    const leafCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      matHood,
    );
    leafCap.position.y = 0.06;
    leafCap.castShadow = true;
    head.add(leafCap);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.048, 0.32, 8),
      matHood,
    );
    stem.position.set(0, 0.16, 0);
    headProp.add(stem);

    const leafGeo = new THREE.SphereGeometry(0.19, 12, 10);
    const leafL = new THREE.Mesh(leafGeo, matAccent);
    leafL.scale.set(1.38, 0.36, 0.74);
    leafL.position.set(-0.2, 0.28, 0);
    leafL.rotation.z = 0.44;
    headProp.add(leafL);

    const leafR = new THREE.Mesh(leafGeo, matBody);
    leafR.scale.set(1.22, 0.34, 0.7);
    leafR.position.set(0.18, 0.32, 0.03);
    leafR.rotation.z = -0.52;
    headProp.add(leafR);
  } else if (guardianId === 'doinu') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      matBody,
    );
    cap.position.y = 0.06;
    head.add(cap);

    const hornCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, -0.02, 0),
      new THREE.Vector3(-0.48, 0.18, 0.04),
      new THREE.Vector3(-0.36, 0.42, -0.02),
    ]);
    const hornCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.22, -0.02, 0),
      new THREE.Vector3(0.48, 0.18, 0.04),
      new THREE.Vector3(0.36, 0.42, -0.02),
    ]);
    const hornL = new THREE.Mesh(
      new THREE.TubeGeometry(hornCurveL, 14, 0.08, 8, false),
      matAccent,
    );
    const hornR = new THREE.Mesh(
      new THREE.TubeGeometry(hornCurveR, 14, 0.08, 8, false),
      matAccent,
    );
    hornL.castShadow = true;
    hornR.castShadow = true;
    headProp.add(hornL, hornR);

    const crownRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.028, 8, 18),
      matTrim,
    );
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.set(0, 0.36, 0);
    headProp.add(crownRing);
  } else {
    const crestCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, -0.26),
      new THREE.Vector3(0, 0.22, 0.02),
      new THREE.Vector3(0, 0.1, 0.46),
      new THREE.Vector3(0, -0.1, 0.66),
    ]);
    const waveCrest = new THREE.Mesh(
      new THREE.TubeGeometry(crestCurve, 16, 0.15, 10, false),
      matBody,
    );
    waveCrest.castShadow = true;
    headProp.add(waveCrest);

    const foamTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      matAccent,
    );
    foamTip.position.set(0, -0.1, 0.66);
    headProp.add(foamTip);

    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.32, 6),
        matHood,
      );
      fin.position.set(side * 0.42, 0.06, 0.08);
      fin.rotation.z = -side * 1.1;
      fin.rotation.x = 0.35;
      head.add(fin);
    }
  }

  // 5. Sleek orbiting Shield ring
  const shieldMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.055, 10, 28),
    new THREE.MeshStandardMaterial({
      color: 0x7ae2ff,
      emissive: 0x3eb8ff,
      emissiveIntensity: 0.78,
      transparent: true,
      opacity: 0.74,
      roughness: 0.2,
      metalness: 0.4,
      depthWrite: false,
    }),
  );
  shieldMesh.rotation.x = Math.PI / 2 - 0.18;
  shieldMesh.position.y = 0.88;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // 6. Elixir Potion boost ring aura
  const potionAuraMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.08, 10, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xff5a36,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }),
  );
  potionAuraMesh.rotation.x = Math.PI / 2;
  potionAuraMesh.position.y = 0.22;
  potionAuraMesh.visible = false;
  root.add(potionAuraMesh);

  // 7. Subway Surfers-style 3D Aero-Tabla (Hoverboard) beneath guardian's feet!
  const hoverboardGroup = new THREE.Group();
  const boardDeckMat = new THREE.MeshPhysicalMaterial({
    color: p.hood,
    roughness: 0.22,
    metalness: 0.45,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });
  const boardGlowMat = new THREE.MeshStandardMaterial({
    color: p.accent,
    emissive: p.glow,
    emissiveIntensity: 1.0,
    roughness: 0.15,
  });
  const boardDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.08, 1.56),
    boardDeckMat,
  );
  boardDeck.position.set(0, 0.18, 0);
  hoverboardGroup.add(boardDeck);

  // Tapered nose & tail caps
  const noseCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.38, 0.08, 12),
    boardDeckMat,
  );
  noseCap.position.set(0, 0.18, -0.76);
  hoverboardGroup.add(noseCap);
  const tailCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.38, 0.08, 12),
    boardDeckMat,
  );
  tailCap.position.set(0, 0.18, 0.76);
  hoverboardGroup.add(tailCap);

  // Luminous side neon trim rails
  for (const sx of [-0.39, 0.39]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 1.52),
      boardGlowMat,
    );
    rail.position.set(sx, 0.19, 0);
    hoverboardGroup.add(rail);
  }
  // Twin rear thruster jets
  for (const sx of [-0.2, 0.2]) {
    const jet = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.42, 8),
      boardGlowMat,
    );
    jet.rotation.x = Math.PI / 2;
    jet.position.set(sx, 0.16, 1.08);
    hoverboardGroup.add(jet);
  }
  const boardUnderglow = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.62, 18),
    new THREE.MeshBasicMaterial({
      color: p.accent,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  boardUnderglow.rotation.x = -Math.PI / 2;
  boardUnderglow.position.set(0, 0.06, 0);
  hoverboardGroup.add(boardUnderglow);
  hoverboardGroup.visible = false;
  root.add(hoverboardGroup);

  // 8. Golden Knowledge Fever (¡Fiebre de Saber!) aura halo
  const feverAuraMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.075, 10, 28),
    new THREE.MeshStandardMaterial({
      color: 0xffe45e,
      emissive: 0xffae00,
      emissiveIntensity: 1.1,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  feverAuraMesh.rotation.x = Math.PI / 2;
  feverAuraMesh.position.y = 0.62;
  feverAuraMesh.visible = false;
  root.add(feverAuraMesh);

  return {
    root,
    bodyGroup,
    torsoGroup,
    head,
    headProp,
    eyesGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    accessory,
    scarfTailL,
    scarfTailR,
    shieldMesh,
    potionAuraMesh,
    hoverboardGroup,
    feverAuraMesh,
  };
}

export type ObstacleKind =
  | 'hurdle'
  | 'arch'
  | 'barricade'
  | 'drone'
  | 'tram'
  | 'laser';

let hurdleTex: THREE.CanvasTexture | null = null;
let archTex: THREE.CanvasTexture | null = null;

/**
 * Stylized urban Subway Surfers City obstacles:
 * - hurdle: sleek neon-amber street barrier to jump over
 * - arch: elevated transit signal gantry to slide under
 * - barricade: vibrant futuristic urban transit pod / cargo stack to weave around (solid!)
 * - drone: animated hovering patrol drone moving horizontally across lanes
 * - tram: full-scale 9.2m oncoming city metro train with headlights & surfable flat roof (solid!)
 * - laser: twin hazard pylons projecting pulsing energy beams to jump over or weave around
 */
export function createObstacleModel(kind: ObstacleKind): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2a3b5e,
    roughness: 0.36,
    metalness: 0.65,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    roughness: 0.4,
    metalness: 0.12,
  });

  // Grounded contact shadow under every obstacle for unmistakable 3D spatial depth
  const shadowW = kind === 'tram' ? 2.55 : kind === 'barricade' ? 2.45 : 2.35;
  const shadowL = kind === 'tram' ? 9.6 : kind === 'barricade' ? 2.35 : 1.35;
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowW, shadowL),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTex(),
      transparent: true,
      opacity: kind === 'drone' ? 0.42 : 0.56,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.036, 0);
  group.add(contactShadow);

  if (kind === 'hurdle') {
    if (!hurdleTex) hurdleTex = createWoodChevronTexture('#ffbf38', '#253559');
    const barMat = new THREE.MeshStandardMaterial({
      map: hurdleTex,
      roughness: 0.4,
    });
    for (const sx of [-1.0, 1.0]) {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.2, 8),
        steelMat,
      );
      base.position.set(sx, 0.1, 0);
      group.add(base);

      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 1.05, 8),
        whiteMat,
      );
      post.position.set(sx, 0.56, 0);
      post.castShadow = true;
      group.add(post);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.46, 0.18), barMat);
    bar.position.set(0, 0.82, 0);
    bar.castShadow = true;
    group.add(bar);
  } else if (kind === 'laser') {
    // Twin hazard emitter pylons + glowing crimson-orange energy beams
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xffb703,
      roughness: 0.35,
      metalness: 0.25,
    });
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0xff3b5c,
      emissive: 0xff2244,
      emissiveIntensity: 1.35,
      roughness: 0.1,
    });
    for (const sx of [-1.04, 1.04]) {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.26, 0.42),
        steelMat,
      );
      base.position.set(sx, 0.13, 0);
      group.add(base);

      const pylon = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 1.24, 0.28),
        hazardMat,
      );
      pylon.position.set(sx, 0.72, 0);
      pylon.castShadow = true;
      group.add(pylon);

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        beamMat,
      );
      beacon.position.set(sx, 1.46, 0);
      beacon.name = sx < 0 ? 'laserBeaconL' : 'laserBeaconR';
      group.add(beacon);
    }
    for (const by of [0.54, 1.02]) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 2.04, 8),
        beamMat,
      );
      beam.rotation.z = Math.PI / 2;
      beam.position.set(0, by, 0);
      beam.name = by < 0.8 ? 'laserBeamLow' : 'laserBeamHigh';
      group.add(beam);
    }
  } else if (kind === 'tram') {
    // Sleek 9.2m oncoming futuristic Subway Surfers City Metro Train (roof walkable at y = 2.25!)
    const trainL = 9.2;
    const trainW = 2.18;
    const trainH = 2.25;

    const hullMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      roughness: 0.26,
      metalness: 0.35,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xffbf38,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const winMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f3d,
      roughness: 0.12,
      metalness: 0.85,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfff9c4,
      emissive: 0xffe066,
      emissiveIntensity: 1.8,
      roughness: 0.1,
    });
    const destMat = new THREE.MeshStandardMaterial({
      color: 0x38e2ff,
      emissive: 0x00c8ff,
      emissiveIntensity: 1.2,
      roughness: 0.15,
    });

    // Undercarriage bogie skirt
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(trainW - 0.18, 0.36, trainL - 0.3),
      steelMat,
    );
    skirt.position.set(0, 0.18, 0);
    group.add(skirt);

    // Main carriage body
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(trainW, trainH - 0.44, trainL),
      hullMat,
    );
    body.position.set(0, 0.36 + (trainH - 0.44) * 0.5, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Clean walkable white transit roof at y = 2.25
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(trainW + 0.04, 0.16, trainL + 0.04),
      whiteMat,
    );
    roof.position.set(0, trainH - 0.08, 0);
    roof.receiveShadow = true;
    group.add(roof);

    // Rooftop low-profile AC pods
    for (const az of [-2.4, 2.2]) {
      const ac = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.14, 1.45),
        steelMat,
      );
      ac.position.set(0, trainH + 0.04, az);
      group.add(ac);
    }

    // Vibrant golden speed stripe wrapping around sides & nose
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(trainW + 0.06, 0.24, trainL + 0.06),
      stripeMat,
    );
    stripe.position.set(0, 0.94, 0);
    group.add(stripe);

    // Front panoramic windshield (+Z facing the runner!)
    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(trainW - 0.28, 0.72, 0.12),
      winMat,
    );
    windshield.position.set(0, 1.54, trainL * 0.5 + 0.02);
    group.add(windshield);

    // Glowing cyan route display bar above windshield
    const destBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.18, 0.1),
      destMat,
    );
    destBar.position.set(0, 2.02, trainL * 0.5 + 0.03);
    group.add(destBar);

    // Twin bright oncoming headlights + additive glow halos so player spots the train instantly!
    for (const hx of [-0.66, 0.66]) {
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.1, 12),
        headlightMat,
      );
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(hx, 0.66, trainL * 0.5 + 0.04);
      group.add(lamp);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: getWarmGlowTex(),
          color: 0xfff0a0,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      halo.position.set(hx, 0.66, trainL * 0.5 + 0.22);
      halo.scale.set(1.55, 1.55, 1);
      group.add(halo);
    }

    // Side passenger windows
    for (let w = -1; w <= 1; w++) {
      const sideWin = new THREE.Mesh(
        new THREE.BoxGeometry(trainW + 0.05, 0.58, 2.1),
        winMat,
      );
      sideWin.position.set(0, 1.5, w * 2.75);
      group.add(sideWin);
    }
  } else if (kind === 'arch') {
    if (!archTex) archTex = createWoodChevronTexture('#38e2ff', '#1c2f54');
    const beamMat = new THREE.MeshStandardMaterial({
      map: archTex,
      roughness: 0.36,
    });
    for (const sx of [-1.1, 1.1]) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 2.75, 0.28),
        steelMat,
      );
      pillar.position.set(sx, 1.375, 0);
      pillar.castShadow = true;
      group.add(pillar);
    }
    const crossBeam = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 0.96, 0.36),
      beamMat,
    );
    crossBeam.position.set(0, 2.08, 0);
    crossBeam.castShadow = true;
    group.add(crossBeam);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(2.56, 0.18, 0.44),
      whiteMat,
    );
    cap.position.set(0, 2.64, 0);
    group.add(cap);
  } else if (kind === 'drone') {
    // Stylized hovering patrol drone with glowing visor & spinning rotor ring!
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0xff5a5f,
      roughness: 0.28,
      metalness: 0.4,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0xffa62b,
      emissiveIntensity: 1.1,
      roughness: 0.15,
    });

    const hull = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), hullMat);
    hull.scale.set(1.25, 0.72, 1.1);
    hull.position.y = 1.05;
    hull.castShadow = true;
    group.add(hull);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.08, 8, 22),
      steelMat,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.05;
    group.add(ring);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.24, 0.24),
      visorMat,
    );
    visor.position.set(0, 1.08, 0.56);
    group.add(visor);

    const rotor = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.05, 0.16),
      whiteMat,
    );
    rotor.position.set(0, 1.54, 0);
    rotor.name = 'droneRotor';
    group.add(rotor);
  } else {
    // Sleek futuristic city cargo/transit barricade pod (high visual pop!)
    const podMat = new THREE.MeshStandardMaterial({
      color: 0xff7043,
      roughness: 0.38,
      metalness: 0.18,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x38e2ff,
      emissive: 0x1b9ce5,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.6,
    });

    const lower = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 1.45, 1.8),
      podMat,
    );
    lower.position.set(0, 0.725, 0);
    lower.castShadow = true;
    group.add(lower);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.12, 0.26, 1.86),
      whiteMat,
    );
    stripe.position.set(0, 0.92, 0);
    group.add(stripe);

    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.72, 1.32),
      steelMat,
    );
    cab.position.set(0, 1.8, 0);
    cab.castShadow = true;
    group.add(cab);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.48, 0.12),
      glassMat,
    );
    windshield.position.set(0, 1.82, 0.66);
    group.add(windshield);
  }

  return group;
}

export interface ElevatedPlatformSpec {
  group: THREE.Group;
  deckY: number;
  rampLength: number;
  deckLength: number;
}

/**
 * Subway Surfers City-style elevated rooftop/transit deck with glowing entry ramp!
 * Local coordinates:
 * - Ramp rises from z = +rampLength (y = 0) up to z = 0 (y = deckY)
 * - Flat elevated deck spans from z = 0 to z = -deckLength at y = deckY
 */
export function createElevatedPlatformModel(
  accentHex: number,
  roofHex: number,
): ElevatedPlatformSpec {
  const deckY = 2.05;
  const rampLength = 4.6;
  const deckLength = 12.0;
  const width = LANE_WIDTH * 0.86;

  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: roofHex,
    roughness: 0.36,
    metalness: 0.22,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2ff,
    roughness: 0.42,
    metalness: 0.15,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.52,
    roughness: 0.2,
    metalness: 0.4,
  });
  const rampMat = new THREE.MeshStandardMaterial({
    map: getRampTex(),
    color: 0xffffff,
    roughness: 0.32,
  });

  // 1. Sleek elevated transit car / sky-deck hull (from z = 0 to z = -deckLength)
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(width, deckY - 0.12, deckLength),
    bodyMat,
  );
  hull.position.set(0, (deckY - 0.12) * 0.5, -deckLength * 0.5);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Crisp non-slip top roof surface players run on!
  const roofTop = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, 0.14, deckLength + 0.1),
    topMat,
  );
  roofTop.position.set(0, deckY - 0.07, -deckLength * 0.5);
  roofTop.receiveShadow = true;
  group.add(roofTop);

  // Glowing side accent stripes along the elevated carriage
  for (const sx of [-width * 0.5 - 0.03, width * 0.5 + 0.03]) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.22, deckLength - 0.6),
      trimMat,
    );
    stripe.position.set(sx, deckY * 0.62, -deckLength * 0.5);
    group.add(stripe);
  }

  // Stylized windows along the sides of the transit carriage
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x20345c,
    roughness: 0.15,
    metalness: 0.75,
  });
  for (let w = 0; w < 3; w++) {
    const wz = -2.2 - w * 3.6;
    const sideWin = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.06, 0.62, 2.2),
      winMat,
    );
    sideWin.position.set(0, deckY * 0.44, wz);
    group.add(sideWin);
  }

  // 2. Angled glowing chevron entry ramp (rises from z = +rampLength to z = 0)
  const hyp = Math.hypot(rampLength, deckY);
  const angle = Math.atan2(deckY, rampLength);
  const rampDeck = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.04, 0.16, hyp),
    rampMat,
  );
  rampDeck.position.set(0, deckY * 0.5 - 0.04, rampLength * 0.5);
  rampDeck.rotation.x = angle;
  rampDeck.receiveShadow = true;
  group.add(rampDeck);

  // Solid wedge support under ramp so it looks grounded (never a floating plank!)
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(rampLength, 0);
  wedgeShape.lineTo(0, deckY);
  wedgeShape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: width - 0.14,
    bevelEnabled: false,
  });
  wedgeGeo.translate(0, 0, -(width - 0.14) * 0.5);
  wedgeGeo.rotateY(-Math.PI / 2);
  const wedge = new THREE.Mesh(
    wedgeGeo,
    new THREE.MeshStandardMaterial({ color: 0x25375c, roughness: 0.65 }),
  );
  wedge.position.set(0, 0, 0);
  group.add(wedge);

  return { group, deckY, rampLength, deckLength };
}

export function createCoinModel(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0xc97b10,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.85,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    roughness: 0.16,
    metalness: 0.92,
  });

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.13, 18),
    goldMat,
  );
  disc.rotation.x = Math.PI / 2;
  group.add(disc);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.055, 8, 18),
    rimMat,
  );
  group.add(ring);

  return group;
}

export function createPotionPickupModel(): THREE.Group {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xcfe8ff,
    roughness: 0.1,
    metalness: 0.15,
    transparent: true,
    opacity: 0.58,
  });
  const liquidMat = new THREE.MeshStandardMaterial({
    color: 0xff3b5c,
    emissive: 0xff2244,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.1,
  });
  const corkMat = new THREE.MeshStandardMaterial({
    color: 0xd49c5d,
    roughness: 0.85,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), glassMat);
  body.position.y = 0.42;
  group.add(body);

  const liquid = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    liquidMat,
  );
  liquid.position.y = 0.38;
  group.add(liquid);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.15, 0.28, 10),
    glassMat,
  );
  neck.position.y = 0.8;
  group.add(neck);

  const cork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.09, 0.16, 8),
    corkMat,
  );
  cork.position.y = 0.96;
  group.add(cork);

  return group;
}

export interface MathGateVisual {
  group: THREE.Group;
  medallions: THREE.Mesh[];
  orbs: THREE.Object3D[];
  textures: THREE.CanvasTexture[];
  glowRings: THREE.Mesh[];
  mechanic: ChallengeMechanic;
}

/**
 * Multi-mechanic 3D Educational Scenario Setpiece:
 * - 'gate': Grand modern architectural 3-lane answer portal with luminous columns & overhead arch
 * - 'collect': 3 floating spinning Holo-Energy Orbs mounted over luminous lane rings (no overhead wall—pure kinetic pickup!)
 * - 'sequence': 3 glowing illuminated sequence launch-pads with pulsing holographic chevrons
 */
export function createMathGateModel(
  choices: [string, string, string],
  accentHex: string,
  mechanic: ChallengeMechanic = 'gate',
): MathGateVisual {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x263d6e,
    roughness: 0.42,
    metalness: 0.48,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf0f6ff,
    roughness: 0.38,
    metalness: 0.15,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.38,
  });

  const totalHalfW = LANE_WIDTH * 1.56;

  if (mechanic === 'gate' || mechanic === 'sequence') {
    // Sleek modern city portal pylons with glowing crystal finials
    for (const sx of [-totalHalfW, totalHalfW]) {
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.55, 0.95),
        whiteMat,
      );
      plinth.position.set(sx, 0.275, 0);
      group.add(plinth);

      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 4.5, 0.62),
        frameMat,
      );
      pillar.position.set(sx, 2.55, 0);
      group.add(pillar);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 3.6, 0.14),
        crystalMat,
      );
      stripe.position.set(sx, 2.55, 0.3);
      group.add(stripe);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalMat);
      gem.position.set(sx, 5.2, 0);
      group.add(gem);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: getWarmGlowTex(),
          transparent: true,
          opacity: 0.58,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      halo.position.set(sx, 5.2, 0.15);
      halo.scale.set(2.2, 2.2, 1);
      group.add(halo);
    }

    // Overhead spanning sleek portal header bar
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(totalHalfW * 2 + 1.0, 0.44, 0.58),
      frameMat,
    );
    lintel.position.set(0, 4.7, 0);
    group.add(lintel);

    const lintelGlow = new THREE.Mesh(
      new THREE.BoxGeometry(totalHalfW * 2 + 0.6, 0.14, 0.66),
      crystalMat,
    );
    lintelGlow.position.set(0, 4.96, 0);
    group.add(lintelGlow);
  }

  // Subtle low lane divider bollards
  for (const divX of [-LANE_WIDTH * 0.5, LANE_WIDTH * 0.5]) {
    const divPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 1.1, 8),
      whiteMat,
    );
    divPost.position.set(divX, 0.55, 0);
    group.add(divPost);

    const postGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      crystalMat,
    );
    postGem.position.set(divX, 1.24, 0);
    group.add(postGem);
  }

  const medallions: THREE.Mesh[] = [];
  const orbs: THREE.Object3D[] = [];
  const textures: THREE.CanvasTexture[] = [];
  const glowRings: THREE.Mesh[] = [];

  for (let i = 0; i < 3; i++) {
    const laneX = (i - 1) * LANE_WIDTH;
    const label = choices[i];
    const isShort = label.trim().length <= 3;
    const tex = createAnswerRuneTexture(label, accentHex);
    textures.push(tex);

    const plateMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const planeW = isShort ? 2.2 : 2.55;
    const planeH = isShort ? 2.2 : 1.72;
    const medallion = new THREE.Mesh(
      new THREE.PlaneGeometry(planeW, planeH),
      plateMat,
    );
    medallion.position.set(laneX, mechanic === 'collect' ? 2.55 : 2.25, 0.08);
    group.add(medallion);
    medallions.push(medallion);

    // For 'collect' & 'sequence' mechanics, add a tangible 3D spinning energy crystal orb right in the runner's path!
    if (mechanic === 'collect' || mechanic === 'sequence') {
      const orbGroup = new THREE.Group();
      orbGroup.position.set(laneX, 1.05, 0);
      const core = new THREE.Mesh(
        mechanic === 'collect'
          ? new THREE.OctahedronGeometry(0.42, 0)
          : new THREE.DodecahedronGeometry(0.38, 0),
        crystalMat,
      );
      orbGroup.add(core);
      const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.05, 8, 20),
        whiteMat,
      );
      orbitRing.rotation.x = Math.PI * 0.35;
      orbGroup.add(orbitRing);
      group.add(orbGroup);
      orbs.push(orbGroup);
    }

    // Luminous lane target pad on the boulevard
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1.02, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(accentHex),
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(laneX, 0.048, 0.4);
    group.add(pad);
    glowRings.push(pad);

    // Subtle forward approach guide strip on the road for crystal-clear lane targeting!
    const guideBeam = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 8.5),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(accentHex),
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    guideBeam.rotation.x = -Math.PI / 2;
    guideBeam.position.set(laneX, 0.044, 4.9);
    group.add(guideBeam);
  }

  return { group, medallions, orbs, textures, glowRings, mechanic };
}

/**
 * Collectible 3D Coin Magnet Power-Up (iconic red & silver horseshoe with cyan energy halo).
 */
export function createMagnetPickupModel(): THREE.Group {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xff3b5c,
    emissive: 0xc81432,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.4,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xeaf4ff,
    emissive: 0x38e2ff,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.78,
  });

  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.11, 10, 20, Math.PI),
    redMat,
  );
  arch.position.y = 0.08;
  group.add(arch);

  for (const sx of [-0.36, 0.36]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 10), redMat);
    leg.position.set(sx, -0.07, 0);
    group.add(leg);

    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10), tipMat);
    tip.position.set(sx, -0.26, 0);
    group.add(tip);
  }

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getWarmGlowTex(),
      color: 0x5eeeff,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(1.85, 1.85, 1);
  group.add(halo);
  return group;
}

/**
 * Turbo Boost Launch Pad (Trampolín Turbo) — glowing animated chevron pad on the road!
 */
export function createBoostPadModel(): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1d2e54,
    roughness: 0.36,
    metalness: 0.58,
  });
  const padMat = new THREE.MeshStandardMaterial({
    map: getRampTex(),
    emissive: 0x00e5ff,
    emissiveIntensity: 0.72,
    roughness: 0.2,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 3.1), frameMat);
  base.position.y = 0.07;
  group.add(base);

  const surface = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.8), padMat);
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.15;
  group.add(surface);

  // Glowing side launch bumpers
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x4df5ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  for (const sx of [-0.96, 0.96]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 3.0), railMat);
    rail.position.set(sx, 0.16, 0);
    group.add(rail);
  }
  return group;
}

/**
 * Playful towering District Mega-Boss Drone (Dron-Jefe del Distrito)
 * that hovers ahead down the avenue projecting rapid Mega-Challenges!
 */
export function createBossDroneModel(accentHex: number): THREE.Group {
  const group = new THREE.Group();
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x22325c,
    roughness: 0.3,
    metalness: 0.65,
  });
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    roughness: 0.32,
    metalness: 0.25,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.0,
    roughness: 0.15,
  });

  // Main hexagonal core chassis
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.35, 1.3, 6), shellMat);
  group.add(hull);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.18, 10, 24), armorMat);
  rim.rotation.x = Math.PI / 2;
  group.add(rim);

  // Friendly glowing central visor eye facing the player (+Z)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.56, 0.35), armorMat);
  visor.position.set(0, 0.05, 1.32);
  group.add(visor);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), coreMat);
  eye.scale.set(1.8, 0.72, 0.5);
  eye.position.set(0, 0.05, 1.48);
  group.add(eye);

  // Twin side jet wings
  for (const sx of [-2.35, 2.35]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.9), armorMat);
    wing.position.set(sx * 0.85, 0.1, 0);
    group.add(wing);

    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.85, 10), shellMat);
    thruster.position.set(sx, 0, 0);
    group.add(thruster);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 8), coreMat);
    flame.rotation.x = Math.PI;
    flame.position.set(sx, -0.75, 0);
    group.add(flame);
  }

  // Spinning golden crown antenna on top
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.1, 8, 18), coreMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 1.05;
  crown.name = 'bossCrown';
  group.add(crown);

  return group;
}

/**
 * Collectible 3D Energy Shield Orb (restores +1 shield up to MAX_SHIELDS).
 */
export function createShieldPickupModel(): THREE.Group {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38e2ff,
    emissive: 0x00b4ff,
    emissiveIntensity: 0.95,
    roughness: 0.15,
    metalness: 0.3,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfff4c2,
    emissive: 0xffd54f,
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.75,
  });

  const shieldDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.18, 6),
    coreMat,
  );
  shieldDisc.rotation.x = Math.PI / 2;
  group.add(shieldDisc);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.06, 8, 22),
    rimMat,
  );
  group.add(ring);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getWarmGlowTex(),
      color: 0x4df5ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(1.9, 1.9, 1);
  group.add(halo);
  return group;
}

/**
 * Collectible 3D Mystery Crate (Caja Misteriosa) — bursts open with surprise power-ups or bonus XP!
 */
export function createMysteryCrateModel(): THREE.Group {
  const group = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({
    map: getMysteryCrateTex(),
    emissive: 0x4c1d95,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.85,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), crateMat);
  box.rotation.set(0.25, 0.45, 0.15);
  group.add(box);

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.05, 8, 22),
    goldMat,
  );
  orbitRing.rotation.x = Math.PI * 0.35;
  group.add(orbitRing);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getWarmGlowTex(),
      color: 0xffde59,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(2.1, 2.1, 1);
  group.add(halo);
  return group;
}

/**
 * Collectible 2x Score Multiplier Star Crystal (Estrella x2) — doubles all points for 10s!
 */
export function createMultiplier2xPickupModel(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe45e,
    emissive: 0xffa600,
    emissiveIntensity: 0.65,
    roughness: 0.16,
    metalness: 0.78,
    clearcoat: 0.9,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x38e2ff,
    emissive: 0x00b8ff,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });

  // Twin intersecting star octahedra
  const starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), goldMat);
  const starB = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), goldMat);
  starB.rotation.set(Math.PI * 0.25, Math.PI * 0.25, Math.PI * 0.25);
  group.add(starA, starB);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 22), cyanMat);
  ring.rotation.x = Math.PI * 0.32;
  group.add(ring);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getWarmGlowTex(),
      color: 0xffe875,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(2.25, 2.25, 1);
  group.add(halo);
  return group;
}

/**
 * Parked Metro Carriage with an integrated front glowing boarding ramp!
 * Allows players to run straight up the ramp onto the train's 2.25m roof deck.
 */
export function createTrainRampCarModel(
  accentHex: number,
  roofHex: number,
): ElevatedPlatformSpec {
  const deckY = 2.25;
  const rampLength = 4.8;
  const deckLength = 9.2;
  const width = 2.18;

  const group = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e40af,
    roughness: 0.28,
    metalness: 0.36,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    roughness: 0.42,
    metalness: 0.12,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x122244,
    roughness: 0.15,
    metalness: 0.8,
  });
  const rampMat = new THREE.MeshStandardMaterial({
    map: getRampTex(),
    color: 0xffffff,
    roughness: 0.3,
  });

  // Carriage body spanning z = [0, -deckLength]
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, deckY - 0.18, deckLength),
    hullMat,
  );
  body.position.set(0, (deckY - 0.18) * 0.5, -deckLength * 0.5);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Walkable transit roof at y = deckY
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.06, 0.16, deckLength + 0.08),
    roofMat,
  );
  roof.position.set(0, deckY - 0.08, -deckLength * 0.5);
  roof.receiveShadow = true;
  group.add(roof);

  // Side accent stripe & windows
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, 0.22, deckLength + 0.06),
    stripeMat,
  );
  stripe.position.set(0, 0.94, -deckLength * 0.5);
  group.add(stripe);

  for (let w = 0; w < 3; w++) {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.05, 0.56, 2.0),
      winMat,
    );
    win.position.set(0, 1.56, -1.7 - w * 2.9);
    group.add(win);
  }

  // Integrated front boarding ramp rising from z = +rampLength to z = 0
  const hyp = Math.hypot(rampLength, deckY);
  const angle = Math.atan2(deckY, rampLength);
  const rampDeck = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.06, 0.16, hyp),
    rampMat,
  );
  rampDeck.position.set(0, deckY * 0.5 - 0.04, rampLength * 0.5);
  rampDeck.rotation.x = angle;
  group.add(rampDeck);

  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(rampLength, 0);
  wedgeShape.lineTo(0, deckY);
  wedgeShape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: width - 0.14,
    bevelEnabled: false,
  });
  wedgeGeo.translate(0, 0, -(width - 0.14) * 0.5);
  wedgeGeo.rotateY(-Math.PI / 2);
  const wedge = new THREE.Mesh(
    wedgeGeo,
    new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.6 }),
  );
  group.add(wedge);

  return { group, deckY, rampLength, deckLength };
}

/**
 * Dramatic 3D Phase / World Transition Portal Arch spawned when the player advances phases or worlds!
 */
export function createPhaseArchPortalModel(
  title: string,
  subtitle: string,
  accentHex: string,
): { group: THREE.Group; bannerTex: THREE.CanvasTexture; spinRing: THREE.Mesh } {
  const group = new THREE.Group();
  const halfW = LANE_WIDTH * 1.62;
  const color = new THREE.Color(accentHex);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x1b2f5c,
    roughness: 0.32,
    metalness: 0.55,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.1,
    roughness: 0.15,
  });

  for (const sx of [-halfW, halfW]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.2, 0.72), pillarMat);
    col.position.set(sx, 2.6, 0);
    group.add(col);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.74, 4.6, 0.18), glowMat);
    strip.position.set(sx, 2.6, 0.32);
    group.add(strip);
  }

  // Glowing portal hoop framing the track
  const spinRing = new THREE.Mesh(
    new THREE.TorusGeometry(halfW * 0.86, 0.12, 10, 32, Math.PI),
    glowMat,
  );
  spinRing.position.set(0, 4.4, 0);
  group.add(spinRing);

  const bannerTex = createPhasePortalBannerTexture(title, subtitle, accentHex);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 2.2),
    new THREE.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      side: THREE.DoubleSide,
    }),
  );
  banner.position.set(0, 5.65, 0.18);
  group.add(banner);

  return { group, bannerTex, spinRing };
}
