// 반지름 0.5, 높이 1.0인 Y축 원기둥
export function createCylinder(segments = 24) {
  const data = [];
  const push = (p, n) => data.push(...p, ...n);
  for (let i = 0; i < segments; i++) {
    const a = i * 2 * Math.PI / segments, b = (i + 1) * 2 * Math.PI / segments;
    const ca = Math.cos(a) * .5, sa = Math.sin(a) * .5;
    const cb = Math.cos(b) * .5, sb = Math.sin(b) * .5;
    const na = [Math.cos(a), 0, Math.sin(a)], nb = [Math.cos(b), 0, Math.sin(b)];
    const a0 = [ca, -.5, sa], a1 = [ca, .5, sa], b0 = [cb, -.5, sb], b1 = [cb, .5, sb];
    push(a0, na);
    push(a1, na);
    push(b1, nb);
    push(a0, na);
    push(b1, nb);
    push(b0, nb);
    push([0, .5, 0], [0, 1, 0]);
    push(a1, [0, 1, 0]);
    push(b1, [0, 1, 0]);
    push([0, -.5, 0], [0, -1, 0]);
    push(b0, [0, -1, 0]);
    push(a0, [0, -1, 0]);
  }
  return new Float32Array(data);
}
