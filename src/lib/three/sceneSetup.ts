/**
 * Scene Setup
 * -----------
 * Builds the renderer, scene, camera, lighting rig, environment reflections
 * and orbit controls. Everything visual-but-static lives here so the main
 * ChessScene orchestrator can focus on gameplay. Tuned for soft shadows,
 * ACES tone mapping and a premium "arena" look while staying ~60fps.
 */

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BOARD_HALF } from "./constants";

export interface SceneContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
}

export function createSceneContext(container: HTMLElement): SceneContext {
  const width = container.clientWidth;
  const height = container.clientHeight;

  // --- Renderer ---------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true, // transparent so the CSS gradient background shows through
    powerPreference: "high-performance",
  });
  renderer.setSize(width, height);
  // Cap pixel ratio at 2 — beyond that costs FPS with no visible gain.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // soft shadows
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // --- Scene ------------------------------------------------------------
  const scene = new THREE.Scene();
  // Subtle fog adds depth to the arena without hiding the board.
  scene.fog = new THREE.Fog(0x0a0c12, 35, 90);

  // Image-based lighting for realistic reflections on glossy pieces.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // --- Camera -----------------------------------------------------------
  // near = 0.5 (not 0.1): a tighter near/far ratio gives the depth buffer far
  // more precision around the board, which prevents shimmering / z-fighting
  // on the flat tile + highlight surfaces while orbiting.
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 200);
  camera.position.set(0, 16, 18);

  // --- Lighting rig -----------------------------------------------------
  // Soft ambient base so shadows never go fully black.
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));

  // Sky/ground fill for natural colour grading.
  const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x202028, 0.6);
  scene.add(hemi);

  // Key light — casts the main soft shadows.
  const key = new THREE.DirectionalLight(0xfff4e0, 2.4);
  key.position.set(12, 22, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  // Tighten the shadow frustum to the board for crisp, performant shadows.
  const d = BOARD_HALF + 3;
  key.shadow.camera.left = -d;
  key.shadow.camera.right = d;
  key.shadow.camera.top = d;
  key.shadow.camera.bottom = -d;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 60;
  scene.add(key);

  // Cool rim light for the futuristic edge highlight.
  const rim = new THREE.DirectionalLight(0x6f8cff, 0.8);
  rim.position.set(-14, 10, -12);
  scene.add(rim);

  // Warm accent point light low over the board.
  const accent = new THREE.PointLight(0xffa766, 0.6, 60, 2);
  accent.position.set(0, 6, 0);
  scene.add(accent);

  // --- Controls ---------------------------------------------------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; // smooth, weighty feel
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0.5, 0);
  controls.minDistance = 12;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI * 0.46; // can't dip under the board
  controls.minPolarAngle = Math.PI * 0.12; // can't go fully top-down
  controls.enablePan = false;
  controls.rotateSpeed = 0.7;
  controls.update();

  return { renderer, scene, camera, controls };
}
