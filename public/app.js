const $=id=>document.getElementById(id);
let uploaded=[];
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// data saham: harga 10-400 USD, return tahunan -10% s.d. +45% (simulasi)
function makeStocks(n){const a=[];for(let i=0;i<n;i++){if(i<uploaded.length){a.push(uploaded[i]);continue}
const r=rng(1000+i);const p=10+r()*390;a.push({t:"SIM"+String(i+1).padStart(4,"0"),p:Math.round(p*100)/100,r:-0.10+r()*0.55,sim:true})}return a}
function toItems(st){const L=Math.max(1,+$("lot").value|0);const w=st.map(s=>Math.max(1,Math.round(s.p*L)));const v=st.map((s,i)=>w[i]*s.r);return{w,v}}
function pad(c){return c}
// Iteratif bottom-up, O(nW)
function knapIter(w,v,W){const n=w.length,S=W+1,dp=new Float64Array(S),keep=new Uint8Array(n*S);
for(let i=0;i<n;i++){const wi=w[i],vi=v[i],o=i*S;for(let c=W;c>=wi;c--){const x=dp[c-wi]+vi;if(x>dp[c]){dp[c]=x;keep[o+c]=1}}}
const sel=[];let c=W;for(let i=n-1;i>=0;i--)if(keep[i*S+c]){sel.push(i);c-=w[i]}return{best:dp[W],sel}}
// Rekursif top-down + memoization, O(nW)
function knapRec(w,v,W){const n=w.length,S=W+1,memo=new Float64Array((n+1)*S).fill(-1);
function f(i,c){if(i===n)return 0;const k=i*S+c;if(memo[k]>=0)return memo[k];let b=f(i+1,c);if(w[i]<=c){const x=v[i]+f(i+1,c-w[i]);if(x>b)b=x}return memo[k]=b}
const best=f(0,W);const sel=[];let c=W;for(let i=0;i<n;i++){if(f(i,c)!==f(i+1,c)){sel.push(i);c-=w[i]}}return{best,sel}}
// Rekursif murni tanpa memo, O(2^n)
function knapNaive(w,v,W){const n=w.length;function f(i,c){if(i===n)return 0;let b=f(i+1,c);if(w[i]<=c){const x=v[i]+f(i+1,c-w[i]);if(x>b)b=x}return b}return{best:f(0,W),sel:[]}}
function timeIt(fn,reps){const t=[];let res;for(let r=0;r<reps;r++){const a=performance.now();try{res=fn()}catch(e){return{ms:NaN,err:e instanceof RangeError?"stack overflow / memori":String(e)}}t.push(performance.now()-a)}t.sort((x,y)=>x-y);return{ms:t[t.length>>1],res}}
const fmt=x=>x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const ms=x=>isNaN(x)?"gagal":x<1?x.toFixed(3):x.toFixed(2);

let raw=[];function rebuild(){uploaded=[];const Y=Math.max(1,+$("years").value||5);let skipped=0;for(const o of raw){const c=new Date(o.d[o.d.length-1]);c.setFullYear(c.getFullYear()-Y);const cut=c.toISOString().slice(0,10),lim=new Date(c.getTime()+10*864e5).toISOString().slice(0,10);if(o.d[0]>lim){skipped++;continue}const px=o.px.filter((_,i)=>o.d[i]>cut);if(px.length<30){skipped++;continue}let s=0;for(let i=1;i<px.length;i++)s+=px[i]/px[i-1]-1;const r=Math.max(-0.5,Math.min(1.5,s/(px.length-1)*252));uploaded.push({t:o.t,p:px[px.length-1],r})}$("src").textContent=raw.length?uploaded.length+" saham dipakai (jendela "+Y+" tahun terakhir), "+skipped+" dilewati karena riwayat kurang":"Belum ada CSV, memakai data simulasi"}
$("years").addEventListener("change",()=>raw.length?rebuild():loadServer());
$("csv").addEventListener("change",async e=>{raw=[];for(const f of e.target.files){try{const tx=await f.text();const L=tx.trim().split(/\r?\n/);const h=L[0].split(",");let ci=h.indexOf("Adj Close");if(ci<0)ci=h.indexOf("Close");if(ci<0)continue;
const d=[],px=[];for(const l of L.slice(1)){const q=l.split(",");const v=parseFloat(q[ci]);if(v>0&&q[0]){d.push(q[0]);px.push(v)}}if(px.length<30)continue;raw.push({t:f.name.replace(/\.csv$/i,"").toUpperCase(),d,px})}catch(_){}}
rebuild()});

