// Exercise the real extension adapter with a minimal fake Mutter/Shell surface.
// This does not claim to be a GNOME integration test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const raw=readFileSync(new URL('../extension.js',import.meta.url),'utf8');
const src=raw
 .replace("import GLib from 'gi://GLib';","const GLib=globalThis.__fakeGLib;")
 .replace("import Meta from 'gi://Meta';","const Meta={WindowType:{NORMAL:0,DIALOG:1}};")
 .replace("import Shell from 'gi://Shell';","const Shell={};")
 .replace("import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';","class Extension {}")
 .replace("'./src/policy.js'",JSON.stringify(new URL('../src/policy.js',import.meta.url).href))
 .replace("'./src/tiling.js'",JSON.stringify(new URL('../src/tiling.js',import.meta.url).href));
const timers=new Map();let next=1;
globalThis.__fakeGLib={PRIORITY_DEFAULT:0,SOURCE_REMOVE:0,timeout_add:(_p,_ms,fn)=>{timers.set(next,fn);return next++;},source_remove:id=>timers.delete(id)};
const {default:Extension}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
function fixture(){
 const ws={};const other={};let active=ws;const actors=[];
 const config={active:true,'tiling-enabled':true,'tiling-apps':['wezterm'],'tiling-layout-2':'two-columns','tiling-layout-3':'three-left','tiling-layout-4':'four-grid','tiling-gap':0,'excluded-apps':[],'ignore-dialogs':true};
 const ext=new Extension();
 ext._settings={get_boolean:k=>config[k],get_strv:k=>config[k],get_string:k=>config[k],get_int:k=>config[k]};
 ext._tracker={get_window_app:()=>null};ext._closing=new WeakSet();ext._pending=new Map();ext._tileMembers=new Map();ext._tileJobs=new Map();ext._jobs=new Set();ext._recent=[];
 global.get_window_actors=()=>actors;global.workspace_manager={get_active_workspace:()=>active};
 function add(seq,name='wezterm',monitor=1,workspace=ws){
  const moves=[];const w={moves,minimized:false,maximized:false,monitor,get_workspace:()=>workspace,get_wm_class:()=>name,get_wm_class_instance:()=>name,
   get_window_type:()=>0,is_override_redirect:()=>false,is_skip_taskbar:()=>false,get_transient_for:()=>null,is_attached_dialog:()=>false,is_fullscreen:()=>false,
   located_on_workspace:s=>workspace===s,get_monitor:()=>w.monitor,get_stable_sequence:()=>seq,get_frame_rect:()=>({x:0,y:0,width:10,height:10}),
   get_work_area_for_monitor:m=>({x:m===1?-1000:0,y:20,width:1000,height:800}),is_maximized:()=>w.maximized,unmaximize:()=>{w.maximized=false;},
   allows_move:()=>true,allows_resize:()=>true,move_to_monitor:m=>{w.monitor=m;},move_resize_frame:(_u,x,y,width,height)=>moves.push({x,y,width,height})};
  actors.push({meta_window:w});return w;
 }
 return {ext,config,ws,other,add,setActive:w=>{active=w;}};
}
test('runtime reflows only opted-in app on active workspace, stable order and monitor',()=>{
 const {ext,ws,other,add}=fixture();
 const second=add(2,'wezterm',0),first=add(1),third=add(3),firefox=add(4,'firefox'),offWorkspace=add(5,'wezterm',1,other);
 ext._reflow('wezterm',ws);
 assert.deepEqual(first.moves.at(-1),{x:-1000,y:20,width:500,height:800});
 assert.deepEqual(second.moves.at(-1),{x:-500,y:20,width:500,height:400});
 assert.deepEqual(third.moves.at(-1),{x:-500,y:420,width:500,height:400});
 assert.equal(second.monitor,1);assert.equal(firefox.moves.length,0);assert.equal(offWorkspace.moves.length,0);
});
test('runtime handles count transitions, overflow, close, exclusions and disabled state',()=>{
 const {ext,config,ws,add}=fixture();
 const first=add(1);ext._reflow('wezterm',ws);assert.equal(first.moves.length,0);
 const second=add(2);ext._reflow('wezterm',ws);assert.equal(first.moves.length,1);
 const third=add(3),fourth=add(4),fifth=add(5);
 ext._reflow('wezterm',ws);assert.equal(first.moves.length,1);assert.equal(fifth.moves.length,0);
 ext._closing.add(fifth);ext._reflow('wezterm',ws);assert.equal(first.moves.length,2);assert.equal(fourth.moves.length,1);
 ext._closing.add(fourth);ext._reflow('wezterm',ws);assert.equal(first.moves.length,3);
 third.minimized=true;ext._reflow('wezterm',ws);assert.equal(first.moves.length,4);
 config['excluded-apps']=['wezterm'];ext._reflow('wezterm',ws);assert.equal(first.moves.length,4);
 config['excluded-apps']=[];config['tiling-enabled']=false;ext._reflow('wezterm',ws);assert.equal(first.moves.length,4);
 assert.ok(second.moves.length>0);
});
test('runtime coalesces reflows and does not apply after workspace changes',()=>{
 const {ext,ws,other,add,setActive}=fixture();const first=add(1);add(2);
 ext._queueTiling('wezterm',ws);ext._queueTiling('wezterm',ws);
 assert.equal(ext._tileJobs.size,1);assert.equal(ext._jobs.size,1);
 const id=ext._tileJobs.get('wezterm');setActive(other);timers.get(id)();timers.delete(id);
 assert.equal(first.moves.length,0);assert.equal(ext._jobs.size,0);
});
test('runtime skips partial tiling when one member cannot resize',()=>{
 const {ext,ws,add}=fixture();const first=add(1);const second=add(2); second.allows_resize=()=>false;
 ext._reflow('wezterm',ws);assert.equal(first.moves.length,0);assert.equal(second.moves.length,0);
});
