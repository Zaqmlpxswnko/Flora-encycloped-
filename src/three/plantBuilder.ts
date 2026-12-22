import * as THREE from 'three';
import { PlantMorphology, PlantSpecimen } from '../data/types';
import { mulberry32 } from './rng';
import { createVessel, VesselBuildResult } from './pots';
import {
  createBarkTexture,
  createLeafTextureSet,
  createWaterLilyTexture,
} from './textures';

/**
 * Generates a custom curved botanical leaf blade BufferGeometry pivoted at the petiole base (0,0,0),
 * extending along +Z with organic length arch, V-shaped midrib fold, and natural tip droop.
 */
function createCurvedLeafGeometry(
  width: number,
  length: number,
  archHeight: number,
  droop: number,
  cupDepth: number,
  shape: 'heart' | 'lance' | 'paddle' | 'shield' | 'channel',
  widthSegs = 8,
  lengthSegs = 12,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= lengthSegs; iy++) {
    const v = iy / lengthSegs; // 0 = base, 1 = tip

    // Silhouette width factor along blade length
    let wFactor = 0.05;
    if (shape === 'heart') {
      if (v < 0.22) wFactor = 0.28 + Math.sin((v / 0.22) * Math.PI * 0.5) * 0.72;
      else wFactor = Math.pow(1 - (v - 0.22) / 0.78, 0.78) * 1.0;
    } else if (shape === 'lance') {
      wFactor = Math.sin(Math.pow(v, 0.72) * Math.PI);
    } else if (shape === 'paddle') {
      wFactor = Math.sin(Math.pow(v, 0.9) * Math.PI) * 0.9 + 0.14 * (1 - v);
    } else if (shape === 'shield') {
      const a = (v - 0.5) * 2;
      wFactor = Math.sqrt(Math.max(0.02, 1 - a * a));
    } else {
      // channel ribbon (bromeliad / strap leaf)
      wFactor = 0.78 * Math.pow(1 - v * 0.92, 0.55) + 0.04;
    }

    const halfW = width * 0.5 * Math.max(0.02, wFactor);
    const z =
      shape === 'heart' && v < 0.15
        ? v * length
        : v * length;
    const archY = Math.sin(v * Math.PI * 0.85) * archHeight - Math.pow(v, 2.2) * droop;

    for (let ix = 0; ix <= widthSegs; ix++) {
      const u = ix / widthSegs; // 0..1 across blade
      const side = (u - 0.5) * 2; // -1..+1
      const x = side * halfW;

      // Heart basal lobes pull slightly backward around the petiole attachment
      let localZ = z;
      if (shape === 'heart' && v < 0.2) {
        localZ -= (1 - v / 0.2) * Math.abs(side) * (1 - Math.abs(side) * 0.35) * length * 0.16;
      }

      // V-fold or cupped channel cross-section
      const cupY =
        shape === 'channel'
          ? side * side * cupDepth
          : Math.abs(side) * cupDepth - side * side * cupDepth * 0.35;

      // Slight organic edge ripple
      const ripple = Math.sin(v * Math.PI * 4) * Math.abs(side) * 0.008 * length;

      positions.push(x, archY + cupY + ripple, localZ);
      uvs.push(u, v);
    }
  }

  const row = widthSegs + 1;
  for (let iy = 0; iy < lengthSegs; iy++) {
    for (let ix = 0; ix < widthSegs; ix++) {
      const a = iy * row + ix;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createStemTube(
  points: THREE.Vector3[],
  radius: number,
  mat: THREE.Material,
  tubularSegments = 18,
  radialSegments = 8,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildMultiPetalFlower(
  colorHex: string,
  centerHex: string,
  petalCount: number,
  radius: number,
  layers: number,
  isGlossy = false,
): THREE.Group {
  const flower = new THREE.Group();
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: isGlossy ? 0.25 : 0.48,
    metalness: 0.0,
    clearcoat: isGlossy ? 0.35 : 0.08,
    side: THREE.DoubleSide,
  });
  const centerMat = new THREE.MeshStandardMaterial({
    color: centerHex,
    roughness: 0.72,
    metalness: 0.0,
  });

  const petalGeo = createCurvedLeafGeometry(
    radius * 0.65,
    radius,
    radius * 0.24,
    radius * 0.14,
    radius * 0.12,
    'paddle',
    5,
    7,
  );

  for (let l = 0; l < layers; l++) {
    const t = layers > 1 ? l / (layers - 1) : 0;
    const count = Math.max(4, petalCount - l * 2);
    const scale = 1 - t * 0.35;
    const tilt = -0.25 - t * 0.55;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + l * 0.38;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.scale.setScalar(scale);
      p.rotation.order = 'YXZ';
      p.rotation.y = a;
      p.rotation.x = tilt;
      p.position.y = l * radius * 0.04;
      p.castShadow = true;
      flower.add(p);
    }
  }

  const centerGeo = new THREE.SphereGeometry(radius * 0.2, 12, 10);
  centerGeo.scale(1, 0.62, 1);
  const center = new THREE.Mesh(centerGeo, centerMat);
  center.position.y = radius * 0.07;
  flower.add(center);

  return flower;
}

