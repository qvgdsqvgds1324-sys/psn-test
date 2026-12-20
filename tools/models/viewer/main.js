import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { AQUA, MODELS } from "./data.js";

const ASSET_BASE = new URL("../models/", import.meta.url);
const assetURL = (name) => new URL(name, ASSET_BASE).href;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = $("#stage");
const canvas = $("#model-canvas");
const loading = $("#loading");
const loadingLabel = $("#loading-label");
const loadingBar = $("#loading-bar");
const details = $("#model-details");
const tabs = $("#model-tabs");
const gallery = $("#collection-grid");
const autoButton = $("#auto-toggle");
const resetButton = $("#reset-view");
const stageNumber = $("#stage-number");
const stageKind = $("#stage-kind");
const toast = $("#viewer-toast");

let renderer;
let scene;
let camera;
let controls;
let currentRoot = null;
let currentModel = null;
let fitRadius = 3;
let fitDistance = 8;
let currentRequest = 0;
let autoEnabled = !reducedMotion;
let isLoaded = false;
let toastTimer = 0;
let currentStats = { meshes: 0, triangles: 0, materials: 0 };

function showToast(text) {
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function renderStaticCollections() {
  tabs.innerHTML = MODELS.map((m) => `
    <button class="model-tab" type="button" data-model="${m.id}" aria-label="Открыть модель: ${esc(m.title)}">
      <span class="model-tab__num">${m.no}</span>
      <span class="model-tab__copy"><span class="model-tab__name">${esc(m.title)}</span><span class="model-tab__meta">${esc(m.kicker.toLowerCase())}</span></span>
      <span class="model-tab__arrow" aria-hidden="true">↗</span>
    </button>`).join("");

  const aqua = `
    <article class="collection-card collection-card--aqua reveal">
      <a class="collection-card__media" href="${AQUA.href}" target="_blank" rel="noopener" aria-label="Открыть 3D-витрину AQUA 08">
        <img src="${esc(assetURL("posters/" + AQUA.poster))}" alt="AQUA 08 — туалетный прицеп, 3D-превью" loading="lazy" width="1600" height="1000">
        <span class="collection-card__status">${esc(AQUA.tag)}</span>
        <span class="collection-card__view">Открыть 3D ↗</span>
      </a>
      <div class="collection-card__body">
        <div class="collection-card__index"><span>${AQUA.no}</span><span class="rule"></span><span>${esc(AQUA.kicker)}</span></div>
        <h3><a href="${AQUA.href}" target="_blank" rel="noopener">${esc(AQUA.title)}</a></h3>
        <p>${esc(AQUA.short)}</p>
        <a class="text-link" href="${AQUA.href}" target="_blank" rel="noopener">Смотреть витрину <span aria-hidden="true">↗</span></a>
      </div>
    </article>`;
  const cards = MODELS.map((m) => `
    <article class="collection-card reveal" data-card="${m.id}">
      <button class="collection-card__media" type="button" data-model="${m.id}" aria-label="Рассмотреть ${esc(m.title)} в 3D">
        <img src="${esc(assetURL("posters/" + m.poster))}" alt="${esc(m.title)} — 3D-модель по фотографиям из чата ПСН" loading="lazy" width="960" height="720">
        <span class="collection-card__status">Новая модель</span>
        <span class="collection-card__view">Вращать 3D <span aria-hidden="true">↗</span></span>
      </button>
      <div class="collection-card__body">
        <div class="collection-card__index"><span>${m.no}</span><span class="rule"></span><span>${esc(m.kicker)}</span></div>
        <h3><button type="button" data-model="${m.id}">${esc(m.title)}</button></h3>
        <p>${esc(m.subtitle)}.</p>
        <button class="text-link" type="button" data-model="${m.id}">Открыть в просмотре <span aria-hidden="true">→</span></button>
      </div>
    </article>`).join("");
  gallery.innerHTML = aqua + cards;
}

function revealCards() {
  const items = $$(".reveal");
  if (!("IntersectionObserver" in window) || reducedMotion) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
  items.forEach((el) => observer.observe(el));
}

function updateDetails(m) {
  document.title = `${m.title} — 3D-модель ПСН по фотографиям`;
  const meta = $('meta[name="description"]');
  if (meta) meta.setAttribute("content", `${m.title}: интерактивная 3D-модель прицепа ПСН, воссозданная по фотографиям из чата. ${m.subtitle}.`);
  stageNumber.textContent = `${m.no} / 06`;
  stageKind.textContent = m.title;
  canvas.setAttribute("aria-label", `Интерактивная 3D-модель: ${m.title}. Потяните мышью или пальцем, чтобы вращать.`);
  details.innerHTML = `
    <div class="details__sticky">
      <div class="details__eyebrow"><span class="details__num">${m.no}</span><span>${esc(m.kicker)}</span></div>
      <h2 class="details__title">${esc(m.title)}</h2>
      <p class="details__subtitle">${esc(m.subtitle)}</p>
      <p class="details__intro">${esc(m.intro)}</p>
      <div class="details__tags" aria-label="Ключевые особенности">${m.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
      <div class="spec-heading"><span>${m.id === "psn-dog" ? "Характеристики модели" : "Что читается по фото"}</span><span class="spec-heading__line"></span></div>
      <dl class="spec-list">
        ${m.specs.map(([k, v]) => `<div class="spec-row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}
      </dl>
      <div class="details__actions">
        <a class="button button--primary" href="../#lead">Обсудить модель <span aria-hidden="true">→</span></a>
        <a class="button button--outline" id="download-model" href="${esc(assetURL(m.file))}" download="${m.file}">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 3v12m0 0 5-5m-5 5-5-5M4 20h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Скачать GLB
        </a>
      </div>
      <p class="details__disclaimer">${m.id === "psn-dog" ? "Габариты, масса и оснащение 3791Г2 — по прайсу; визуальные детали — по фото и комментариям. Не рабочая документация." : "Визуальная реконструкция по фотографиям. Не рабочая документация и не официальная спецификация."}</p>
    </div>`;
}

function setActive(id) {
  $$("[data-model]").forEach((el) => {
    const active = el.dataset.model === id;
    el.classList.toggle("is-active", active);
    if (el.matches("button")) el.setAttribute("aria-pressed", String(active));
  });
}

function initWebGL() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (error) {
    $("#webgl-fallback").hidden = false;
    loading.classList.add("is-hidden");
    throw error;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  scene.environment = pmrem.fromScene(environment, 0.035).texture;
  scene.environmentIntensity = 0.68;
  environment.dispose?.();
  pmrem.dispose();
  camera = new THREE.PerspectiveCamera(30, 1.2, 0.04, 80);
  scene.add(new THREE.HemisphereLight(0xe4f0ff, 0x3b3d3f, 0.58));
  const key = new THREE.DirectionalLight(0xfff2df, 2.2);
  key.position.set(3.5, 8.7, 3.9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4.8;
  key.shadow.camera.right = 4.8;
  key.shadow.camera.top = 4.8;
  key.shadow.camera.bottom = -4.8;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 22;
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 3.2;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbcd9ff, 0.94);
  fill.position.set(-4.5, 3.1, 4.8);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.15);
  rim.position.set(-3.0, 4.4, -5.5);
  scene.add(rim);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(10, 72), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.29 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.006;
  ground.receiveShadow = true;
  ground.name = "studio-contact-shadow";
  scene.add(ground);
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.rotateSpeed = 0.62;
  controls.zoomSpeed = 0.78;
  controls.autoRotateSpeed = 0.82;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI * 0.505;
  controls.target.set(0, 1.2, 0);
  canvas.addEventListener("pointerdown", () => {
    if (autoEnabled) {
      autoEnabled = false;
      controls.autoRotate = false;
      syncAutoButton();
    }
  });
}

function updateSizing() {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function distanceFor(radius, aspect) {
  const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
  const hHalf = Math.atan(Math.tan(vHalf) * aspect);
  return (radius / Math.sin(Math.min(vHalf, hHalf))) * 0.93;
}

function placeCamera(directionLike, { resetPolar = false } = {}) {
  if (!isLoaded) return;
  const aspect = camera.aspect || 1;
  fitDistance = distanceFor(fitRadius, aspect);
  const direction = new THREE.Vector3(...directionLike).normalize();
  camera.position.copy(controls.target).addScaledVector(direction, fitDistance);
  camera.lookAt(controls.target);
  controls.minDistance = fitRadius * 0.72;
  controls.maxDistance = fitDistance * 2.7;
  if (resetPolar) controls.update();
}

function disposeRoot() {
  if (!currentRoot) return;
  scene.remove(currentRoot);
  currentRoot.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.filter(Boolean).forEach((mat) => {
      Object.values(mat).forEach((v) => { if (v?.isTexture) v.dispose(); });
      mat.dispose();
    });
  });
  currentRoot = null;
}

function syncAutoButton() {
  if (!autoButton) return;
  autoButton.setAttribute("aria-pressed", String(autoEnabled));
  autoButton.classList.toggle("is-on", autoEnabled);
  autoButton.querySelector("span").textContent = autoEnabled ? "Автооборот включён" : "Автооборот выключен";
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

function selectModel(id, { hash = true, scroll = false } = {}) {
  const model = MODELS.find((m) => m.id === id);
  if (!model) return;
  if (id === currentModel?.id && isLoaded) return;
  const request = ++currentRequest;
  currentModel = model;
  isLoaded = false;
  controls.autoRotate = false;
  updateDetails(model);
  setActive(id);
  loading.classList.remove("is-hidden");
  loading.classList.remove("is-error");
  loading.classList.add("is-loading");
  loadingLabel.textContent = "Загружаем 3D-модель";
  loadingBar.style.width = "8%";
  stage.dataset.model = id;
  if (hash) history.replaceState(null, "", `#${id}`);
  if (scroll) $("#showroom").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  loader.load(
    assetURL(model.file),
    (gltf) => {
      if (request !== currentRequest) return;
      disposeRoot();
      currentRoot = gltf.scene;
      scene.add(currentRoot);
      currentRoot.updateMatrixWorld(true);
      const original = new THREE.Box3().setFromObject(currentRoot);
      const center = original.getCenter(new THREE.Vector3());
      const size = original.getSize(new THREE.Vector3());
      currentRoot.position.set(-center.x, -original.min.y, -center.z);
      currentRoot.updateMatrixWorld(true);
      fitRadius = 0.5 * Math.sqrt(size.x * size.x + size.y * size.y + size.z * size.z);
      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const stats = { meshes: 0, triangles: 0, materials: new Set() };
      currentRoot.traverse((o) => {
        if (!o.isMesh) return;
        stats.meshes += 1;
        stats.triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        stats.materials.add(o.material);
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material) {
          for (const key of ["map", "normalMap", "roughnessMap", "metalnessMap"]) {
            if (o.material[key]) o.material[key].anisotropy = maxAniso;
          }
        }
      });
      currentStats = { meshes: stats.meshes, triangles: Math.round(stats.triangles), materials: stats.materials.size };
      controls.target.set(0, Math.max(0.45, size.y * 0.47), 0);
      isLoaded = true;
      updateSizing();
      placeCamera(model.dir, { resetPolar: true });
      controls.autoRotate = autoEnabled;
      loadingBar.style.width = "100%";
      requestAnimationFrame(() => {
        loading.classList.add("is-hidden");
        stage.classList.add("is-ready");
        if (autoEnabled) syncAutoButton();
      });
    },
    (event) => {
      if (request !== currentRequest || !event.total) return;
      const pct = Math.min(96, Math.round((event.loaded / event.total) * 100));
      loadingBar.style.width = `${Math.max(8, pct)}%`;
      if (pct > 20) loadingLabel.textContent = `Загружаем 3D-модель · ${pct}%`;
    },
    (error) => {
      if (request !== currentRequest) return;
      console.error("PSN model failed to load", error);
      loading.classList.remove("is-loading");
      loading.classList.add("is-error");
      loadingLabel.textContent = "Не удалось загрузить 3D-модель. Проверьте соединение и попробуйте ещё раз.";
      loadingBar.style.width = "0%";
    }
  );
}

