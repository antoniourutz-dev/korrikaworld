import * as THREE from 'three';
import type { GuardianPalette } from './guardians';

export function makeGuardianPowers(root: THREE.Group, p: GuardianPalette) {
  // Shield
  const shieldMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.83, 0.018, 6, 48),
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
  shieldMesh.position.y = 0.43;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Potion
  const potionAuraMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.91, 0.036, 6, 48),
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

  // Hoverboard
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

  // Knowledge fever
  const feverAuraMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.04, 0.033, 6, 48),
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

  return { shieldMesh, potionAuraMesh, hoverboardGroup, feverAuraMesh };
}
