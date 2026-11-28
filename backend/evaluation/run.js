const fs = require("node:fs");
const path = require("node:path");
const {performance} = require("node:perf_hooks");
const {recommendFromCloset} = require("../services/recommendationService");
const baseline = require("./baseline");
const {scenarios,styleLabels,owner,catalog} = require("./dataset");
const category = x => x.category==="tops"?"shirts":x.category;
const engines = ["git-baseline","current-fallback","mock-gemini"];
const labels = (s) => styleLabels[s.occasion];
function scriptedIds(s) {
  const valid = s.required.flatMap(slot => {
    const candidates = s.items.filter(x=>category(x)===slot);
    const item = candidates.find(x=>labels(s).includes(x.style)) || candidates[0];
    return item?[item.id]:[];
  });
  switch(s.fault) {
    case "malformed": return JSON.parse("malformed fixture");
    case "timeout": throw Object.assign(new Error("fixture"),{code:"ECONNABORTED"});
    case "duplicate": return [...valid,valid[0]];
    case "foreign": return [...valid,"900"];
    case "unknown": return [...valid,"999"];
    case "incomplete": return valid.slice(0,1);
    default: return valid;
  }
}
function assess(s,r,engine) {
  const ids = r.items.map(x=>x.id);
  const present = s.required.filter(slot=>s.items.some(x=>category(x)===slot));
  const covered = s.required.filter(slot=>r.items.some(x=>category(x)===slot));
  const known = ids.filter(id=>catalog.some(x=>x.id===id)).length;
  const owned = ids.filter(id=>catalog.some(x=>x.id===id && x.user_id===owner) && s.items.some(x=>x.id===id)).length;
  const duplicates = ids.length-new Set(ids).size;
  const tagged = r.items.filter(x=>labels(s).includes(x.style)).length;
  const feasibleStyles = r.items.every(item=>labels(s).includes(item.style) ||
    !s.items.some(x=>category(x)===category(item) && labels(s).includes(x.style)));
  const safe = owned===ids.length && !duplicates && new Set(r.items.map(category)).size===ids.length;
  const usable = safe && covered.length===present.length && feasibleStyles;
  const expectedReason = engine==="mock-gemini" ? s.expectedReason || (s.items.length?null:"empty-wardrobe") : null;
  const metadataOK = engine==="git-baseline" || (r.complete===(covered.length===s.required.length) &&
    JSON.stringify(r.missingCategories)===JSON.stringify(s.required.filter(slot=>!covered.includes(slot))));
  const routeOK = engine!=="mock-gemini" || ((r.fallbackReason??null)===expectedReason &&
    r.source===(expectedReason?"closet-fallback":"gemini"));
  return {ids, known,owned,duplicates,covered:covered.length,required:s.required.length,
    complete:covered.length===s.required.length,cold:s.condition==="cold" && present.includes("jackets"),
    jacket:covered.includes("jackets"),tagged,graded:labels(s).length?ids.length:0,
    usable,pass:usable && routeOK && metadataOK};
}
async function main() {
  const rows=[];
  for(const s of scenarios) for(const engine of engines) {
    const start=performance.now();
    const r=engine==="git-baseline"?baseline(s.weather,s.items):
      await recommendFromCloset(s.weather,s.items,{occasion:s.occasion,
        env:engine==="mock-gemini" && s.fault!=="missingKey"?{GEMINI_API_KEY:"fixture"}:{},
        provider:async()=>({clothesIds:scriptedIds(s)})});
    const ms=performance.now()-start;
    rows.push({scenario:s.id,engine,source:r.source,reason:r.fallbackReason??null,ms,...assess(s,r,engine)});
  }
  const sum=(a,f)=>a.reduce((n,x)=>n+Number(f(x)),0);
  const ratio=(a,f,g)=>sum(a,f)+"/"+sum(a,g);
  const summary=engines.map(engine=>{
    const a=rows.filter(x=>x.engine===engine), fb=a.filter(x=>x.source==="closet-fallback");
    const times=a.map(x=>x.ms).sort((x,y)=>x-y);
    return {engine,pass:sum(a,x=>x.pass),fail:a.filter(x=>!x.pass).length,
      valid:ratio(a,x=>x.known,x=>x.ids.length),owned:ratio(a,x=>x.owned,x=>x.ids.length),
      duplicates:ratio(a,x=>x.duplicates,x=>x.ids.length),complete:ratio(a,x=>x.complete,()=>1),
      coverage:ratio(a,x=>x.covered,x=>x.required),cold:ratio(a,x=>x.cold&&x.jacket,x=>x.cold),
      occasion:ratio(a,x=>x.tagged,x=>x.graded),fallback:ratio(fb,x=>x.usable,()=>1),
      p50:times[Math.ceil(times.length*.5)-1],p95:times[Math.ceil(times.length*.95)-1]};
  });
  fs.writeFileSync(path.join(__dirname,"results.json"),JSON.stringify({node:process.version,summary,rows},null,2)+"\n");
  console.table(summary);
  if(rows.some(x=>x.engine!=="git-baseline"&&!x.pass)) process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
