// SPDX-License-Identifier: GPL-3.0-or-later
// Generate README diagrams from the same presets used by the extension.
import {mkdirSync, writeFileSync} from 'node:fs';
import {LAYOUTS, layoutRectangles} from '../src/tiling.js';
const dir = new URL('../docs/images/', import.meta.url);
mkdirSync(dir, {recursive:true});
const save = (name,body,width,height,title,desc) => writeFileSync(new URL(name+'.svg',dir),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="title desc">
<title id="title">${title}</title><desc id="desc">${desc}</desc>
${body}
</svg>\n`);
const tile = (r,i) => `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" rx="6" fill="${i===0?'#579e87':'#3d6577'}" stroke="${i===0?'#84bda9':'#648396'}" stroke-width="1"/>
<text x="${r.x+r.width/2}" y="${r.y+r.height/2}" fill="#fff" font-family="system-ui,sans-serif" font-size="21" font-weight="600" text-anchor="middle" dominant-baseline="central">${i+1}</text>`;
for (const [name,preset] of Object.entries(LAYOUTS)) {
    const width=320,height=188;
    const body = `<rect x="0.5" y="0.5" width="319" height="187" rx="10" fill="#20252a" stroke="#53616b"/>
${layoutRectangles({x:0,y:0,width,height},name,8).map(tile).join('\n')}`;
    save(name,body,width,height,preset.label,`${preset.count} windows arranged in creation order. Green is the first window.`);
}
const screen=(x,y,name,label)=>{
    const width=188,height=110;
    const rects=name?layoutRectangles({x,y,width,height},name,5):[{x:x+24,y:y+18,width:132,height:76}];
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="7" fill="#20252a" stroke="#53616b"/>
${rects.map(tile).join('\n')}
<text x="${x+width/2}" y="${y+height+24}" fill="#cbd5df" font-family="system-ui,sans-serif" font-size="13" text-anchor="middle">${label}</text>`;
};
const arrow=(x,y)=>`<path d="M${x} ${y}h18m-5 -5 5 5-5 5" stroke="#96a7b4" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
save('adaptive-flow',`<rect width="900" height="182" rx="12" fill="#15191e"/>
${screen(20,18,null,'1 window · unchanged')}
${arrow(216,73)}
${screen(246,18,'two-columns','2 windows · split')}
${arrow(442,73)}
${screen(472,18,'three-left','3 windows · asymmetric')}
${arrow(668,73)}
${screen(698,18,'four-grid','4 windows · grid')}`,900,182,'Adaptive tiling as windows open','One window keeps its original position. Two, three and four use the selected count-specific layout.');
const monitor=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#20252a" stroke="#53616b"/>
<path d="M${x+w/2} ${y+h}v8m-18 0h36" stroke="#83939e" stroke-width="2" stroke-linecap="round"/>`;
const frame=(x,y,w,h,label,color)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${color}" stroke="#b0c7cd"/>
<path d="M${x} ${y+14}h${w}" stroke="#b0c7cd" stroke-width="1"/>
<circle cx="${x+7}" cy="${y+7}" r="2" fill="#e6efef"/>
<text x="${x+w/2}" y="${y+14+(h-14)/2}" fill="#fff" font-family="system-ui,sans-serif" font-size="12" text-anchor="middle" dominant-baseline="central">${label}</text>`;
const pair=(offset,label,app,color)=>`<text x="${offset+186}" y="28" fill="#e1e8ec" text-anchor="middle" font-size="15" font-family="system-ui,sans-serif">${label}</text>
${monitor(offset,42,180,112)}
${monitor(offset+192,42,180,112)}
${frame(offset+214,58,134,78,app,color)}
<text x="${offset+90}" y="178" fill="#b3c0ca" font-family="system-ui,sans-serif" font-size="11" text-anchor="middle">Monitor 1</text>
<text x="${offset+282}" y="178" fill="#b3c0ca" font-family="system-ui,sans-serif" font-size="11" text-anchor="middle">Monitor 2</text>`;
save('window-inheritance',`<rect width="840" height="194" rx="12" fill="#15191e"/>
${pair(20,'Reference window','Project A','#3d6577')}
${arrow(410,98)}
${pair(450,'New window','Project B','#579e87')}`,840,194,'Window inheritance across two displays','A new window opens with the same outer size and coordinates on the reference window’s monitor.');
