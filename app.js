(function(){
"use strict";
const $=id=>document.getElementById(id);
const EDIT=new URLSearchParams(location.search).has("edit");
const KEY="eportfolio-draft-v1";
const previews={}; // path -> object URL for images picked in the editor

function clone(o){return JSON.parse(JSON.stringify(o))}
let data=clone(window.PORTFOLIO||{});
if(EDIT){try{const d=localStorage.getItem(KEY);if(d)data=JSON.parse(d)}catch(e){}}
data.photos=data.photos||[];data.files=data.files||[];

function h(tag,attrs,...kids){
  const e=document.createElement(tag);
  for(const k in(attrs||{})){
    const v=attrs[k];
    if(k==="class")e.className=v;else if(k==="text")e.textContent=v;
    else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);
    else if(v!==false&&v!=null)e.setAttribute(k,v===true?"":v);
  }
  for(const c of kids)if(c!=null)e.append(c);
  return e;
}
function safeHref(u){
  u=String(u||"").trim();if(!u)return null;
  if(/^https:\/\//i.test(u))return u;
  if(/^(?:[a-z0-9_\-. ]+\/)*[a-z0-9_\-. ()%]+$/i.test(u)&&!/^[a-z]+:/i.test(u)&&!u.startsWith("/")&&!u.includes(".."))try{return encodeURI(decodeURI(u))}catch(e){return null}
  return null;
}
function imgSrc(p){return previews[p]||safeHref(p)||""}

/* ---------- render ---------- */
let idx=0;
const track=$("track");
function renderText(){
  const name=data.name||"Your Name";
  $("brandLink").textContent=name;$("footName").textContent=name;
  $("vName").textContent=data.headline||name;
  $("vRole").textContent=data.role||"";$("vTag").textContent=data.tagline||"";
  document.title=(data.name?data.name+" · ":"")+"E-Portfolio";
  const ph=safeHref(data.photo);
  $("portrait").hidden=!ph;if(ph)$("vPhoto").src=imgSrc(data.photo);
  const bio=$("bio");bio.textContent="";
  String(data.bio||"").split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean).forEach(p=>bio.append(h("p",{text:p})));
  const f=$("facts");f.textContent="";
  (data.facts||[]).filter(x=>x&&(x.label||x.value)).forEach(x=>f.append(h("div",{class:"fact"},h("b",{text:x.label||""}),h("span",{text:x.value||""}))));
  const c=data.course||{};
  $("cLabel").textContent=c.label||"";$("gh").textContent=c.title||"Gallery";$("cSub").textContent=c.subtitle||"";$("cSub").hidden=!c.subtitle;
  const cd=$("cdetails");cd.textContent="";
  const em=String(data.email||"").trim(),ph2=String(data.phone||"").trim();
  if(em){cd.append(h("div",{class:"lab",text:"Email"}),/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)?h("a",{href:"mailto:"+em,text:em}):h("span",{text:em}))}
  if(ph2){cd.append(h("div",{class:"lab",text:"Phone"}),h("span",{text:ph2}))}
  const showContact=!!(em||ph2)||EDIT;
  $("contact").hidden=!showContact;$("navContact").hidden=!showContact;
}
function renderCarousel(){
  track.textContent="";
  const ps=data.photos.filter(p=>p&&p.src);
  if(!ps.length)track.append(h("div",{class:"empty",text:"No photos yet."}));
  ps.forEach((p,i)=>track.append(h("div",{class:"slide",role:"group","aria-roledescription":"slide","aria-label":(i+1)+" of "+ps.length},
    h("img",{src:imgSrc(p.src),alt:p.caption||("Photo "+(i+1)),loading:i<2?"eager":"lazy"}),
    h("div",{class:"cap",text:p.caption||""}))));
  const dots=$("dots");dots.textContent="";
  if(ps.length>1)ps.forEach((_,i)=>dots.append(h("button",{class:"dot","aria-label":"Go to photo "+(i+1),onclick:()=>go(i)})));
  if(idx>=ps.length)idx=Math.max(0,ps.length-1);
  requestAnimationFrame(()=>{track.scrollTo({left:idx*track.clientWidth});sync()});
}
function sync(){
  const n=data.photos.filter(p=>p&&p.src).length;
  $("prev").hidden=n<2||idx===0;$("next").hidden=n<2||idx>=n-1;
  [...$("dots").children].forEach((d,i)=>d.setAttribute("aria-current",String(i===idx)));
}
function go(i){
  const n=track.querySelectorAll(".slide").length;if(!n)return;
  idx=Math.max(0,Math.min(n-1,i));
  track.children[idx].scrollIntoView({behavior:"smooth",inline:"center",block:"nearest"});sync();
}
track.addEventListener("scroll",()=>{const i=Math.round(track.scrollLeft/Math.max(1,track.clientWidth));if(i!==idx){idx=i;sync()}},{passive:true});
$("prev").addEventListener("click",()=>go(idx-1));
$("next").addEventListener("click",()=>go(idx+1));
track.addEventListener("keydown",e=>{
  if(e.key==="ArrowRight"){e.preventDefault();go(idx+1)}
  if(e.key==="ArrowLeft"){e.preventDefault();go(idx-1)}
});
function renderFiles(){
  const ul=$("files");ul.textContent="";
  const fs=data.files.filter(f=>f&&(f.href||f.title));
  const hide=!fs.length&&!EDIT;
  $("work").hidden=hide;$("navWork").hidden=hide;
  if(!fs.length){ul.append(h("li",{class:"none",text:"Nothing shared yet."}));return}
  fs.forEach(f=>{
    const href=safeHref(f.href);
    ul.append(h("li",{class:"file"},
      h("span",{class:"kind",text:(f.type||guessType(f.href)).toUpperCase()}),
      h("h3",{text:f.title||"Untitled"}),
      href?h("a",{class:"open",href,target:"_blank",rel:"noopener noreferrer",text:/^https:/i.test(href)?"Open link ↗":"Open file ↗"}):h("span",{class:"none",text:"Link unavailable"})));
  });
}
function guessType(u){const m=/\.([a-z0-9]+)(?:$|\?)/i.exec(u||"");return m?m[1]:"link"}
function renderAll(){renderText();renderCarousel();renderFiles()}
renderAll();

