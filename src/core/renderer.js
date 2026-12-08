import { createProgram } from './shader.js';
import { modelMatrix } from './math.js';
import { createCube } from '../geometry/cube.js';
import { createSphere } from '../geometry/sphere.js';
import { createCylinder } from '../geometry/cylinder.js';
import { createRoundedBox } from '../geometry/rounded.js';
import { createLeaf } from '../geometry/leaf.js';
import { lampMeshes } from '../lighting/shapes.js';
const rgb = (v) => {
  const s = (v || '#ffffff').replace('#', '');
  return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16) / 255)
};
export class Renderer {
  constructor(canvas, vert, frag, { transparent=false } = {}) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: transparent, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL 2를 초기화하지 못했습니다. 그래픽 가속 설정을 확인해 주세요.');
    this.gl = gl;
    this.canvas = canvas;
    this.offscreenSize = [canvas.width || 800, canvas.height || 550];
    this.program = createProgram(gl, vert, frag);
    this.loc = {};
    for (const s of ['uModel', 'uView', 'uProjection', 'uColor', 'uMat', 'uMood', 'uOpacity', 'uEmission', 'uLightCount', 'uLightPos[0]', 'uLightColor[0]', 'uLightSpec[0]', 'uLightDir[0]', 'uCameraPos', 'uCinema']) this.loc[s] = gl.getUniformLocation(this.program, s);
    this.meshes = { cube: this.makeMesh(createCube()), round: this.makeMesh(createRoundedBox()), sphere: this.makeMesh(createSphere()), cylinder: this.makeMesh(createCylinder()), leaf: this.makeMesh(createLeaf()) };
    for (const [name, vertices] of Object.entries(lampMeshes)) this.meshes[name] = this.makeMesh(vertices);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
  }
  makeMesh(vertices) {
    const gl = this.gl, vao = gl.createVertexArray(), vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindVertexArray(null);
    return { vao, count: vertices.length / 6 };
  }
  resize() {
    const c = this.canvas, gl = this.gl, rect = c.getBoundingClientRect();
    const w = rect.width || this.offscreenSize[0], h = rect.height || this.offscreenSize[1];
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const width = Math.round(w * dpr), height = Math.round(h * dpr);
    if (c.width !== width || c.height !== height) {
      c.width = width;
      c.height = height;
    }
    gl.viewport(0, 0, width, height);
    return width / height;
  }
  render(scene, camera, opts = {}) {
    const gl = this.gl, asp = this.resize(), m = camera.matrices(asp);
    gl.clearColor(...(opts.background || (opts.evening ? [.012, .014, .018, 1] : [.96, .953, .944, 1])));
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.loc.uView, false, m.view);
    gl.uniformMatrix4fv(this.loc.uProjection, false, m.projection);
    gl.uniform1f(this.loc.uMood, opts.evening ? 1 : 0);
    const cp = camera.viewKind === 'eye' && camera.eye ? camera.eye : [
      camera.target[0] + camera.radius * Math.sin(camera.yaw) * Math.cos(camera.pitch),
      camera.target[1] + camera.radius * Math.sin(camera.pitch),
      camera.target[2] + camera.radius * Math.cos(camera.yaw) * Math.cos(camera.pitch)
    ];
    gl.uniform3fv(this.loc.uCameraPos, cp);
    gl.uniform1f(this.loc.uCinema, opts.cinema ? 1 : 0);
    const lights = (opts.lights || []).slice(0, 10), pos = [], col = [], spec = [], dir = [];
    for (let i = 0; i < 10; i++) {
      const l = lights[i];
      if (l) {
        pos.push(...l.position, 1);
        col.push(...rgb(l.color), 1);
        spec.push(l.intensity, l.range, Math.cos((l.spread * .50) * Math.PI / 180), Math.cos(Math.min(89, l.spread * 1.55) * Math.PI / 180));
        dir.push(...l.direction, l.kind === 'spot' ? 1 : l.kind === 'softspot' ? 2 : l.kind === 'bounce' ? 3 : 0);
      }
      else {
        pos.push(0, 0, 0, 0);
        col.push(0, 0, 0, 0);
        spec.push(0, 0, 0, 0);
        dir.push(0, -1, 0, 0);
      }
    }
    gl.uniform1i(this.loc.uLightCount, lights.length);
    gl.uniform4fv(this.loc['uLightPos[0]'], pos);
    gl.uniform4fv(this.loc['uLightColor[0]'], col);
    gl.uniform4fv(this.loc['uLightSpec[0]'], spec);
    gl.uniform4fv(this.loc['uLightDir[0]'], dir);
    const draw = (o) => {
      const mesh = this.meshes[o.mesh || 'cube'];
      if (!mesh) return;
      gl.uniformMatrix4fv(this.loc.uModel, false, modelMatrix(o.position, o.scale, o.rotation || 0, o.rotX || 0, o.rotZ || 0));
      gl.uniform3fv(this.loc.uColor, rgb(o.color));
      gl.uniform1i(this.loc.uMat, o.mat || 0);
      gl.uniform1f(this.loc.uOpacity, o.alpha ?? 1);
      gl.uniform1f(this.loc.uEmission, o.emission ?? 0);
      gl.bindVertexArray(mesh.vao);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count)
    };
    const parts = scene.objects || scene;
    for (const o of parts) if (o.mat !== 7) draw(o);
    // 접촉 그림자는 사용자가 조절하는 광원 계산과 별도로 처리
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    for (const o of parts) if (o.mat === 7) draw(o);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}
