const { chromium } = require(process.env.PLAYWRIGHT||'playwright');const path=require('path');
const __editFace = () => { try { if (!localStorage.getItem('locus-face')) localStorage.setItem('locus-face', 'edit'); } catch { } };
{ const __c = chromium, __l = __c.launch.bind(__c); __c.launch = async (...a) => { const b = await __l(...a), nc = b.newContext.bind(b), np = b.newPage.bind(b); b.newContext = async (...o) => { const c = await nc(...o); if (!(o[0] && (o[0].hasTouch || o[0].isMobile))) return c; const ai = c.addInitScript.bind(c); await ai(__editFace); c.addInitScript = async (...x) => { const r = await ai(...x); await ai(__editFace); return r; }; return c; }; b.newPage = async (...o) => { const pg = await np(...o); if (o[0] && (o[0].hasTouch || o[0].isMobile)) await pg.context().addInitScript(__editFace); return pg; }; return b; }; }   // every check opens the editor face, as before; Stage has its own checks
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts/,r=>r.abort());
await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.click('#studioBtn');
const r=await p.evaluate(()=>{const S=window.__studio,res=[];const pats=[...document.querySelectorAll('#pattern option')].map(o=>o.value);
 for(const pat of pats)for(const m of ['plan','axon','perspective'])for(const prim of ['flat','solid']){const sel=document.querySelector('#pattern');sel.value=pat;sel.dispatchEvent(new Event('change'));document.querySelector(`#viewMode [data-mode="${m}"]`).click();document.querySelector(`#primitiveMode [data-primitive="${prim}"]`).click();
  const st=document.querySelector('#step');st.value=st.max;st.dispatchEvent(new Event('input'));Object.keys(S.ST.layers).forEach(k=>S.ST.layers[k].on=true);
  const t0=performance.now();const g=S.geometry(0.1),pl=S.plotterPlan(g),sh=S.stencilSheets(S.geometry(0.35));const ms=performance.now()-t0;
  const bad=g.strokes.some(s=>s.pts.some(q=>q.some(v=>!isFinite(v))))||sh.some(s=>s.slots.some(poly=>poly.some(q=>q.some(v=>!isFinite(v)))));
  res.push({k:pat+'/'+m+'/'+prim,ms:Math.round(ms),bad})}
 return {n:res.length,worst:res.sort((a,b)=>b.ms-a.ms).slice(0,3),bad:res.filter(x=>x.bad).map(x=>x.k)}});
console.log(JSON.stringify({...r,errs}));await b.close();
// a sweep that finds something fails
if(errs.length||r.bad.length||!r.n){console.error(`FAIL  ${errs.length} script error(s), ${r.bad.length} output(s) with a number that is not finite, ${r.n} outputs`);process.exit(1)}})();
