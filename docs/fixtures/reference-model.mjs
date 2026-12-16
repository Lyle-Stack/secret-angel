import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
// ---- rules under test -------------------------------------------------
const valid = (s,g)=>{const out=s.notCounted??[];return !out.includes(g.by)&&!out.includes(g.target);};
function steps(s){ // frozen order: [A round by round..., B player by player]
  const out=[]; for(const r of s.rounds) for(const id of s.order.guesses[r.n]) out.push({phase:"A",round:r.n,guess:id});
  for(const p of s.order.truth) out.push({phase:"B",ward:p}); return out; }
function board(s,cursor){
  const row=Object.fromEntries(s.players.map(p=>[p,{id:p,total:0,correct:0,recognised:0,decoy:0,named:0,namers:new Set()}]));
  const done=steps(s).slice(0,cursor); const R=n=>s.rounds.find(r=>r.n===n);
  for(const st of done){
    if(st.phase==="A"){const g=s.guesses.find(g=>g.id===st.guess);const r=R(g.round);row[g.target].total+=r.C;row[g.target].decoy+=r.C;row[g.target].named++;row[g.target].namers.add(g.by);}
    else{const z=s.angelOf[st.ward];for(const g of s.guesses.filter(g=>g.by===st.ward&&valid(s,g)&&g.target===z)){const r=R(g.round);row[g.by].total+=r.A;row[g.by].correct+=r.A;row[z].total+=r.B-r.C;row[z].decoy-=r.C;row[z].recognised+=r.B;}}}
  return row;}
const cmp=(a,b)=>b.total-a.total||b.namers.size-a.namers.size||b.named-a.named;
function rank(rows,left=[],champion){const l=Object.values(rows).filter(r=>!left.includes(r.id)).sort((a,b)=>cmp(a,b)||(a.id<b.id?-1:a.id>b.id?1:0));
  let out=l.map((r,i)=>({...r,rank:i&&cmp(l[i-1],r)===0?null:i+1}));out.forEach((r,i)=>{if(r.rank===null)r.rank=out[i-1].rank;});
  const top=out.filter(r=>r.rank===1);if(champion&&top.length>1&&top.some(t=>t.id===champion)){for(const t of top)t.rank=t.id===champion?1:2;out.sort((a,b)=>a.rank-b.rank);}return out;}
function direct(s){const t=Object.fromEntries(s.players.map(p=>[p,0]));for(const g of s.guesses.filter(g=>valid(s,g))){const r=s.rounds.find(r=>r.n===g.round);if(g.target===s.angelOf[g.by]){t[g.by]+=r.A;t[g.target]+=r.B;}else t[g.target]+=r.C;}return t;}
// ---- pairing ----------------------------------------------------------
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function legal(ids,m){const seen=new Set();for(const a of ids){const w=m[a];if(!w||w===a||m[w]===a||seen.has(w))return false;seen.add(w);}return true;}
function complete(ids,fixed={}){const m={...fixed};const free=shuf(ids.filter(a=>!m[a]));const used=new Set(Object.values(m));let budget=20000;
  const go=(i)=>{if(i===free.length)return true;if(--budget<0)return false;const a=free[i];for(const w of shuf(ids.filter(x=>x!==a&&!used.has(x)&&m[x]!==a))){m[a]=w;used.add(w);if(go(i+1))return true;delete m[a];used.delete(w);}return false;};return go(0)?m:null;}
