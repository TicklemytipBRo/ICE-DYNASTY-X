import test from 'node:test';import assert from 'node:assert/strict';
import {cardRoster,cardFactor,bladePosition,cameraInput,mapMatchEvent} from '../dynasty-engine.mjs';
import {EliteGame} from '../elite-engine.mjs?v=booth-8';
test('collection cards keep rating, physical profile, identity, slot and goalie positions',()=>{
 const cards=[{id:1,name:'A Player',pos:'LW',slot:'L1-LW',ovr:100},{id:2,name:'A Goalie',pos:'G',ovr:76},{name:'Reserve',pos:'D',ovr:74,reserve:true}];
 const r=cardRoster(cards,[{id:1,name:'A Player',height:201,number:97,hand:'R'}]);assert.equal(r[0].position,'L');assert.equal(r[0].height,201);assert.equal(r[0].number,97);assert.equal(r[0].ovr,100);assert.equal(r[1].position,'G');assert(r[2].reserve);assert(new Set(r.map(p=>p.id)).size===3);
 assert(cardFactor(100)>cardFactor(80));assert(cardFactor(80)>cardFactor(0));
});
test('first-person keyboard vectors follow camera and stick blade follows mouse sweep',()=>{
 assert.deepEqual(cameraInput(0,-1,0),{x:1,z:0});
 const p={x:0,z:0,fx:1,fz:0};assert(bladePosition(p,-1,0).z<bladePosition(p,1,0).z);assert(bladePosition(p,0,1).x>bladePosition(p,0,-1).x);
});
test('actual match event mapper records score, goalie, player and elapsed time',()=>{
 const game=new EliteGame();game.start({periodLength:60},null);game.mode='play';game.clock=30;game.players[0].name='Player A';game.players[11].name='Keeper B';
 game.lastGoal={scorerName:'Player A'};const row=mapMatchEvent({type:'goal',team:0,assists:['A Helper']},game,[{},{}]);assert.equal(row.primary,'Player A');assert.equal(row.goalie,'Keeper B');assert.deepEqual(row.assists,['A Helper']);assert.equal(row.sec,600);
 assert.equal(mapMatchEvent({type:'save',team:1,shot:false},game,[{},{}]),null);
});
test('mouse-controlled possession changes real puck location not just visuals',()=>{
 const g=new EliteGame();g.start({periodLength:60},null);g.mode='play';const p=g.players[0];p.x=0;p.z=0;p.fx=1;p.fz=0;g.puck.owner=0;g.selected=0;g.lastInput={mouseStick:true,stickX:1,stickReach:1};g.updatePuck(1/120);assert(g.puck.z>1);assert(g.puck.x>2);g.lastInput.stickX=-1;g.updatePuck(1/120);assert(g.puck.z< -1);
});

test('historic 101 OVR cards retain their rating and get a distinct game advantage',()=>{
  const [g]=cardRoster([{id:8447400,name:'Wayne Gretzky',pos:'C',number:99,ovr:101,editionId:'gretzky-great-one'}],[]);
  assert.equal(g.ovr,101);assert.equal(g.number,99);assert.equal(g.edition,'gretzky-great-one');assert(cardFactor(101)>cardFactor(100));assert.equal(cardFactor(102),cardFactor(101));
});
