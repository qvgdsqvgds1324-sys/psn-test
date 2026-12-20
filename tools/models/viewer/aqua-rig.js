// AQUA 08: interactive door leaves and folding pull-out ladders inside the common PSN viewer.
// Rig names come from the published AQUA 08 GLB; no geometry is rebuilt here.
import * as THREE from "three";

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const DOOR_OPEN_DEG = 92;
const LADDER_TRAVEL_M = 0.6;
const LADDER_FOLD_DEG = 100.43;
const CABIN_X = [0.5225, 1.5075, 2.4925, 3.4775];

const smooth01 = (value) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

export class AquaRig {
  constructor(canvas) {
    this.canvas = canvas;
    this.button = document.querySelector("#aqua-doors");
    this.label = document.querySelector("#aqua-doors-label");
    this.count = document.querySelector("#aqua-doors-count");
    this.doors = new Map();
    this.steps = new Map();
    this.ladders = new Map();
    this.enabled = false;
    this.open = 0;
    this.target = 0;
    this.ajar = false;
    this.onUserAction = null;
    this.pressOrigin = null;
    this.tmpQuat = new THREE.Quaternion();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.button?.addEventListener("click", () => this.toggleAll());
    canvas.addEventListener("pointerdown", (event) => {
      if (!this.enabled) return;
      this.pressOrigin = event.button === 0 || event.pointerType !== "mouse"
        ? { x: event.clientX, y: event.clientY, id: event.pointerId }
        : null;
    });
    canvas.addEventListener("pointerup", (event) => {
      if (!this.enabled || !this.pressOrigin || this.pressOrigin.id !== event.pointerId) return;
      const moved = Math.hypot(event.clientX - this.pressOrigin.x, event.clientY - this.pressOrigin.y);
      this.pressOrigin = null;
      if (moved > 7) return;
      const key = this.pick(event.clientX, event.clientY);
      if (key) this.toggleDoor(key);
    });
    canvas.addEventListener("pointerleave", () => canvas.classList.remove("is-door-hover"));
  }

  reset() {
    this.enabled = false;
    this.doors.clear();
    this.steps.clear();
    this.ladders.clear();
    this.open = 0;
    this.target = 0;
    this.ajar = false;
    this.pressOrigin = null;
    if (this.button) this.button.hidden = true;
    this.canvas.classList.remove("is-door-hover");
  }

  setup(root, id) {
    this.reset();
    if (id !== "aqua08") return;
    root.traverse((object) => {
      if (object.name.startsWith("RIG_door_")) {
        const key = object.name.slice("RIG_door_".length);
        const [side, number] = key.split("_");
        const record = {
          key, n: Number(number), side, sign: side === "A" ? -1 : 1,
          node: object, restQuaternion: object.quaternion.clone(), progress: 0, target: 0, delay: 0,
        };
        object.userData.aquaDoorKey = key;
        this.doors.set(key, record);
      } else if (object.name.startsWith("RIG_steps_")) {
        const key = object.name.slice("RIG_steps_".length);
        this.steps.set(key, { node: object, restPosition: object.position.clone() });
        object.visible = false;
        object.scale.setScalar(0);
      } else if (object.name.startsWith("RIG_ladder_")) {
        const key = object.name.slice("RIG_ladder_".length);
        this.ladders.set(key, { node: object, restQuaternion: object.quaternion.clone(), foldDeg: LADDER_FOLD_DEG });
      }
    });
    this.enabled = this.doors.size === 8;
    if (this.button) this.button.hidden = !this.enabled;
    this.refresh();
  }

  refresh() {
    if (!this.button) return;
    const doors = [...this.doors.values()];
    const targetOpen = doors.filter((door) => door.target > 0.5).length;
    const allTargetOpen = targetOpen === doors.length && doors.length > 0;
    this.button.setAttribute("aria-pressed", String(allTargetOpen));
    this.button.setAttribute("aria-label", allTargetOpen ? "Закрыть все двери и убрать ступеньки" : "Открыть двери кабин и выдвинуть ступеньки");
    if (this.label) this.label.textContent = allTargetOpen ? "Закрыть двери" : targetOpen > 0 ? "Открыть все двери" : "Открыть двери";
    if (this.count) this.count.textContent = `${targetOpen} / ${doors.length}`;
  }

