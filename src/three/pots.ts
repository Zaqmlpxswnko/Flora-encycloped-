import * as THREE from 'three';
import { PotStyle } from '../data/types';
import { mulberry32 } from './rng';
import { createBarkTexture, createContactShadowTexture, createStoneTexture } from './textures';

export const PEDESTAL_TOP_Y = 0.68;

export function createMuseumPedestal(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'MuseumPedestal';

  const stoneTex = createStoneTexture('#cfc8b8', '#a39a86', 42, maxAnisotropy);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bump,
    bumpScale: 0.012,
    roughness: 0.86,
    metalness: 0.02,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#b89b62',
    roughness: 0.28,
    metalness: 0.88,
  });

  // Base plinth step
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.14, 48), stoneMat);
  base.position.y = 0.07;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  // Recessed dark bronze shadow reveal ring
  const reveal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.98, 0.04, 48),
    new THREE.MeshStandardMaterial({ color: '#454139', roughness: 0.62, metalness: 0.35 }),
  );
  reveal.position.y = 0.16;
  reveal.receiveShadow = true;
  group.add(reveal);

  // Main fluted pedestal column
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.98, 0.4, 48), stoneMat);
  column.position.y = 0.38;
  column.castShadow = true;
  column.receiveShadow = true;
  group.add(column);

  // Subtle vertical flutes around column using InstancedMesh
  const fluteCount = 24;
  const fluteGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.34, 8);
  const fluteMat = new THREE.MeshStandardMaterial({
    color: '#d3ccbd',
    roughness: 0.88,
    metalness: 0.0,
  });
  const flutes = new THREE.InstancedMesh(fluteGeo, fluteMat, fluteCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < fluteCount; i++) {
    const a = (i / fluteCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.955, 0.38, Math.sin(a) * 0.955);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    flutes.setMatrixAt(i, dummy.matrix);
  }
  flutes.instanceMatrix.needsUpdate = true;
  flutes.computeBoundingSphere();
  group.add(flutes);

  // Brushed brass trim collar
  const brassCollar = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.014, 16, 64), brassMat);
  brassCollar.rotation.x = Math.PI / 2;
  brassCollar.position.y = 0.59;
  group.add(brassCollar);

  // Top turntable slab
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.97, 0.09, 48), stoneMat);
  cap.position.y = 0.635;
  cap.receiveShadow = true;
  cap.castShadow = true;
  group.add(cap);

  // Subtle radial contact shadow on the studio floor beneath pedestal
  const shadowTex = createContactShadowTexture();
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 48),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.008;
  group.add(shadowDisc);

  // Contact shadow disc on top of pedestal beneath the pot
  const potShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 40),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  potShadow.rotation.x = -Math.PI / 2;
  potShadow.position.y = PEDESTAL_TOP_Y + 0.004;
  group.add(potShadow);

  return group;
}

export interface VesselBuildResult {
  group: THREE.Group;
  soilY: number;
  rimRadius: number;
  mountAnchor?: THREE.Vector3;
}

