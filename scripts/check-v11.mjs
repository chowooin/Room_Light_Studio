import {strict as assert} from 'node:assert';
import {readFile,readdir} from 'node:fs/promises';
import {LAYOUTS} from '../src/scene/layouts.js';
import {presetsFor} from '../src/experience/presets.js';
const read=f=>readFile(new URL('../'+f,import.meta.url),'utf8');
const [html,js,css,ui]=await Promise.all(['index.html','src/main.js','styles/main.css','src/lighting/ui.js'].map(read));
for(const id of ['landing','intro-switch','intro-hint','intro-sound','enter-space','space-types','select-bedroom','select-living','gallery-view','detail','scene-canvas','dock-presets'])
 assert.ok(html.includes(`id="${id}"`),`missing V11 element ${id}`);
assert.match(html,/id="intro-switch"[^>]*role="switch"[^>]*aria-checked="false"/);
assert.match(html,/id="enter-space"[^>]*disabled aria-hidden="true"/);
assert.ok(!html.includes('src="./assets/hero/apartment-neutral-cutout.webp"'), 'new intro should not draw the old apartment cutout');
for(const name of ['setLandingLit','playSwitchClick','chooseTypes','openGallery','connectedViewTransition','paintStudioFirstFrame'])
 assert.ok(js.includes('function '+name),'missing behavior '+name);
assert.match(js,/if\(activePage==='home'&&!landingLit\)return/);
assert.match(js,/\$\('#intro-switch'\)\.onclick/);
assert.match(js,/if\(from==='home'\)\{[^]*?\.switch-zone-inner/);
assert.match(js,/document\.startViewTransition/);
assert.match(css,/#landing\.is-lit \.hero-rocker-knob\{transform:translateX\(74px\)/);
assert.match(css,/#landing \.hero-wording \.hero-enter:disabled/);
assert.match(css,/body\.page-home,body\.page-types,body\.page-gallery\{background:var\(--intro-paper\)/);
assert.match(css,/@media\(max-width:690px\)/);
assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
assert.ok(ui.includes('document.body.appendChild(portal)'),'lamp catalog must stay outside inspector');
assert.equal(LAYOUTS.length,12);
for(const layout of LAYOUTS)assert.equal(presetsFor(layout).length,4);
const cat=await readdir(new URL('../assets/lamps/catalog/',import.meta.url));
assert.equal(cat.filter(n=>n.endsWith('.webp')).length,64);
console.log('OK V11 — switch gating, dark stages, motion + reduced-motion, WebGL continuity, 12 spaces and 64 catalog thumbnails');