function bindUI() {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-model]");
    if (!trigger) return;
    const id = trigger.dataset.model;
    // Collection cards should first bring the stage into view, tabs are already there.
    const fromCollection = Boolean(trigger.closest("#collection-grid"));
    selectModel(id, { scroll: fromCollection });
  });
  autoButton?.addEventListener("click", () => {
    autoEnabled = !autoEnabled;
    controls.autoRotate = autoEnabled && isLoaded;
    syncAutoButton();
  });
  resetButton?.addEventListener("click", () => {
    if (!isLoaded || !currentModel) return;
    placeCamera(currentModel.dir, { resetPolar: true });
    showToast("Ракурс сброшен");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = MODELS.findIndex((m) => m.id === currentModel?.id);
    if (index < 0) return;
    const next = event.key === "ArrowRight" ? (index + 1) % MODELS.length : (index - 1 + MODELS.length) % MODELS.length;
    selectModel(MODELS[next].id);
  });
  new ResizeObserver(() => {
    if (!renderer) return;
    const before = camera.aspect;
    updateSizing();
    if (isLoaded && Math.abs(before - camera.aspect) > 0.001) {
      const dir = camera.position.clone().sub(controls.target).normalize();
      placeCamera([dir.x, dir.y, dir.z]);
    }
  }).observe(stage);
}