$("run").onclick=()=>{const n=Math.max(1,Math.min(3000,+$("n").value|0)),W=Math.max(10,Math.min(50000,+$("W").value|0)),a=$("algo").value;
if(n*W>6e7){alert("n×W terlalu besar (maks 60 juta).");return}
const st=makeStocks(n),{w,v}=toItems(st);const out=[];
if(a!=="rec")out.push(["Iteratif",timeIt(()=>knapIter(w,v,W),1)]);
if(a!=="it")out.push(["Rekursif (memo)",timeIt(()=>knapRec(w,v,W),1)]);
const main=out.find(o=>o[1].res);if(!main){alert("Gagal: "+out[0][1].err);return}
const {best,sel}=main[1].res;sel.sort((x,y)=>x-y);const cost=sel.reduce((s,i)=>s+w[i],0);
$("resCard").hidden=false;
$("kpi").innerHTML=`<div>Modal<b>$${W.toLocaleString("en-US")}</b></div><div>Terpakai<b>$${cost.toLocaleString("en-US")}</b></div><div>Expected return/tahun<b>$${fmt(best)}</b></div><div>Return terhadap modal<b>${(best/Math.max(cost,1)*100).toFixed(2)}%</b></div><div>Saham dipilih<b>${sel.length} / ${n}</b></div>`+out.map(o=>`<div>${o[0]}<b>${ms(o[1].ms)} ms</b></div>`).join("")+(out.length==2&&out[0][1].res&&out[1][1].res?`<div>Cek konsistensi<b class="${Math.abs(out[0][1].res.best-out[1][1].res.best)<1e-6?"ok":"bad"}">${Math.abs(out[0][1].res.best-out[1][1].res.best)<1e-6?"Nilai optimal sama":"Berbeda"}</b></div>`:"");
$("alloc").innerHTML="<tr><th>Saham</th><th>Biaya (USD)</th><th>Return/tahun</th><th>Expected return (USD)</th></tr>"+sel.map(i=>`<tr><td>${st[i].t}${st[i].sim?" (sim)":""}</td><td>${w[i]}</td><td>${(st[i].r*100).toFixed(2)}%</td><td>${fmt(v[i])}</td></tr>`).join("")};

let chart;
$("bench").onclick=async()=>{const btn=$("bench");btn.disabled=true;const vary=$("vary").value,reps=Math.max(1,+$("reps").value|0);
const sizes=$("sizes").value.split(",").map(x=>parseInt(x)).filter(x=>x>0);const nv=Math.max(1,+$("n").value|0),Wv=Math.max(10,+$("W").value|0),nai=$("naive").checked;
const rows=[];$("bt").innerHTML="";
for(let k=0;k<sizes.length;k++){const s=sizes[k],n=vary==="n"?s:nv,W=vary==="W"?s:Wv;$("prog").textContent=`Mengukur ukuran ${s} (${k+1}/${sizes.length})...`;await new Promise(r=>setTimeout(r,20));
if(n*W>6e7||n>3000){rows.push({s,skip:1});continue}
const {w,v}=toItems(makeStocks(n));const a=timeIt(()=>knapIter(w,v,W),reps),b=timeIt(()=>knapRec(w,v,W),reps);
let c=null;if(nai&&n<=22)c=timeIt(()=>knapNaive(w,v,W),1);
rows.push({s,n,W,a:a.ms,b:b.ms,c:c?c.ms:null,ok:a.res&&b.res?Math.abs(a.res.best-b.res.best)<1e-6:null,val:a.res?a.res.best:NaN})}
$("prog").textContent="Selesai.";btn.disabled=false;
$("bt").innerHTML=`<tr><th>${vary==="n"?"n":"W"}</th><th>n</th><th>W</th><th>Iteratif (ms)</th><th>Rekursif memo (ms)</th>${nai?"<th>Rekursif murni (ms)</th>":""}<th>Rasio rek/iter</th><th>Nilai optimal sama</th></tr>`+rows.map(r=>r.skip?`<tr><td>${r.s}</td><td colspan="7">dilewati (n×W &gt; 60 juta)</td></tr>`:`<tr><td>${r.s}</td><td>${r.n}</td><td>${r.W}</td><td>${ms(r.a)}</td><td>${ms(r.b)}</td>${nai?`<td>${r.c==null?"-":ms(r.c)}</td>`:""}<td>${(r.b/r.a).toFixed(2)}×</td><td class="${r.ok?"ok":"bad"}">${r.ok?"Ya":"Tidak"}</td></tr>`).join("");
draw(rows.filter(r=>!r.skip),vary,nai)};
function draw(rows,vary,nai){const ds=[{label:"Iteratif",data:rows.map(r=>r.a),borderColor:cv("--c1")},{label:"Rekursif (memo)",data:rows.map(r=>r.b),borderColor:cv("--c2")}];
if(nai)ds.push({label:"Rekursif murni",data:rows.map(r=>r.c),borderColor:cv("--c3"),spanGaps:false});
ds.forEach(d=>{d.backgroundColor=d.borderColor;d.tension=.2;d.pointRadius=3});
if(chart)chart.destroy();const tc=cv("--mu"),gc=cv("--bd");
chart=new Chart($("ch"),{type:"line",data:{labels:rows.map(r=>r.s),datasets:ds},options:{responsive:true,maintainAspectRatio:false,scales:{x:{title:{display:true,text:vary==="n"?"Jumlah saham (n)":"Modal (W)",color:tc},ticks:{color:tc},grid:{color:gc}},y:{type:$("log").checked?"logarithmic":"linear",title:{display:true,text:"Running time (ms)",color:tc},ticks:{color:tc},grid:{color:gc}}},plugins:{legend:{labels:{color:tc}}}}});
$("cn").textContent="Jika kedua kurva tumbuh linear terhadap "+(vary==="n"?"n":"W")+" (dengan variabel lain tetap), hasil ini sesuai dengan O(n·W)."}
function cv(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim()}
$("log").onchange=()=>{if(chart){chart.options.scales.y.type=$("log").checked?"logarithmic":"linear";chart.update()}};
// Memuat data saham dari server lokal (folder data/). Bila tidak ada server, memakai data simulasi.
async function loadServer(){const Y=Math.max(1,+$("years").value||5);try{const r=await fetch("/api/stocks?years="+Y);if(!r.ok)throw 0;const j=await r.json();uploaded=j.stocks;$("src").textContent=j.stocks.length+" saham dimuat dari folder data/ (jendela "+Y+" tahun terakhir), "+j.skipped.length+" dilewati karena riwayat kurang"}catch(_){uploaded=[];$("src").textContent="Server data tidak tersedia, memakai data simulasi atau unggah CSV"}}
loadServer();