export function createVessel(
  potStyle: PotStyle,
  seed: number,
  maxAnisotropy: number,
): VesselBuildResult {
  const group = new THREE.Group();
  group.name = `Vessel_${potStyle}`;
  const rand = mulberry32(seed + 505);

  if (potStyle === 'cedar_mount') {
    const barkTex = createBarkTexture('#4c392b', '#261a12', seed, maxAnisotropy);
    const woodMat = new THREE.MeshStandardMaterial({
      map: barkTex.map,
      bumpMap: barkTex.bump,
      bumpScale: 0.025,
      roughness: 0.9,
      metalness: 0.0,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#a88c56',
      roughness: 0.3,
      metalness: 0.88,
    });

    // Weighted brass museum base disc
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.045, 32), brassMat);
    standBase.position.y = 0.0225;
    standBase.castShadow = true;
    standBase.receiveShadow = true;
    group.add(standBase);

    // Upright support post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.82, 16), brassMat);
    post.position.set(0, 0.43, -0.09);
    post.castShadow = true;
    group.add(post);

    // Charred cedar mounting board
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.075), woodMat);
    board.position.set(0, 0.68, -0.02);
    board.rotation.x = -0.06;
    board.castShadow = true;
    board.receiveShadow = true;
    group.add(board);

    // Sphagnum moss mount cushion on front face
    const mossMat = new THREE.MeshStandardMaterial({
      color: '#5a7040',
      roughness: 0.95,
      metalness: 0.0,
    });
    const mossGeo = new THREE.SphereGeometry(0.24, 18, 14);
    mossGeo.scale(1.0, 1.15, 0.56);
    const moss = new THREE.Mesh(mossGeo, mossMat);
    moss.position.set(0, 0.66, 0.08);
    moss.castShadow = true;
    moss.receiveShadow = true;
    group.add(moss);

    return {
      group,
      soilY: 0.66,
      rimRadius: 0.24,
      mountAnchor: new THREE.Vector3(0, 0.66, 0.16),
    };
  }

  if (potStyle === 'water_basin') {
    const stoneTex = createStoneTexture('#4a4d4a', '#2c302e', seed, maxAnisotropy);
    const basinMat = new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      bumpMap: stoneTex.bump,
      bumpScale: 0.015,
      roughness: 0.76,
      metalness: 0.08,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#9e824d',
      roughness: 0.34,
      metalness: 0.8,
    });

    const profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.46, 0),
      new THREE.Vector2(0.68, 0.12),
      new THREE.Vector2(0.84, 0.28),
      new THREE.Vector2(0.86, 0.34),
      new THREE.Vector2(0.8, 0.34),
      new THREE.Vector2(0.76, 0.26),
      new THREE.Vector2(0.55, 0.1),
      new THREE.Vector2(0, 0.08),
    ];
    const basinGeo = new THREE.LatheGeometry(profile, 48);
    const basin = new THREE.Mesh(basinGeo, basinMat);
    basin.castShadow = true;
    basin.receiveShadow = true;
    group.add(basin);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.022, 12, 56), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.34;
    group.add(rim);

    // Calm dark reflective water surface
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#203632',
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.05,
    });
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.78, 48), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.29;
    water.receiveShadow = true;
    group.add(water);

    return {
      group,
      soilY: 0.295,
      rimRadius: 0.78,
    };
  }

  // Standard pottery LatheGeometry profiles
  let profile: THREE.Vector2[];
  let potMat: THREE.Material;
  let soilColor = '#3a2d22';
  let gravelColor = '#6b655c';
  let soilY = 0.44;
  let rimRadius = 0.44;

  if (potStyle === 'terracotta') {
    const tex = createStoneTexture('#b96e4b', '#8c4b2e', seed, maxAnisotropy);
    potMat = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bump,
      bumpScale: 0.015,
      roughness: 0.88,
      metalness: 0.0,
    });
    profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.28, 0),
      new THREE.Vector2(0.32, 0.05),
      new THREE.Vector2(0.41, 0.42),
      new THREE.Vector2(0.45, 0.45),
      new THREE.Vector2(0.46, 0.51),
      new THREE.Vector2(0.42, 0.51),
      new THREE.Vector2(0.39, 0.44),
      new THREE.Vector2(0, 0.42),
    ];
    soilY = 0.46;
    rimRadius = 0.41;
  } else if (potStyle === 'celadon') {
    const tex = createStoneTexture('#9eb4a8', '#7a9185', seed, maxAnisotropy);
    potMat = new THREE.MeshPhysicalMaterial({
      map: tex.map,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
    });
    profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.3, 0),
      new THREE.Vector2(0.33, 0.04),
      new THREE.Vector2(0.49, 0.18),
      new THREE.Vector2(0.52, 0.34),
      new THREE.Vector2(0.49, 0.38),
      new THREE.Vector2(0.45, 0.37),
      new THREE.Vector2(0.43, 0.32),
      new THREE.Vector2(0, 0.31),
    ];
    soilY = 0.33;
    rimRadius = 0.44;
    soilColor = '#463b2d';
    gravelColor = '#a39985';
  } else if (potStyle === 'basalt') {
    const tex = createStoneTexture('#3e413e', '#262926', seed, maxAnisotropy);
    potMat = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bump,
      bumpScale: 0.022,
      roughness: 0.82,
      metalness: 0.06,
    });
    profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.34, 0),
      new THREE.Vector2(0.45, 0.24),
      new THREE.Vector2(0.48, 0.42),
      new THREE.Vector2(0.45, 0.46),
      new THREE.Vector2(0.41, 0.45),
      new THREE.Vector2(0.38, 0.39),
      new THREE.Vector2(0, 0.38),
    ];
    soilY = 0.41;
    rimRadius = 0.41;
    soilColor = '#2e2923';
    gravelColor = '#50524f';
  } else {
    // limestone
    const tex = createStoneTexture('#cbc4b4', '#9e9584', seed, maxAnisotropy);
    potMat = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bump,
      bumpScale: 0.018,
      roughness: 0.86,
      metalness: 0.0,
    });
    profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.36, 0),
      new THREE.Vector2(0.46, 0.18),
      new THREE.Vector2(0.5, 0.38),
      new THREE.Vector2(0.48, 0.42),
      new THREE.Vector2(0.43, 0.42),
      new THREE.Vector2(0.41, 0.36),
      new THREE.Vector2(0, 0.35),
    ];
    soilY = 0.37;
    rimRadius = 0.42;
    soilColor = '#4a4236';
    gravelColor = '#bdb6a6';
  }

  const vesselMesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 44), potMat);
  vesselMesh.castShadow = true;
  vesselMesh.receiveShadow = true;
  group.add(vesselMesh);

  // Subtle foot band contrast on celadon/terracotta
  if (potStyle === 'celadon') {
    const footRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.31, 0.018, 10, 40),
      new THREE.MeshStandardMaterial({ color: '#695c4c', roughness: 0.9, metalness: 0 }),
    );
    footRing.rotation.x = Math.PI / 2;
    footRing.position.y = 0.018;
    group.add(footRing);
  }

  // Slightly domed soil / substrate mound
  const soilGeo = new THREE.SphereGeometry(rimRadius * 0.98, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
  soilGeo.scale(1, 0.12, 1);
  const soilTex = createStoneTexture(soilColor, '#1f1914', seed + 9, maxAnisotropy);
  const soilMat = new THREE.MeshStandardMaterial({
    map: soilTex.map,
    bumpMap: soilTex.bump,
    bumpScale: 0.025,
    roughness: 0.96,
    metalness: 0.0,
  });
  const soil = new THREE.Mesh(soilGeo, soilMat);
  soil.position.y = soilY - 0.01;
  soil.receiveShadow = true;
  group.add(soil);

  // Scatter mineral top-dressing pebbles via InstancedMesh
  const pebbleCount = 28;
  const pebbleGeo = new THREE.DodecahedronGeometry(0.026, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.88,
    metalness: 0.02,
  });
  const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  const dummy = new THREE.Object3D();
  const baseCol = new THREE.Color(gravelColor);
  const mossCol = new THREE.Color('#5a7542');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pebbleCount; i++) {
    const r = Math.sqrt(rand()) * rimRadius * 0.84;
    const a = rand() * Math.PI * 2;
    const sx = 0.7 + rand() * 0.9;
    const sy = 0.45 + rand() * 0.55;
    const sz = 0.7 + rand() * 0.85;
    dummy.position.set(Math.cos(a) * r, soilY + 0.025 * (1 - (r / rimRadius) ** 2), Math.sin(a) * r);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);

    if (potStyle === 'basalt' && rand() > 0.55) {
      tmpCol.copy(mossCol).offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.08);
    } else {
      tmpCol.copy(baseCol).offsetHSL(0, 0, (rand() - 0.5) * 0.14);
    }
    pebbles.setColorAt(i, tmpCol);
  }
  pebbles.instanceMatrix.needsUpdate = true;
  if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true;
  pebbles.computeBoundingSphere();
  group.add(pebbles);

  return {
    group,
    soilY: soilY + 0.015,
    rimRadius,
  };
}