function buildPitcherSpecimen(
  morph: PlantMorphology,
  soilY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const leafTex = createLeafTextureSet(
    { ...morph, pattern: morph.pattern === 'solid' ? 'veined' : 'veined' },
    maxAnisotropy,
  );
  const pitcherTex = createLeafTextureSet(morph, maxAnisotropy);

  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex.leafMap,
    bumpMap: leafTex.leafBump,
    bumpScale: 0.012,
    roughness: 0.42,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const pitcherMat = new THREE.MeshPhysicalMaterial({
    map: pitcherTex.leafMap,
    bumpMap: pitcherTex.leafBump,
    bumpScale: 0.018,
    color: '#ffffff',
    roughness: 0.28,
    metalness: 0.03,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
    side: THREE.DoubleSide,
  });

  const peristomeMat = new THREE.MeshPhysicalMaterial({
    color: morph.secondaryColor,
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });

  const stemMat = new THREE.MeshStandardMaterial({
    color: morph.stemColor,
    roughness: 0.68,
    metalness: 0.0,
  });

  // Short central climbing stem
  const stemHeight = 0.56 * morph.heightScale;
  const stem = createStemTube(
    [
      new THREE.Vector3(0, soilY - 0.02, 0),
      new THREE.Vector3(0.02, soilY + stemHeight * 0.5, -0.02),
      new THREE.Vector3(-0.01, soilY + stemHeight, 0.01),
    ],
    0.032,
    stemMat,
  );
  g.add(stem);

  // Sculpted pitcher profile (LatheGeometry)
  const urnProfile = [
    new THREE.Vector2(0.004, 0),
    new THREE.Vector2(0.072, 0.025),
    new THREE.Vector2(0.132, 0.1),
    new THREE.Vector2(0.142, 0.19),
    new THREE.Vector2(0.112, 0.31),
    new THREE.Vector2(0.104, 0.39),
    new THREE.Vector2(0.122, 0.44),
  ];
  const urnGeo = new THREE.LatheGeometry(urnProfile, 28);
  const lidGeo = createCurvedLeafGeometry(0.22, 0.24, 0.055, 0.03, 0.028, 'shield', 6, 8);
  const leafLength = 0.62 * morph.spreadScale;
  const leafArch = 0.14;
  const leafDroop = 0.2;
  const leafGeo = createCurvedLeafGeometry(0.22, leafLength, leafArch, leafDroop, 0.036, 'lance', 6, 10);

  const count = Math.max(4, Math.min(7, morph.leafCount));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.2;
    const h = soilY + 0.08 + (i / count) * (stemHeight * 0.72);
    const leafScale = 0.8 + (1 - i / count) * 0.25;
    const bladeRotX = -0.32 + (i % 2) * 0.12;

    const pivot = new THREE.Group();
    pivot.position.set(0, h, 0);
    pivot.rotation.y = a;

    const blade = new THREE.Mesh(leafGeo, leafMat);
    blade.scale.setScalar(leafScale);
    blade.rotation.x = bladeRotX;
    blade.castShadow = true;
    blade.receiveShadow = true;
    pivot.add(blade);

    // Compute exact local leaf tip position after blade rotation & scale
    const localTip = new THREE.Vector3(
      0,
      Math.sin(Math.PI * 0.85) * leafArch - leafDroop,
      leafLength,
    )
      .multiplyScalar(leafScale)
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), bladeRotX);

    const dropDepth = 0.24 + (i % 3) * 0.06;
    const outZ = localTip.z + 0.15 + rand() * 0.05;
    const hangWorldY = Math.max(soilY + 0.06, h + localTip.y - dropDepth);
    const localPitcherY = hangWorldY - h;

    const tendrilEnd = new THREE.Vector3(0, localPitcherY + 0.04, outZ);
    const tendril = createStemTube(
      [
        localTip.clone(),
        new THREE.Vector3(0, localTip.y - dropDepth * 0.52, localTip.z + 0.05),
        new THREE.Vector3(0, localPitcherY - 0.02, outZ - 0.06),
        tendrilEnd.clone(),
      ],
      0.011,
      stemMat,
      16,
      7,
    );
    pivot.add(tendril);

    // Pitcher trap assembly anchored directly to tendril end
    const pitcherGroup = new THREE.Group();
    const pScale = 0.72 + (1 - i / count) * 0.28;
    pitcherGroup.position.copy(tendrilEnd);
    pitcherGroup.scale.setScalar(pScale);
    pitcherGroup.rotation.z = (rand() - 0.5) * 0.08;
    pitcherGroup.rotation.x = 0.06 + rand() * 0.06;

    const urn = new THREE.Mesh(urnGeo, pitcherMat);
    urn.castShadow = true;
    urn.receiveShadow = true;
    pitcherGroup.add(urn);

    // Ribbed glossy peristome collar lip
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.026, 14, 32), peristomeMat);
    collar.rotation.x = Math.PI / 2 + 0.16;
    collar.position.set(0, 0.435, 0.008);
    collar.scale.set(0.95, 1.12, 0.95);
    collar.castShadow = true;
    pitcherGroup.add(collar);

    // Overhanging solid operculum lid
    const lid = new THREE.Mesh(lidGeo, peristomeMat);
    lid.position.set(0, 0.445, -0.095);
    lid.rotation.x = -0.26 - rand() * 0.16;
    lid.castShadow = true;
    pitcherGroup.add(lid);

    // Front nectar wings
    const wingGeo = new THREE.BoxGeometry(0.012, 0.25, 0.026);
    const wingL = new THREE.Mesh(wingGeo, leafMat);
    wingL.position.set(-0.044, 0.23, 0.128);
    wingL.rotation.z = -0.08;
    pitcherGroup.add(wingL);

    const wingR = wingL.clone();
    wingR.position.x = 0.044;
    wingR.rotation.z = 0.08;
    pitcherGroup.add(wingR);

    pivot.add(pitcherGroup);
    g.add(pivot);
  }

  return g;
}