function animate() {
  requestAnimationFrame(animate);
  if (!renderer) return;
  controls.update();
  renderer.render(scene, camera);
}

function publicAPI() {
  window.__PSN_VIEWER__ = {
    models: MODELS.map((m) => ({ id: m.id, title: m.title, file: assetURL(m.file) })),
    aqua: AQUA,
    get state() {
      return {
        id: currentModel?.id ?? null,
        loaded: isLoaded,
        autoRotate: Boolean(controls?.autoRotate),
        autoEnabled,
        target: controls ? controls.target.toArray() : null,
        camera: camera ? camera.position.toArray() : null,
        distance: camera && controls ? camera.position.distanceTo(controls.target) : null,
        title: document.title,
        hash: location.hash,
        stats: currentStats,
      };
    },
    select: (id) => selectModel(id),
    reset: () => currentModel && placeCamera(currentModel.dir, { resetPolar: true }),
    setAutoRotate: (value) => {
      autoEnabled = Boolean(value);
      controls.autoRotate = autoEnabled && isLoaded;
      syncAutoButton();
    },
    stop: () => { controls.autoRotate = false; },
  };
}

function boot() {
  renderStaticCollections();
  revealCards();
  initWebGL();
  bindUI();
  updateSizing();
  publicAPI();
  animate();
  const initial = location.hash.replace(/^#/, "");
  selectModel(MODELS.some((m) => m.id === initial) ? initial : MODELS[0].id, { hash: !initial || !MODELS.some((m) => m.id === initial) });
  requestAnimationFrame(() => document.body.classList.add("is-ready"));
}

boot();
