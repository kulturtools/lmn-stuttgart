(()=>{'use strict';
const root=document.querySelector('.lmn-archive');if(!root)return;
// Full-width grid item, preserving the original Gutenberg order.
const contentGrid=root.closest('.wp-block-post-content');
if(contentGrid){let gridItem=root;while(gridItem.parentElement&&gridItem.parentElement!==contentGrid)gridItem=gridItem.parentElement;if(gridItem.parentElement===contentGrid)gridItem.classList.add('lmn-archive-grid-fullwidth');}

// Keep the archive block at its Gutenberg position. Moving it to the end
// of <main> made frontend order differ from the editor.

const all=window.LMN_ARCHIVE_DATA||[],out=root.querySelector('.lmn-archive-output'),inp=root.querySelector('input'),prev=root.querySelector('.lmn-archive-prev'),next=root.querySelector('.lmn-archive-next');
const years=[...new Set(all.map(x=>x.date.slice(-4)))].sort((a,b)=>Number(b)-Number(a));let idx=0;const shown={};const INITIAL=3;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('de').replace(/ß/g,'ss');
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const searchFor=t=>{inp.value=t;render();inp.focus({preventScroll:true});};
const clickable=t=>{const b=el('button','lmn-archive-link',t);b.type='button';b.addEventListener('click',()=>searchFor(t));return b;};
function people(container,lines,isMusician=false){let first=true;for(const line of lines||[]){const chunks=String(line).replace(/\s*\((?:Musiker|Musikerin|Musikerinnen)\)\s*$/i,'').split(/\s*[|;]\s*/).map(x=>x.trim()).filter(Boolean);for(const chunk of chunks){let name=chunk,detail='';if(isMusician){const paren=chunk.match(/^(.+?)\s*\(([^()]*)\)$/);if(paren&&!paren[1].includes(',')){name=paren[1].trim();detail=paren[2].trim();}else{const comma=chunk.indexOf(',');if(comma>=0){name=chunk.slice(0,comma).trim();detail=chunk.slice(comma+1).trim();}}}if(!name)continue;if(!first)container.append(' · ');first=false;container.append(clickable(name));if(detail)container.append(' ('+detail+')');}}}
function makeConcert(r){const c=el('article','lmn-archive-concert');c.append(el('time','lmn-archive-date',r.date));const h=el('h3','lmn-archive-place');const venue=/^(.+?)\s+(\[[^\]]+\])$/u.exec(r.venue);h.append(clickable(venue?venue[1]:r.venue));if(venue)h.append(' ',el('span','lmn-archive-venue-note',venue[2]));c.append(h);if(r.carers?.length){const row=el('div','lmn-archive-people');row.append(el('strong','', 'Betreuung: '));people(row,r.carers);c.append(row);}if(r.musicians?.length){const row=el('div','lmn-archive-people');row.append(el('strong','','Musik: '));people(row,r.musicians,true);c.append(row);}return c;}
function makeCard(year,records,key){const card=el('section','lmn-archive-year-card');card.append(el('h2','lmn-archive-year',year));let count=shown[key]||INITIAL;for(const r of records.slice(0,count))card.append(makeConcert(r));if(count<records.length){const b=el('button','lmn-archive-more','Mehr anzeigen');b.type='button';b.addEventListener('click',()=>{
  // Expand this card in place. Rebuilding the scroll track used to trigger
  // the carousel's navigation-alignment listener and jump to the arrows.
  const nextCount=Math.min(records.length,count*2);
  for(const record of records.slice(count,nextCount))card.insertBefore(makeConcert(record),b);
  count=nextCount;
  shown[key]=count;
  if(count>=records.length)b.remove();
});card.append(b);}return card;}
function columns(){return window.matchMedia('(min-width:1450px)').matches?3:window.matchMedia('(min-width:780px)').matches?2:1;}
// Like LMN-Karussell: native horizontal scroll-snap, not opacity fades.
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let track=null;
let settleTimer=0,pendingAlignment=false,scrollFrame=0,lastCardIndex=0;
const isTouch=()=>window.matchMedia('(hover: none), (pointer: coarse)').matches;
function activeCardIndex(){
 if(!track)return 0;
 const card=track.querySelector('.lmn-archive-year-card');
 if(!card)return 0;
 const gap=parseFloat(getComputedStyle(track).columnGap)||18;
 return Math.max(0,Math.round(track.scrollLeft/(card.getBoundingClientRect().width+gap)));
}
function alignCurrentCard(){
 if(!pendingAlignment)return;
 pendingAlignment=false;
 pinNav();
}
function scheduleAlignment(){
 clearTimeout(settleTimer);
 settleTimer=setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(alignCurrentCard)),160);
}
function handleTrackScroll(){
 updateNav();
 if(scrollFrame)cancelAnimationFrame(scrollFrame);
 scrollFrame=requestAnimationFrame(()=>{
  scrollFrame=0;
  const index=activeCardIndex();
  if(index!==lastCardIndex){
   lastCardIndex=index;
   pinNav();
   pinNav();
   if(isTouch())pendingAlignment=true;
  }
  if(pendingAlignment)scheduleAlignment();
 });
}

