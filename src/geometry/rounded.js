// 모서리가 둥근 직육면체의 정점 위치와 법선 벡터
// 쿠션, 베개, 목재 패널, 문 등에 크기를 바꿔서 사용
export function createRoundedBox(segments = 8, bevel = .105) {
  const out = [];
  const faces = [
    { axis: 0, sign: 1, u: 2, v: 1 }, { axis: 0, sign: -1, u: 1, v: 2 },
    { axis: 1, sign: 1, u: 0, v: 2 }, { axis: 1, sign: -1, u: 2, v: 0 },
    { axis: 2, sign: 1, u: 1, v: 0 }, { axis: 2, sign: -1, u: 0, v: 1 }
  ];
  const mk = (f, u, v) => {
    const p = [0, 0, 0];
    p[f.axis] = f.sign * .5;
    p[f.u] = u - .5;
    p[f.v] = v - .5;
    const inner = p.map(n => Math.max(-.5 + bevel, Math.min(.5 - bevel, n)));
    const delta = p.map((n, i) => n - inner[i]);
    const mag = Math.hypot(...delta) || 1;
    const n = delta.map(t => t / mag);
    return [...inner.map((t, i) => t + bevel * n[i]), ...n];
  };
  for (const f of faces) {
    for (let j = 0; j < segments; j++)for (let i = 0; i < segments; i++) {
      const a = mk(f, i / segments, j / segments), b = mk(f, (i + 1) / segments, j / segments);
      const c = mk(f, (i + 1) / segments, (j + 1) / segments), d = mk(f, i / segments, (j + 1) / segments);
      out.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  return new Float32Array(out);
}