function buildAroidSpecimen(
  morph: PlantMorphology,
  soilY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const hasFen = Boolean(morph.fenestrations && morph.fenestrations > 0);
  const texSet = createLeafTextureSet(morph, maxAnisotropy, hasFen);

  const isVelvet = morph.pattern === 'velvet';
  const leafMat = new THREE.MeshPhysicalMaterial({
    map: texSet.leafMap,
    bumpMap: texSet.leafBump,
    bumpScale: isVelvet ? 0.02 : 0.014,
    alphaMap: texSet.leafAlpha,
    alphaTest: hasFen ? 0.45 : 0,
    roughness: isVelvet ? 0.84 : 0.38,
    metalness: 0.0,
    ...(isVelvet
      ? {
          sheen: 0.85,
          sheenColor: new THREE.Color(morph.secondaryColor),
          sheenRoughness: 0.65,
        }
      : {
          clearcoat: 0.18,
          clearcoatRoughness: 0.32,
        }),
    side: THREE.DoubleSide,
  });

  const stemMat = new THREE.MeshStandardMaterial({
    color: morph.stemColor,
    roughness: 0.62,
    metalness: 0.0,
  });

  // Subtle moss support pole for climbing fenestrated aroids
  if (hasFen || morph.heightScale > 1.08) {
    const barkTex = createBarkTexture('#635440', '#382e20', morph.seed + 3, maxAnisotropy);
    const poleMat = new THREE.MeshStandardMaterial({
      map: barkTex.map,
      bumpMap: barkTex.bump,
      bumpScale: 0.028,
      roughness: 0.94,
    });
    const poleH = 1.08 * morph.heightScale;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, poleH, 14), poleMat);
    pole.position.set(0, soilY + poleH * 0.5 - 0.02, -0.08);
    pole.castShadow = true;
    pole.receiveShadow = true;
    g.add(pole);

    // Main climbing stem clinging up pole
    const climbStem = createStemTube(
      [
        new THREE.Vector3(0, soilY - 0.02, 0),
        new THREE.Vector3(0.03, soilY + poleH * 0.3, -0.03),
        new THREE.Vector3(-0.02, soilY + poleH * 0.62, -0.04),
        new THREE.Vector3(0.02, soilY + poleH * 0.86, -0.02),
      ],
      0.022,
      stemMat,
    );
    g.add(climbStem);
  }

  const leafGeo = createCurvedLeafGeometry(
    0.44 * morph.spreadScale,
    0.66 * morph.heightScale,
    0.1,
    0.26,
    0.042,
    isVelvet ? 'heart' : 'heart',
    10,
    14,
  );

  const count = Math.max(4, Math.min(9, morph.leafCount));
  for (let i = 0; i < count; i++) {
    const frac = i / Math.max(1, count - 1);
    const angle = i * 2.39996 + rand() * 0.28; // golden angle phyllotaxis
    const baseY = soilY + 0.04 + frac * (hasFen ? 0.82 * morph.heightScale : 0.14);
    const reach = (0.3 + (1 - frac * 0.35) * 0.34) * morph.spreadScale;
    const rise = (0.42 + frac * 0.35 + rand() * 0.22) * morph.heightScale;

    const p0 = new THREE.Vector3(0, Math.min(soilY + 0.78 * morph.heightScale, baseY), hasFen ? -0.04 : 0);
    const p1 = new THREE.Vector3(Math.cos(angle) * reach * 0.45, baseY + rise * 0.65, Math.sin(angle) * reach * 0.45);
    const p2 = new THREE.Vector3(Math.cos(angle) * reach, baseY + rise, Math.sin(angle) * reach);

    g.add(createStemTube([p0, p1, p2], 0.015, stemMat, 14, 7));

    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.copy(p2);
    const leafScale = 0.68 + rand() * 0.46;
    leaf.scale.set(leafScale, leafScale, leafScale);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = Math.atan2(p2.x - p0.x, p2.z - p0.z);
    leaf.rotation.x = isVelvet ? 1.05 + rand() * 0.25 : 0.48 + rand() * 0.38;
    leaf.rotation.z = (rand() - 0.5) * 0.22;
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    g.add(leaf);
  }

  // Optional spathe & spadix inflorescence
  if (morph.hasBloom) {
    const spatheGeo = createCurvedLeafGeometry(0.18, 0.28, 0.06, -0.02, -0.085, 'heart', 6, 8);
    const spatheMat = new THREE.MeshPhysicalMaterial({
      color: morph.bloomColor,
      roughness: 0.32,
      clearcoat: 0.35,
      side: THREE.DoubleSide,
    });
    const spadixMat = new THREE.MeshStandardMaterial({
      color: '#e5cf7e',
      roughness: 0.72,
    });

    const stalkTop = new THREE.Vector3(0.18, soilY + 0.85 * morph.heightScale, 0.14);
    g.add(
      createStemTube(
        [
          new THREE.Vector3(0, soilY, 0),
          new THREE.Vector3(0.08, soilY + 0.45 * morph.heightScale, 0.06),
          stalkTop,
        ],
        0.013,
        stemMat,
      ),
    );
    const spathe = new THREE.Mesh(spatheGeo, spatheMat);
    spathe.position.copy(stalkTop);
    spathe.rotation.x = -Math.PI * 0.45;
    spathe.rotation.y = 0.5;
    g.add(spathe);

    const spadix = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.22, 12), spadixMat);
    spadix.position.copy(stalkTop).add(new THREE.Vector3(0, 0.12, 0.02));
    spadix.rotation.z = -0.15;
    g.add(spadix);
  }

  return g;
}

