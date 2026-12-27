// The card rating is a gameplay attribute, not merely cosmetic. This module
// remains independent from the DOM so it can be exercised by Node tests.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const cardFactor=(ovr)=>1+clamp((Number.isFinite(ovr)?ovr:82)-82,-82,18)*.008;
export const normalizePosition=p=>({LW:'L',RW:'R',LD:'D',RD:'D'}[p]||p);
export function cardRoster(cards,officialPlayers=[]){
 const byId=new Map(officialPlayers.map(p=>[p.id,p])),seen=new Set();
 return cards.map((p,i)=>{
  const base=byId.get(Number(p.id))||{};
  let id=Number(p.id);if(!Number.isFinite(id)||id<=0||seen.has(id))id=-1000-i;seen.add(id);
  return {...base,id,name:String(p.name),lastName:String(p.name).split(' ').at(-1),
   number:p.number??base.number??(i+1),position:normalizePosition(p.pos),hand:base.hand||'L',
   height:base.height||185,weight:base.weight||90,ovr:clamp(Number(p.ovr)||0,0,100),
   cardSlot:p.slot,reserve:!!p.reserve,cardId:p._cid??null,edition:p.editionId??null};
 });
}
export function cameraInput(x,z,yaw){
 return {x:-z*Math.cos(yaw)-x*Math.sin(yaw),z:-z*Math.sin(yaw)+x*Math.cos(yaw)};
}
export function bladePosition(p,side=0,reach=0){
 const n=Math.hypot(p.fx,p.fz)||1,fx=p.fx/n,fz=p.fz/n;
 const forward=1.95+clamp(reach,-1,1)*.5,lateral=clamp(side,-1,1)*1.55;
 return {x:p.x+fx*forward-fz*lateral,z:p.z+fz*forward+fx*lateral};
}
export function mapMatchEvent(e,game,previous){
 const t=Number(e.team);if(![0,1].includes(t))return null;
 const at=Math.max(0,(game.period-1)*1200+(1-game.clock/(game.period>3?180:game.settings.periodLength))*1200);
 const sec=Math.round(Math.min(game.period>3?3780:3599,at));
 const player=id=>game.players[id]?.name||null;
 const goalie=game.players[(1-t)*6+5]?.name;
 const base={sec,team:t,primary:e.playerName||player(e.player),secondary:e.targetName||player(e.target),type:e.type};
 switch(e.type){
  case 'goal':return {...base,primary:e.scorerName||game.lastGoal?.scorerName||previous[t]?.shooter||null,goalie,assists:e.assists||[],text:'Goal!'};
  case 'save':return e.shot===false?null:{...base,primary:e.goalieName||game.players[t*6+5]?.name,secondary:e.shooterName||previous[1-t]?.shooter||null,text:'Save by the goaltender.'};
  case 'hit':return {...base,text:'Body check.'};
  case 'pass':return {...base,text:'Pass attempted.'};
  case 'completepass':return {...base,type:'pass',text:'Pass completed.'};
  case 'penalty':return {...base,penaltyMinutes:2,text:'Interference minor.'};
  case 'faceoffwin':return {...base,type:'faceoff',primary:game.players[t*6]?.name,text:'Faceoff won.'};
  case 'shot':return {...base,type:'shot',text:'Shot attempt.'};
  default:return null;
 }
}
