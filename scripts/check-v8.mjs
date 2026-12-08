import {strict as assert} from 'node:assert';
import {readFile,stat} from 'node:fs/promises';
import {LAYOUTS} from '../src/scene/layouts.js';
import {presetsFor} from '../src/experience/presets.js';
const read=(f)=>readFile(new URL('../'+f,import.meta.url),'utf8');
const [html,js,css,ui,build]=await Promise.all(['index.html','src/main.js','styles/main.css','src/lighting/ui.js','scripts/build.mjs'].map(read));
for(const id of ['enter-space','space-types','select-bedroom','select-living','gallery-view','gallery','dock-add','dock-presets','dock-view','dock-compare','dock-focus','panel-toggle','restore-ui']){
 assert.ok(html.includes(`id="${id}"`),`missing V8 element ${id}`);
}
for(const fn of ['chooseTypes','openGallery','goHome','setPage','updatePanelButton'])assert.ok(js.includes('function '+fn),'missing V8 nav: '+fn);
assert.ok(html.includes('assets/hero/apartment-neutral-cutout.webp'),'homepage should use the neutral static apartment cutout');
assert.ok(!html.includes('id="house-canvas"')&&!js.includes('HomeHouse'),'homepage should not load a second WebGL context');
assert.ok(ui.includes("document.body.appendChild(portal)"),'catalog must be portalled above inspector');
for(const selector of ['.page-studio .viewer-stage','.page-studio .inspector','.page-studio .studio-dock','.page-studio.ui-hidden','.type-card:hover','.collection-view .room-card:hover'])assert.ok(css.includes(selector),`missing style ${selector}`);
assert.ok(build.includes("'docs'"),'build must include gallery room sample images');
assert.equal(LAYOUTS.length,12);
for(const layout of LAYOUTS)assert.equal(presetsFor(layout).length,4,layout.id+' must have exactly four presets');
for(const img of ['docs/v6-B01-offline.png','docs/v6-L01-offline.png'])await stat(new URL('../'+img,import.meta.url));
await stat(new URL('../assets/hero/apartment-neutral-cutout.webp',import.meta.url));
console.log('OK V9 — static apartment landing, selection hierarchy, full-screen catalog, immersive WebGL rooms, four presets per room');