function buildOrchidSpecimen(
  morph: PlantMorphology,
  soilY: number,
  mountAnchor: THREE.Vector3 | undefined,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const origin = mountAnchor ?? new THREE.Vector3(0, soilY, 0);
  const isGhost = Boolean(mountAnchor);

  const rootMat = new THREE.MeshStandardMaterial({
    color: '#8e9e82',
    roughness: 0.78,
  });
  const leafTex = createLeafTextureSet(morph, maxAnisotropy);
  const leafMat = new THREE.MeshPhysicalMaterial({
    map: leafTex.leafMap,
    bumpMap: leafTex.leafBump,
    bumpScale: 0.01,
    roughness: 0.36,
    clearcoat: 0.22,
    side: THREE.DoubleSide,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: morph.stemColor,
    roughness: 0.58,
  });

  if (isGhost) {
    // Radiating silvery-green aerial root web clinging to cedar plaque
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rLen = 0.2 + rand() * 0.18;
      g.add(
        createStemTube(
          [
            origin.clone(),
            origin.clone().add(new THREE.Vector3(Math.cos(a) * rLen * 0.45, Math.sin(a) * rLen * 0.45, -0.02)),
            origin.clone().add(new THREE.Vector3(Math.cos(a + 0.25) * rLen, Math.sin(a + 0.25) * rLen, -0.06)),
          ],
          0.009,
          rootMat,
          12,
          6,
        ),
      );
    }
  } else {
    // Strap-like basal orchid leaves
    const strapGeo = createCurvedLeafGeometry(0.14, 0.52 * morph.spreadScale, 0.14, 0.14, 0.024, 'channel', 5, 10);
    const lCount = Math.max(4, Math.min(8, morph.leafCount));
    for (let i = 0; i < lCount; i++) {
      const a = (i / lCount) * Math.PI * 2 + rand() * 0.2;
      const blade = new THREE.Mesh(strapGeo, leafMat);
      blade.position.copy(origin);
      blade.rotation.order = 'YXZ';
      blade.rotation.y = a;
      blade.rotation.x = -0.35 + (i % 2) * 0.16;
      blade.castShadow = true;
      blade.receiveShadow = true;
      g.add(blade);
    }
  }

  // Arching floral spikes
  const spikeCount = isGhost ? 2 : 1 + (morph.leafCount >= 7 ? 1 : 0);
  const sepalMat = new THREE.MeshPhysicalMaterial({
    color: morph.secondaryColor,
    roughness: 0.35,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });
  const pouchMat = new THREE.MeshPhysicalMaterial({
    color: morph.bloomColor,
    roughness: 0.28,
    clearcoat: 0.5,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: morph.accentColor,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });

  const sepalGeo = createCurvedLeafGeometry(0.11, 0.2, 0.04, 0.02, 0.015, 'lance', 4, 6);
  const lateralGeo = createCurvedLeafGeometry(0.055, 0.32, 0.02, 0.04, 0.01, 'lance', 4, 8);
  const pouchGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.005, 0),
      new THREE.Vector2(0.048, 0.03),
      new THREE.Vector2(0.068, 0.09),
      new THREE.Vector2(0.056, 0.145),
      new THREE.Vector2(0.038, 0.16),
    ],
    18,
  );

  for (let s = 0; s < spikeCount; s++) {
    const dir = s === 0 ? 1 : -1;
    const h = (isGhost ? 0.46 : 0.92) * morph.heightScale;
    const p0 = origin.clone();
    const p1 = origin.clone().add(new THREE.Vector3(dir * 0.08, h * 0.55, isGhost ? 0.22 : 0.06));
    const p2 = origin.clone().add(new THREE.Vector3(dir * 0.24, h * 0.92, isGhost ? 0.44 : 0.26));
    const p3 = origin.clone().add(new THREE.Vector3(dir * 0.36, h * 0.78, isGhost ? 0.54 : 0.42));

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const spikeGeo = new THREE.TubeGeometry(curve, 20, 0.012, 8, false);
    const spike = new THREE.Mesh(spikeGeo, stemMat);
    spike.castShadow = true;
    g.add(spike);

    // Place 2–3 sculptural orchid blossoms along upper spike
    const blooms = isGhost ? 1 : 2;
    for (let b = 0; b < blooms; b++) {
      const t = blooms === 1 ? 0.96 : 0.74 + b * 0.22;
      const pos = curve.getPoint(t);
      const bloom = new THREE.Group();
      bloom.position.copy(pos);
      bloom.scale.setScalar(isGhost ? 1.15 : 0.92 + b * 0.12);
      bloom.lookAt(pos.clone().add(new THREE.Vector3(dir * 0.35, 0.15, 1)));

      // Dorsal sepal
      const dorsal = new THREE.Mesh(sepalGeo, sepalMat);
      dorsal.rotation.x = -Math.PI * 0.46;
      bloom.add(dorsal);

      // Winged lateral petals (dramatic horizontal sweep like Paphiopedilum rothschildianum)
      const pL = new THREE.Mesh(lateralGeo, accentMat);
      pL.rotation.z = Math.PI * 0.5;
      pL.rotation.x = -Math.PI * 0.42;
      pL.rotation.y = 0.24;
      bloom.add(pL);

      const pR = new THREE.Mesh(lateralGeo, accentMat);
      pR.rotation.z = -Math.PI * 0.5;
      pR.rotation.x = -Math.PI * 0.42;
      pR.rotation.y = -0.24;
      bloom.add(pR);

      // Sculpted slipper pouch / labellum
      const pouch = new THREE.Mesh(pouchGeo, pouchMat);
      pouch.position.set(0, -0.14, 0.05);
      pouch.rotation.x = 0.22;
      pouch.castShadow = true;
      bloom.add(pouch);

      // Lower forked tail petals for Ghost Orchid
      if (isGhost) {
        const tailGeo = createCurvedLeafGeometry(0.025, 0.26, 0.02, 0.08, 0.004, 'lance', 3, 6);
        const tL = new THREE.Mesh(tailGeo, sepalMat);
        tL.position.set(-0.025, -0.06, 0.01);
        tL.rotation.set(1.25, -0.45, 0);
        bloom.add(tL);
        const tR = tL.clone();
        tR.position.x = 0.025;
        tR.rotation.y = 0.45;
        bloom.add(tR);
      }

      g.add(bloom);
    }
  }

  return g;
}

