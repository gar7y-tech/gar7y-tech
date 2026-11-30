const REPO="gar7y-tech/gar7y-tech";
const REQUIRED=["README.md","assets/command-center.svg","docs/ahmed-elgarhy.html","docs/profile-terminal.js","docs/profile-terminal.css","scripts/validate-profile.mjs","scripts/security/founder_phone_gate.py","docs/data/registry.json","docs/data/topology.json"];
const raw=(path)=>"https://raw.githubusercontent.com/"+REPO+"/main/"+path;
async function check(){
 const started=new Date().toISOString(),files=[];
 for(const path of REQUIRED){const r=await fetch(raw(path),{cache:"no-store"});files.push({path,ok:r.status===200,status:r.status});}
 const readme=await fetch(raw("README.md"),{cache:"no-store"});const text=await readme.text();
 const metrics=await fetch(raw(".github/workflows/profile-metrics.yml"),{cache:"no-store"});
 const checks=[
 {name:"required files present",ok:files.every(x=>x.ok)},
 {name:"README banner",ok:readme.status===200&&text.includes("command-center.svg")},
 {name:"README Engineering OS link",ok:text.includes("gar7y-tech.github.io/gar7y-tech")},
 {name:"unused metrics workflow retired",ok:metrics.status===404}
 ];
 return{service:"GARHY Profile Quality Gate",repository:REPO,branch:"main",started,checks,files,score:Math.round(checks.filter(x=>x.ok).length/checks.length*100),ok:checks.every(x=>x.ok)};
}
export default{
 async fetch(request){
 const url=new URL(request.url);
 const headers={"content-type":"application/json","cache-control":"no-store"};
 if(url.pathname==="/")return new Response(JSON.stringify({service:"GARHY Profile Quality Gate",status:"online",platform:"Cloudflare Workers",schedule:"hourly",endpoint:"/report"},null,2),{headers});
 if(url.pathname==="/health")return new Response(JSON.stringify({status:"healthy",platform:"Cloudflare Workers"},null,2),{headers});
 if(url.pathname==="/report"){const r=await check();return new Response(JSON.stringify(r,null,2),{status:r.ok?200:503,headers});}
 return new Response("Not found",{status:404});
 },
 async scheduled(event,env,ctx){ctx.waitUntil(check().then(r=>console.log(JSON.stringify(r))).catch(e=>console.error("Quality gate failed",e.message)));}
};
