import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL = "https://dbmgznabzkrefmkruglr.supabase.co";
const PUBLIC_KEY = "sb_publishable_-G67yTfIxDqLaLJS5XFgTA_e8ADvn3h";
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/editor-desk`;
const supabase = createClient(SUPABASE_URL, PUBLIC_KEY);
const $ = id => document.getElementById(id);
let availableStories = [], editorStories = [], selectedDay = 1, currentReadingStory = null, minigameConfigs = {};
let editorToken = sessionStorage.getItem("editor-session") || "";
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
    const {data,error}=await supabase.from("stories").select("day_number,title,act,synopsis,body,image_url,opens_at").order("day_number");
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
function resetGazelleGame(host,enabled){
 host.replaceChildren();if(!enabled)return;
 const section=document.createElement("section");section.className="annotation-game gazelle-game";
 section.innerHTML=`<p class="game-eyebrow">Escenario 4 · Fe de erratas · Gabinete de Farid</p><h3>El gabinete de las criaturas extraordinarias</h3><p class="game-intro">Farid ibn Salim ha decidido ampliar su tratado. Tres viajeros le han hablado de criaturas difíciles de clasificar. Ayúdale a descubrir qué peculiaridad esconde cada una. No hace falta juzgarlas: basta con seguir las pistas.</p><div class="gazelle-cards">
 <article class="gazelle-card" data-creature="bird"><span class="gazelle-number">I</span><div><h4>El pájaro de las resonancias</h4><p>En el puesto de agua repitió con exactitud la llamada de un aguador que había pasado la víspera. El hombre regresó siguiendo su propia voz.</p></div><div class="gazelle-choice" aria-label="¿Qué peculiaridad tiene el pájaro?"><button type="button" data-value="weather">Anuncia los cambios del tiempo.</button><button type="button" data-value="echo" data-correct="true">Guarda sonidos y los devuelve cuando hacen falta.</button><button type="button" data-value="animals">Solo sabe imitar a otros animales.</button></div><p class="gazelle-note" aria-live="polite"></p></article>
 <article class="gazelle-card" data-creature="fox"><span class="gazelle-number">II</span><div><h4>El zorro de las horas torcidas</h4><p>Nunca aparece cuando los pastores lo esperan. Sin embargo, suele dejarse ver poco antes de que cambie el tiempo; parece detenerse a escuchar el aire.</p></div><div class="gazelle-choice" aria-label="¿Qué ha aprendido el zorro?"><button type="button" data-value="wind" data-correct="true">A leer el viento y las nubes antes de que llegue la lluvia.</button><button type="button" data-value="food">A esperar a que los demás abandonen sus provisiones.</button><button type="button" data-value="shortcuts">A encontrar atajos, aunque a veces se pierde.</button></div><p class="gazelle-note" aria-live="polite"></p></article>
 <article class="gazelle-card" data-creature="tortoise"><span class="gazelle-number">III</span><div><h4>La tortuga de los caminos variables</h4><p>Jamás repite recorrido. Un pastor siguió sus huellas y descubrió que todas rodeaban terrenos secos hasta reunirse junto a pequeñas charcas ocultas.</p></div><div class="gazelle-choice" aria-label="¿Qué busca la tortuga?"><button type="button" data-value="shade">Busca siempre el lugar con más sombra.</button><button type="button" data-value="water" data-correct="true">Sigue señales de humedad y encuentra agua bajo el terreno.</button><button type="button" data-value="nest">Regresa a los lugares donde otras tortugas hicieron sus nidos.</button></div><p class="gazelle-note" aria-live="polite"></p></article>
 </div><p class="gazelle-feedback" aria-live="polite">Tres criaturas, tres pistas. Farid espera tus observaciones.</p>`;
 const explanations={
  bird:"Exactamente. No predice el futuro: conserva lo que ha oído. Farid ha anotado que convendría no discutir secretos cerca de este pájaro.",
  fox:"Así es. El zorro parece escuchar cambios que los demás todavía no perciben. Su impuntualidad quizá sea, sencillamente, una previsión meteorológica bastante peculiar.",
  tortoise:"Encontrado. La tortuga no cambia de dirección por capricho: sigue rastros de humedad y acaba señalando fuentes de agua que nadie había advertido."
 };
 const cards=[...section.querySelectorAll(".gazelle-card")];
 cards.forEach(card=>card.querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>{
  if(card.dataset.completed==="true")return;
  card.querySelectorAll("button").forEach(b=>b.classList.toggle("selected",b===btn));
  const note=card.querySelector(".gazelle-note");
  if(btn.dataset.correct==="true"){
   card.dataset.completed="true";note.textContent=explanations[card.dataset.creature];
   card.querySelectorAll("button").forEach(b=>b.disabled=true);
  }else{
   note.textContent=card.dataset.creature==="bird"?"Farid acerca el oído al puesto de agua. La pista está en lo que el pájaro hizo con una voz del día anterior.":card.dataset.creature==="fox"?"El pastor recuerda que el zorro aparece antes de que cambie el cielo. Quizá no llegue tarde: quizá los demás miran el reloj y él mira otra cosa.":"Observa el dibujo de las huellas: no se acercan a los árboles ni a los refugios, sino que rodean la tierra reseca.";
  }
  const count=cards.filter(c=>c.dataset.completed==="true").length,feedback=section.querySelector(".gazelle-feedback");
  if(count===3){feedback.textContent="Catálogo ampliado. El pájaro guarda ecos, el zorro escucha el tiempo y la tortuga encuentra agua. Farid ha decidido retirar la palabra «torpe» de la portada. Asegura que era demasiado larga para el nuevo título.";}
  else feedback.textContent=count?`Farid ya tiene ${count} de las 3 fichas resueltas. Las demás criaturas todavía guardan sus secretos.`:"Una observación anotada. Sigue con las otras criaturas cuando quieras.";
 })));host.append(section);
}
async function openStory(story, recordOpening=true){
  currentReadingStory=story;
  if(recordOpening){const {error}=await supabase.from("story_openings").insert({day_number:story.day_number});if(error)console.warn("No se pudo registrar la apertura:",error.message);}
  $("story-day").textContent=`Puerta ${pad(story.day_number)} · ${story.act||"Un relato"}`;
  $("story-title").textContent=story.title;$("story-act").textContent="";
  const copy=$("story-copy");copy.innerHTML=safeStoryHtml(story.body||"Esta puerta ya está abierta, pero Mehmed todavía no ha terminado de copiar su historia.");
  const game=minigameConfigs[story.day_number],gameHost=$("story-minigame");
  if(game?.enabled&&game.scenario_key==="day3_annotations")resetAnnotationGame(gameHost,true);
  else if(game?.enabled&&game.scenario_key==="day4_gazelle_audit")resetGazelleGame(gameHost,true);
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
  $("story-prev").onclick=()=>{if(prev)openStory(prev,false);};
  $("story-next").onclick=()=>{if(next)openStory(next,false);};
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
  $("edit-image").value=s.image_url||"";setImagePreview(s.image_url||"");$("image-file").value="";$("edit-opens").value=toLocalInput(s.opens_at);$("edit-published").checked=!!s.is_published;$("save-status").textContent="";$("edit-minigame").value=minigameConfigs[selectedDay]?.scenario_key||"";$("minigame-config").classList.remove("hidden");const selectedScenario=$("edit-minigame").value;$("minigame-note").textContent=selectedScenario==="day3_annotations"?"La página olvidada · Día 3. Reconocer la frase que Mehmed conservó.":selectedScenario==="day4_gazelle_audit"?"Escenario 4 · Fe de erratas. Explorar las peculiaridades de tres criaturas extraordinarias.":"Puedes asociar un escenario a esta jornada o dejar este campo sin seleccionar.";
}

$("edit-minigame").addEventListener("change",()=>{const scenario=$("edit-minigame").value;$("minigame-note").textContent=scenario==="day3_annotations"?"La página olvidada · Día 3. Reconocer la frase que Mehmed conservó.":scenario==="day4_gazelle_audit"?"Escenario 4 · Fe de erratas. Explorar las peculiaridades de tres criaturas extraordinarias.":"Puedes asociar un escenario a esta jornada o dejar este campo sin seleccionar.";});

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
  const previewGame=$("preview-minigame"),scenario=$("edit-minigame").value;
  if(scenario==="day3_annotations")resetAnnotationGame(previewGame,true);
  else if(scenario==="day4_gazelle_audit")resetGazelleGame(previewGame,true);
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
  const current={day_number:selectedDay,title:$("edit-title").value.trim()||"Una historia de Mehmed",act:$("edit-act").value.trim(),body:$("edit-body").innerHTML,image_url:$("edit-image").value.trim()};
  previewStories=editorStories.filter(s=>s.is_published&&s.title&&s.body).filter(s=>s.day_number!==selectedDay).concat([current]).sort((a,b)=>a.day_number-b.day_number);
  previewIndex=previewStories.findIndex(s=>s.day_number===selectedDay);renderAuthorPreview(previewStories[previewIndex]);showModal("reader-preview-modal");
});

$("story-form").addEventListener("submit",async e=>{
  e.preventDefault();$("save-status").textContent="Guardando…";
  try{
    const opensAt=localInputToIso($("edit-opens").value);
    const r=await editorRequest("save",{day_number:selectedDay,title:$("edit-title").value,act:$("edit-act").value,synopsis:$("edit-synopsis").value,body:$("edit-body").innerHTML,image_url:$("edit-image").value||null,opens_at:opensAt,is_published:$("edit-published").checked});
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
    if(!r.openings.length){list.textContent="Todavía no se ha abierto ninguna puerta.";return;}
    for(const o of r.openings){const row=document.createElement("div");row.className="opening-row";const day=document.createElement("strong");day.textContent=`Puerta ${pad(o.day_number)}`;const date=document.createElement("span");date.textContent=dateLabel(o.opened_at);row.append(day,date);list.append(row);}
  }catch(err){list.textContent=err.message;}
});
function logoutEditor(){editorToken="";sessionStorage.removeItem("editor-session");$("editor-workspace").classList.add("hidden");$("editor-login").classList.remove("hidden");$("login-error").textContent="La sesión se ha cerrado.";}
$("editor-logout").addEventListener("click",logoutEditor);
loadCalendar();