function buildRosetteSpecimen(
  morph: PlantMorphology,
  soilY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const texSet = createLeafTextureSet(morph, maxAnisotropy);
  const leafMat = new THREE.MeshStandardMaterial({
    map: texSet.leafMap,
    bumpMap: texSet.leafBump,
    bumpScale: 0.012,
    roughness: 0.68,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const count = Math.max(12, Math.min(22, morph.leafCount));
  const bladeGeo = createCurvedLeafGeometry(
    0.14,
    0.58 * morph.spreadScale,
    0.16,
    0.22,
    0.036,
    'channel',
    5,
    10,
  );

  for (let i = 0; i < count; i++) {
    const t = i / count; // 0 = outer base, 1 = inner upright
    const angle = i * 2.39996 + (rand() - 0.5) * 0.1;
    const scale = 1.08 - t * 0.46;
    const leaf = new THREE.Mesh(bladeGeo, leafMat);
    leaf.position.set(0, soilY + t * 0.09, 0);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = angle;
    leaf.rotation.x = -0.18 - t * 0.92;
    leaf.scale.set(scale, scale, scale);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    g.add(leaf);
  }

  if (morph.hasBloom) {
    const bractMat = new THREE.MeshPhysicalMaterial({
      color: morph.bloomColor,
      roughness: 0.38,
      clearcoat: 0.25,
      side: THREE.DoubleSide,
    });
    const stemMat = new THREE.MeshStandardMaterial({
      color: morph.stemColor,
      roughness: 0.65,
    });
    const spikeH = 0.68 * morph.heightScale;
    g.add(
      createStemTube(
        [new THREE.Vector3(0, soilY, 0), new THREE.Vector3(0, soilY + spikeH, 0)],
        0.022,
        stemMat,
      ),
    );
    const bractGeo = createCurvedLeafGeometry(0.11, 0.18, 0.03, 0.02, 0.02, 'lance', 4, 6);
    for (let j = 0; j < 10; j++) {
      const jt = j / 9;
      const b = new THREE.Mesh(bractGeo, bractMat);
      b.position.set(0, soilY + spikeH * (0.42 + jt * 0.56), 0);
      b.rotation.order = 'YXZ';
      b.rotation.y = j * 2.4;
      b.rotation.x = -0.45 - jt * 0.45;
      b.scale.setScalar(1 - jt * 0.45);
      b.castShadow = true;
      g.add(b);
    }
  }

  return g;
}

function buildCaudexSpecimen(
  morph: PlantMorphology,
  soilY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const barkTex = createBarkTexture(morph.secondaryColor, '#3b2f23', morph.seed, maxAnisotropy);
  const caudexMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bump,
    bumpScale: 0.036,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Sculpted organically deformed caudex boulder
  const caudexGeo = new THREE.SphereGeometry(0.28 * morph.spreadScale, 28, 22);
  const pos = caudexGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const wave =
      Math.sin(x * 16 + morph.seed) * 0.02 +
      Math.cos(z * 14) * 0.018 +
      Math.sin(y * 12) * 0.015;
    pos.setXYZ(i, x * (1 + wave), y * (0.78 + wave), z * (1 + wave));
  }
  caudexGeo.computeVertexNormals();
  const caudex = new THREE.Mesh(caudexGeo, caudexMat);
  caudex.position.y = soilY + 0.16 * morph.spreadScale;
  caudex.castShadow = true;
  caudex.receiveShadow = true;
  g.add(caudex);

  const stemMat = new THREE.MeshStandardMaterial({
    color: morph.stemColor,
    roughness: 0.72,
  });
  const texSet = createLeafTextureSet(morph, maxAnisotropy);
  const leafMat = new THREE.MeshStandardMaterial({
    map: texSet.leafMap,
    bumpMap: texSet.leafBump,
    bumpScale: 0.01,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  const shieldGeo = createCurvedLeafGeometry(0.18, 0.2, 0.02, 0.02, 0.016, 'shield', 6, 8);
  const branchCount = 3 + Math.floor(rand() * 2);

  for (let b = 0; b < branchCount; b++) {
    const a = (b / branchCount) * Math.PI * 2 + rand() * 0.5;
    const h = (0.58 + rand() * 0.36) * morph.heightScale;
    const out = 0.22 + rand() * 0.24;
    const p0 = new THREE.Vector3(Math.cos(a) * 0.06, soilY + 0.3, Math.sin(a) * 0.06);
    const p1 = new THREE.Vector3(Math.cos(a + 0.3) * out * 0.6, soilY + h * 0.62, Math.sin(a + 0.3) * out * 0.6);
    const p2 = new THREE.Vector3(Math.cos(a) * out, soilY + h, Math.sin(a) * out);
    g.add(createStemTube([p0, p1, p2], 0.013, stemMat, 14, 7));

    // Cluster of peltate shield leaves around each twig apex
    const leavesPerBranch = Math.max(2, Math.floor(morph.leafCount / branchCount));
    for (let l = 0; l < leavesPerBranch; l++) {
      const la = (l / leavesPerBranch) * Math.PI * 2 + rand();
      const lDist = 0.06 + rand() * 0.09;
      const leaf = new THREE.Mesh(shieldGeo, leafMat);
      leaf.position.copy(p2).add(new THREE.Vector3(Math.cos(la) * lDist, (rand() - 0.3) * 0.14, Math.sin(la) * lDist));
      leaf.scale.setScalar(0.7 + rand() * 0.5);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = la;
      leaf.rotation.x = 0.35 + (rand() - 0.5) * 0.5;
      leaf.castShadow = true;
      g.add(leaf);
    }

    if (morph.hasBloom && b < 2) {
      const bloom = buildMultiPetalFlower(morph.bloomColor, '#e8cd56', 5, 0.12, 1, false);
      bloom.position.copy(p2).add(new THREE.Vector3(0, 0.08, 0));
      g.add(bloom);
    }
  }

  return g;
}

function buildCactusSpecimen(
  morph: PlantMorphology,
  soilY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const ribs = Math.max(5, Math.min(13, morph.leafCount));
  const radius = 0.31 * morph.spreadScale;
  const height = 0.36 * morph.heightScale;

  const texSet = createLeafTextureSet(morph, maxAnisotropy);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: texSet.leafMap,
    bumpMap: texSet.leafBump,
    bumpScale: 0.015,
    roughness: 0.72,
    metalness: 0.0,
  });

  // High-resolution ribbed star sphere geometry
  const bodyGeo = new THREE.SphereGeometry(radius, ribs * 8, 20, 0, Math.PI * 2, 0, Math.PI * 0.85);
  const pos = bodyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const a = Math.atan2(z, x);
    const ribFactor = 1 + 0.18 * Math.pow(Math.abs(Math.cos(a * ribs * 0.5)), 0.75);
    const nx = x * ribFactor;
    const nz = z * ribFactor;
    const apexDip = r < radius * 0.28 && y > 0 ? -0.06 : 0;
    pos.setXYZ(i, nx, y * (height / radius) + apexDip, nz);
  }
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = soilY + height * 0.45;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Woolly white areole tufts along every rib using InstancedMesh
  const tuftsPerRib = 4;
  const tuftCount = ribs * tuftsPerRib;
  const tuftGeo = new THREE.SphereGeometry(0.022, 8, 6);
  tuftGeo.scale(1, 0.7, 1);
  const tuftMat = new THREE.MeshStandardMaterial({
    color: morph.secondaryColor,
    roughness: 0.96,
    metalness: 0.0,
  });
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let rIdx = 0; rIdx < ribs; rIdx++) {
    const a = (rIdx / ribs) * Math.PI * 2;
    for (let t = 0; t < tuftsPerRib; t++) {
      const phi = 0.28 + (t / tuftsPerRib) * 1.15;
      const rr = Math.sin(phi) * radius * 1.16;
      const yy = Math.cos(phi) * height + soilY + height * 0.45;
      dummy.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr);
      dummy.scale.setScalar(0.8 + rand() * 0.4);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      tufts.setMatrixAt(idx++, dummy.matrix);
    }
  }
  tufts.instanceMatrix.needsUpdate = true;
  tufts.computeBoundingSphere();
  g.add(tufts);

  // Silky apical desert flower
  if (morph.hasBloom) {
    const bloom = buildMultiPetalFlower(morph.bloomColor, '#e6b83e', 10, 0.2, 2, true);
    bloom.position.y = soilY + height * 1.38;
    g.add(bloom);
  }

  return g;
}

