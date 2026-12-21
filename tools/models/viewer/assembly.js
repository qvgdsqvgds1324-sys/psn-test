// Мини-ролик «Сборка модуля ПВР»: настоящие панели psn-foldhouse.glb двигаются по схеме.
// Используется для покадровой съёмки scripts/render-module-animation.mjs и как живой предпросмотр.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const canvas = document.querySelector("#anim-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(1280, 720, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const env = new RoomEnvironment();
scene.environment = pmrem.fromScene(env, 0.035).texture;
scene.environmentIntensity = 0.72;
env.dispose?.();
const camera = new THREE.PerspectiveCamera(34, 1280 / 720, 0.05, 80);
const CAM_START = new THREE.Vector3(7.9, 5.6, 9.2), CAM_END = new THREE.Vector3(6.0, 3.55, 6.8);
const TARGET_START = new THREE.Vector3(-0.35, 0.2, 0), TARGET_END = new THREE.Vector3(-0.62, 0.82, 0);
camera.position.copy(CAM_START);
camera.lookAt(TARGET_START);

scene.add(new THREE.HemisphereLight(0xf4f6ff, 0x4b4740, 1.15));
const key = new THREE.DirectionalLight(0xfff0d9, 2.75);
key.position.set(4.1, 8.6, 4.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -6.3;
key.shadow.camera.right = 6.3;
key.shadow.camera.top = 6.3;
key.shadow.camera.bottom = -6.3;
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 24;
key.shadow.bias = -0.0002;
key.shadow.normalBias = 0.025;
scene.add(key);
const fill = new THREE.DirectionalLight(0xd8e5ff, 1.05);
fill.position.set(-4.8, 4.4, 5.2);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 1.15);
rim.position.set(-3.5, 5.2, -5.6);
scene.add(rim);

