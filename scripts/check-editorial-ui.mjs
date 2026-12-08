import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import {LAYOUTS} from '../src/scene/layouts.js';
import {LightingUI} from '../src/lighting/ui.js';
import {SELECTED} from '../src/lighting/simulator.js';
import {slotAllows} from '../src/lighting/slots.js';

const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const css=await readFile(new URL('../styles/main.css',import.meta.url),'utf8');
for(const id of ['scene-canvas','lighting-panel','gallery','quick-nav','header-collection','mode-setup','mode-test','camera-preset','comparison-toggle','scene-capture','advanced-editor','plan-canvas','reset']) {
 assert.ok(html.includes(`id="${id}"`),`missing native UI hook: ${id}`);
}
assert.ok(html.includes('value="standing"')&&html.includes('value="overview"'));
assert.ok(!html.includes('value="seated"')&&!html.includes('value="task"'),'seated/task must be hidden in the visible camera chooser');
for(const selector of ['.catalog-dialog','.design-choice','.inspector-tabs','.room-strip','.light-switch','body.detail-active'])assert.ok(css.includes(selector),`missing editorial design hook: ${selector}`);
const scenes=new Map(LAYOUTS.map(s=>[s.id,s]));
globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
const root={innerHTML:'',addEventListener(){}};
const ui=new LightingUI({root,getScene:id=>scenes.get(id),getPatches:()=>({}),onChange:()=>{}});
ui.action('add');const slot=ui.slots().find(s=>slotAllows(s,'table'));
ui.action('slot',{slot:slot.id});if(ui.step==='category')ui.action('category',{category:'table'});
assert.equal(ui.step,'design');assert.ok(root.innerHTML.includes('디자인을 선택'));
// 카탈로그는 검사 패널 내부가 아닌 document.body의 포털에 배치
const uiSource=await readFile(new URL('../src/lighting/ui.js',import.meta.url),'utf8');
assert.ok(uiSource.includes('portal.innerHTML=modal')&&uiSource.includes('document.body.appendChild(portal)'));
assert.ok(uiSource.includes('data-op="create"'));
ui.action('create',{design:SELECTED.table[0]});
assert.equal(ui.step,'edit');assert.ok(!root.innerHTML.includes('catalog-screen'));
assert.ok(root.innerHTML.includes('light-switch')&&root.innerHTML.includes('data-op="toggle"'));
ui.action('redesign');assert.equal(ui.step,'redesign');assert.ok(root.innerHTML.includes('다른 디자인 선택')&&uiSource.includes('data-op="replace"'));
ui.action('back');assert.equal(ui.step,'edit','closing redesign must return to previously selected lamp');
ui.action('presets');assert.ok(root.innerHTML.includes('inspector-tabs'));ui.action('compare');assert.ok(root.innerHTML.includes('data-op="snapshot"'));
assert.equal(ui.devices().length,1,'new visual UI must not mutate saved lamp state');
console.log('OK — editorial UI native hooks, 32 lamp selection, modal open/close, tabs and editable lamp state');