function updateNav(){
 if(inp.value.trim()){prev.disabled=true;next.disabled=true;return;}
 if(!track)return;
 prev.disabled=track.scrollLeft<=4;
 next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-4;
}
function render(){
 const q=norm(inp.value.trim()),searched=!!q;
 const previousScroll=track&&!searched?track.scrollLeft:0;
 out.replaceChildren();
 const matches=searched?all.filter(r=>norm([r.date,r.venue,...(r.carers||[]),...(r.musicians||[])].join(' ')).includes(q)):[];
 const heading=el('div','lmn-archive-results');
 if(searched)heading.append(el('h2','',`Konzerte (${matches.length})`));
 out.append(heading);
 if(searched&&!matches.length){track=null;out.append(el('p','lmn-archive-empty','Keine passenden Konzerte gefunden.'));updateNav();return;}
 const wrap=el('div',searched?'lmn-archive-grid lmn-archive-search-grid':'lmn-archive-grid lmn-archive-scroll-track');
 if(searched){
   const grouped=new Map();
   for(const r of matches){const y=r.date.slice(-4);if(!grouped.has(y))grouped.set(y,[]);grouped.get(y).push(r);}
   for(const [y,rows] of [...grouped].sort((a,b)=>Number(b[0])-Number(a[0])))wrap.append(makeCard(`${y} (${rows.length})`,rows,'search-'+q+'-'+y));
   track=null;
 }else{
   for(const y of years)wrap.append(makeCard(y,all.filter(r=>r.date.endsWith(y)),'year-'+y));
   track=wrap;
   lastCardIndex=activeCardIndex();
   track.addEventListener('scroll',handleTrackScroll,{passive:true});
   if('onscrollend' in track)track.addEventListener('scrollend',()=>{clearTimeout(settleTimer);requestAnimationFrame(()=>requestAnimationFrame(alignCurrentCard));});
 }
 out.append(wrap);
 if(track)track.scrollLeft=previousScroll;
 updateNav();
}
function pinNav(){
 if(!isTouch())return;
 const nav=root.querySelector('.lmn-archive-nav')||inp.closest('.lmn-archive-toolbar')||inp.closest('.lmn-archive-controls')||inp;
 const header=document.querySelector('.wp-site-blocks > header.wp-block-template-part')||document.querySelector('.lmn-topbar');
 const headerBottom=header?Math.max(0,header.getBoundingClientRect().bottom):0;
 const y=Math.max(0,Math.round(nav.getBoundingClientRect().top+window.scrollY-headerBottom-12));
 if(Math.abs(window.scrollY-y)>1)window.scrollTo(0,y);
}
function move(dir){
 if(!track||inp.value.trim())return;
 pinNav();
 if(isTouch())pendingAlignment=true;
 const card=track.querySelector('.lmn-archive-year-card');
 if(!card)return;
 const gap=parseFloat(getComputedStyle(track).columnGap)||18;
 track.scrollBy({left:dir*(card.getBoundingClientRect().width+gap),behavior:reduceMotion()?'auto':'smooth'});
}
prev.addEventListener('click',()=>move(-1));
next.addEventListener('click',()=>move(1));
inp.addEventListener('input',()=>{for(const k of Object.keys(shown))if(k.startsWith('search-'))delete shown[k];render();});
window.addEventListener('resize',updateNav);
render();
})();