function cycles(ids,m){const seen=new Set(),out=[];for(const s of ids){if(seen.has(s))continue;const c=[];let x=s;while(!seen.has(x)){seen.add(x);c.push(x);x=m[x];}out.push(c);}return out;}
let fails=0,maxMs=0;for(let n=3;n<=30;n++)for(let k=0;k<300;k++){const ids=Array.from({length:n},(_,i)=>"p"+i);const t=performance.now();const m=complete(ids);maxMs=Math.max(maxMs,performance.now()-t);if(!m||!legal(ids,m)){fails++;continue;}assert(cycles(ids,m).every(c=>c.length>=3));}
console.log("random pairing 3..30:",28*300,"runs, failures",fails,"slowest ms",maxMs.toFixed(2));
console.log("dead end n=5 A>B>C>A + D,E:",complete(["A","B","C","D","E"],{A:"B",B:"C",C:"A"}));
let partial=0,partialFail=0;for(let k=0;k<3000;k++){const n=6+Math.floor(Math.random()*25);const ids=Array.from({length:n},(_,i)=>"p"+i);const full=complete(ids);const keep={};for(const a of ids)if(Math.random()<.5)keep[a]=full[a];partial++;const m=complete(ids,keep);if(!m||!legal(ids,m))partialFail++;}
console.log("complete a half-built pairing:",partial,"runs, failures",partialFail);
// removing a player from a running game: join the gap; if that makes a mutual pair, splice into another pair
function removeAndJoin(ids,m,gone){const rest=ids.filter(x=>x!==gone),n={...m};const w=n[gone],a=ids.find(x=>m[x]===gone);delete n[gone];
  if(n[w]!==a){n[a]=w;return{rest,n,changed:[a]};}
  const x=shuf(rest.filter(y=>y!==a&&y!==w))[0];if(!x)return null;const y=n[x];n[x]=w;n[a]=y;return{rest,n,changed:[a,x]};}
let joins=0,splices=0;for(let k=0;k<20000;k++){const n=4+Math.floor(Math.random()*27);const ids=Array.from({length:n},(_,i)=>"p"+i);const o=removeAndJoin(ids,complete(ids),ids[Math.floor(Math.random()*n)]);assert(o&&legal(o.rest,o.n));joins++;if(o.changed.length===2)splices++;}
console.log("remove a player and join the gap:",joins,"runs, all legal, of which spliced",splices);
// ---- scoring properties ------------------------------------------------
const pick=a=>a[Math.floor(Math.random()*a.length)];
function rnd(){const n=3+Math.floor(Math.random()*28),R=1+Math.floor(Math.random()*4);const players=Array.from({length:n},(_,i)=>"p"+i);const m=complete(players);const angelOf={};for(const a of players)angelOf[m[a]]=a;
  const rounds=Array.from({length:R},(_,i)=>{const C=1+Math.floor(Math.random()*4);return{n:i+1,A:1+Math.floor(Math.random()*5),C,B:C+Math.floor(Math.random()*4)};});
  let id=0;const guesses=[];for(const r of rounds)for(const by of players)if(Math.random()<.85)guesses.push({id:"g"+id++,round:r.n,by,target:pick(players.filter(p=>p!==by))});
  const s={players,rounds,guesses,angelOf,notCounted:players.filter(()=>Math.random()<.05)};s.order={guesses:Object.fromEntries(rounds.map(r=>[r.n,shuf(guesses.filter(g=>g.round===r.n&&valid(s,g)).map(g=>g.id))])),truth:shuf(players)};return s;}
for(let k=0;k<3000;k++){const s=rnd();const all=steps(s);const end=board(s,all.length);const d=direct(s);for(const p of s.players){assert.equal(end[p].total,d[p]);assert.equal(end[p].total,end[p].correct+end[p].recognised+end[p].decoy);}
  const aEnd=all.filter(x=>x.phase==="A").length;const m2=complete(s.players);const o={...s,angelOf:Object.fromEntries(s.players.map(a=>[m2[a],a]))};const c=Math.floor(Math.random()*(aEnd+1));
  assert.deepEqual(board(s,c),board(o,c)); // phase A independent of the truth
  for(const q of Object.values(board(s,Math.floor(Math.random()*(all.length+1)))))assert.equal(q.total,q.correct+q.recognised+q.decoy);
  { // not counting someone = removing every guess by or about them
    const q=pick(s.players);const reorder=x=>({...x,order:{...x.order,guesses:Object.fromEntries(x.rounds.map(r=>[r.n,x.guesses.filter(g=>g.round===r.n&&valid(x,g)).map(g=>g.id)]))}});
    const a=reorder({...s,notCounted:[...s.notCounted,q]}),b=reorder({...s,guesses:s.guesses.filter(g=>g.by!==q&&g.target!==q)});
    const ba=board(a,steps(a).length);assert.deepEqual(ba,board(b,steps(b).length));assert.equal(ba[q].total,0);assert(Object.values(ba).every(x=>!x.namers.has(q)));}
  const s2={...s,order:{guesses:s.order.guesses,truth:shuf(s.order.truth)}};assert.deepEqual(direct(s2),Object.fromEntries(s.players.map(p=>[p,board(s2,all.length)[p].total])));}
