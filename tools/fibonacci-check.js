// No dependencies. Run against the same compass kernel and exporter as the app.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const part = (start, end) => {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  assert(a >= 0 && b > a, 'Missing source section ' + start);
  return html.slice(a, b);
};
const { buildFibonacci, fibTemplate, fibCoords } = vm.runInNewContext(
  part('  const SQ3=', '  /* ---------- Sri Yantra:') +
  part('  const fibDefaults=', '  const state={app:') +
  '({ buildFibonacci, fibTemplate, fibCoords })'
);
const close = (x, y, tol = 1e-8) => assert(Math.abs(x - y) <= tol, x + ' != ' + y);
const phi = (1 + Math.sqrt(5)) / 2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const joins = [[8,5], [3,0], [0,3], [2,5], [3,4], [2,3]];
const pivots = [[3,5], [3,3], [2,3], [2,4], [2,4]];
const sizes = [[8,5], [5,8], [16,10], [30,40], [36,48], [12,12], [8.5,11], [8.25,5.5], [480,300], [.4,.25], [480,.25], [.25,480]];
let cases = 0;
for (const [w,h] of sizes) for (const yFlip of [false,true]) for (const mirror of [false,true]) for (const rings of [0,1,2]) {
  const K = buildFibonacci({fibW:w, fibH:h, fibY:yFlip, fibRings:rings}), f = K.fib;
  assert.equal(K.steps.length, 6);
  assert.equal(K.pts.filter(p=>p.op==='given').length, 2);
  assert(K.pts.every(p=>p.op==='given'||(p.op==='meet' && p.parents.length===2)));
  const u = Math.min(Math.max(w,h)/8, Math.min(w,h)/5);
  const position = (p,[x,y]) => {
    const [a,b] = fibCoords(f,p,mirror);
    const dx = h>w ? 2.5-y : x-4, dy = h>w ? x-4 : y-2.5;
    close(a,w/2+(mirror?-1:1)*u*dx);
    close(b,h/2+(yFlip?-1:1)*u*dy);
  };
  close(f.u,u);
  assert.equal(f.centres.length, [0,7,19][rings]);
  if (rings) {
    assert.equal(f.centres[0], f.arcs[2].c);
    assert.equal(f.centres[1], f.arcs[3].c);
    assert.equal(f.centres[1], f.arcs[4].c);
    for (const p of f.centres) {
      close(Math.min(...f.centres.filter(q=>q!==p).map(q=>dist(p,q)))/f.d,1);
    }
    for (const q of K.curves.filter(q=>q.kind==='fib-ring')) close(q.r/f.d,1);
    if (rings===1) assert(!f.overhang);
  }
  close(dist(f.golden(0),f.joins[0]),0);
  close(dist(f.golden(1),f.joins[1]),0);
  close(dist(f.golden(5),f.joins[5])/f.d,.2851423987376017);
  for (let i=0; i<5; i++) {
    const {a,b,c,radius:r} = f.arcs[i];
    position(a,joins[i]); position(b,joins[i+1]); position(c,pivots[i]);
    close(r/f.d,[5,3,2,1,1][i]);
    close(dist(b,c),r);
    close(((a.x-c.x)*(b.x-c.x)+(a.y-c.y)*(b.y-c.y))/(r*r),0);
    if(i) {
      const prev=f.arcs[i-1];
      assert.equal(prev.b,a);
      close((a.x-prev.c.x)/prev.radius,(a.x-c.x)/r);
      close((a.y-prev.c.y)/prev.radius,(a.y-c.y)/r);
    }
    close(dist(f.pole,f.golden(i))/dist(f.pole,f.golden(i+1)),phi);
  }
  for(let step=1;step<=6;step++){
    const svg=fibTemplate(f,step,mirror,step===6,true);
    assert(!/NaN|Infinity|undefined/.test(svg));
    const dims=svg.match(/width="([\d.]+)mm" height="([\d.]+)mm"/);
    close(+dims[1],w*25.4); close(+dims[2],h*25.4);
    const commands=[...svg.matchAll(/ A([\d.]+) ([\d.]+) 0 0 ([01]) /g)];
    assert.equal(commands.length,step-1);
    commands.forEach((cmd,i)=>{
      close(+cmd[1],u*25.4*[5,3,2,1,1][i]);
      assert.equal(cmd[1],cmd[2]);
      assert.equal(+cmd[3],Number(yFlip!==mirror));
    });
    assert.equal((svg.match(/<circle /g)||[]).length,f.centres.length);
    assert.equal(svg.includes('id="Golden"'),step===6);
  }
  cases++;
}
console.log(cases+' configurations and '+cases*6+' SVG steps passed');
