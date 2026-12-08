import {CATALOG,CATEGORY_LABEL,VERDICT_LABEL,referenceUrl} from '../src/lighting/catalog.js';
import {makeLamp} from '../src/lighting/models.js';
import {writeFileSync} from 'node:fs';
const rows=CATALOG.map(item=>({id:item.id,category:item.category,category_ko:CATEGORY_LABEL[item.category],brand:item.brand,reference_model:item.model,geometry_family:item.family,model_part_count:makeLamp(item).objects.length,assessment:item.verdict,assessment_ko:VERDICT_LABEL[item.verdict],reason:item.reason,official_search:item.brand==='IKEA'?referenceUrl(item):'',preview:`assets/lamps/${item.id}.png`}));
writeFileSync('docs/lamp-model-audit.json',JSON.stringify({date:'2026-11-17',method:'original WebGL2 primitive models; deterministic geometry tests; offline VTK preview renders; product-shape manual first-pass',fidelity_percent_measured:false,results:rows},null,2));
const columns=Object.keys(rows[0]);let csv=[columns.join(',')];for(const r of rows)csv.push(columns.map(k=>'"'+String(r[k]).replaceAll('"','""')+'"').join(','));writeFileSync('docs/lamp-model-audit.csv','\uFEFF'+csv.join('\n'));
console.log('Audit JSON / CSV created',rows.length);
