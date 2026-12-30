import test from 'node:test';
import assert from 'node:assert/strict';
import {pickSource, placement, isExcluded} from '../src/policy.js';
const a={appId:'code.desktop',aliases:['code'],rect:{x:-1600,y:50,width:1200,height:700},monitor:1,maximized:false,area:{x:-1920,y:0,width:1920,height:1080}};
const b={...a,appId:'firefox.desktop',aliases:['firefox']};
const dst={rect:{x:100,y:70,width:800,height:600},monitor:0,area:{x:0,y:0,width:1280,height:800},maximized:false};
const all={size:true,position:true,monitor:true,maximized:true};
test('modes and fallback',()=>{
 assert.equal(pickSource([b,a],a,'active'),b);
 assert.equal(pickSource([b,a],a,'same-app'),a);
 assert.equal(pickSource([b],a,'same-app'),null);
 assert.equal(pickSource([b],a,'hybrid'),b);
 assert.equal(pickSource([],a,'active'),null);
});
test('exclusion matches exact case-insensitive identifiers',()=>{
 assert.equal(isExcluded(a,[' CODE ']),true); assert.equal(isExcluded(a,['cod']),false);
});
test('negative coordinate monitor exact copy',()=>{
 assert.deepEqual(placement(a,dst,all,a.area).rect,a.rect);
});
test('position translated and clamped to target monitor',()=>{
 assert.deepEqual(placement(a,dst,{...all,monitor:false},dst.area).rect,{x:80,y:50,width:1200,height:700});
});
test('independent flags preserve target size and location relative to target monitor',()=>{
 assert.deepEqual(placement(a,dst,{size:false,position:false,monitor:true,maximized:false},a.area).rect,{x:-1820,y:70,width:800,height:600});
});
test('clamps oversized windows to work area',()=>{
 assert.deepEqual(placement({...a,rect:{x:-3000,y:-100,width:3000,height:2000}},dst,all,dst.area).rect,{x:0,y:0,width:1280,height:800});
});
test('maximized preference independent',()=>{
 assert.equal(placement({...a,maximized:true},dst,all,a.area).maximized,true);
 assert.equal(placement({...a,maximized:true},dst,{...all,maximized:false},a.area).maximized,false);
});
test('all-disabled returns no work and invalid geometry ignored',()=>{
 assert.equal(placement(a,dst,{size:false,position:false,monitor:false,maximized:false},dst.area),null);
 assert.equal(placement({...a,rect:{...a.rect,width:0}},dst,all,a.area),null);
});
