import {installSharing} from './creator.mjs?v=shift360';
export function mountLobby(api,expansion){
 const $=id=>document.getElementById(id);
 const menu=$('menu'),hero=menu.querySelector('.menu-heading');
 const zone=document.createElement('div');zone.className='home-hub';
 menu.prepend(zone);
 zone.append(hero);
 hero.innerHTML='<div class="eyebrow"><span class="live-dash"></span> ICE DYNASTY X &nbsp; / &nbsp; 3D ARENA</div><h1>OWN THE <em>ICE.</em></h1>';
 const nav=document.createElement('nav'),grid=document.createElement('div');grid.className='game-grid';
 zone.append(nav,grid);
 const tabs=[
 ['Play','pro-hub','season-hub','practice-hub','hockey-school'],
 ['Create','team-builder','arena-studio','create-player','exchange'],
 ['Club','my-clubs','player-packs','all-rosters','ice-crew'],
 ['Settings','how-to','match-options','announcer-settings','horns']
 ];
 const notes={'team-builder':['Club studio','Design your team, mascot and home rink'],'pro-hub':['Be a Pro','From the junior showcase to the big leagues'],'practice-hub':['Training centre','Timed drills and shootouts'],'arena-studio':['Arena','Seating, glass, ads and centre ice'],'exchange':['Creator exchange','Import and export a complete club'],'how-to':['Controls','Key bindings, camera and sensitivity'],'horns':['Goal horns','Preview all 32 and set volume'],'all-rosters':['Roster directory','Browse every club and player'],'hockey-school':['Hockey school','Guided challenges and rewards']};
 for(const [i,[label,...ids]] of tabs.entries()){
  const tab=document.createElement('button');tab.textContent=label;nav.append(tab);
  for(const id of ids){
   const el=$(id)||document.createElement('button');el.id=id;el.dataset.tab=i;el.removeAttribute('style');
   if(notes[id])el.innerHTML=notes[id][0]+'<small>'+notes[id][1]+'</small>';
   grid.append(el);
  }
  tab.onclick=()=>{
   for(const x of nav.children)x.setAttribute('aria-pressed',x===tab);
   for(const x of grid.children)x.hidden=+x.dataset.tab!==i;
  };
 }
 nav.firstChild.click();installSharing(api,expansion);
 const foot=document.createElement('div');foot.className='hub-foot';foot.append($('coin-wallet'),$('replay-intro'),$('save-match'));
 zone.append(menu.querySelector('.academy-entry'),foot);
 menu.querySelectorAll('.expansion-menu,.menu-links,.menu-footer').forEach(e=>e.hidden=true);
 menu.querySelector('.match-card').firstElementChild.remove();
 const key=new URLSearchParams(location.search).get('career');
 if(key&&!new URLSearchParams(location.search).has('dynasty')){
  const boot=()=>{if(!$('loading').classList.contains('hidden'))return setTimeout(boot,120);$('skip-intro').click();$('pro-hub').click();};
  setTimeout(boot,180);
 }
}
