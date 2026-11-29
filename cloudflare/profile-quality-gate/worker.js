/**
 * GARHY TECH Profile Quality Gate — Cloudflare Workers
 * Scheduled, read-only quality checks against the public repository.
 */
const REPO = "gar7y-tech/gar7y-tech";
const REQUIRED = [
  "README.md",
  "assets/command-center.svg",
  "docs/ahmed-elgarhy.html",
  "docs/profile-terminal.js",
  "docs/profile-terminal.css",
  "scripts/validate-profile.mjs",
  "scripts/security/founder_phone_gate.py",
  "docs/data/registry.json",
  "docs/data/topology.json"
];
async function check() {
  const started = new Date().toISOString();
  const headers = { "Accept": "application/vnd.github+json", "User-Agent": "GARHY-Cloudflare-Quality-Gate" };
  const response = await fetch("https://api.github.com/repos/"+REPO+"/contents?ref=main", {headers});
  if (!response.ok) throw new Error("GitHub contents API: "+response.status);
  const root = await response.json();
  const names = new Set(root.map(x=>x.name));
  const files = [];
  for (const path of REQUIRED) {
    const r = await fetch("https://api.github.com/repos/"+REPO+"/contents/"+path+"?ref=main",{headers});
    if (!r.ok) { files.push({path,ok:false,status:r.status}); continue; }
    const d = await r.json();
    files.push({path,ok:true,size:d.size});
  }
  const readme=await fetch("https://raw.githubusercontent.com/"+REPO+"/main/README.md");
  const text=await readme.text();
  const repoPublic= response.ok;
  const checks=[
    {name:"repository contents reachable",ok:repoPublic},
    {name:"required files present",ok:files.every(x=>x.ok)},
    {name:"README contains profile banner",ok:text.includes("command-center.svg")},
    {name:"README links Engineering OS",ok:text.includes("gar7y-tech.github.io/gar7y-tech")},
    {name:"metrics workflow retired",ok:!names.has("profile-metrics.yml")}
  ];
  return {service:"GARHY Profile Quality Gate",repository:REPO,branch:"main",started,checks,files,score:Math.round(checks.filter(x=>x.ok).length/checks.length*100),ok:checks.every(x=>x.ok)};
}
export default {
 async fetch(request,env) {
   const url=new URL(request.url);
   if(url.pathname==="/") return new Response(JSON.stringify({service:"GARHY Profile Quality Gate",status:"online",platform:"Cloudflare Workers",schedule:"hourly",endpoint:"/health"},null,2),{headers:{"content-type":"application/json","cache-control":"no-store"}});
   if(url.pathname==="/health") return new Response(JSON.stringify({status:"healthy",platform:"Cloudflare Workers"},null,2),{headers:{"content-type":"application/json","cache-control":"no-store"}});
   if(url.pathname==="/report") {
     const result=await check();
     return new Response(JSON.stringify(result,null,2),{status:result.ok?200:503,headers:{"content-type":"application/json","cache-control":"no-store"}});
   }
   return new Response("Not found",{status:404});
 },
 async scheduled(event,env,ctx){ctx.waitUntil(check().then(r=>console.log(JSON.stringify(r))).catch(e=>console.error("Quality gate failed",e.message)))}
};