const ground = new THREE.Mesh(new THREE.CircleGeometry(12, 96), new THREE.ShadowMaterial({ color: 0x172126, opacity: 0.24 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.003;
ground.receiveShadow = true;
scene.add(ground);

const DURATION = 13.4, FPS = 24;
const GROUP_NAMES = ["floor", "sideBack", "sideFront", "endRear", "endDoor", "roof"];
const groups = Object.fromEntries(GROUP_NAMES.map((name) => [name, new THREE.Group()]));
for (const g of Object.values(groups)) scene.add(g);

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const easeOut = (v) => 1 - Math.pow(1 - clamp(v), 3);
const lerp = (a, b, t) => a + (b - a) * t;

// Исходные мировые координаты панелей сохраняются при attach(); затем группа вращается вокруг нижней кромки.
function classify(name) {
  if (name.startsWith("Module_roof_")) return "roof";
  if (name.startsWith("Module_floor_")) return "floor";
  if (name.startsWith("Module_door_") || name.startsWith("Module_latch_front_")) return "endDoor";
  if (name.startsWith("Module_rear_") || name.startsWith("Module_latch_rear_")) return "endRear";
  if (name.startsWith("Module_side_") || name.startsWith("Module_latch_roof_side_") || name.startsWith("Module_latch_floor_side_") || name.startsWith("Module_latch_corner_side_")) {
    return name.includes("_1") && (name.startsWith("Module_side_") || name.includes("_side_1_")) ? "sideBack" : "sideFront";
  }
  return null;
}

const PHASES = [
  { from: 0.0, to: 2.15, n: "01", title: "Пол — на ровную площадку", detail: "Разложите панели и установите пол на выровненное основание." },
  { from: 2.15, to: 4.35, n: "02", title: "Боковая + торцевая стена", detail: "Поднимите две панели и скрепите их замками-защёлками." },
  { from: 4.35, to: 6.3, n: "03", title: "Вторая боковая стена", detail: "Установите на пол тем же способом и замкните углы." },
  { from: 6.3, to: 8.2, n: "04", title: "Вторая торцевая стена", detail: "Дверная панель с окном и вентиляцией встаёт на своё место." },
  { from: 8.2, to: 10.15, n: "05", title: "Крыша — сверху", detail: "Опустите верхний щит и зафиксируйте по контуру." },
  { from: 10.15, to: DURATION + 0.01, n: "06", title: "Готово: модуль собран", detail: "При необходимости разложите на полу тёплые маты. Размер 3×2×2 м." },
];
const stepNo = document.querySelector("#step-no"), phaseCount = document.querySelector("#phase-count");
const stepTitle = document.querySelector("#step-title"), stepDetail = document.querySelector("#step-detail");
const progress = [...document.querySelectorAll(".progress-seg")];
const readyBadge = document.querySelector("#ready-badge");

function updateOverlay(t) {
  const phase = PHASES.find((p) => t >= p.from && t < p.to) ?? PHASES[PHASES.length - 1];
  const idx = PHASES.indexOf(phase);
  stepNo.textContent = phase.n;
  phaseCount.textContent = `ШАГ ${String(idx + 1).padStart(2, "0")} ИЗ 06`;
  stepTitle.textContent = phase.title;
  stepDetail.textContent = phase.detail;
  progress.forEach((el, i) => { el.classList.toggle("is-done", i < idx); el.classList.toggle("is-current", i === idx); });
  readyBadge.classList.toggle("is-visible", idx === 5);
  document.body.dataset.phase = phase.n;
}

export function poseAt(t) {
  t = clamp(t, 0, DURATION);
  const u1 = easeOut(clamp((t - 0.18) / 1.55));
  groups.floor.position.y = 0.26 * (1 - u1);

  const u2 = smooth(clamp((t - 2.15) / 2.15));
  groups.sideBack.rotation.x = -Math.PI / 2 * (1 - u2);
  groups.endRear.rotation.z = Math.PI / 2 * (1 - u2);
  groups.endRear.position.x = lerp(-2.5, -1.485, u2);

  const u3 = smooth(clamp((t - 4.35) / 1.9));
  groups.sideFront.rotation.x = Math.PI / 2 * (1 - u3);

  const u4 = smooth(clamp((t - 6.3) / 1.85));
  groups.endDoor.rotation.z = -Math.PI / 2 * (1 - u4);
  groups.endDoor.position.x = lerp(2.5, 1.485, u4);

  groups.roof.visible = t >= 8.08;
  const u5 = smooth(clamp((t - 8.2) / 1.8));
  groups.roof.position.y = lerp(1.72, 0, u5);
  groups.roof.rotation.y = lerp(-0.09, 0, u5);

  const camT = smooth(clamp((t - 0.2) / 10.9));
  camera.position.lerpVectors(CAM_START, CAM_END, camT);
  const target = new THREE.Vector3().lerpVectors(TARGET_START, TARGET_END, camT);
  camera.lookAt(target);
  // Лёгкий финальный проезд камеры, чтобы показать готовый модуль с дверью и замками.
  if (t > 10.1) {
    const a = (t - 10.1) / (DURATION - 10.1);
    camera.position.x += 0.38 * a;
    camera.position.z -= 0.22 * a;
    camera.lookAt(target);
  }
  updateOverlay(t);
  renderer.render(scene, camera);
}

const gltf = await new GLTFLoader().loadAsync(new URL("../raw/psn-foldhouse.glb", location.href).href);
gltf.scene.updateMatrixWorld(true);
groups.floor.position.set(0, 0, 0);
groups.sideBack.position.set(0, 0.055, -0.985);
groups.sideFront.position.set(0, 0.055, 0.985);
groups.endRear.position.set(-1.485, 0.055, 0);
groups.endDoor.position.set(1.485, 0.055, 0);
groups.roof.position.set(0, 0, 0);
for (const g of Object.values(groups)) g.updateMatrixWorld(true);

const rawNodes = [];
gltf.scene.traverse((o) => { if (o.name?.startsWith("Module_")) rawNodes.push(o); });
const counts = Object.fromEntries(GROUP_NAMES.map((n) => [n, 0]));
for (const obj of rawNodes) {
  const target = classify(obj.name);
  if (!target) { console.warn("Не классифицирована деталь", obj.name); continue; }
  groups[target].attach(obj);
  counts[target]++;
}
groups.roof.visible = false;
scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
window.__MODULE_ASSEMBLY__ = { ready: true, duration: DURATION, fps: FPS, counts, setTime: poseAt, groups, camera, renderer };

const params = new URLSearchParams(location.search);
window.__setAssemblyTime = poseAt;
poseAt(Number(params.get("t") ?? 0));
document.body.classList.add("is-ready");
if (!params.has("capture")) {
  let start = performance.now();
  const tick = (now) => { poseAt(((now - start) / 1000) % DURATION); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
