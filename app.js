import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL = "https://dbmgznabzkrefmkruglr.supabase.co";
const PUBLIC_KEY = "sb_publishable_-G67yTfIxDqLaLJS5XFgTA_e8ADvn3h";
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/editor-desk`;
const supabase = createClient(SUPABASE_URL, PUBLIC_KEY);
const $ = id => document.getElementById(id);
let availableStories = [], editorStories = [], selectedDay = 1, currentReadingStory = null, minigameConfigs = {};
let editorToken = sessionStorage.getItem("editor-session") || "";
let readerToken = sessionStorage.getItem("reader-session") || "";
const pad = n => String(n).padStart(2, "0");
const dateLabel = v => new Intl.DateTimeFormat("es-ES", {dateStyle:"long",timeStyle:"short"}).format(new Date(v));
const toLocalInput = v => {
 if(!v)return "";
 const d=new Date(v); if(Number.isNaN(d.getTime()))return "";
 return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const localInputToIso = value => {
 if(!value)return null;
 // datetime-local puede devolver minutos, segundos o fracciones según navegador.
 const match=String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/);
 if(!match)throw new Error("Introduce una fecha y hora completas.");
 const y=Number(match[1]),m=Number(match[2]),d=Number(match[3]),h=Number(match[4]),min=Number(match[5]),sec=Number(match[6]||0),ms=Number((match[7]||"0").padEnd(3,"0"));
 if(m<1||m>12||d<1||d>31||h>23||min>59||sec>59)throw new Error("La fecha u hora indicada no es válida.");
 const date=new Date(y,m-1,d,h,min,sec,ms);
 if(Number.isNaN(date.getTime())||date.getFullYear()!==y||date.getMonth()!==m-1||date.getDate()!==d||date.getHours()!==h||date.getMinutes()!==min||date.getSeconds()!==sec)throw new Error("La fecha u hora indicada no es válida.");
 return date.toISOString();
};
function showModal(id){$(id).classList.remove("hidden");document.body.style.overflow="hidden";}
function hideModal(id){$(id).classList.add("hidden");if($("story-modal").classList.contains("hidden")&&$("editor-modal").classList.contains("hidden"))document.body.style.overflow="";}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hideModal(b.dataset.close)));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.close==="reader-preview-modal")hideModal("reader-preview-modal");}));
document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)hideModal(m.id);}));
document.addEventListener("keydown",e=>{if(e.key==="Escape"){hideModal("story-modal");hideModal("editor-modal");}});

async function loadCalendar(){
  try{
    const {data,error}=await supabase.from("stories").select("day_number,title,act,synopsis,body,image_url,letter_html,letter_image_url,letter_style,opens_at").order("day_number");
    if(error)throw error; availableStories=data||[];
    const games=await supabase.from("story_minigames").select("day_number,scenario_key,enabled");
    if(!games.error)minigameConfigs=Object.fromEntries((games.data||[]).map(g=>[g.day_number,g]));
    renderCalendar();
  }catch(err){$("calendar").innerHTML='<p class="loading-note">El manuscrito no ha podido abrirse. Inténtalo de nuevo dentro de un momento.</p>';console.error(err);}
}
const ACTS = [
 {roman:"I",name:"Curiosidad",first:1,last:5,line:"Toda historia empieza por una pregunta mal hecha. Aquí empiezan las nuestras."},
 {roman:"II",name:"Conocimiento",first:6,last:10,line:"Lo que se aprende de noche se copia dos veces: una en el papel y otra en la memoria."},
 {roman:"III",name:"Verano",first:11,last:15,line:"Ni en Constantinopla dura siempre el invierno. En estas páginas entra el calor."},
 {roman:"IV",name:"Fantasía y realidad",first:16,last:20,line:"El Genio jura que todo esto es verdad. Yo, que soy copista, sólo juro que está escrito."},
 {roman:"V",name:"Revelación",first:21,last:25,line:"Lo que admiré en cada personaje no era suyo: lo tomé prestado de alguien. En estas noches lo devuelvo."}
];
const arabicDigits=n=>String(n).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[Number(d)]);
function makeDoor(day,story){
 const card=document.createElement("article");
 card.className=`door-card ${story?"has-story":"is-sealed"}`;

 const b=document.createElement("button");
 b.type="button";
 b.className=`door ${story?"available":"sealed"}`;
 b.disabled=!story;
 b.setAttribute("aria-label",`Puerta ${day}${story?": abierta":": sellada"}`);

 const ar=document.createElement("span");
 ar.className="door-script";
 ar.lang="ar";
 ar.dir="rtl";
 ar.textContent=arabicDigits(day);

 const mark=document.createElement("span");
 mark.className="door-symbol";
 mark.setAttribute("aria-hidden","true");
 mark.textContent="✦";
 b.append(ar,mark);

 const meta=document.createElement("div");
 meta.className="door-meta";
 const dayNumber=document.createElement("span");
 dayNumber.className="door-day";
 dayNumber.textContent=String(day);
 const separator=document.createElement("span");
 separator.className="door-meta-separator";
 separator.setAttribute("aria-hidden","true");
 separator.textContent="/";
 const status=document.createElement("span");
 status.className="door-status";
 status.textContent=story?"ABIERTA":"SELLADA";
 meta.append(dayNumber,separator,status);

 const label=document.createElement("span");
 label.className="door-caption";
 label.textContent=story?(story.title||"Relato disponible"):"";

 card.append(b,meta);
 if(story) card.append(label);
 if(story)b.addEventListener("click",()=>openStory(story));
 return card;
}

function renderCalendar(){
 const host=$("calendar");host.replaceChildren();const map=new Map(availableStories.map(s=>[s.day_number,s]));
 ACTS.forEach(act=>{const section=document.createElement("section");section.className="act-section";
 const heading=document.createElement("div");heading.className="act-heading";
 const kicker=document.createElement("div");kicker.className="act-kicker";const left=document.createElement("span"),right=document.createElement("span"),label=document.createElement("b");label.textContent=`Acto ${act.roman}`;kicker.append(left,label,right);
 const title=document.createElement("h3");title.textContent=act.name;heading.append(kicker,title);
 const grid=document.createElement("div");grid.className="calendar-grid";for(let day=act.first;day<=act.last;day++)grid.append(makeDoor(day,map.get(day)));
 section.append(heading,grid);host.append(section);});
}
function safeStoryHtml(raw){
  const source=String(raw||"").replace(/\r/g,"");
  const hasHtml=/<\/?(p|h2|h3|blockquote|strong|b|em|i|u|ul|ol|li|br|hr|a)\b/i.test(source);
  if(!hasHtml){
    const chunks=source.split(/\n\s*(?:-{3,}|\*{3,}|_{3,})\s*\n/);
    return chunks.map(chunk=>chunk.trim()?chunk.trim().split(/\n{2,}/).map(part=>`<p>${escapeHtml(part.trim()).replace(/\n/g,"<br>")}</p>`).join(""):"").join("<hr>");
  }
  const parsed=new DOMParser().parseFromString(source,"text/html");
  const allowed=new Set(["P","H2","H3","BLOCKQUOTE","STRONG","B","EM","I","U","UL","OL","LI","BR","HR","A"]);
  const cleanNode=node=>{
    if(node.nodeType===Node.TEXT_NODE)return document.createTextNode(node.textContent);
    if(node.nodeType!==Node.ELEMENT_NODE)return document.createDocumentFragment();
    if(!allowed.has(node.tagName)){const fragment=document.createDocumentFragment();[...node.childNodes].forEach(child=>fragment.append(cleanNode(child)));return fragment;}
    const el=document.createElement(node.tagName.toLowerCase());
    if(node.tagName==="A"){const href=node.getAttribute("href")||"";if(/^https:\/\/|^mailto:/i.test(href)){el.href=href;el.rel="noopener noreferrer";el.target="_blank";}}
    [...node.childNodes].forEach(child=>el.append(cleanNode(child)));return el;
  };
  const fragment=document.createDocumentFragment();[...parsed.body.childNodes].forEach(node=>fragment.append(cleanNode(node)));
  const container=document.createElement("div");container.append(fragment);return container.innerHTML;
}
function escapeHtml(value){
 return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function renderLetter(host,html,imageUrl,style){
 host.replaceChildren();
 if(!(String(html||"").trim()||String(imageUrl||"").trim())){host.classList.add("hidden");return;}
 const card=document.createElement("section");card.className=`personal-letter letter-${["parchment","ivory","midnight"].includes(style)?style:"parchment"}`;
 const seal=document.createElement("div");seal.className="letter-seal";seal.setAttribute("aria-hidden","true");seal.textContent="❧";card.append(seal);
 if(imageUrl){const img=document.createElement("img");img.className="personal-letter-image";img.src=imageUrl;img.alt="Imagen adjunta a la carta";img.loading="lazy";img.referrerPolicy="no-referrer";card.append(img);}
 const content=document.createElement("div");content.className="personal-letter-content";content.innerHTML=safeStoryHtml(html);card.append(content);
 const foot=document.createElement("div");foot.className="letter-footmark";foot.textContent="✦";card.append(foot);
 host.append(card);host.classList.remove("hidden");
}
function resetAnnotationGame(host, enabled){
 host.replaceChildren(); if(!enabled)return;
 const section=document.createElement("section");section.className="annotation-game";
 section.innerHTML=`<p class="game-eyebrow">Una página olvidada · Galata</p><h3>Las anotaciones de la muchacha</h3><p class="game-intro">He conservado algunas palabras de aquella muchacha. Tres anotaciones han llegado hasta mis manos. Pero hay una que todavía recuerdo con especial claridad. ¿Sabrías reconocerla?</p><div class="annotation-options"><button type="button" data-answer="wrong"> <span class="annotation-mark">I</span><span>«No estoy segura de que el libro comparta mi opinión».</span></button><button type="button" data-answer="wrong"><span class="annotation-mark">II</span><span>«Algunas personas escriben mejor de lo que viven».</span></button><button type="button" data-answer="correct"><span class="annotation-mark">III</span><span>«A veces uno empieza buscando una cosa y termina encontrando otra».</span></button></div><p class="annotation-feedback" aria-live="polite"></p>`;
 const feedback=section.querySelector(".annotation-feedback");
 section.querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>{
  section.querySelectorAll("button").forEach(b=>b.classList.remove("chosen"));btn.classList.add("chosen");
  if(btn.dataset.answer==="correct"){feedback.textContent="Sí... Esa era. No sé por qué la conservé durante tanto tiempo. Quizá algunas palabras encuentran un lugar en nosotros antes de que sepamos por qué.";section.querySelectorAll("button").forEach(b=>b.disabled=true);}
  else feedback.textContent="No exactamente. Aunque reconozco que cualquiera de esas frases podría haberme hecho sonreír. Inténtalo otra vez.";
 }));host.append(section);
}

function resetSinjarGame(host,enabled){
 host.replaceChildren();if(!enabled)return;
 const section=document.createElement("section");section.className="annotation-game sinjar-game";
 section.innerHTML=`<p class="game-eyebrow">Escenario 5 · La medida del mundo · Llanura de Sinjar</p>
 <h3>Persigue la sombra</h3>
 <p class="game-intro">Los astrónomos necesitan observar cómo cambia una sombra durante el día. ¡Ayúdales! Pulsa los botones para mover el Sol y fíjate en la estaca.</p>
 <div class="sinjar-step" aria-live="polite"><span class="sinjar-step-number">1</span><span><strong>Primero, observa.</strong> La sombra está junto a la estaca.</span></div>
 <div class="sinjar-plate">
  <img src="./sinjar-expedition.webp" alt="Miniatura ilustrada de astrónomos observando el Sol en la llanura de Sinjar" loading="lazy">
  <div class="sinjar-sun" aria-hidden="true">☼</div>
  <div class="sinjar-sun-rays" aria-hidden="true"></div>
  <div class="sinjar-stick" aria-hidden="true"></div>
  <div class="sinjar-shadow" aria-hidden="true"></div>
  <div class="sinjar-shadow-tip" aria-hidden="true">✦</div>
  <div class="sinjar-angle-label" aria-live="polite">Sol a media altura</div>
  <div class="sinjar-caption">Llanura de Sinjar · cuaderno de observación</div>
  <div class="sinjar-ground-mark" aria-hidden="true">MARCA DE MEDICIÓN</div>
 </div>
 <div class="sinjar-controls">
  <p class="sinjar-instruction">¿Qué quieres hacer con el Sol?</p>
  <div class="sinjar-move-buttons"><button type="button" class="sinjar-move" data-move="down"><span aria-hidden="true">☀ ↓</span><strong>Bajarlo</strong><small>La sombra se alarga</small></button><button type="button" class="sinjar-move" data-move="up"><span aria-hidden="true">☀ ↑</span><strong>Subirlo</strong><small>La sombra se acorta</small></button></div>
  <div class="sinjar-shadow-reading"><span>Longitud de la sombra</span><strong class="sinjar-shadow-value">Media</strong><div class="sinjar-meter"><i></i></div></div>
  <p class="sinjar-hint" aria-live="polite">Prueba a subir o bajar el Sol. Mira cómo responde la sombra sobre la arena.</p>
  <button type="button" class="sinjar-compare" disabled>Comparar las observaciones <span aria-hidden="true">✧</span></button>
 </div>
 <div class="sinjar-results" hidden aria-live="polite"><div class="sinjar-result-heading">Cuaderno de campo · dos equipos</div><div class="sinjar-team-notes"><p><span>Equipo oriental</span><strong>42 pasos de sombra</strong><em>Primera observación</em></p><p><span>Equipo occidental</span><strong>39 pasos de sombra</strong><em>Segunda observación</em></p></div><div class="sinjar-compare-visual"><span class="sinjar-compare-line one"></span><span class="sinjar-compare-line two"></span><span class="sinjar-compare-caption">Dos medidas próximas, pero no idénticas.</span></div><p class="sinjar-conclusion">Los equipos vuelven a revisar la posición de las estacas y sus anotaciones. Comparar las observaciones les permite detectar pequeñas diferencias y acercarse a una medida más fiable.</p><div class="sinjar-final-note">«El mundo no se deja medir de una sola mirada. Por eso volvemos a observar».</div><button type="button" class="sinjar-again">Volver a jugar ↺</button></div>`;
 const sun=section.querySelector(".sinjar-sun"),rays=section.querySelector(".sinjar-sun-rays"),shadow=section.querySelector(".sinjar-shadow"),tip=section.querySelector(".sinjar-shadow-tip"),label=section.querySelector(".sinjar-angle-label"),value=section.querySelector(".sinjar-shadow-value"),meter=section.querySelector(".sinjar-meter i"),hint=section.querySelector(".sinjar-hint"),compare=section.querySelector(".sinjar-compare"),results=section.querySelector(".sinjar-results"),step=section.querySelector(".sinjar-step");
 let level=1,changed=false;
 function paint(){const positions=[{x:19,y:23,w:58,word:"Larga",label:"Sol bajo"},{x:49,y:12,w:34,word:"Media",label:"Sol a media altura"},{x:79,y:6,w:16,word:"Corta",label:"Sol alto"}];const p=positions[level];sun.style.left=p.x+"%";sun.style.top=p.y+"%";rays.style.left=p.x+"%";rays.style.top=p.y+"%";shadow.style.width=p.w+"%";tip.style.left=`${33+p.w}%`;label.textContent=p.label;value.textContent=p.word;meter.style.width=["88%","56%","25%"][level];section.querySelectorAll(".sinjar-move").forEach(btn=>{btn.disabled=(btn.dataset.move==="up"&&level===2)||(btn.dataset.move==="down"&&level===0);});}
 section.querySelectorAll(".sinjar-move").forEach(btn=>btn.addEventListener("click",()=>{level=Math.max(0,Math.min(2,level+(btn.dataset.move==="up"?1:-1)));changed=true;paint();hint.textContent=level===0?"¡Mira qué larga! Con el Sol bajo, la sombra se estira por la arena.":level===2?"¡Ahora es mucho más corta! Cuando el Sol sube, la sombra se recoge.":"Has cambiado la altura del Sol. Observa cómo la sombra también cambia.";step.innerHTML='<span class="sinjar-step-number">2</span><span><strong>¡Lo has visto!</strong> La sombra cambia cuando cambia la altura del Sol.</span>';compare.disabled=!changed;}));
 compare.addEventListener("click",()=>{results.hidden=false;compare.textContent="Observaciones comparadas ✓";step.innerHTML='<span class="sinjar-step-number">3</span><span><strong>Ahora, compara.</strong> Dos equipos han anotado medidas parecidas, pero no iguales.</span>';results.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"});});
 section.querySelector(".sinjar-again").addEventListener("click",()=>{level=1;changed=false;results.hidden=true;compare.disabled=true;compare.innerHTML='Comparar las observaciones <span aria-hidden="true">✧</span>';hint.textContent="Prueba a subir o bajar el Sol. Mira cómo responde la sombra sobre la arena.";step.innerHTML='<span class="sinjar-step-number">1</span><span><strong>Primero, observa.</strong> La sombra está junto a la estaca.</span>';paint();});
 paint();host.append(section);
}


function resetRima21Game(host,enabled){
 host.replaceChildren();if(!enabled)return;
 const section=document.createElement("section");section.className="annotation-game rima21-game";
 section.innerHTML=`<p class="game-eyebrow">Escenario 6 · El poema escondido</p>
 <h3>Una hoja cosida al manuscrito</h3>
 <p class="game-intro">Entre las páginas asoma una hoja prendida al pliegue con hilo. Una fina capa de polvo cubre la tinta. Frota suavemente con el dedo o el ratón para descubrir lo que guarda.</p>
 <div class="rima21-scene" aria-label="Manuscrito abierto con una hoja cosida entre sus páginas">
  <img class="rima21-scene-image" src="./rima21-manuscript.webp" alt="Manuscrito iluminado abierto sobre una mesa; una hoja clara está cosida por el borde interior a las páginas, junto a una lámpara de aceite">
  <div class="rima21-note-text" aria-live="polite">
   <div class="rima21-poem">
    <span>¿Qué es poesía?, dices mientras clavas</span>
    <span>en mi pupila tu pupila azul.</span>
    <span>¿Qué es poesía? ¿Y tú me lo preguntas?</span>
    <span class="rima21-last-line">Poesía... eres tú.</span>
   </div>
  </div>
  <canvas class="rima21-dust" aria-label="Frota aquí para retirar el polvo de la hoja" role="img"></canvas>
  <span class="rima21-rub-hint">✧ Frota aquí para desempolvar la tinta ✧</span>
  <span class="rima21-lamp-glow" aria-hidden="true"></span>
 </div>
 <div class="rima21-reveal-row"><span class="rima21-status" aria-live="polite">La escritura apenas se distingue bajo el polvo.</span><button type="button" class="rima21-reset">Volver a cubrir la hoja ↺</button></div>`;
 const scene=section.querySelector(".rima21-scene"),canvas=section.querySelector(".rima21-dust"),ctx=canvas.getContext("2d"),poem=section.querySelector(".rima21-poem"),hint=section.querySelector(".rima21-rub-hint"),status=section.querySelector(".rima21-status");
 let drawing=false,finished=false,last=null,strokeCount=0;
 function makeDust(){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,rect.width,rect.height);
  const sx=rect.width/1536,sy=rect.height/1024;
  // Polvo asentado sobre la hoja insertada: el polígono sigue sus bordes ligeramente irregulares.
  ctx.save();ctx.scale(sx,sy);ctx.beginPath();ctx.moveTo(692,277);ctx.lineTo(1204,267);ctx.lineTo(1220,286);ctx.lineTo(1217,690);ctx.lineTo(1202,709);ctx.lineTo(700,713);ctx.lineTo(682,697);ctx.lineTo(682,292);ctx.closePath();ctx.clip();
  ctx.fillStyle="rgba(180,153,111,.83)";ctx.fillRect(670,255,570,475);
  // Variación fina: polvo cálido, motas y pequeñas fibras sobre la superficie.
  for(let i=0;i<6200;i++){const x=682+Math.random()*540,y=265+Math.random()*450,r=Math.random()*1.25+.2;ctx.fillStyle=Math.random()>.5?`rgba(91,67,39,${Math.random()*.16})`:`rgba(255,244,218,${Math.random()*.2})`;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  ctx.restore();
  canvas.classList.remove("is-cleared");canvas.style.opacity="1";canvas.style.pointerEvents="auto";
  finished=false;strokeCount=0;poem.classList.remove("is-revealed");scene.classList.remove("is-lit");hint.hidden=false;status.textContent="La escritura apenas se distingue bajo el polvo.";
 }
 function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
 function rub(e){if(!drawing||finished)return;const p=point(e);ctx.save();ctx.globalCompositeOperation="destination-out";ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=Math.max(30,canvas.clientWidth*.055);ctx.beginPath();if(last){ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);}else{ctx.arc(p.x,p.y,ctx.lineWidth/2,0,Math.PI*2);}ctx.stroke();ctx.restore();last=p;strokeCount++;if(strokeCount%8===0)checkProgress();}
 function checkProgress(){const w=canvas.width,h=canvas.height;const data=ctx.getImageData(0,0,w,h).data;let total=0,clear=0;const sx=w/1536,sy=h/1024;for(let y=Math.floor(270*sy);y<Math.floor(710*sy);y+=8){for(let x=Math.floor(685*sx);x<Math.floor(1220*sx);x+=8){total++;if(data[(y*w+x)*4+3]<35)clear++;}}if(clear/total>.36)revealAll();else if(clear/total>.12)status.textContent="La tinta empieza a aparecer… sigue retirando el polvo.";}
 function revealAll(){if(finished)return;finished=true;drawing=false;canvas.classList.add("is-cleared");poem.classList.add("is-revealed");scene.classList.add("is-lit");hint.hidden=true;status.textContent="La hoja ha quedado al descubierto.";}
 canvas.addEventListener("pointerdown",e=>{if(finished)return;drawing=true;last=null;canvas.setPointerCapture?.(e.pointerId);rub(e);});
 canvas.addEventListener("pointermove",rub);["pointerup","pointercancel","lostpointercapture"].forEach(ev=>canvas.addEventListener(ev,()=>{drawing=false;last=null;}));
 section.querySelector(".rima21-reset").addEventListener("click",makeDust);
 host.append(section);requestAnimationFrame(makeDust);if("ResizeObserver" in window){const ro=new ResizeObserver(()=>{if(!drawing&&!finished)makeDust();});ro.observe(scene);}
}

function resetGazelleGame(host,enabled){
 host.replaceChildren();if(!enabled)return;
 const section=document.createElement("section");section.className="annotation-game gazelle-game cabinet-game";
 section.innerHTML=`<p class="game-eyebrow">Escenario 4 · Fe de erratas · Gabinete de Farid</p><h3>El gabinete de las criaturas imposibles</h3><p class="game-intro">Farid está preparando un bestiario de especies desconocidas. Combina un animal, una adaptación biológica y un hábitat. Las criaturas son imaginarias, pero sus rarezas están inspiradas en la naturaleza.</p>
 <div class="cabinet-drawers" aria-label="Elementos para crear una especie">
  <section class="cabinet-drawer" data-kind="body"><h4><span>01 · ANIMAL</span> ¿De quién partimos?</h4><div class="cabinet-pieces">
   <button type="button" data-kind="body" data-id="fennec"><span class="piece-art">🦊</span><span>Zorro fénec</span></button><button type="button" data-kind="body" data-id="gecko"><span class="piece-art">🦎</span><span>Gecko</span></button><button type="button" data-kind="body" data-id="bat"><span class="piece-art">🦇</span><span>Murciélago</span></button>
  </div></section>
  <section class="cabinet-drawer" data-kind="gift"><h4><span>02 · ADAPTACIÓN</span> ¿Qué lo hace singular?</h4><div class="cabinet-pieces">
   <button type="button" data-kind="gift" data-id="glow"><span class="piece-art">✧</span><span>Bioluminiscencia</span></button><button type="button" data-kind="gift" data-id="camouflage"><span class="piece-art">◈</span><span>Piel cambiante</span></button><button type="button" data-kind="gift" data-id="thermal"><span class="piece-art">〰</span><span>Sensor térmico</span></button>
  </div></section>
  <section class="cabinet-drawer" data-kind="trail"><h4><span>03 · HÁBITAT</span> ¿Dónde prospera?</h4><div class="cabinet-pieces">
   <button type="button" data-kind="trail" data-id="mangrove"><span class="piece-art">🌿</span><span>Manglar</span></button><button type="button" data-kind="trail" data-id="desert"><span class="piece-art">🏜️</span><span>Desierto rocoso</span></button><button type="button" data-kind="trail" data-id="cloudforest"><span class="piece-art">🌳</span><span>Bosque nuboso</span></button>
  </div></section>
 </div>
 <div class="specimen-workbench"><div class="workbench-heading"><span>La mesa de Farid</span><span class="workbench-hint">Una elección de cada cajón</span></div><div class="specimen-slots"><div class="specimen-slot" data-slot="body"><span class="slot-icon">＋</span><small>Animal</small></div><div class="specimen-slot" data-slot="gift"><span class="slot-icon">＋</span><small>Adaptación</small></div><div class="specimen-slot" data-slot="trail"><span class="slot-icon">＋</span><small>Hábitat</small></div></div><div class="workbench-actions"><button type="button" class="cabinet-create" disabled>Observar el espécimen ✧</button><button type="button" class="cabinet-clear">Vaciar mesa</button></div></div>
 <div class="creature-reveal" hidden aria-live="polite"><div class="creature-spark">✧</div><div class="creature-portrait" aria-hidden="true">?</div><div class="creature-copy"><span class="creature-kicker">Ficha de campo · nueva especie</span><h4 class="creature-name">Una criatura sin nombre</h4><p class="creature-description"></p><label>Nombre común de la especie<input class="creature-naming" maxlength="28" placeholder="Ej. fénec de luz azul"></label><button type="button" class="cabinet-collect">Guardar en el bestiario</button></div></div>
 <div class="bestiary-wrap"><div class="bestiary-heading"><h4>Bestiario de Farid</h4><span class="bestiary-count">0 especies</span></div><div class="bestiary-list"><p class="bestiary-empty">Aún no hay fichas. Farid ha dejado sitio en el cuaderno.</p></div></div>
 <p class="cabinet-note" aria-live="polite">Farid afila el lápiz. Elige un animal para comenzar.</p>`;
 const selected={body:null,gift:null,trail:null},collected=[];
 const data={
  body:{fennec:{label:"Zorro fénec",icon:"🦊",name:"Fénec",base:"Es un pequeño cánido del desierto, de orejas enormes que disipan el calor y detectan sonidos bajo la arena."},gecko:{label:"Gecko",icon:"🦎",name:"Gecko",base:"Es un reptil de dedos adhesivos, capaz de trepar por superficies lisas y desprenderse de la cola para escapar."},bat:{label:"Murciélago",icon:"🦇",name:"Murciélago",base:"Es un mamífero volador que se orienta mediante ecolocalización: interpreta el eco de sus propios sonidos."}},
  gift:{glow:{label:"Bioluminiscencia",title:"luminiscente",icon:"✧",text:"Desarrolla órganos luminosos que producen luz mediante una reacción química, como hacen las luciérnagas y algunos animales marinos."},camouflage:{label:"Piel cambiante",title:"de piel mudable",icon:"◈",text:"Modifica el tono y el dibujo de su piel para confundirse con el entorno, una estrategia inspirada en pulpos, sepias y camaleones."},thermal:{label:"Sensor térmico",title:"de mirada térmica",icon:"〰",text:"Percibe pequeñas diferencias de temperatura gracias a órganos sensibles al calor, como los que poseen algunas serpientes."}},
  trail:{mangrove:{label:"Manglar",icon:"🌿",text:"Vive entre raíces expuestas, agua salobre y canales de marea. Para alimentarse debe adaptarse a un terreno que cambia varias veces al día."},desert:{label:"Desierto rocoso",icon:"🏜️",text:"Habita grietas y laderas pedregosas. Evita el calor del día y aprovecha la humedad que se condensa durante la noche."},cloudforest:{label:"Bosque nuboso",icon:"🌳",text:"Vive en un bosque de montaña casi siempre envuelto en niebla, entre musgos, bromelias y ramas cubiertas de humedad."}}
 };
 const slots=[...section.querySelectorAll(".specimen-slot")],create=section.querySelector(".cabinet-create"),reveal=section.querySelector(".creature-reveal"),note=section.querySelector(".cabinet-note");
 section.querySelectorAll(".cabinet-pieces button").forEach(b=>b.setAttribute("aria-pressed","false"));
 function refresh(){slots.forEach(slot=>{const kind=slot.dataset.slot,item=selected[kind],entry=item?data[kind][item]:null;slot.innerHTML=entry?`<span class="slot-icon">${entry.icon}</span><strong>${entry.label}</strong>`:`<span class="slot-icon">＋</span><small>${kind==="body"?"Animal":kind==="gift"?"Adaptación":"Hábitat"}</small>`;slot.classList.toggle("filled",!!item)});create.disabled=!Object.values(selected).every(Boolean);}
 section.querySelectorAll(".cabinet-pieces button").forEach(btn=>btn.addEventListener("click",()=>{const kind=btn.dataset.kind;selected[kind]=btn.dataset.id;section.querySelectorAll(`.cabinet-pieces button[data-kind="${kind}"]`).forEach(b=>{b.classList.toggle("picked",b===btn);b.setAttribute("aria-pressed",String(b===btn));});reveal.hidden=true;refresh();note.textContent=`Farid anota: ${data[kind][selected[kind]].label.toLowerCase()}.`; }));
 section.querySelector(".cabinet-clear").addEventListener("click",()=>{Object.keys(selected).forEach(k=>selected[k]=null);section.querySelectorAll(".cabinet-pieces button").forEach(b=>{b.classList.remove("picked");b.setAttribute("aria-pressed","false");});reveal.hidden=true;refresh();note.textContent="Mesa despejada. Los especímenes esperan en sus cajones.";});
 create.addEventListener("click",()=>{if(!Object.values(selected).every(Boolean))return;const b=data.body[selected.body],g=data.gift[selected.gift],t=data.trail[selected.trail],key=`${selected.body}-${selected.gift}-${selected.trail}`;const resultName=`${b.name} ${g.title} del ${t.label.toLowerCase()}`;const resultText=`${b.base} ${g.text} ${t.text} Farid lo registra como una especie hipotética: una criatura extraordinaria, construida a partir de adaptaciones que sí existen en el mundo natural.`;reveal.hidden=false;reveal.dataset.key=key;reveal.dataset.icon=b.icon;reveal.querySelector(".creature-portrait").textContent=b.icon;reveal.querySelector(".creature-portrait").classList.remove("creature-arrive");void reveal.querySelector(".creature-portrait").offsetWidth;reveal.querySelector(".creature-portrait").classList.add("creature-arrive");reveal.querySelector(".creature-name").textContent=resultName;reveal.querySelector(".creature-description").textContent=resultText;reveal.querySelector(".creature-naming").value="";note.textContent="Farid acerca la lupa al dibujo. ¡Una nueva especie para el catálogo!";reveal.scrollIntoView({behavior:"smooth",block:"nearest"});});
 reveal.querySelector(".cabinet-collect").addEventListener("click",()=>{const input=reveal.querySelector(".creature-naming"),base=reveal.querySelector(".creature-name").textContent,name=input.value.trim()||base,key=reveal.dataset.key;if(collected.some(c=>c.key===key)){note.textContent="Esta combinación ya está en el bestiario. ¡Prueba otra especie!";return;}const description=reveal.querySelector(".creature-description").textContent,icon=reveal.dataset.icon;collected.push({key,name,icon,description});const list=section.querySelector(".bestiary-list");list.querySelector(".bestiary-empty")?.remove();const entry=document.createElement("article");entry.className="bestiary-entry";const emblem=document.createElement("span");emblem.textContent=icon;const copy=document.createElement("div"),title=document.createElement("strong"),desc=document.createElement("p");title.textContent=name;desc.textContent=description;copy.append(title,desc);entry.append(emblem,copy);list.append(entry);section.querySelector(".bestiary-count").textContent=`${collected.length} ${collected.length===1?"especie":"especies"}`;reveal.hidden=true;note.textContent=`«${name}». Farid la ha incorporado a su cuaderno de campo.`;Object.keys(selected).forEach(k=>selected[k]=null);section.querySelectorAll(".cabinet-pieces button").forEach(b=>{b.classList.remove("picked");b.setAttribute("aria-pressed","false");});refresh();});
 host.append(section);refresh();
}
const OPENING_QUEUE_KEY="las-veinticinco-noches:opening-queue:v2";
let openingFlushPromise=null;
function openingUuid(){
  if(globalThis.crypto?.randomUUID)return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{
    const r=Math.random()*16|0;return (c==="x"?r:(r&3|8)).toString(16);
  });
}
function readOpeningQueue(){
  try{const q=JSON.parse(localStorage.getItem(OPENING_QUEUE_KEY)||"[]");return Array.isArray(q)?q:[];}catch{return [];}
}
function writeOpeningQueue(q){
  try{localStorage.setItem(OPENING_QUEUE_KEY,JSON.stringify(q));}
  catch(error){console.warn("No se pudo guardar la cola de aperturas:",error);}
}
function queueStoryOpening(day){
  const n=Number(day);
  if(!Number.isInteger(n)||n<1||n>25)return;
  const q=readOpeningQueue();
  q.push({event_id:openingUuid(),day_number:n,created_at:new Date().toISOString()});
  writeOpeningQueue(q);
  void flushOpeningQueue();
}
async function flushOpeningQueue(){
  if(openingFlushPromise)return openingFlushPromise;
  openingFlushPromise=(async()=>{
    let q=readOpeningQueue();
    while(q.length){
      const event=q[0];
      try{
        const response=await fetch(FUNCTION_URL,{
          method:"POST",
          headers:{"Content-Type":"application/json","apikey":PUBLIC_KEY},
          body:JSON.stringify({action:"record-opening",day_number:event.day_number,event_id:event.event_id}),
          keepalive:true
        });
        const data=await response.json().catch(()=>({}));
        if(!response.ok||!data.ok)throw new Error(data.error||`Error HTTP ${response.status}`);
        q=q.slice(1);writeOpeningQueue(q);
        document.dispatchEvent(new CustomEvent("opening-recorded",{detail:{day_number:event.day_number,pending:q.length}}));
      }catch(error){
        console.warn("Apertura pendiente de sincronización:",error?.message||error);
        document.dispatchEvent(new CustomEvent("opening-pending",{detail:{pending:q.length,error:error?.message||"Error de conexión"}}));
        break;
      }
    }
  })().finally(()=>{openingFlushPromise=null;});
  return openingFlushPromise;
}
window.addEventListener("online",()=>void flushOpeningQueue());
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")void flushOpeningQueue();});
async function openStory(story, recordOpening=true){
  currentReadingStory=story;
  if(recordOpening)queueStoryOpening(story.day_number);
  $("story-day").textContent=`Puerta ${pad(story.day_number)} · ${story.act||"Un relato"}`;
  $("story-title").textContent=story.title;$("story-act").textContent="";
  const copy=$("story-copy");copy.innerHTML=safeStoryHtml(story.body||"Esta puerta ya está abierta, pero Mehmed todavía no ha terminado de copiar su historia.");
  renderLetter($("story-letter"),story.letter_html,story.letter_image_url,story.letter_style);
  const game=minigameConfigs[story.day_number],gameHost=$("story-minigame");
  if(game?.enabled&&game.scenario_key==="day3_annotations")resetAnnotationGame(gameHost,true);
  else if(game?.enabled&&game.scenario_key==="day4_gazelle_audit")resetGazelleGame(gameHost,true);
  else if(game?.enabled&&game.scenario_key==="day5_sinjar_measurement")resetSinjarGame(gameHost,true);
  else if(game?.enabled&&game.scenario_key==="day6_rima21_reveal")resetRima21Game(gameHost,true);
  else gameHost.replaceChildren();
  if(story.image_url){
    const img=document.createElement("img");img.src=story.image_url;img.alt="";img.loading="lazy";img.referrerPolicy="no-referrer";copy.prepend(img);
  }
  const previous=availableStories.find(s=>s.day_number===story.day_number-1);
  const wrap=$("previous-synopsis-wrap"),panel=$("previous-synopsis"),toggle=$("previous-synopsis-toggle");
  if(previous && previous.synopsis && story.day_number>1){
    wrap.classList.remove("hidden");panel.classList.add("hidden");panel.textContent=previous.synopsis;
    toggle.textContent=`☷ Sinopsis del día ${previous.day_number}`;toggle.setAttribute("aria-expanded","false");
  }else{wrap.classList.add("hidden");panel.classList.add("hidden");panel.textContent="";}
  const ordered=availableStories.filter(s=>s.body&&s.title).sort((a,b)=>a.day_number-b.day_number);
  const index=ordered.findIndex(s=>s.day_number===story.day_number);
  const prev=index>0?ordered[index-1]:null,next=index>=0&&index<ordered.length-1?ordered[index+1]:null;
  $("story-prev").disabled=!prev;$("story-next").disabled=!next;
  $("story-prev").onclick=()=>{if(prev)openStory(prev,true);};
  $("story-next").onclick=()=>{if(next)openStory(next,true);};
  showModal("story-modal");
}
$("previous-synopsis-toggle").addEventListener("click",()=>{
 const panel=$("previous-synopsis"),toggle=$("previous-synopsis-toggle");
 const opening=panel.classList.contains("hidden");
 panel.classList.toggle("hidden",!opening);toggle.setAttribute("aria-expanded",String(opening));
});
$("editor-key").addEventListener("click",()=>{showModal("editor-modal");if(editorToken)loadEditor();});
async function editorRequest(action,extra={}){
  const res=await fetch(FUNCTION_URL,{method:"POST",headers:{"Content-Type":"application/json","apikey":PUBLIC_KEY,...(editorToken?{"Authorization":`Bearer ${editorToken}`}:{})},body:JSON.stringify({action,...extra})});
  const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"No se pudo completar la operación.");return data;
}
$("login-form").addEventListener("submit",async e=>{
  e.preventDefault();$("login-error").textContent="";
  try{const r=await editorRequest("login",{key:$("editor-password").value});editorToken=r.token;sessionStorage.setItem("editor-session",editorToken);$("editor-password").value="";await loadEditor();}
  catch(err){$("login-error").textContent=err.message;}
});
async function loadEditor(){
  try{
    const r=await editorRequest("list");
    editorStories=(r.stories||[]).sort((a,b)=>a.day_number-b.day_number);
    minigameConfigs=Object.fromEntries((r.minigames||[]).map(g=>[g.day_number,g]));
    $("editor-login").classList.add("hidden");
    $("editor-workspace").classList.remove("hidden");
    if(!editorStories.some(s=>s.day_number===selectedDay))selectedDay=1;
    renderEditorDoorList();fillEditor();
  }catch(err){
    if(/sesión|caducada/i.test(err.message))logoutEditor();
    else $("login-error").textContent=err.message;
  }
}
function renderEditorDoorList(){
  const host=$("editor-door-list");host.replaceChildren();
  for(let day=1;day<=25;day++){
    const s=editorStories.find(x=>x.day_number===day);
    const button=document.createElement("button");button.type="button";button.className="editor-door"+(day===selectedDay?" active":"");
    const num=document.createElement("span");num.className="door-num";num.textContent=pad(day);
    const title=document.createElement("span");title.className="editor-door-title";title.textContent=s?.title||"Sin título";
    const state=document.createElement("span");state.className="door-state";
    state.textContent=!s?"—":(s.is_published?(s.opens_at&&new Date(s.opens_at)>new Date()?"◷":"✧"):"✎");
    button.append(num,title,state);
    button.addEventListener("click",()=>{selectedDay=day;renderEditorDoorList();fillEditor();});
    host.append(button);
  }
}
function fillEditor(){
  const s=editorStories.find(x=>x.day_number===selectedDay);if(!s)return;
  $("edit-title").value=s.title||"";$("edit-act").value=s.act||"";$("edit-synopsis").value=s.synopsis||"";$("edit-body").innerHTML=s.body||"";
  $("edit-image").value=s.image_url||"";setImagePreview(s.image_url||"");$("image-file").value="";
  $("edit-letter").innerHTML=s.letter_html||"";$("edit-letter-style").value=s.letter_style||"parchment";$("edit-letter-image").value=s.letter_image_url||"";setLetterImagePreview(s.letter_image_url||"");$("letter-image-file").value="";
  $("edit-opens").value=toLocalInput(s.opens_at);$("edit-published").checked=!!s.is_published;$("save-status").textContent="";$("edit-minigame").value=minigameConfigs[selectedDay]?.scenario_key||"";$("minigame-config").classList.remove("hidden");const selectedScenario=$("edit-minigame").value;$("minigame-note").textContent=selectedScenario==="day3_annotations"?"La página olvidada · Día 3. Reconocer la frase que Mehmed conservó.":selectedScenario==="day4_gazelle_audit"?"Escenario 4 · Fe de erratas. Combinar piezas, descubrir criaturas y crear un bestiario propio.":selectedScenario==="day5_sinjar_measurement"?"Escenario 5 · La medida del mundo. Mover el Sol, observar una sombra y comparar dos mediciones.":selectedScenario==="day6_rima21_reveal"?"Escenario 6 · El poema escondido. Acercar a la lámpara una hoja cosida entre las páginas.":"Puedes asociar un escenario a esta jornada o dejar este campo sin seleccionar.";
}

$("edit-minigame").addEventListener("change",()=>{const scenario=$("edit-minigame").value;$("minigame-note").textContent=scenario==="day3_annotations"?"La página olvidada · Día 3. Reconocer la frase que Mehmed conservó.":scenario==="day4_gazelle_audit"?"Escenario 4 · Fe de erratas. Combinar piezas, descubrir criaturas y crear un bestiario propio.":scenario==="day5_sinjar_measurement"?"Escenario 5 · La medida del mundo. Mover el Sol, observar una sombra y comparar dos mediciones.":scenario==="day6_rima21_reveal"?"Escenario 6 · El poema escondido. Acercar a la lámpara una hoja cosida entre las páginas.":"Puedes asociar un escenario a esta jornada o dejar este campo sin seleccionar.";});

function setImagePreview(url){
 const wrap=$("image-preview-wrap"),img=$("image-preview");
 if(url){img.src=url;wrap.classList.remove("hidden");img.onerror=()=>wrap.classList.add("hidden");}
 else{img.removeAttribute("src");wrap.classList.add("hidden");}
}
$("edit-image").addEventListener("input",e=>setImagePreview(e.target.value.trim()));
$("choose-image").addEventListener("click",()=>$("image-file").click());
$("image-file").addEventListener("change",async e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){ $("save-status").textContent="Formato no admitido. Usa JPG, PNG, WebP o GIF.";e.target.value="";return; }
 if(file.size>8*1024*1024){ $("save-status").textContent="La imagen supera los 8 MB.";e.target.value="";return; }
 $("save-status").textContent="Subiendo imagen…";
 try{
  const result=await editorUploadImage(file);
  $("edit-image").value=result.url;setImagePreview(result.url);
  $("save-status").textContent="Imagen subida. Guarda los cambios para vincularla a esta historia.";
 }catch(err){$("save-status").textContent=err.message;e.target.value="";}
});
$("remove-image").addEventListener("click",()=>{$("edit-image").value="";$("image-file").value="";setImagePreview("");});
async function editorUploadImage(file){
 const form=new FormData();form.append("action","upload-image");form.append("day_number",String(selectedDay));form.append("file",file);
 const res=await fetch(FUNCTION_URL,{method:"POST",headers:{"apikey":PUBLIC_KEY,...(editorToken?{"Authorization":`Bearer ${editorToken}`}:{})},body:form});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"No se pudo subir la imagen.");return data;
}

document.querySelectorAll(".letter-rich-editor [data-letter-command]").forEach(button=>button.addEventListener("click",()=>{$("edit-letter").focus();document.execCommand(button.dataset.letterCommand,false,null);}));
$("letter-format-block").addEventListener("change",e=>{$("edit-letter").focus();document.execCommand("formatBlock",false,e.target.value);});
function setLetterImagePreview(url){const wrap=$("letter-image-preview-wrap"),img=$("letter-image-preview");if(url){img.src=url;wrap.classList.remove("hidden");img.onerror=()=>wrap.classList.add("hidden");}else{img.removeAttribute("src");wrap.classList.add("hidden");}}
$("edit-letter-image").addEventListener("input",e=>setLetterImagePreview(e.target.value.trim()));
$("choose-letter-image").addEventListener("click",()=>$("letter-image-file").click());
$("letter-image-file").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)||file.size>8*1024*1024){$("save-status").textContent="Usa JPG, PNG, WebP o GIF de hasta 8 MB.";e.target.value="";return;}$("save-status").textContent="Subiendo imagen de la carta…";try{const result=await editorUploadImage(file);$("edit-letter-image").value=result.url;setLetterImagePreview(result.url);$("save-status").textContent="Imagen de la carta subida. Guarda los cambios para vincularla.";}catch(err){$("save-status").textContent=err.message;e.target.value="";}});
$("remove-letter-image").addEventListener("click",()=>{$("edit-letter-image").value="";$("letter-image-file").value="";setLetterImagePreview("");});

document.querySelectorAll(".rich-toolbar [data-command]").forEach(button=>{
 button.addEventListener("click",()=>{
  $("edit-body").focus();
  document.execCommand(button.dataset.command,false,null);
 });
});
$("format-block").addEventListener("change",e=>{
 $("edit-body").focus();
 document.execCommand("formatBlock",false,e.target.value);
});
let previewStories=[];let previewIndex=0;
function renderAuthorPreview(story){
  $("preview-day").textContent=`Puerta ${pad(story.day_number)}`;
  $("reader-preview-title").textContent=story.title||"Una historia de Mehmed";
  $("preview-act").textContent=story.act||"";
  const copy=$("preview-copy");copy.innerHTML=safeStoryHtml(story.body||"<p>El relato aparecerá aquí cuando comiences a escribirlo…</p>");
  if(story.image_url){const img=document.createElement("img");img.src=story.image_url;img.alt="Ilustración del relato";img.loading="lazy";copy.prepend(img);}
  renderLetter($("preview-letter"),story.letter_html,story.letter_image_url,story.letter_style);
  const previewGame=$("preview-minigame"),scenario=$("edit-minigame").value;
  if(scenario==="day3_annotations")resetAnnotationGame(previewGame,true);
  else if(scenario==="day4_gazelle_audit")resetGazelleGame(previewGame,true);
  else if(scenario==="day5_sinjar_measurement")resetSinjarGame(previewGame,true);
  else if(scenario==="day6_rima21_reveal")resetRima21Game(previewGame,true);
  else previewGame.replaceChildren();
  const previous=editorStories.find(s=>s.day_number===story.day_number-1&&s.is_published&&s.synopsis);
  const wrap=$("preview-synopsis-wrap"),panel=$("preview-synopsis"),toggle=$("preview-synopsis-toggle");
  if(previous){wrap.classList.remove("hidden");panel.classList.add("hidden");panel.textContent=previous.synopsis;toggle.textContent=`☷ Sinopsis del día ${previous.day_number}`;toggle.setAttribute("aria-expanded","false");}else{wrap.classList.add("hidden");panel.classList.add("hidden");}
  $("preview-prev").disabled=previewIndex<=0;$("preview-next").disabled=previewIndex>=previewStories.length-1;
}
$("preview-prev").addEventListener("click",()=>{if(previewIndex>0)renderAuthorPreview(previewStories[--previewIndex]);});
$("preview-next").addEventListener("click",()=>{if(previewIndex<previewStories.length-1)renderAuthorPreview(previewStories[++previewIndex]);});
$("preview-synopsis-toggle").addEventListener("click",()=>{const p=$("preview-synopsis"),b=$("preview-synopsis-toggle"),open=p.classList.contains("hidden");p.classList.toggle("hidden",!open);b.setAttribute("aria-expanded",String(open));});
$("reader-preview-button").addEventListener("click",()=>{
  const current={day_number:selectedDay,title:$("edit-title").value.trim()||"Una historia de Mehmed",act:$("edit-act").value.trim(),body:$("edit-body").innerHTML,image_url:$("edit-image").value.trim(),letter_html:$("edit-letter").innerHTML,letter_image_url:$("edit-letter-image").value.trim(),letter_style:$("edit-letter-style").value};
  previewStories=editorStories.filter(s=>s.is_published&&s.title&&s.body).filter(s=>s.day_number!==selectedDay).concat([current]).sort((a,b)=>a.day_number-b.day_number);
  previewIndex=previewStories.findIndex(s=>s.day_number===selectedDay);renderAuthorPreview(previewStories[previewIndex]);showModal("reader-preview-modal");
});

$("story-form").addEventListener("submit",async e=>{
  e.preventDefault();$("save-status").textContent="Guardando…";
  try{
    const opensAt=localInputToIso($("edit-opens").value);
    const r=await editorRequest("save",{day_number:selectedDay,title:$("edit-title").value,act:$("edit-act").value,synopsis:$("edit-synopsis").value,body:$("edit-body").innerHTML,image_url:$("edit-image").value||null,letter_html:$("edit-letter").innerHTML,letter_image_url:$("edit-letter-image").value||null,letter_style:$("edit-letter-style").value,opens_at:opensAt,is_published:$("edit-published").checked});
    editorStories=editorStories.map(s=>s.day_number===selectedDay?r.story:s);renderEditorDoorList();
    {const scenario=$("edit-minigame").value;await editorRequest("save-minigame",{day_number:selectedDay,scenario_key:scenario,enabled:!!scenario});if(scenario)minigameConfigs[selectedDay]={day_number:selectedDay,scenario_key:scenario,enabled:true};else delete minigameConfigs[selectedDay];}
    $("save-status").textContent="La puerta se ha guardado correctamente.";await loadCalendar();
  }catch(err){$("save-status").textContent=err.message;}
});
$("show-openings").addEventListener("click",async()=>{
  const panel=$("openings-panel");panel.classList.toggle("hidden");if(panel.classList.contains("hidden"))return;
  const list=$("openings-list");list.textContent="Consultando…";
  try{
    const r=await editorRequest("openings");list.replaceChildren();
    if(!r.openings?.length){list.textContent="Todavía no se ha abierto ninguna puerta.";return;}
    const summary=document.createElement("div");summary.className="opening-summary";
    const counts=new Map();for(const item of r.openings)counts.set(item.day_number,(counts.get(item.day_number)||0)+1);
    const total=document.createElement("strong");total.textContent=`${r.openings.length} aperturas registradas`;
    const days=document.createElement("span");days.textContent=`${counts.size} puertas visitadas`;
    summary.append(total,days);list.append(summary);
    const grouped=document.createElement("div");grouped.className="opening-counts";
    [...counts.entries()].sort((a,b)=>a[0]-b[0]).forEach(([day,count])=>{const badge=document.createElement("span");badge.className="opening-count";badge.textContent=`Puerta ${pad(day)} · ${count}`;grouped.append(badge);});
    list.append(grouped);
    const heading=document.createElement("h4");heading.textContent="Actividad reciente";list.append(heading);
    for(const o of r.openings){const row=document.createElement("div");row.className="opening-row";const day=document.createElement("strong");day.textContent=`Puerta ${pad(o.day_number)}`;const date=document.createElement("span");const stamp=new Date(o.opened_at);date.textContent=Number.isNaN(stamp.getTime())?"Fecha no disponible":dateLabel(stamp);row.append(day,date);list.append(row);}
  }catch(err){list.textContent=err.message;}
});
function logoutEditor(){editorToken="";sessionStorage.removeItem("editor-session");$("editor-workspace").classList.add("hidden");$("editor-login").classList.remove("hidden");$("login-error").textContent="La sesión se ha cerrado.";}
$("editor-logout").addEventListener("click",logoutEditor);
async function unlockReader(){
  $("reader-gate").classList.add("hidden");document.body.classList.remove("reader-locked");
  await loadCalendar();
}
$("reader-login-form").addEventListener("submit",async e=>{
  e.preventDefault();const button=e.currentTarget.querySelector("button[type=submit]");button.disabled=true;$("reader-login-error").textContent="Comprobando la clave…";
  try{const res=await fetch(FUNCTION_URL,{method:"POST",headers:{"Content-Type":"application/json","apikey":PUBLIC_KEY},body:JSON.stringify({action:"reader-login",key:$("reader-password").value})});const data=await res.json().catch(()=>({}));if(!res.ok||!data.token)throw new Error(data.error||"La clave no es correcta.");readerToken=data.token;sessionStorage.setItem("reader-session",readerToken);$("reader-password").value="";$("reader-login-error").textContent="";await unlockReader();}
  catch(err){$("reader-login-error").textContent=err.message;}
  finally{button.disabled=false;}
});
function readerSessionIsValid(token){try{const part=token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");const payload=JSON.parse(atob(part+"=".repeat((4-part.length%4)%4)));return payload.role==="reader"&&Number(payload.exp)>Math.floor(Date.now()/1000);}catch{return false;}}
if(readerSessionIsValid(readerToken)){unlockReader();}else{readerToken="";sessionStorage.removeItem("reader-session");$("reader-gate").classList.remove("hidden");document.body.classList.add("reader-locked");}