function buildSucculentSpecimen(
  morph: PlantMorphology,
  soilY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const texSet = createLeafTextureSet(morph, maxAnisotropy);
  const lobeMat = new THREE.MeshPhysicalMaterial({
    map: texSet.leafMap,
    bumpMap: texSet.leafBump,
    bumpScale: 0.018,
    roughness: 0.32,
    clearcoat: 0.42,
    clearcoatRoughness: 0.25,
  });

  if (morph.leafCount <= 6) {
    // Cluster of split-stone Lithops paired lobes
    const count = Math.max(3, morph.leafCount);
    const lobeGeo = new THREE.CylinderGeometry(0.11, 0.068, 0.22, 16);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const dist = i === 0 ? 0 : 0.19;
      const pair = new THREE.Group();
      pair.position.set(Math.cos(a) * dist, soilY + 0.09, Math.sin(a) * dist);
      pair.rotation.y = a + rand();
      pair.scale.setScalar(i === 0 ? 1.15 : 0.8 + rand() * 0.25);

      const left = new THREE.Mesh(lobeGeo, lobeMat);
      left.scale.set(0.55, 1, 1);
      left.position.x = -0.05;
      left.castShadow = true;
      left.receiveShadow = true;
      pair.add(left);

      const right = left.clone();
      right.position.x = 0.05;
      pair.add(right);

      g.add(pair);
    }

    if (morph.hasBloom) {
      const flower = buildMultiPetalFlower(morph.bloomColor, '#e6b83e', 14, 0.14, 2, false);
      flower.position.y = soilY + 0.24;
      g.add(flower);
    }
  } else {
    // Layered fleshy rosette (Titanopsis / rare Echeveria)
    const count = Math.max(10, Math.min(20, morph.leafCount));
    const petalGeo = createCurvedLeafGeometry(0.14, 0.28 * morph.spreadScale, 0.06, 0.02, 0.04, 'paddle', 6, 8);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const a = i * 2.39996;
      const leaf = new THREE.Mesh(petalGeo, lobeMat);
      leaf.position.y = soilY + 0.02 + t * 0.08;
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = a;
      leaf.rotation.x = -0.15 - t * 0.85;
      leaf.scale.setScalar(1.05 - t * 0.42);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      g.add(leaf);
    }
    if (morph.hasBloom) {
      const flower = buildMultiPetalFlower(morph.bloomColor, '#d99e35', 10, 0.13, 2, false);
      flower.position.y = soilY + 0.19;
      g.add(flower);
    }
  }

  return g;
}

function buildFernSpecimen(
  morph: PlantMorphology,
  soilY: number,
  mountAnchor: THREE.Vector3 | undefined,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const origin = mountAnchor ?? new THREE.Vector3(0, soilY, 0);
  const isMounted = Boolean(mountAnchor);

  const texSet = createLeafTextureSet(morph, maxAnisotropy);
  const frondMat = new THREE.MeshStandardMaterial({
    map: texSet.leafMap,
    bumpMap: texSet.leafBump,
    bumpScale: 0.014,
    roughness: 0.56,
    side: THREE.DoubleSide,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: morph.stemColor,
    roughness: 0.86,
  });

  if (isMounted) {
    // Staghorn cabbage basal shield frond wrapping cedar mount
    const shieldGeo = new THREE.SphereGeometry(0.28, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65);
    shieldGeo.scale(0.95, 1.15, 0.55);
    const shield = new THREE.Mesh(shieldGeo, frondMat);
    shield.position.copy(origin).add(new THREE.Vector3(0, 0.04, -0.06));
    shield.rotation.x = Math.PI * 0.42;
    shield.castShadow = true;
    g.add(shield);

    // Sculpted bifurcated antler fronds
    const antlerGeo = createCurvedLeafGeometry(0.11, 0.56 * morph.spreadScale, 0.14, 0.24, 0.018, 'channel', 5, 10);
    const fCount = Math.max(4, Math.min(7, morph.leafCount));
    for (let i = 0; i < fCount; i++) {
      const side = (i / (fCount - 1) - 0.5) * 2;
      const antler = new THREE.Mesh(antlerGeo, frondMat);
      antler.position.copy(origin).add(new THREE.Vector3(side * 0.08, 0.05, 0.04));
      antler.rotation.order = 'YXZ';
      antler.rotation.y = side * 0.72;
      antler.rotation.x = -0.35 + (i % 2) * 0.25;
      antler.castShadow = true;
      g.add(antler);

      // Secondary fork tine
      const tine = new THREE.Mesh(antlerGeo, frondMat);
      tine.position.copy(antler.position).add(new THREE.Vector3(side * 0.18, 0.12, 0.22));
      tine.scale.set(0.65, 0.58, 0.58);
      tine.rotation.set(-0.2 + rand() * 0.2, side * 1.1, 0);
      tine.castShadow = true;
      g.add(tine);
    }
  } else {
    // Fibrous trunk + arching pinnate tree fern/cycad crown
    const trunkH = 0.42 * morph.heightScale;
    const barkTex = createBarkTexture(morph.stemColor, '#261b12', morph.seed, maxAnisotropy);
    const trunkMat = new THREE.MeshStandardMaterial({
      map: barkTex.map,
      bumpMap: barkTex.bump,
      bumpScale: 0.032,
      roughness: 0.94,
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, trunkH, 16), trunkMat);
    trunk.position.y = soilY + trunkH * 0.5 - 0.02;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const crownY = soilY + trunkH - 0.02;
    const fCount = Math.max(8, Math.min(14, morph.leafCount));
    const pinnaGeo = createCurvedLeafGeometry(0.055, 0.17, 0.015, 0.02, 0.008, 'lance', 3, 5);

    for (let i = 0; i < fCount; i++) {
      const a = (i / fCount) * Math.PI * 2 + rand() * 0.12;
      const len = 0.72 * morph.spreadScale;
      const p0 = new THREE.Vector3(0, crownY, 0);
      const p1 = new THREE.Vector3(Math.cos(a) * len * 0.48, crownY + 0.36, Math.sin(a) * len * 0.48);
      const p2 = new THREE.Vector3(Math.cos(a) * len, crownY + 0.22, Math.sin(a) * len);
      const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.01, 6, false), stemMat));

      const pairs = 9;
      for (let p = 1; p <= pairs; p++) {
        const pt = p / (pairs + 0.5);
        const pos = curve.getPoint(pt);
        const tang = curve.getTangent(pt);
        const pScale = 0.65 + Math.sin(pt * Math.PI) * 0.65;
        for (const side of [-1, 1]) {
          const pinna = new THREE.Mesh(pinnaGeo, frondMat);
          pinna.position.copy(pos);
          pinna.scale.setScalar(pScale);
          pinna.rotation.order = 'YXZ';
          pinna.rotation.y = Math.atan2(tang.x, tang.z) + side * 1.15;
          pinna.rotation.x = 0.22;
          pinna.castShadow = true;
          g.add(pinna);
        }
      }
    }
  }

  return g;
}

