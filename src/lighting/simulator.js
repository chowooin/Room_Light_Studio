// 최초 제안서의 네 가지 조명 종류와 실제 제품을 참고한 모델 32개
// 비교 시각화를 위한 근사 조명으로 실제 조도(lux) 보정은 수행하지 않음
import { CATALOG } from './catalog.js';
import { makeLamp } from './models.js';
import { makeSlots, slotAllows } from './slots.js';

export const SELECTED = {
  table: ['t01', 't02', 't03', 't04', 't07', 't12', 't05'],
  floor: ['f01', 'f02', 'f03', 'f06', 'f08', 'f09', 'f11', 'f10', 'f16'],
  desk: ['d01', 'd02', 'd03', 'd04', 'd06', 'd12', 'd08'],
  wall: ['w01', 'w02', 'w04', 'w05', 'w09', 'w10', 'w11', 'w07', 'w13']
};
export const CHOICES = Object.fromEntries(Object.entries(SELECTED).map(([k, ids]) => [k, ids.map(id => CATALOG.find(item => item.id === id))]));
const CACHE = new Map();
const RAD = Math.PI / 180;
export const LIGHT_COLORS = { warm: { label: '전구색', rgb: '#ffd4a1', kelvin: '2700K' }, neutral: { label: '주백색', rgb: '#fff1d7', kelvin: '4000K' }, cool: { label: '주광색', rgb: '#dbeaff', kelvin: '6000K' } };
export const findLamp = id => CATALOG.find(o => o.id === id);
export function kelvinToColor(value) {
  const k = Math.max(2700, Math.min(6500, Number(value) || 2700));
  const anchors = [[2700, '#ffd4a1'], [4000, '#fff1d7'], [6000, '#dbeaff'], [6500, '#d4e8ff']];
  const high = anchors.findIndex(v => v[0] >= k);
  const b = anchors[Math.max(1, high)], a = anchors[Math.max(0, Math.max(1, high) - 1)];
  const t = Math.max(0, Math.min(1, (k - a[0]) / (b[0] - a[0])));
  const hex = i => Math.round(i).toString(16).padStart(2, '0');
  const parse = (str, i) => parseInt(str.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map(i => hex(parse(a[1], i) + (parse(b[1], i) - parse(a[1], i)) * t)).join('');
}
export const deviceLightColor = d => Number.isFinite(d?.kelvin) ? kelvinToColor(d.kelvin) : (LIGHT_COLORS[d?.color]?.rgb || LIGHT_COLORS.warm.rgb);
// 양쪽 발광부가 있는 NYMÅNE 모델에만 세 가지 조사 방향 설정 제공
// 다른 벽 조명은 제조사 제품을 참고한 고정 조사 방향 사용
export const wallModesFor = id => id === 'w01' ? ['up', 'down', 'both'] : [];
const getModel = id => {
  if (!CACHE.has(id)) CACHE.set(id, makeLamp(findLamp(id)));
  return CACHE.get(id)
};
const shade = (id, cat) => {
  if (cat === 'table') {
    if (['t01', 't02', 't03'].includes(id)) return 'globe';
    if (id === 't12') return 'donut';
    return id === 't07' ? 'diffuse' : 'down';
  }
  if (cat === 'floor') {
    if (['f01'].includes(id)) return 'up';
    if (id === 'f02') return 'uplightReading';
    if (id === 'f08') return 'triple';
    if (id === 'f11') return 'column';
    if (['f03', 'f10'].includes(id)) return 'down';
    return 'diffuse';
  }
  if (cat === 'desk') return 'task';
  if (id === 'w01') return 'updown';
  if (id === 'w04') return 'donutwall';
  if (id === 'w09' || id === 'w11') return 'bar';
  if (['w02', 'w05'].includes(id)) return 'wallspot';
  return 'wallglobe';
};
const local = (slot, s, x, y, z) => {
  const a = slot.rotation || 0, c = Math.cos(a), t = Math.sin(a);
  return [slot.x + s * (x * c + z * t), slot.y + s * y, slot.z + s * (-x * t + z * c)];
};
export function lampScale(category, id, slot) {
  if (category === 'floor') return id === 'f10' ? .84 : .90;
  if (category === 'wall') return id === 'w11' ? .68 : .72;
  if (category === 'desk') return .59;
  if (slot?.id?.startsWith('tvConsole')) return .49;
  return .65;
}
export function buildLighting(scene, patches = {}, devices = []) {
  const slots = makeSlots(scene, patches), slotById = new Map(slots.map(s => [s.id, s]));
  const parts = [], emitters = [];
  for (const device of devices) {
    const slot = slotById.get(device.slotId), item = findLamp(device.designId);
    if (!slot || !item || !slotAllows(slot, device.category) || item.category !== device.category) continue;
    const scale = lampScale(device.category, device.designId, slot);
    for (const p of getModel(item.id).objects) {
      const position = local(slot, scale, ...p.position);
      const emission = p.mat === 10 && device.on && device.intensity > 0 ? Math.max(.14, device.intensity / 100) : 0;
      // 데스크 램프의 헤드는 계산된 조사 방향에 맞춰 조절
      // 조명 지지대는 고정하고 갓과 확산판으로 구성된 상단 헤드 방향 변경
      const adjustableHead = device.category === 'desk' && p.position[1] > .90 &&
        (['coneDown', 'disk', 'bell', 'dome'].includes(p.mesh) || p.mat === 10);
      const rotZ = (p.rotZ || 0) + (adjustableHead ? ((device.tilt ?? 22) - 22) * RAD * .70 : 0);
      const rotation = (p.rotation || 0) + (slot.rotation || 0) + (adjustableHead ? (device.yaw || 0) * RAD : 0);
      parts.push({ ...p, position, scale: p.scale.map(n => n * scale), rotation, rotZ, emission });
    }
    if (!device.on || device.intensity <= 0) continue;
    const type = shade(item.id, item.category);
    const intensity = device.intensity / 100;
    const color = deviceLightColor(device);
    const emit = (x, y, z, dir, type = 'point', gain = 1, range = 5.4, spread = 43) => {
      const p = local(slot, scale, x, y, z);
      const a = slot.rotation || 0, c = Math.cos(a), t = Math.sin(a);
      const d = [dir[0] * c + dir[2] * t, dir[1], -dir[0] * t + dir[2] * c];
      const yaw = (device.yaw || 0) * RAD, tilt = (device.tilt || 0) * RAD;
      if (device.category === 'desk') {
        // 헤드 조절 시 외형과 계산된 집중광 방향에 반영
        d[0] = Math.sin(tilt) * Math.cos(yaw);
        d[1] = -Math.cos(tilt);
        d[2] = Math.sin(tilt) * Math.sin(yaw);
      }
      const l = Math.hypot(...d) || 1;
      emitters.push({ position: p, color, intensity: intensity * gain, range, direction: d.map(v => v / l), kind: type, spread: device.category === 'desk' ? (device.spread || 38) : spread, deviceId: device.id });
    };
    // 밝기 65%에서도 확산판 주변에 넓은 조명 효과가 나타나도록 설정
    if (type === 'globe' || type === 'diffuse') emit(0, item.category === 'table' ? .69 : 2.60, 0, [0, -1, 0], 'point', type === 'globe' ? 2.55 : 2.35, 5.7);
    else if (type === 'donut') emit(0, .72, .13, [0, 0, 1], 'point', 2.45, 5.2);
    else if (type === 'down') emit(item.id === 'f10' ? 1.72 : item.category === 'floor' ? .35 : 0, item.category === 'floor' ? 2.56 : .82, 0, [0, -1, 0], 'softspot', 2.25, 6.25, 61);
    else if (type === 'up') {
      // 천장이 없는 공간에서 상향광만 사용하면 효과가 거의 보이지 않음
      // 천장 높이 부근의 전구색 가상 광원으로 반사광 근사
      emit(0, 2.76, 0, [0, 1, 0], 'softspot', 2.30, 6.6, 68);
      emit(0, 3.34, 0, [0, -1, 0], 'bounce', 2.20, 6.5);
    }
    else if (type === 'uplightReading') {
      emit(0, 2.82, 0, [0, 1, 0], 'softspot', 1.65, 6.7, 70);
      emit(0, 3.30, 0, [0, -1, 0], 'bounce', 1.68, 6.2);
      emit(.50, 1.32, 0, [.25, -.95, 0], 'softspot', 1.40, 5.6, 54);
    }
    else if (type === 'triple') {
      for (const [i, [x, y]] of [[0, [.38, 1.65]], [1, [-.38, 2.22]], [2, [.38, 2.77]]]) emit(x, y, 0, [i === 1 ? -.25 : .27, -.95, i === 2 ? -.2 : .15], 'softspot', .94, 5.7, 52);
    }
    else if (type === 'column') {
      for (const y of [.75, 1.45, 2.20]) emit(0, y, 0, [0, -1, 0], 'point', 1.02, 5.4);
    }
    else if (type === 'task') emit(item.id === 'd03' ? -0.56 : item.id === 'd06' ? .19 : .38, 1.12, 0, [0, -1, .15], 'spot', 2.05, 5.2, device.spread || 42);
    else if (type === 'updown') {
      const mode = device.wallMode || 'both';
      if (mode === 'both' || mode === 'up') emit(0, 1.12, .15, [0, 1, .04], 'softspot', 1.55, 5.4, 57);
      if (mode === 'both' || mode === 'down') emit(0, .35, .15, [0, -1, .04], 'softspot', 1.55, 5.4, 57);
    }
    else if (type === 'donutwall') emit(0, .73, .40, [0, 0, 1], 'point', 2.15, 5.1);
    else if (type === 'bar') {
      for (const xx of [-.32, 0, .32]) emit(xx, .73, .25, [0, -.25, 1], 'point', .87, 4.6);
    }
    else if (type === 'wallspot') emit(.28, .68, .42, [0, -.80, .53], 'softspot', 2.05, 5.8, 55);
    else if (type === 'wallglobe') emit(0, .72, .40, [0, 0, 1], 'point', 2.45, 5.6);
  }
  // 영화 감상 프리셋에는 TV의 약한 후면 보조 LED 포함
  // 일반 조명 모드 및 모든 OFF 비교에서는 해당 LED 비활성화
  const cinema = scene.type === 'living' && devices.some(d => d.on && d.intensity > 0 && d.id?.startsWith('preset-living-movie-'));
  if (cinema) {
    const tv = scene.footprints.find(f => f.name.includes('TV'));
    if (tv) {
      emitters.push({        
position: [scene.room.w / 2 - .55, 1.65, tv.z], color: '#b9d4ff',
        intensity: .14, range: 2.85, direction: [1, 0, 0], kind: 'softspot', spread: 82, deviceId: 'cinema-bias'      
});
    }
  }
  return { objects: parts, emitters: emitters.slice(0, 10), slots, cinema };
}
export function availableCategories(slot) {
  return slot?.category?.split(',') || [];
}
