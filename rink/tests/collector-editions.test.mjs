import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const root = new URL('../../',import.meta.url);
const html=readFileSync(new URL('index.html',root),'utf8');
const extract=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const rosterCtx={window:{}};
vm.runInNewContext(readFileSync(new URL('assets/nhl-roster.js',root),'utf8'),rosterCtx);
const PLAYERS=rosterCtx.window.NHL_ROSTER_SNAPSHOT.map(([id,name,team,pos])=>({id,name,team,pos,ovr:79}));
const runtime={PLAYERS,window:{},legacyById:new Map(),state:{collection:[]},Math:Object.create(Math)};
runtime.Math.random=()=>0;
vm.createContext(runtime);
vm.runInContext(extract('const SPECIAL_CARD_EDITIONS=','function collectibleIdentity')+extract('function samplePlayer(','function openPack(')+'\nthis.editions=SPECIAL_CARD_EDITIONS;this.make=makeSpecialEdition;this.pick=pickCards;',runtime);
test('new collector art loads, has correct ratings, and preserves distinct base identity',()=>{
 const expected={'gretzky-great-one':['Wayne Gretzky',101],'bedard-franchise-center':['Connor Bedard',100],'celebrini-franchise-center':['Macklin Celebrini',100],'bouchard-bomb':['Evan Bouchard',100]};
 assert.equal(new Set(runtime.editions.map(e=>e.editionId)).size,runtime.editions.length);
 for(const [id,[name,ovr]] of Object.entries(expected)){
  const edition=runtime.editions.find(e=>e.editionId===id),card=runtime.make(edition);
  assert.equal(card.name,name);assert.equal(card.ovr,ovr);assert.equal(edition.overlay,false);assert.equal(card.special,true);
  assert(existsSync(new URL(edition.art,root)));assert(edition.bio);assert(edition.abilities.length);assert(edition.synergies.length);
 }
 assert.equal(runtime.editions.find(e=>e.editionId==='bouchard-bomb').goalVideo,'assets/videos/bouchard-goal-v2.mp4');
 assert.equal(runtime.editions.find(e=>e.editionId==='mcdavid-ice-special').goalVideo,'assets/videos/mcdavid-goal.mp4');
});
test('all new special editions can be drawn in Elite packs without affecting starter/daily cap',()=>{
 const editions=runtime.editions;
 for(const id of ['gretzky-great-one','bedard-franchise-center','celebrini-franchise-center','bouchard-bomb']){
  const i=editions.findIndex(e=>e.editionId===id);
  let sequence=[0,(i+.5)/editions.length];runtime.Math.random=()=>sequence.shift()??0;
  assert.equal(runtime.pick(1,true,true)[0].editionId,id);
 }
 runtime.Math.random=()=>0;
 assert(runtime.pick(20,false,false,'daily').every(p=>p.ovr<=80&&!p.editionId));
});