function buildTreeSpecimen(
  morph: PlantMorphology,
  soilY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);
  const barkTex = createBarkTexture(morph.stemColor, '#2e241b', morph.seed, maxAnisotropy);
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bump,
    bumpScale: 0.028,
    roughness: 0.9,
  });

  const texSet = createLeafTextureSet(morph, maxAnisotropy);
  const leafMat = new THREE.MeshStandardMaterial({
    map: texSet.leafMap,
    bumpMap: texSet.leafBump,
    bumpScale: 0.01,
    roughness: 0.56,
    side: THREE.DoubleSide,
  });

  const trunkH = 0.56 * morph.heightScale;
  const trunk = createStemTube(
    [
      new THREE.Vector3(0, soilY - 0.02, 0),
      new THREE.Vector3(0.03, soilY + trunkH * 0.5, -0.02),
      new THREE.Vector3(0, soilY + trunkH, 0),
    ],
    0.072,
    barkMat,
    14,
    10,
  );
  g.add(trunk);

  const bladeGeo = createCurvedLeafGeometry(0.068, 0.28, 0.06, 0.04, 0.012, 'channel', 4, 7);
  const branches = 5;
  for (let b = 0; b < branches; b++) {
    const a = (b / branches) * Math.PI * 2 + rand() * 0.3;
    const tipR = 0.4 * morph.spreadScale;
    const tipY = soilY + trunkH + 0.34 + rand() * 0.14;
    const p0 = new THREE.Vector3(0, soilY + trunkH * 0.85, 0);
    const p1 = new THREE.Vector3(Math.cos(a) * tipR * 0.5, soilY + trunkH + 0.14, Math.sin(a) * tipR * 0.5);
    const p2 = new THREE.Vector3(Math.cos(a) * tipR, tipY, Math.sin(a) * tipR);
    g.add(createStemTube([p0, p1, p2], 0.028, barkMat, 12, 8));

    // Rounded branch apex cap so no hollow tube end is ever visible
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), barkMat);
    cap.position.copy(p2);
    g.add(cap);

    // Dense layered umbrella tuft of spiky blades at each branch apex
    const crown = new THREE.Group();
    crown.position.copy(p2).add(new THREE.Vector3(0, 0.01, 0));
    const tuftCount = 20;
    for (let t = 0; t < tuftCount; t++) {
      const ta = t * 2.39996;
      const tier = t / tuftCount;
      const blade = new THREE.Mesh(bladeGeo, leafMat);
      blade.rotation.order = 'YXZ';
      blade.rotation.y = ta;
      blade.rotation.x = -0.18 - tier * 0.92;
      blade.scale.setScalar(0.85 + (1 - tier) * 0.35);
      blade.castShadow = true;
      crown.add(blade);
    }
    if (morph.hasBloom && b % 2 === 0) {
      const bloom = buildMultiPetalFlower(morph.bloomColor, morph.accentColor, 6, 0.12, 2, true);
      bloom.position.set(0, 0.14, 0);
      crown.add(bloom);
    }
    g.add(crown);
  }

  return g;
}

function buildAquaticSpecimen(
  morph: PlantMorphology,
  waterY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(morph.seed);

  const padTex = createWaterLilyTexture(
    morph.primaryColor,
    morph.secondaryColor,
    '#d8e0b8',
    maxAnisotropy,
  );
  const padMat = new THREE.MeshPhysicalMaterial({
    map: padTex,
    roughness: 0.42,
    clearcoat: 0.28,
    side: THREE.DoubleSide,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: morph.stemColor,
    roughness: 0.65,
  });

  // Sculpted upturned floating platter pads (Victoria amazonica / Nelumbo)
  const padProfile = [
    new THREE.Vector2(0, 0.01),
    new THREE.Vector2(0.18, 0.008),
    new THREE.Vector2(0.26, 0.012),
    new THREE.Vector2(0.28, 0.048),
    new THREE.Vector2(0.27, 0.048),
    new THREE.Vector2(0.25, 0.018),
  ];
  const padGeo = new THREE.LatheGeometry(padProfile, 36, 0.18, Math.PI * 2 - 0.36);

  const padCount = Math.max(3, Math.min(5, morph.leafCount));
  for (let i = 0; i < padCount; i++) {
    const a = (i / padCount) * Math.PI * 2 + rand() * 0.4;
    const dist = i === 0 ? 0.12 : 0.36 + rand() * 0.12;
    const pScale = i === 0 ? 1.15 : 0.65 + rand() * 0.38;
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(Math.cos(a) * dist, waterY + i * 0.003, Math.sin(a) * dist);
    pad.rotation.y = a + Math.PI;
    pad.scale.setScalar(pScale);
    pad.castShadow = true;
    pad.receiveShadow = true;
    g.add(pad);
  }

  // Rising curved stem with layered lotus bloom
  if (morph.hasBloom) {
    const topPos = new THREE.Vector3(-0.08, waterY + 0.56 * morph.heightScale, 0.08);
    g.add(
      createStemTube(
        [
          new THREE.Vector3(0, waterY - 0.08, 0),
          new THREE.Vector3(-0.04, waterY + 0.25, 0.03),
          topPos,
        ],
        0.016,
        stemMat,
      ),
    );
    const bloom = buildMultiPetalFlower(morph.bloomColor, morph.accentColor, 10, 0.22, 3, true);
    bloom.position.copy(topPos);
    bloom.rotation.x = 0.14;
    g.add(bloom);
  }

  return g;
}

