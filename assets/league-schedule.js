/* Stable, fictional league calendar. Each fixture is [home, away]. */
(function(root){
'use strict';
function random(seed){
 let s=2166136261;for(const ch of seed)s=Math.imul(s^ch.charCodeAt(0),16777619);
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}
function shuffle(a,rng){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function balance(rounds){
 const links=new Map(),edges=[];
 rounds.forEach((round,i)=>round.forEach(([a,b],j)=>{const edge={a,b,i,j,used:false};edges.push(edge);for(const n of [a,b]){if(!links.has(n))links.set(n,[]);links.get(n).push(edge);}}));
 // Orient Euler circuits so even-degree teams have equal home and away totals.
 for(const [n,adj] of links){let current=n;while(true){const e=links.get(current).find(x=>!x.used);if(!e)break;e.used=true;const next=e.a===current?e.b:e.a;rounds[e.i][e.j]=[current,next];current=next;}}
 return rounds;
}
function createCalendar(names,year,user){
 names=[...new Set(names)].sort();const rng=random(String(year)+'|'+names.join('|')+'|'+(names.length%2?user||'':''));
 const ring=shuffle(names,rng);if(ring.length%2)ring.push(null);const base=[];
 for(let k=0;k<ring.length-1;k++){const pairs=[];for(let i=0;i<ring.length/2;i++){const a=ring[i],b=ring[ring.length-1-i];if(a&&b)pairs.push((k+i)%2?[b,a]:[a,b]);}base.push(pairs);ring.splice(1,0,ring.pop());}
 const eligible=base.filter(round=>!user||round.some(p=>p.includes(user)));let rounds=[];
 if(!eligible.length)return rounds;
 while(rounds.length<82){const cycle=shuffle(eligible,rng),remaining=82-rounds.length;const used=cycle.slice(0,remaining).map(r=>r.map(p=>[...p]));if(rounds.length&&used[0]?.some(p=>p.includes(user)&&rounds.at(-1).some(q=>q.includes(user)&&q.every(t=>p.includes(t)))))used.push(used.shift());rounds.push(...used);}
 if(names.length%2===0){
  // First two full round robins contain exactly one home and away meeting per pair.
  const first=rounds.slice(0,base.length),homePairs=new Map(first.flat().map(p=>[[...p].sort().join('|'),p]));
  for(const round of rounds.slice(base.length,base.length*2))for(let i=0;i<round.length;i++){const p=homePairs.get([...round[i]].sort().join('|'));if(p)round[i]=[p[1],p[0]];}
  balance(rounds.slice(base.length*2));
 }
 return rounds;
}
function calendar(state,names){
 const teams=[...new Set(names)].sort();const key=[state.year,teams.join('|'),teams.length%2?state.userTeam||'':''].join('::');
 if(state.dxCalendar?.key!==key||state.dxCalendar.rounds?.length!==82)state.dxCalendar={key,rounds:createCalendar(teams,state.year,state.userTeam)};
 return state.dxCalendar.rounds;
}
const slate=(state,names)=>calendar(state,names)[Math.max(0,Number(state.seasonGames)||0)]||[];
const fixture=(state,names)=>slate(state,names).find(p=>p.includes(state.userTeam))||null;
const api={createCalendar,calendar,slate,fixture};if(typeof module==='object'&&module.exports)module.exports=api;else root.dxLeagueSchedule=api;
})(typeof window==='undefined'?globalThis:window);
