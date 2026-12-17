// Run the production geometry, photo detection and study validation with Node alone.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function part(a,b) {
  const from = html.indexOf(a), end = html.indexOf(b,from);
  assert(from >= 0 && end > from, a);
  return html.slice(from,end);
}
const ids = [...part('  const REGISTRY=[','  const FIG=').matchAll(/id:'(\w+)',title:/g)].map(m=>m[1]);
const FIG = Object.fromEntries(ids.map(id=>[id,true]));
const app = vm.runInNewContext(
  part('  const SQ3=', '  /* ---------- Sri Yantra:') +
  part('  const fibDefaults=', '  const state={app:') +
  part('    const pi=Math.PI, rad=pi/180','    // End of the pure compass') +
  part('    function validStudy(raw)','    const packageStudy=') +
  part('    const sources={','    let codex=') +
  '({intersections,nearest,point,line,circle,arc,dist,inspect,snapNodes,edgeRuns,guides,fresh,validStudy,inks,book,chapters,sources,originOf,PHI})',
  {FIG,URL}
);
const {intersections:meet,nearest,point,line,circle,arc,dist,inspect,snapNodes,edgeRuns,guides,fresh,validStudy,inks,book,chapters,sources,originOf,PHI}=app;
function near(a,b) {assert(Math.abs(a-b)<1e-7,a+' vs '+b)}
function same(a,b) {near(dist(a,b),0)}
const a=line([0,2],[6,2]), b=line([2,0],[2,5]), c=circle([2,2],1);
same(meet(a,b)[0],[2,2]);
same(nearest(a,[8,3]),[6,2]);
assert.equal(meet(a,line([7,1],[7,4])).length,0);
assert.equal(meet(a,line([0,2],[1,2])).length,0);
assert.equal(meet(c,a).length,2);
assert.equal(meet(c,line([0,1],[6,1])).length,1);
assert.equal(meet(c,c).length,0);
assert.equal(meet(c,circle([2,2],.5)).length,0);
assert.equal(meet(c,circle([4,2],1)).length,1);
const vesica=meet(c,circle([3,2],1));
near(dist(...vesica),Math.sqrt(3));
const q=arc([2,2],1,[3,2],[2,3],1);
assert.equal(meet(a,q).length,1);
same(meet(q,a)[0],[3,2]);
assert.equal(meet(q,line([0,1.5],[4,1.5])).length,0);
assert.equal(snapNodes([a,b,c],6,5).points.filter(x=>x.kind==='Crossing').length,5);
const rows=inspect([a,b,c,line([1,1],[6,1]),circle([4,2],1),circle([2,2],PHI),
  line([0,0],[0,8]),point([1,1]),point([1,2])]);
for(const k of ['Lengths · 8 : 5','Parallel','Perpendicular','Radii · φ','Tangent circles','Concentric circles','Vertical alignment'])assert(rows.has(k),k);
for(const [name,count] of Object.entries({seed:7,flower:19,metatron:78,vesica:2})){
  const d=fresh(name);d.guide.levels=6;d.guide.twist=23;
  const v=guides(d);assert.equal(v.length,6*count);
  if(name!=='metatron'){
    near(v[0].r/v[count].r,PHI);
    d.guide.grow=true;
    const expanded=guides(d);near(expanded[0].r,v.at(-1).r);
  }
}
let cases=0;
for(const [w,h] of [[8,5],[5,8],[10,10],[30,40]]) for(const up of [true,false])
  for(const flip of [true,false]) for(const rings of [0,1,2]){
    const d=fresh('fibonacci',w,h);
    Object.assign(d.guide,{up,flip,rings});
    const g=guides(d), arcs=g.filter(x=>x.k==='a');
    assert.equal(arcs.length,5);
    assert.equal(g.filter(x=>x.k==='c').length,[0,7,19][rings]);
    for(const [i,o] of arcs.entries()){
      const u=Math.min(Math.max(w,h)/8,Math.min(w,h)/5);
      near(o.r,u*[5,3,2,1,1][i]);
      assert.equal(o.s,Number(up!==flip));
      if(i)same(arcs[i-1].q,o.p);
      near(dist(o.a,o.p),o.r);near(dist(o.a,o.q),o.r);
    }
    cases++;
  }
const img=new Uint8ClampedArray(160*120*4).fill(255);
assert.equal(edgeRuns(img,160,120).length,0);
for(let y=24;y<96;y++) for(let x=22;x<135;x++)img.fill(0,(y*160+x)*4,(y*160+x)*4+3);
const found=edgeRuns(img,160,120);
assert(found.some(o=>Math.abs(o.b[1]-o.a[1])<3&&dist(o.a,o.b)>95));
assert(found.some(o=>Math.abs(o.b[0]-o.a[0])<3&&dist(o.a,o.b)>55));
const sample={format:'locus-draw',version:1,study:fresh('fibonacci')};
sample.study.items=[{...c,ink:inks[0]}];
sample.study.notes.seed='A study';
assert.equal(validStudy(sample).notes.seed,'A study');
for(const edit of [
  v=>v.version=2,v=>v.study.h=0,v=>v.study.guide.levels=7,v=>v.study.unit='constructor',
  v=>v.study.items[0].r=NaN,v=>v.study.items[0].ink='url(invalid)',
  v=>v.study.art={src:'https://example.org/img.jpg'},v=>v.study.items=Array(301).fill(v.study.items[0])
]){
  const copy=JSON.parse(JSON.stringify(sample));edit(copy);
  assert.throws(()=>validStudy(copy));
}
assert.equal(ids.length,13);
assert.deepEqual(Object.keys(book).sort(),ids.sort());
for(const id of ids) {
  const [math,text,source,lens,prompt]=book[id];
  assert(math&&text&&sources[source]&&chapters[lens]&&prompt,id);
}
assert.equal(originOf('https://example.account.chatgpt.site/#codex/fluxus'),'https://example.account.chatgpt.site');
for(const url of ['http://example.account.chatgpt.site','https://example.account.chatgpt.site.invalid','javascript:void(0)','https://test@example.account.chatgpt.site'])assert.equal(originOf(url),'');
console.log('Compass, inspection, nested guides, '+cases+' Fibonacci overlays, image edges, study validation and all '+ids.length+' readings passed');