function buildTitanSpecimen(
  morph: PlantMorphology,
  soilY: number,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const isRafflesia = morph.heightScale < 0.85;

  if (isRafflesia) {
    // Rafflesia arnoldii: colossal 5-lobed warted crimson flower + central corona
    const texSet = createLeafTextureSet(
      { ...morph, pattern: 'spotted' },
      maxAnisotropy,
    );
    const petalMat = new THREE.MeshStandardMaterial({
      map: texSet.leafMap,
      bumpMap: texSet.leafBump,
      bumpScale: 0.032,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const lobeGeo = createCurvedLeafGeometry(0.42, 0.48, 0.08, 0.12, -0.02, 'paddle', 8, 10);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const lobe = new THREE.Mesh(lobeGeo, petalMat);
      lobe.position.set(0, soilY + 0.14, 0);
      lobe.rotation.order = 'YXZ';
      lobe.rotation.y = a;
      lobe.rotation.x = 0.16;
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      g.add(lobe);
    }

    const bowl = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.065, 16, 36),
      new THREE.MeshStandardMaterial({ color: morph.accentColor, roughness: 0.84 }),
    );
    bowl.rotation.x = Math.PI / 2;
    bowl.position.y = soilY + 0.18;
    g.add(bowl);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.16, 0.08, 28),
      new THREE.MeshStandardMaterial({ color: morph.bloomColor, roughness: 0.76 }),
    );
    disc.position.y = soilY + 0.16;
    g.add(disc);
  } else {
    // Amorphophallus titanum: giant fluted burgundy spathe + towering cream spadix
    const spatheTex = createLeafTextureSet(
      { ...morph, primaryColor: morph.bloomColor, secondaryColor: morph.accentColor, pattern: 'veined' },
      maxAnisotropy,
    );
    const spatheMat = new THREE.MeshStandardMaterial({
      map: spatheTex.leafMap,
      bumpMap: spatheTex.leafBump,
      bumpScale: 0.024,
      roughness: 0.62,
      side: THREE.DoubleSide,
    });
    const spadixMat = new THREE.MeshStandardMaterial({
      color: morph.accentColor,
      roughness: 0.72,
    });
    const sheathMat = new THREE.MeshStandardMaterial({
      color: morph.stemColor,
      roughness: 0.64,
      side: THREE.DoubleSide,
    });

    // Fluted goblet spathe (LatheGeometry with ruffled rim waves)
    const spatheProfile = [
      new THREE.Vector2(0.06, 0),
      new THREE.Vector2(0.14, 0.12),
      new THREE.Vector2(0.24, 0.34),
      new THREE.Vector2(0.36, 0.56),
      new THREE.Vector2(0.42, 0.64),
    ];
    const spatheGeo = new THREE.LatheGeometry(spatheProfile, 48);
    const pos = spatheGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const wave = (y / 0.64) * Math.sin(a * 12) * 0.036;
      pos.setXYZ(i, x * (1 + wave), y + Math.sin(a * 12) * 0.015 * (y / 0.64), z * (1 + wave));
    }
    spatheGeo.computeVertexNormals();
    const spathe = new THREE.Mesh(spatheGeo, spatheMat);
    spathe.position.y = soilY + 0.06;
    spathe.castShadow = true;
    spathe.receiveShadow = true;
    g.add(spathe);

    // Towering central cream spadix column
    const spadixGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.09, 0),
        new THREE.Vector2(0.11, 0.25),
        new THREE.Vector2(0.095, 0.72),
        new THREE.Vector2(0.06, 1.05),
        new THREE.Vector2(0.008, 1.18 * morph.heightScale * 0.85),
      ],
      28,
    );
    const spadix = new THREE.Mesh(spadixGeo, spadixMat);
    spadix.position.y = soilY + 0.14;
    spadix.castShadow = true;
    g.add(spadix);

    // Basal protective leaf sheaths
    const sheathGeo = createCurvedLeafGeometry(0.18, 0.34, 0.05, 0.06, 0.04, 'paddle', 5, 8);
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(sheathGeo, sheathMat);
      s.position.y = soilY + 0.02;
      s.rotation.order = 'YXZ';
      s.rotation.y = (i / 3) * Math.PI * 2;
      s.rotation.x = -0.82;
      g.add(s);
    }
  }

  return g;
}

export function buildSpecimenGroup(
  specimen: PlantSpecimen,
  maxAnisotropy: number,
): THREE.Group {
  const root = new THREE.Group();
  root.name = `Specimen_${specimen.id}`;

  const morph = specimen.morphology;
  const vessel: VesselBuildResult = createVessel(morph.potStyle, morph.seed, maxAnisotropy);
  root.add(vessel.group);

  let foliage: THREE.Group;
  switch (morph.type) {
    case 'pitcher':
      foliage = buildPitcherSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    case 'aroid':
      foliage = buildAroidSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    case 'orchid':
      foliage = buildOrchidSpecimen(morph, vessel.soilY, vessel.mountAnchor, maxAnisotropy);
      break;
    case 'rosette':
      foliage = buildRosetteSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    case 'caudex':
      foliage = buildCaudexSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    case 'cactus':
      foliage = buildCactusSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    case 'succulent':
      foliage = buildSucculentSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    case 'fern':
      foliage = buildFernSpecimen(morph, vessel.soilY, vessel.mountAnchor, maxAnisotropy);
      break;
    case 'tree':
      foliage = buildTreeSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    case 'aquatic':
      foliage = buildAquaticSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    case 'titan':
      foliage = buildTitanSpecimen(morph, vessel.soilY, maxAnisotropy);
      break;
    default:
      foliage = buildAroidSpecimen(morph, vessel.soilY, maxAnisotropy);
  }

  root.add(foliage);
  return root;
}

export function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
      if (obj.geometry) geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        materials.add(m);
        for (const key of Object.keys(m)) {
          const val = (m as unknown as Record<string, unknown>)[key];
          if (val && typeof val === 'object' && 'isTexture' in val) {
            textures.add(val as THREE.Texture);
          }
        }
      }
    }
  });

  for (const t of textures) t.dispose();
  for (const m of materials) m.dispose();
  for (const g of geometries) g.dispose();
}