console.log("scoring: 3000 random events, final = direct formula, phase A independent of pairing: ok");
// ---- worked example -----------------------------------------------------
const P=["小明","小美","阿宏","佳佳","大衛","小雨"];const link={小明:"小美",小美:"阿宏",阿宏:"小明",佳佳:"大衛",大衛:"小雨",小雨:"佳佳"};assert(legal(P,link));
const angelOf=Object.fromEntries(Object.entries(link).map(([a,w])=>[w,a]));
const G=(round,arr)=>arr.map(([by,target],i)=>({id:`r${round}-${i+1}`,round,by,target}));
const checkGuesses=s=>{const k=s.guesses.map(g=>g.round+"|"+g.by);assert.equal(new Set(k).size,k.length,"one guess per round per person");for(const g of s.guesses)assert.notEqual(g.by,g.target);return s;};
const R1=[["小明","阿宏"],["小美","佳佳"],["阿宏","佳佳"],["佳佳","小雨"],["大衛","阿宏"],["小雨","小明"]];
const R2=[["小明","阿宏"],["小美","小明"],["阿宏","佳佳"],["佳佳","小明"],["大衛","佳佳"],["小雨","大衛"]];
const R2left=[["小明","阿宏"],["小美","小明"],["阿宏","佳佳"],["佳佳","小明"],["小雨","小美"]]; // 大衛 has left: cannot guess or be newly chosen
const RULES=n=>Array.from({length:n},(_,i)=>({n:i+1,A:2,B:3,C:2}));
const mk=({r2=R2,notCounted=[]}={})=>{const s={players:P,angelOf,link,notCounted,rounds:RULES(2),guesses:[...G(1,R1),...G(2,r2)]};
  s.order={guesses:Object.fromEntries(s.rounds.map(r=>[r.n,s.guesses.filter(g=>g.round===r.n&&valid(s,g)).map(g=>g.id)])),truth:P};return checkGuesses(s);};
const show=(rs)=>rs.map(r=>({rank:r.rank,name:r.id,total:r.total,correct:r.correct,recognised:r.recognised,decoy:r.decoy,namedCount:r.named,namedPeople:r.namers.size}));
const V=[];for(const [title,opt,left] of [
  ["基本：2 輪、配分 2/3/2",{},[]],
  ["大衛投完兩輪後離開，納入計分",{},["大衛"]],
  ["大衛投完兩輪後離開，不納入計分",{notCounted:["大衛"]},["大衛"]],
  ["大衛第 2 輪前離開，納入計分",{r2:R2left},["大衛"]],
  ["大衛第 2 輪前離開，不納入計分",{r2:R2left,notCounted:["大衛"]},["大衛"]]]){
  const s=mk(opt);const n=steps(s);const a1=n.filter(x=>x.round===1).length,a=n.filter(x=>x.phase==="A").length;
  V.push({title,left,notCounted:s.notCounted,pairing:link,rounds:s.rounds,guesses:s.guesses,voided:s.guesses.filter(g=>!valid(s,g)).map(g=>g.id),truthOrder:P,checkpoints:[["第 1 輪揭曉完",a1],["第 2 輪揭曉完",a],["真相揭曉 3 位後",a+3],["全部揭曉",n.length]].map(([at,c])=>({at,cursor:c,board:show(rank(board(s,c),left))}))});}
// tie for first
{const s={players:P,angelOf,link,rounds:RULES(1),guesses:G(1,[["小美","佳佳"],["阿宏","佳佳"],["小明","大衛"],["佳佳","大衛"]])};s.order={guesses:{1:s.guesses.map(g=>g.id)},truth:P};checkGuesses(s);const e=board(s,steps(s).length);
V.push({title:"並列第一與指定冠軍",pairing:link,rounds:s.rounds,guesses:s.guesses,final:show(rank(e)),champion:show(rank(e,[],"大衛")).slice(0,3),championLeft:show(rank(e,["大衛"],"大衛")).slice(0,2)});}
for(const v of V){console.log("\n##",v.title,v.voided??"");for(const c of v.checkpoints??[{at:"final",cursor:"",board:v.final}]){console.log(c.at,c.cursor);console.table(c.board);}if(v.champion)console.table(v.champion);}
writeFileSync(new URL("./scoring-vectors.json",import.meta.url),JSON.stringify(V,null,2)+"\n");