/* ---------- editor (open the site with ?edit at the end of the address) ---------- */
if(!EDIT)return;
let saveT;
function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}},200)}
function changed(rebuild){save();renderAll();if(rebuild)buildEditor()}

const host=h("div",{class:"editor"});
$("top").before(host);
function field(label,key,multi){
  const id="f_"+key;
  const el=multi?h("textarea",{id}):h("input",{id,type:"text"});
  el.value=data[key]||"";
  el.addEventListener("input",()=>{data[key]=el.value;save();renderText()});
  return [h("label",{for:id,text:label}),el];
}
function move(arr,i,d){const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];changed(true)}

function buildEditor(){
  host.textContent="";
  const d=h("details",{open:""},h("summary",{text:"Editor (only you see this: it appears because the address ends in ?edit)"}));
  d.append(h("p",{class:"ehint",text:"Changes are kept in this browser as a draft. When you’re happy, press “Download content.js” and replace content.js in your GitHub repository with it. Photos and files must also be uploaded to the same folder as index.html."}));

  d.append(h("h3",{text:"Header & bio"}));
  d.append(...field("Your name (top-left of the page)","name"),...field("Small label above the big headline","role"),...field("Big headline","headline"),...field("Tagline","tagline"),...field("Profile photo path (e.g. me.jpg)","photo"),...field("Bio (blank line between paragraphs)","bio",true),...field("Email","email"),...field("Phone","phone"));
  d.append(h("h3",{text:"Info cards under the bio"}));
  data.facts=data.facts||[];
  data.facts.forEach((x,i)=>{
    const l=h("input",{type:"text","aria-label":"Card title",placeholder:"Title",value:x.label||"",style:"max-width:160px;flex:0 1 160px"});
    l.addEventListener("input",()=>{x.label=l.value;save();renderText()});
    const v=h("input",{type:"text","aria-label":"Card text",placeholder:"Text",value:x.value||""});
    v.addEventListener("input",()=>{x.value=v.value;save();renderText()});
    d.append(h("div",{class:"erow"},l,v,h("button",{class:"btn danger",text:"Remove",onclick:()=>{data.facts.splice(i,1);changed(true)}})));
  });
  d.append(h("div",{class:"ebar"},h("button",{class:"btn",text:"+ Add card",onclick:()=>{data.facts.push({label:"",value:""});changed(true)}})));
  d.append(h("h3",{text:"Heading above the carousel"}));
  data.course=data.course||{};
  [["label","Small label (e.g. Course)"],["title","Big title"],["subtitle","Subtitle"]].forEach(([k,lab])=>{
    const id="c_"+k;const el=h("input",{id,type:"text",value:data.course[k]||""});
    el.addEventListener("input",()=>{data.course[k]=el.value;save();renderText()});
    d.append(h("label",{for:id,text:lab}),el);
  });

  d.append(h("h3",{text:"Carousel photos"}));
  data.photos.forEach((p,i)=>{
    const cap=h("input",{type:"text","aria-label":"Caption",placeholder:"Caption",value:p.caption||""});
    cap.addEventListener("input",()=>{p.caption=cap.value;save();renderCarousel()});
    const src=h("input",{type:"text","aria-label":"Image path",placeholder:"photo.jpg",value:p.src||""});
    src.addEventListener("change",()=>{p.src=src.value.trim();changed(true)});
    d.append(h("div",{class:"erow"},
      h("img",{src:imgSrc(p.src),alt:""}),src,cap,
      h("button",{class:"btn",text:"←","aria-label":"Move earlier",disabled:i===0,onclick:()=>move(data.photos,i,-1)}),
      h("button",{class:"btn",text:"→","aria-label":"Move later",disabled:i===data.photos.length-1,onclick:()=>move(data.photos,i,1)}),
      h("button",{class:"btn danger",text:"Remove",onclick:()=>{data.photos.splice(i,1);changed(true)}})));
  });
  const pick=h("input",{type:"file",accept:"image/*",multiple:"",hidden:""});
  pick.addEventListener("change",()=>{
    [...pick.files].forEach(f=>{
      const path=""+f.name.replace(/[^a-z0-9_.\-]/gi,"-");
      previews[path]=URL.createObjectURL(f);
      data.photos.push({src:path,caption:""});
    });
    changed(true);
  });
  d.append(h("div",{class:"ebar"},h("button",{class:"btn primary",text:"+ Add photos",onclick:()=>pick.click()}),pick,
    h("span",{class:"ehint",text:"Pick the photos here to preview them, then upload the same files to the same folder as index.html on GitHub (keep the names; spaces become dashes)."})));

  d.append(h("h3",{text:"Presentations & files"}));
  data.files.forEach((f,i)=>{
    const t=h("input",{type:"text","aria-label":"Title",placeholder:"Title",value:f.title||""});
    t.addEventListener("input",()=>{f.title=t.value;save();renderFiles()});
    const u=h("input",{type:"text","aria-label":"File path or link",placeholder:"slides.pdf or https://…",value:f.href||""});
    u.addEventListener("input",()=>{f.href=u.value.trim();save();renderFiles()});
    const ty=h("input",{type:"text","aria-label":"Label",placeholder:"PPT",value:f.type||"",style:"max-width:90px;flex:0 1 90px"});
    ty.addEventListener("input",()=>{f.type=ty.value;save();renderFiles()});
    d.append(h("div",{class:"erow"},t,u,ty,
      h("button",{class:"btn",text:"↑","aria-label":"Move up",disabled:i===0,onclick:()=>move(data.files,i,-1)}),
      h("button",{class:"btn",text:"↓","aria-label":"Move down",disabled:i===data.files.length-1,onclick:()=>move(data.files,i,1)}),
      h("button",{class:"btn danger",text:"Remove",onclick:()=>{data.files.splice(i,1);changed(true)}})));
  });
  const fp=h("input",{type:"file",hidden:""});
  fp.addEventListener("change",()=>{
    [...fp.files].forEach(f=>{
      const ext=(/\.([a-z0-9]+)$/i.exec(f.name)||[])[1]||"file";
      data.files.push({title:f.name.replace(/\.[^.]+$/,""),href:""+f.name.replace(/[^a-z0-9_.\-]/gi,"-"),type:ext});
    });
    changed(true);
  });
  d.append(h("div",{class:"ebar"},
    h("button",{class:"btn primary",text:"+ Add a file",onclick:()=>fp.click()}),fp,
    h("button",{class:"btn",text:"+ Add a link",onclick:()=>{data.files.push({title:"",href:"https://",type:"LINK"});changed(true)}}),
    h("span",{class:"ehint",text:"Adding a file only fills in its name. Upload the real file to the same folder as index.html on GitHub (PowerPoints work fine here)."})));

  const status=h("span",{class:"ehint",role:"status"});
  d.append(h("div",{class:"ebar"},
    h("button",{class:"btn primary",text:"Download content.js",onclick:()=>{
      const out="// Exported from the ePortfolio editor.\nwindow.PORTFOLIO = "+JSON.stringify(data,null,2)+";\n";
      const a=h("a",{href:URL.createObjectURL(new Blob([out],{type:"text/javascript"})),download:"content.js"});
      document.body.append(a);a.click();a.remove();status.textContent="Downloaded. Now replace content.js in your repo with it.";
    }}),
    h("button",{class:"btn danger",text:"Discard draft",onclick:()=>{try{localStorage.removeItem(KEY)}catch(e){}location.reload()}}),status));
  host.append(d);
}
buildEditor();
})();
