import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutRectangles, matchingRule, tilePlan, LAYOUTS} from '../src/tiling.js';
const area={x:-101,y:37,width:101,height:81};
const rect=(x,y,width,height)=>({x,y,width,height});
test('two layouts',()=>{
 assert.deepEqual(layoutRectangles(area,'two-columns',0),[rect(-101,37,50,81),rect(-51,37,51,81)]);
 assert.deepEqual(layoutRectangles(area,'two-rows',0),[rect(-101,37,101,40),rect(-101,77,101,41)]);
});
test('all four three-window orientations put large tile first',()=>{
 assert.deepEqual(layoutRectangles(area,'three-top',0),[rect(-101,37,101,40),rect(-101,77,50,41),rect(-51,77,51,41)]);
 assert.deepEqual(layoutRectangles(area,'three-bottom',0),[rect(-101,77,101,41),rect(-101,37,50,40),rect(-51,37,51,40)]);
 assert.deepEqual(layoutRectangles(area,'three-left',0),[rect(-101,37,50,81),rect(-51,37,51,40),rect(-51,77,51,41)]);
 assert.deepEqual(layoutRectangles(area,'three-right',0),[rect(-51,37,51,81),rect(-101,37,50,40),rect(-101,77,50,41)]);
});
test('four uses all quadrants in reading order',()=>{
 assert.deepEqual(layoutRectangles(area,'four-grid',0),[rect(-101,37,50,40),rect(-51,37,51,40),rect(-101,77,50,41),rect(-51,77,51,41)]);
});
test('all seven layouts remain disjoint and inside work area even with huge gaps',()=>{
 for(const layout of Object.keys(LAYOUTS)){
  for(const gap of [0,1,8,999]){
   const rs=layoutRectangles(area,layout,gap);
   assert.equal(rs.length,LAYOUTS[layout].count);
   for(const r of rs){
    assert.ok(r.width>0&&r.height>0&&r.x>=area.x&&r.y>=area.y&&r.x+r.width<=area.x+area.width&&r.y+r.height<=area.y+area.height);
    for(const s of rs.filter(s=>s!==r)) assert.ok(r.x+r.width<=s.x||s.x+s.width<=r.x||r.y+r.height<=s.y||s.y+s.height<=r.y);
   }
  }
 }
});
test('invalid geometry or layout yields no plan',()=>{
 assert.deepEqual(layoutRectangles({...area,width:1},'four-grid',0),[]);
 assert.deepEqual(layoutRectangles(area,'unknown',0),[]);
 assert.deepEqual(layoutRectangles({...area,x:NaN},'four-grid',0),[]);
});
test('opt-in rule exact case-insensitive desktop ID or WM class',()=>{
 const id={appId:'org.wezfurlong.wezterm.desktop',aliases:['WezTerm']};
 assert.equal(matchingRule(id,[' wezterm ']),'wezterm');
 assert.equal(matchingRule(id,['wez']),null);
 assert.equal(matchingRule(id,['org.wezfurlong.wezterm.desktop']),'org.wezfurlong.wezterm.desktop');
 assert.equal(matchingRule(id,[]),null);
});
test('tile plan sorted by creation sequence on first window monitor; mismatched counts unchanged',()=>{
 const windows=[{sequence:8,monitor:0,area:{...area,x:0}},{sequence:1,monitor:1,area},{sequence:4,monitor:0,area}];
 const p=tilePlan(windows,'three-left',0);
 assert.equal(p.monitor,1); assert.deepEqual(p.windows.map(w=>w.sequence),[1,4,8]); assert.deepEqual(p.rectangles,layoutRectangles(area,'three-left',0));
 assert.equal(tilePlan(windows,'two-columns',0),null);
 assert.equal(tilePlan(windows.slice(0,1),'two-columns',0),null);
 assert.equal(tilePlan([...windows,...windows],'four-grid',0),null);
});
