"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY="quantum-roadmap-v1-"+edition, fresh=()=>({version:1,edition,done:{},stock:{},target:{},notes:{},calc:{},stage:"kits",view:"roadmap"});
let state=fresh(), storageOK=true;
const numeric=v=>Number.isFinite(Number(v))&&Number(v)>=0?Math.min(1e9,Math.floor(Number(v))):0;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function normalize(raw){
 const s=fresh();
 if(!raw||raw.version!==1)throw Error("Неподдерживаемая версия файла");
 if(raw.edition&&raw.edition!==edition)throw Error("Эта копия относится к другой сборке");
 for(const k of ["done","stock","target","notes","calc"])if(raw[k]&&typeof raw[k]==="object"&&!Array.isArray(raw[k]))s[k]=Object.fromEntries(Object.entries(raw[k]).filter(([key])=>!["__proto__","constructor","prototype"].includes(key)));
 if(stages.some(x=>x.id===raw.stage))s.stage=raw.stage;
 if(["roadmap","stock","calc","guide"].includes(raw.view))s.view=raw.view;
 return s;
}
try{const raw=localStorage.getItem(KEY);if(raw)state=normalize(JSON.parse(raw));}catch(e){storageOK=false;}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;$("#save-state").innerHTML="<i></i> Сохранено локально";}catch(e){storageOK=false;$("#save-state").textContent="Не удалось сохранить — сделай копию";}};
if(!storageOK)$("#save-state").textContent="Проверь локальное сохранение";
const allTasks=stages.flatMap(stage=>stage.groups.flatMap((g,gi)=>g[1].map(([title,desc,key],ti)=>({id:`${stage.id}-${gi}-${key??ti}`,stage:stage.id,title,desc,group:g[0]}))));
const tasksOf=id=>allTasks.filter(t=>t.stage===id), completed=id=>state.done[id]===true, stageStats=id=>{let ts=tasksOf(id),n=ts.filter(t=>completed(t.id)).length;return {n,total:ts.length,p:Math.round(n/ts.length*100)}};
const armor=[{label:"Шлем",task:"quantum-0-1",symbol:"▣",key:"helmet"},{label:"Нагрудник",task:"quantum-0-0",symbol:"◆",key:"chest"},{label:"Поножи",task:"quantum-0-2",symbol:"Ⅱ",key:"legs"},{label:"Ботинки",task:"quantum-0-3",symbol:"▰",key:"boots"}];
const firstIncomplete=()=>stages.find(s=>stageStats(s.id).p!==100)||stages.at(-1);
let filter="all", query="", stockOnly=false;
function renderStats(){
 let n=allTasks.filter(t=>completed(t.id)).length,p=Math.round(n/allTasks.length*100);
 $("#percent").textContent=p+"%";$("#done-count").textContent=n+" / "+allTasks.length+" задач";$("#overall-bar").style.width=p+"%";
 $("#stage-count").textContent=stages.filter(s=>stageStats(s.id).p===100).length+" / "+stages.length;
 $("#current-meta").textContent=p===100?"Маршрут завершён":"Далее: "+firstIncomplete().name;
 $("#armor-count").textContent=armor.filter(a=>completed(a.task)).length+" / 4";
 $("#armor-icons").innerHTML=armor.map(a=>'<i class="'+(completed(a.task)?"on":"")+'" title="'+a.label+'">'+a.symbol+'</i>').join("");
 $("#side-count").textContent=stages.length;
 $("#stage-list").innerHTML=stages.map((s,i)=>{let {p,n,total}=stageStats(s.id);return '<button class="stage-nav '+(state.stage===s.id?"current ":"")+(p===100?"complete":"")+'" data-stage="'+s.id+'" '+(state.stage===s.id?'aria-current="step"':'')+'><span class="stage-symbol">'+(p===100?"✓":s.icon)+'</span><span class="stage-nav-text"><span class="stage-nav-title">'+(i+1)+'. '+esc(s.name)+'</span><span class="stage-nav-meta">'+n+' / '+total+' задач</span></span><span class="stage-percent">'+p+'%</span></button>';}).join("");
}
function resourceID(s,i){return s.id+":"+(s.resources[i][2]??i);}
function resourceLocation(id){
 const [stageId]=id.split(":");
 const stage=stages.find(s=>s.id===stageId);
 return [stage,stage.resources.findIndex((_,i)=>resourceID(stage,i)===id)];
}
function goal(s,i){let id=resourceID(s,i);return Object.hasOwn(state.target,id)?numeric(state.target[id]):s.resources[i][1];}
function stock(s,i){return numeric(state.stock[resourceID(s,i)]);}
function resourceHTML(s,i){
 let id=resourceID(s,i),name=s.resources[i][0],g=goal(s,i),n=stock(s,i),p=g===0?100:Math.min(100,n/g*100);
 return '<div class="resource '+(n>=g?"ready":"")+'" data-resource="'+id+'"><div class="resource-title">'+esc(name)+'</div><div class="resource-fields"><label>Есть<input aria-label="'+esc(name)+' — есть" class="qty" type="number" min="0" max="1000000000" inputmode="numeric" data-stock="'+id+'" value="'+n+'"></label><span>/</span><label>Цель<input aria-label="'+esc(name)+' — цель" type="number" min="0" max="1000000000" inputmode="numeric" data-target="'+id+'" value="'+g+'"></label><button data-fill="'+id+'" title="Отметить целевое количество" type="button">'+(n>=g?"✓ Готово":"+ Всё")+'</button></div><div class="progressbar"><span style="width:'+p+'%"></span></div><div class="resource-status">'+(n>=g?"Цель достигнута":"Осталось "+(g-n).toLocaleString("ru-RU"))+'</div></div>';
}
const taskHTML=t=>'<label class="task '+(completed(t.id)?"checked":"")+'"><input type="checkbox" data-task="'+t.id+'" '+(completed(t.id)?"checked":"")+'><span><span class="task-title">'+esc(t.title)+'</span><span class="task-desc">'+esc(t.desc)+'</span></span></label>';
const passes=t=>(filter==="all"||(filter==="todo"&&!completed(t.id))||(filter==="done"&&completed(t.id)))&&(!query||[t.title,t.desc,t.group,stages.find(s=>s.id===t.stage).name].join(" ").toLowerCase().includes(query));
function renderStage(){
 if(query){
 let result=allTasks.filter(passes);
 $("#stage-content").innerHTML='<div class="callout">Поиск по всем этапам: '+result.length+' задач</div>'+stages.map(s=>{let ts=result.filter(t=>t.stage===s.id);return ts.length?'<div class="search-result"><div class="mini-heading"><h3>'+esc(s.name)+'</h3><button data-stage="'+s.id+'">Открыть этап</button></div>'+ts.map(taskHTML).join("")+'</div>':"";}).join("")+(result.length?"":'<div class="empty">Ничего не найдено.</div>');
 return;
 }
 const s=stages.find(x=>x.id===state.stage),i=stages.indexOf(s),{n,total,p}=stageStats(s.id);
 $("#stage-content").innerHTML='<article class="stage-card"><header class="stage-header"><div class="stage-kicker">Этап '+(i+1)+' из '+stages.length+' <span class="tag">'+esc(s.mod)+'</span></div><h2>'+esc(s.name)+'</h2><p>'+esc(s.desc)+'</p><div class="stage-prog"><div class="progressbar"><span style="width:'+p+'%"></span></div><span>'+n+' / '+total+' · '+p+'%</span></div></header><div class="stage-body">'+(s.resources.length?'<div class="mini-heading"><h3>Целевые запасы</h3><span>Есть / цель</span></div><div class="resource-grid">'+s.resources.map((_,j)=>resourceHTML(s,j)).join("")+'</div><p style="font-size:13px">Числа — ориентиры для этого этапа. Из кита, добычи или покупки — все источники засчитываются.</p>':"")+
 s.groups.map((g,gi)=>{let raw=tasksOf(s.id).filter(t=>t.id.startsWith(s.id+"-"+gi+"-"));let ts=raw.filter(passes);return ts.length?'<div class="group"><div class="group-header"><h3>'+esc(g[0])+'</h3><span>'+raw.filter(t=>completed(t.id)).length+' / '+raw.length+'</span></div>'+ts.map(taskHTML).join("")+'</div>':"";}).join("")+
 (!tasksOf(s.id).some(passes)?'<div class="empty">Нет задач с выбранным фильтром.</div>':"")+
 '<div class="notes"><label for="stage-note">Мои заметки</label><textarea id="stage-note" data-note="'+s.id+'" placeholder="Координаты, рецепты из NEI, что уже есть…">'+esc(state.notes[s.id]||"")+'</textarea></div><div class="outcome"><b>Результат этапа:</b> '+esc(s.outcome)+'</div><div class="stage-bottom">'+(i>0?'<button data-stage="'+stages[i-1].id+'">Предыдущий этап</button>':'<span></span>')+(i<stages.length-1?'<button class="primary" data-stage="'+stages[i+1].id+'">Следующий этап</button>':'<button class="primary" data-view="calc">Калькулятор NEI</button>')+'</div></div></article>';
}
function renderStock(){
 $("#all-stock").innerHTML=stages.map((s,i)=>{let indexes=s.resources.map((_,j)=>j).filter(j=>!stockOnly||stock(s,j)<goal(s,j));return indexes.length?'<div class="resource-group"><h3><span class="stage-symbol">'+s.icon+'</span>'+esc(s.name)+'</h3><div class="resource-grid">'+indexes.map(j=>resourceHTML(s,j)).join("")+'</div></div>':"";}).join("")||'<div class="empty">Все целевые запасы отмечены.</div>';
}
const field=(key,label,placeholder="NEI")=>'<label class="calc-field"><span>'+esc(label)+'</span><input type="number" min="0" max="1000000000" inputmode="numeric" aria-label="'+esc(label)+'" data-calc="'+key+'" value="'+esc(state.calc[key]??"")+'" placeholder="'+placeholder+'"></label>';
function renderCalc(){
 $("#calc-content").innerHTML='<div class="calc-grid"><article class="panel"><h3>Детали комплекта</h3><p>Введи число пластин на каждую часть. Отметка «Есть» синхронизируется с финальным этапом.</p><div class="calc-row calc-label"><span>Часть</span><span>Пластин</span><span>Есть</span></div>'+armor.map(a=>'<div class="calc-row"><b>'+a.label+'</b><input type="number" min="0" max="1000000000" aria-label="Пластин на '+a.label+'" placeholder="NEI" data-calc="'+a.key+'" value="'+esc(state.calc[a.key]??"")+'"><input type="checkbox" aria-label="'+a.label+' уже есть" data-task="'+a.task+'" '+(completed(a.task)?"checked":"")+'></div>').join("")+field("platesHave","Готовые иридиевые пластины","0")+'</article><article class="panel"><h3>Рецепт иридиевой пластины</h3><p>Количество ингредиентов на одну операцию крафта, включая выход.</p>'+field("plateYield","Пластин за крафт")+field("iridiumIn","Иридия на крафт")+field("alloyIn","Улучшенного сплава")+field("diamondIn","Алмазов")+field("iridiumHave","Иридия в запасе","0")+field("alloyHave","Сплава в запасе","0")+field("diamondHave","Алмазов в запасе","0")+'</article><article class="panel"><h3>Рецепт иридия из материи</h3><p>Если NEI показывает другой способ получения, оставь эти поля пустыми. Калькулятор считает только выбранный рецепт.</p>'+field("iridiumYield","Иридия за крафт")+field("matterIn","Материи на крафт")+field("matterHave","Материи в запасе","0")+'</article><article class="panel"><h3>Ещё нужно собрать</h3><div id="calc-results"></div><p>Прочие компоненты брони из NEI (нано, лапотроны, особые детали) учитывай в запасах и заметках.</p></article><article class="panel full-width"><h3>Особые требования сервера</h3><p>Запиши ингредиенты из NEI, которые не входят в базовый расчёт пластин.</p><textarea data-note="calc" placeholder="Например: шлем — дополнительные компоненты; нагрудник — особые кристаллы…">'+esc(state.notes.calc||"")+'</textarea></article></div>';
 calcResults();
}
function computeCalc(){
 const has=k=>state.calc[k]!==undefined&&state.calc[k]!==""&&Number.isFinite(Number(state.calc[k]))&&Number(state.calc[k])>=0, v=k=>numeric(state.calc[k]), waiting=armor.filter(a=>!completed(a.task));
 const total=waiting.every(a=>has(a.key))?waiting.reduce((sum,a)=>sum+v(a.key),0):null;
 const plates=total===null?null:Math.max(0,total-v("platesHave"));
 const crafts=plates===0?0:plates!==null&&has("plateYield")&&v("plateYield")>0?Math.ceil(plates/v("plateYield")):null;
 const deficit=(factor,have)=>crafts===0?0:crafts!==null&&has(factor)?Math.max(0,crafts*v(factor)-v(have)):null;
 const ir=deficit("iridiumIn","iridiumHave"),alloy=deficit("alloyIn","alloyHave"),diamond=deficit("diamondIn","diamondHave");
 const matter=ir===0?0:ir!==null&&has("iridiumYield")&&v("iridiumYield")>0&&has("matterIn")?Math.max(0,Math.ceil(ir/v("iridiumYield"))*v("matterIn")-v("matterHave")):null;
 return [["Пластин для оставшихся частей",total],["Пластин ещё нужно",plates],["Операций крафта пластин",crafts],["Иридия",ir],["Улучшенного сплава",alloy],["Алмазов",diamond],["Материи",matter]];
}
function calcResults(){let el=$("#calc-results");if(el)el.innerHTML=computeCalc().map(([name,value])=>'<div class="calc-result"><span>'+name+'</span><b>'+(value===null?'<span class="calc-label">Заполни NEI</span>':value.toLocaleString("ru-RU"))+'</b></div>').join("");}
const kits=kitLists[edition];
$("#kit-table").innerHTML=kits.map(k=>'<div class="kit-row"><code>/kit '+k[0]+'</code><span>'+k[1]+'</span></div>').join("");
function switchView(view,scroll=true){
 state.view=view;$$(".view").forEach(el=>el.classList.toggle("hidden",el.id!==view));$$(".view-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===view));if(view==="roadmap")renderStage();if(view==="stock")renderStock();if(view==="calc")renderCalc();save();if(scroll)document.querySelector(".view-tabs").scrollIntoView({block:"start",behavior:"smooth"});
}
function openStage(id,scroll=true){state.stage=id;query="";$("#search").value="";filter="all";$$(".filter").forEach(e=>e.classList.toggle("active",e.dataset.filter==="all"));renderStats();switchView("roadmap",scroll);if(scroll)requestAnimationFrame(()=>{$(".stage-nav.current")?.scrollIntoView({block:"nearest",inline:"nearest",behavior:"smooth"});});}
function rerenderVisible(){renderStats();if(state.view==="roadmap")renderStage();if(state.view==="stock")renderStock();if(state.view==="calc")renderCalc();}
function syncResource(el){
 const card=el.closest("[data-resource]");
 const [s,i]=resourceLocation(card.dataset.resource),n=stock(s,i),g=goal(s,i);
 card.classList.toggle("ready",n>=g);card.querySelector(".progressbar span").style.width=(g?Math.min(n/g*100,100):100)+"%";card.querySelector(".resource-status").textContent=n>=g?"Цель достигнута":"Осталось "+(g-n).toLocaleString("ru-RU");card.querySelector("[data-fill]").textContent=n>=g?"✓ Готово":"+ Всё";
}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.view){switchView(b.dataset.view);return;}
 if(b.dataset.stage){openStage(b.dataset.stage);return;}
 if(b.dataset.filter){filter=b.dataset.filter;$$(".filter").forEach(el=>el.classList.toggle("active",el===b));renderStage();return;}
 if(b.dataset.fill){
  const id=b.dataset.fill,[s,i]=resourceLocation(id);
  state.stock[id]=Math.max(stock(s,i),goal(s,i));
  save();
  if(state.view==="stock")renderStock();else renderStage();
 }
});
document.addEventListener("input",e=>{
 const el=e.target;
 if(el.id==="search"){query=el.value.trim().toLowerCase();renderStage();return;}
 if(el.dataset.stock||el.dataset.target){let key=el.dataset.stock||el.dataset.target;state[el.dataset.stock?"stock":"target"][key]=numeric(el.value);save();syncResource(el);}
 if(el.dataset.note){state.notes[el.dataset.note]=el.value;save();}
 if(el.dataset.calc){state.calc[el.dataset.calc]=el.value===""?"":numeric(el.value);save();calcResults();}
});
document.addEventListener("change",e=>{
 let el=e.target;if(el.dataset.task){state.done[el.dataset.task]=el.checked;save();rerenderVisible();let next=document.querySelector('[data-task="'+el.dataset.task+'"]');if(next)next.focus({preventScroll:true});}
 if(el.id==="stock-incomplete"){stockOnly=el.checked;renderStock();}
 if(el.dataset.stock||el.dataset.target){el.value=numeric(el.value);if(stockOnly&&state.view==="stock")renderStock();}
});
$("#continue").onclick=()=>openStage(firstIncomplete().id);
$("#backup-open").onclick=()=>$("#settings").showModal();
$("#export").onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="quantum-"+edition+"-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);$("#backup-status").textContent="Копия подготовлена к скачиванию.";};
$("#import").onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const next=normalize(JSON.parse(await file.text()));if(!confirm("Заменить текущий прогресс данными из резервной копии?"))return;state=next;save();renderStats();switchView(state.view,false);$("#backup-status").textContent="Резервная копия восстановлена.";}catch(err){$("#backup-status").textContent="Не удалось прочитать файл: "+err.message;}finally{e.target.value="";}};
$("#reset").onclick=()=>{if(confirm("Сбросить все галочки, запасы, рецепты и заметки?")){state=fresh();save();renderStats();switchView("roadmap",false);$("#backup-status").textContent="Прогресс сброшен.";}};
document.querySelector(".brand").onclick=e=>{e.preventDefault();switchView("roadmap",false);window.scrollTo({top:0,behavior:"smooth"});};
renderStats();switchView(state.view,false);
$("#link-"+edition).classList.add("active");$("#link-"+edition).setAttribute("aria-current","page");
if(regular){
 document.body.classList.add("regular");$("#edition-label").textContent="HiTech · 1.7.10 · Experimental";
 $("#current-meta").textContent="Далее: "+firstIncomplete().name;
 const cards=$$("#guide-grid .panel");
 cards[0].querySelector("p").innerHTML="Gold в обычном HiTech стоит 399 скиллкоинов в месяц. Список из официального магазина на 23.12.2026. Смотри доступные наборы и их откаты через <code>/kit</code>. Привилегия из Classic не считается автоматически активной.";
 cards[0].querySelector("a").href="https://mcskill.net/shop/servers/26/privileges#3";
 cards[1].querySelector("dl").innerHTML='<dt><code>/kit</code></dt><dd>Доступные наборы и время до следующей выдачи.</dd><dt><code>/kit GoldRes</code></dt><dd>Ежедневные Gold-ресурсы.</dd><dt><code>/feed</code> · <code>/heal</code></dt><dd>Восстановить голод и здоровье.</dd><dt><code>/workbench</code> · <code>/enderchest</code></dt><dd>Виртуальные верстак и эндер-сундук.</dd><dt><code>/pvp</code></dt><dd>Переключение PvP с исключениями по зонам.</dd><dt><code>R / U</code> в NEI</dt><dd>Рецепт / способы применения предмета.</dd>';
 cards[1].querySelector("a").href="https://mcskill.net/servers/hitech1/commands";
 cards[2].innerHTML='<h3>Особенности обычного HiTech</h3><ul><li>Industrial Craft 2 Experimental, металлоформовочные механизмы и изменённая цепочка материи.</li><li>Реалмы: собственные защищённые миры. Рекомендую равнину для завода.</li><li>Авторский AE2 с поддержкой жидкостей, современным автокрафтом и МЭ контроллером (уточняй текущие каналы).</li><li>Один со-процессор — одна параллельная операция; добавлены собственные механизмы и мультиблоки.</li><li>В Gold нет китов quant и AE2; есть UltraTools, GoldRes, Jetpack, Nano и Ultranano.</li></ul>';
 cards[3].innerHTML='<h3>Источники обычного HiTech</h3><ul class="source-list"><li><a href="https://mcskill.net/servers/hitech1" target="_blank" rel="noopener">Описание, реалмы и список модов</a></li><li><a href="https://mcskill.net/shop/servers/26/kits" target="_blank" rel="noopener">Актуальные наборы</a></li><li><a href="https://page.mcskill.net/hitech1710/hitech-winter-2027.html" target="_blank" rel="noopener">Зимнее обновление 2026/27</a></li><li><a href="https://page.mcskill.net/hitech1710/hitech-autumn-2026.html" target="_blank" rel="noopener">Изменения AE2, материи и китов</a></li><li><a href="https://mcskill.net/guides/182027-gayd-dlya-novichkov-s-chego-nachat-chto-i-kak-delat-l-hitechcraft-1-7-10" target="_blank" rel="noopener">MCSkill — стартовая энергетика и подключение ветряка</a></li><li><a href="https://mcskill.net/guides/203505-gayd-gayd-na-novye-vetrogeneratory" target="_blank" rel="noopener">MCSkill — серверные ветрогенераторы и роторы</a></li><li><a href="https://wiki.industrial-craft.net/index.php?title=Kinetic_Wind_Generator" target="_blank" rel="noopener">Вики IC2 — размещение и роторы кинетического ветряка</a></li><li><a href="https://mcskill.net/guides/servers/hitech-1-7-10" target="_blank" rel="noopener">Гайды обычного HiTech</a></li></ul><p>Вайп: 16.12.2026. Резервы ориентировочные, точные рецепты проверяй в игре.</p>';
}