  toggleDoor(key, force = null) {
    const door = this.doors.get(key);
    if (!this.enabled || !door) return false;
    door.delay = 0;
    door.target = force === null ? (door.target > 0.5 ? 0 : 1) : (force ? 1 : 0);
    this.onUserAction?.();
    this.refresh();
    return true;
  }

  setAll(open) {
    if (!this.enabled) return false;
    const doors = [...this.doors.values()].sort((a, b) => a.n - b.n);
    doors.forEach((door, index) => {
      door.target = open ? 1 : 0;
      door.delay = open ? index * 0.075 : 0;
    });
    this.onUserAction?.();
    this.refresh();
    return true;
  }

  toggleAll() {
    if (!this.enabled) return;
    const anyClosed = [...this.doors.values()].some((door) => door.target < 0.5);
    this.setAll(anyClosed);
  }

  update(dt) {
    if (!this.enabled) return;
    let openness = 0;
    let actualOpen = 0;
    let targetOpen = 0;
    for (const door of this.doors.values()) {
      if (door.delay > 0) {
        door.delay = Math.max(0, door.delay - dt);
      } else {
        const delta = door.target - door.progress;
        if (delta !== 0) {
          const speed = delta > 0 ? 1.32 : 1.78;
          door.progress += Math.sign(delta) * Math.min(Math.abs(delta), dt * speed + 0.00001);
        }
      }
      door.progress = Math.min(1, Math.max(0, door.progress));
      const eased = smooth01(door.progress);
      this.tmpQuat.setFromAxisAngle(Y_AXIS, door.sign * THREE.MathUtils.degToRad(DOOR_OPEN_DEG) * eased);
      door.node.quaternion.copy(door.restQuaternion).multiply(this.tmpQuat);
      const steps = this.steps.get(door.key);
      const ladder = this.ladders.get(door.key);
      if (steps) {
        if (door.progress <= 0.015) {
          steps.node.visible = false;
          steps.node.scale.setScalar(0);
          steps.node.position.copy(steps.restPosition);
        } else {
          steps.node.visible = true;
          steps.node.scale.setScalar(1);
          const slide = 1 - smooth01((door.progress - 0.025) / 0.52);
          steps.node.position.copy(steps.restPosition);
          steps.node.position.z += door.sign * LADDER_TRAVEL_M * slide;
        }
      }
      if (ladder) {
        const unfold = smooth01((door.progress - 0.215) / 0.605);
        const foldAngleDeg = -door.sign * LADDER_FOLD_DEG * (1 - unfold);
        ladder.foldDeg = Math.abs(foldAngleDeg);
        this.tmpQuat.setFromAxisAngle(X_AXIS, THREE.MathUtils.degToRad(foldAngleDeg));
        ladder.node.quaternion.copy(ladder.restQuaternion).multiply(this.tmpQuat);
      }
      openness += eased;
      if (door.progress > 0.5) actualOpen += 1;
      if (door.target > 0.5) targetOpen += 1;
    }
    this.open = actualOpen;
    this.target = targetOpen;
    this.ajar = openness > 0.001;
  }

  pick(clientX, clientY) {
    if (!this.enabled) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects([...this.doors.values()].map((door) => door.node), true);
    for (const hit of hits) {
      let object = hit.object;
      while (object && !object.userData.aquaDoorKey) object = object.parent;
      if (object) return object.userData.aquaDoorKey;
    }
    return null;
  }

  snapshot() {
    return {
      ready: this.enabled,
      doors: this.doors.size,
      open: this.open,
      target: this.target,
      ajar: this.ajar,
      stepsVisible: [...this.doors.values()].filter((door) => this.steps.get(door.key)?.node.visible).length,
      items: [...this.doors.values()].map((door) => ({
        key: door.key, n: door.n, side: door.side, progress: door.progress, target: door.target,
        stepsVisible: this.steps.get(door.key)?.node.visible ?? false,
        ladderFoldDeg: this.ladders.get(door.key)?.foldDeg ?? null,
      })),
    };
  }
}

