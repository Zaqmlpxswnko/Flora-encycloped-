import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CameraPreset, LightingPreset, PlantSpecimen } from '../data/types';
import { buildSpecimenGroup, disposeObjectTree } from '../three/plantBuilder';
import { createMuseumPedestal, PEDESTAL_TOP_Y } from '../three/pots';
import { createStoneTexture } from '../three/textures';

interface PlantViewportProps {
  specimen: PlantSpecimen;
  cameraPreset: CameraPreset;
  cameraPresetTick: number;
  lightingPreset: LightingPreset;
  autoRotate: boolean;
  onUserInteract?: () => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: THREE.Vector3; target: THREE.Vector3 }
> = {
  three_quarter: {
    pos: new THREE.Vector3(3.15, 2.28, 3.85),
    target: new THREE.Vector3(0, 1.38, 0),
  },
  top: {
    pos: new THREE.Vector3(0.02, 4.75, 1.1),
    target: new THREE.Vector3(0, 1.18, 0),
  },
  side: {
    pos: new THREE.Vector3(4.35, 1.56, 0.1),
    target: new THREE.Vector3(0, 1.34, 0),
  },
  detail: {
    pos: new THREE.Vector3(1.55, 1.92, 1.75),
    target: new THREE.Vector3(0, 1.44, 0),
  },
};

const LIGHTING_CONFIGS: Record<
  LightingPreset,
  {
    bg: string;
    fog: string;
    keyColor: string;
    keyIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    rimColor: string;
    rimIntensity: number;
    exposure: number;
  }
> = {
  daylight: {
    bg: '#e2e5de',
    fog: '#e2e5de',
    keyColor: '#fff3dc',
    keyIntensity: 1.75,
    hemiSky: '#d2e2f2',
    hemiGround: '#9f9482',
    hemiIntensity: 0.92,
    rimColor: '#bfd9d0',
    rimIntensity: 0.72,
    exposure: 0.92,
  },
  conservatory: {
    bg: '#d4dfd5',
    fog: '#d4dfd5',
    keyColor: '#f2fae4',
    keyIntensity: 1.65,
    hemiSky: '#c9e4d8',
    hemiGround: '#7e816b',
    hemiIntensity: 0.98,
    rimColor: '#b0dbc5',
    rimIntensity: 0.9,
    exposure: 0.9,
  },
  dusk: {
    bg: '#1f2422',
    fog: '#1f2422',
    keyColor: '#ffdbb0',
    keyIntensity: 2.05,
    hemiSky: '#4a5f6b',
    hemiGround: '#2c2621',
    hemiIntensity: 0.8,
    rimColor: '#8eb8a8',
    rimIntensity: 1.25,
    exposure: 1.0,
  },
};

const _scratchPos = new THREE.Vector3();
const _scratchTarget = new THREE.Vector3();

interface SceneHandle {
  updateSpecimen: (specimen: PlantSpecimen) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setLighting: (preset: LightingPreset) => void;
  setAutoRotate: (enabled: boolean) => void;
}

