import { lookAt, perspective } from './math.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class OrbitCamera {
  constructor(canvas, { interactive = true, room = 'bedroom' } = {}) {
    this.canvas = canvas;
    this.room = room;
    this.target = [0, .95, 0];
    this.reset();
    this.dragging = false;
    if (interactive) this.bind();
  }
  reset() {
    this.viewKind = 'orbit';
    this.eye = null;
    this.yaw = .55;
    this.pitch = .69;
    this.radius = this.room === 'living' ? 18.4 : 16.5;
    this.target = [0, .94, 0]
  }
  setEyeView(eye, target) {
    this.viewKind = 'eye';
    this.eye = eye.slice();
    const dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2];
    this.eyeYaw = Math.atan2(dx, -dz);
    this.eyePitch = Math.atan2(dy, Math.hypot(dx, dz));
    this.eyeBaseYaw = this.eyeYaw;
    this.eyeBasePitch = this.eyePitch;
  }
  bind() {
    let ox = 0, oy = 0;
    this.canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      this.dragging = true;
      ox = e.clientX;
      oy = e.clientY;
      this.canvas.setPointerCapture(e.pointerId)
    });
    this.canvas.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      const dx = e.clientX - ox, dy = e.clientY - oy;
      ox = e.clientX;
      oy = e.clientY;
      if (this.viewKind === 'eye') {
        this.eyeYaw = clamp(this.eyeYaw - dx * .004, this.eyeBaseYaw - .57, this.eyeBaseYaw + .57);
        this.eyePitch = clamp(this.eyePitch - dy * .0035, -.48, .42);
      } else {
        this.yaw = clamp(this.yaw - dx * .006, -.7, .95);
        this.pitch = clamp(this.pitch + dy * .005, .36, 1.46)
      }
    });
    for (const t of ['pointerup', 'pointercancel']) this.canvas.addEventListener(t, () => this.dragging = false);
    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      if (this.viewKind !== 'eye') this.radius = clamp(this.radius + e.deltaY * .012, 9.4, 28)
    }, { passive: false });
  }
  matrices(aspect) {
    if (this.viewKind === 'eye' && this.eye) {
      const c = Math.cos(this.eyePitch), look = [this.eye[0] + Math.sin(this.eyeYaw) * c, this.eye[1] + Math.sin(this.eyePitch), this.eye[2] - Math.cos(this.eyeYaw) * c];
      return { view: lookAt(this.eye, look), projection: perspective(Math.PI / 2.75, aspect, .06, 80) };
    }
    const cp = Math.cos(this.pitch);
    const eye = [this.target[0] + this.radius * Math.sin(this.yaw) * cp, this.target[1] + this.radius * Math.sin(this.pitch), this.target[2] + this.radius * Math.cos(this.yaw) * cp];
    return { view: lookAt(eye, this.target), projection: perspective(Math.PI / 4, aspect, .1, 100) }
  }
}