export function PlantViewport({
  specimen,
  cameraPreset,
  cameraPresetTick,
  lightingPreset,
  autoRotate,
  onUserInteract,
}: PlantViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneHandleRef = useRef<SceneHandle | null>(null);
  const onUserInteractRef = useRef(onUserInteract);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    onUserInteractRef.current = onUserInteract;
  }, [onUserInteract]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL from GPU renderer string
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL rendering is unavailable in this browser environment.');
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_CONFIGS.daylight.exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const maxAnisotropy = isSoftwareGl
      ? 1
      : Math.min(8, renderer.capabilities.getMaxAnisotropy());

    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('data-testid', 'plant-3d-canvas');
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D plant specimen viewer');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('The 3D graphics context was interrupted. Reload to restore.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const initLight = LIGHTING_CONFIGS.daylight;
    scene.background = new THREE.Color(initLight.bg);
    scene.fog = new THREE.Fog(initLight.fog, 11, 28);

    // Zero-dependency procedural studio environment map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.copy(CAMERA_PRESETS.three_quarter.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(CAMERA_PRESETS.three_quarter.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 1.15;
    controls.maxDistance = 7.2;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.75;
    controls.update();

    // Three-point warm/cool studio botanical lighting rig
    const keyLight = new THREE.DirectionalLight(initLight.keyColor, initLight.keyIntensity);
    keyLight.position.set(4.5, 6.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(
      initLight.hemiSky,
      initLight.hemiGround,
      initLight.hemiIntensity,
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(initLight.rimColor, initLight.rimIntensity);
    rimLight.position.set(-4.2, 3.8, -3.5);
    scene.add(rimLight);

    // Seamless circular travertine gallery floor blending into horizon fog
    const floorTex = createStoneTexture('#d8d4ca', '#b8b2a2', 77, maxAnisotropy);
    floorTex.map.repeat.set(6, 6);
    floorTex.bump.repeat.set(6, 6);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex.map,
      bumpMap: floorTex.bump,
      bumpScale: 0.008,
      roughness: 0.9,
      metalness: 0.01,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Fluted museum display pedestal
    const pedestal = createMuseumPedestal(maxAnisotropy);
    scene.add(pedestal);

    // Container group resting flush on pedestal top
    const specimenAnchor = new THREE.Group();
    specimenAnchor.position.y = PEDESTAL_TOP_Y;
    scene.add(specimenAnchor);

    let currentSpecimenGroup: THREE.Group | null = null;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    let transitionActive = false;
    const goalPos = CAMERA_PRESETS.three_quarter.pos.clone();
    const goalTarget = CAMERA_PRESETS.three_quarter.target.clone();
    let autoRotateDesired = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMoreFrames = false;

        if (transitionActive) {
          if (isSoftwareGl) {
            camera.position.copy(goalPos);
            controls.target.copy(goalTarget);
            transitionActive = false;
          } else {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.x, 6.5, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.y, 6.5, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.z, 6.5, dt);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, goalTarget.x, 6.5, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTarget.y, 6.5, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, goalTarget.z, 6.5, dt);

            _scratchPos.copy(camera.position).sub(goalPos);
            _scratchTarget.copy(controls.target).sub(goalTarget);
            if (_scratchPos.lengthSq() < 0.0004 && _scratchTarget.lengthSq() < 0.0004) {
              camera.position.copy(goalPos);
              controls.target.copy(goalTarget);
              transitionActive = false;
            } else {
              needsMoreFrames = true;
            }
          }
        }

        const changed = controls.update();
        if (!isSoftwareGl && (changed || autoRotateDesired)) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMoreFrames)) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    const onControlsChange = () => {
      requestRender();
    };
    const onControlsStart = () => {
      transitionActive = false;
      onUserInteractRef.current?.();
    };
    controls.addEventListener('change', onControlsChange);
    controls.addEventListener('start', onControlsStart);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    // Mount initial specimen and expose imperative scene controls
    const updateSpecimen = (nextSpecimen: PlantSpecimen) => {
      if (currentSpecimenGroup) {
        specimenAnchor.remove(currentSpecimenGroup);
        disposeObjectTree(currentSpecimenGroup);
        currentSpecimenGroup = null;
      }
      currentSpecimenGroup = buildSpecimenGroup(nextSpecimen, maxAnisotropy);
      specimenAnchor.add(currentSpecimenGroup);

      // Update body dataset state for testing/accessibility inspection
      document.body.dataset.specimen = nextSpecimen.id;
      document.body.dataset.morphology = nextSpecimen.morphology.type;
      requestRender();
    };

    const setCameraPreset = (preset: CameraPreset) => {
      const target = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.three_quarter;
      goalPos.copy(target.pos);
      goalTarget.copy(target.target);
      transitionActive = true;
      requestRender();
    };

    const setLighting = (preset: LightingPreset) => {
      const cfg = LIGHTING_CONFIGS[preset] ?? LIGHTING_CONFIGS.daylight;
      scene.background = new THREE.Color(cfg.bg);
      scene.fog = new THREE.Fog(cfg.fog, 11, 28);
      keyLight.color.set(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      hemiLight.color.set(cfg.hemiSky);
      hemiLight.groundColor.set(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;
      rimLight.color.set(cfg.rimColor);
      rimLight.intensity = cfg.rimIntensity;
      renderer.toneMappingExposure = cfg.exposure;
      floorMat.color.set(preset === 'dusk' ? '#505652' : '#ffffff');
      requestRender();
    };

    const setAutoRotate = (enabled: boolean) => {
      autoRotateDesired = enabled && !isSoftwareGl;
      controls.autoRotate = autoRotateDesired;
      if (autoRotateDesired) {
        requestRender();
      }
    };

    sceneHandleRef.current = {
      updateSpecimen,
      setCameraPreset,
      setLighting,
      setAutoRotate,
    };

    // Initial render
    updateSpecimen(specimen);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      if (currentSpecimenGroup) {
        disposeObjectTree(currentSpecimenGroup);
      }
      disposeObjectTree(pedestal);
      floor.geometry.dispose();
      floorMat.dispose();
      floorTex.map.dispose();
      floorTex.bump.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneHandleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneHandleRef.current?.updateSpecimen(specimen);
  }, [specimen]);

  useEffect(() => {
    if (cameraPresetTick === 0) return;
    sceneHandleRef.current?.setCameraPreset(cameraPreset);
  }, [cameraPreset, cameraPresetTick]);

  useEffect(() => {
    sceneHandleRef.current?.setLighting(lightingPreset);
  }, [lightingPreset]);

  useEffect(() => {
    sceneHandleRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#f3efe6] p-8 text-center">
        <div className="max-w-md border border-[#d5d0c3] bg-[#faf8f3] p-8">
          <h2 className="font-serif text-2xl font-semibold text-[#1f241e]">
            3D Specimen Viewer Unavailable
          </h2>
          <p className="mt-2 text-sm text-[#535b50]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="plant-canvas-container"
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
