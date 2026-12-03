const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const agents = {
 chatgpt:{name:"ChatGPT",role:"Master Coordinator",icon:"G",color:"master",task:"Structure the mission, identify the deliverables, coordinate the other specialists and propose a clear synthesis."},
 gemini:{name:"Gemini",role:"Research Specialist",icon:"✦",color:"gemini",task:"Research the topic. Separate verified facts from assumptions, list evidence needed and propose practical options."},
 claude:{name:"Claude",role:"Quality Reviewer",icon:"A",color:"claude",task:"Review the proposed approach for logic, completeness, clarity, technical quality and hidden failure modes."},
 grok:{name:"Grok",role:"Devil’s Advocate",icon:"X",color:"grok",task:"Challenge the assumptions. Argue the opposing case, identify risks, edge cases and reasons the plan could fail."}
};
const STORE="quantix_council_v1";
let state=JSON.parse(localStorage.getItem(STORE)||'{"tasks":[],"messages":[],"verdicts":{}}');
let currentTask=null, deferredInstall=null;
function save(){localStorage.setItem(STORE,JSON.stringify(state));renderTasks()}
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function tab(name){$$(".tab").forEach(x=>x.classList.toggle("active",x.dataset.tab===name));$$(".page").forEach(x=>x.classList.toggle("active",x.id===name))}
$$(".tab").forEach(x=>x.addEventListener("click",()=>tab(x.dataset.tab)));
$("#selectAll").onclick=()=>{$$("input[type=checkbox]").forEach(x=>x.checked=true)};
function promptFor(id,mission){const a=agents[id];return `You are ${a.name}, acting as ${a.role} in QUANTIX AI COUNCIL.\n\nMission:\n${mission}\n\nYour assigned work:\n${a.task}\n\nReply with: (1) findings, (2) reasoning summary, (3) uncertainties / sources needed, (4) recommendations, (5) questions for other council members. Do not invent facts. Clearly label uncertainty.`}
function demoText(id,mission){
 const map={
 chatgpt:"SIMULATED DEMO — Coordinator outline: define the objective, inputs, constraints, success criteria and deliverables. Ask each specialist to return evidence, assumptions and risks. I would combine only points that survive review; unresolved disagreements should remain visible.",
 gemini:"SIMULATED DEMO — Research checklist: identify primary sources, current documentation, relevant datasets and date/version limits. Verify every numerical or time-sensitive claim independently. No live web research was performed by this demo response.",
 claude:"SIMULATED DEMO — Quality review: clarify assumptions, test edge cases, define failure handling and add measurable acceptance criteria. Separate what is known from what still needs validation before implementation.",
 grok:"SIMULATED DEMO — Devil’s advocate: the plan may fail if its assumptions are wrong, data is stale, costs are hidden or the workflow lacks monitoring. Run a small controlled test first and define stop conditions."
 };
 return map[id]+"\n\nMission context: "+mission.slice(0,180);
}
function launch(){
 const mission=$("#mission").value.trim();const selected=$$('input[type=checkbox]:checked').map(x=>x.value);
 if(!mission){toast("Enter a mission first.");$("#mission").focus();return}
 if(!selected.length){toast("Select at least one specialist.");return}
 const task={id:Date.now(),mission,agents:selected,created:new Date().toISOString(),status:"In progress",prompts:{},outputs:{}};
 selected.forEach(id=>{task.prompts[id]=promptFor(id,mission);task.outputs[id]=demoText(id,mission)});
 state.tasks.unshift(task);currentTask=task.id;state.messages.push({taskId:task.id,who:"SYSTEM",text:"Mission opened. Demo responses below are simulated and are not live provider outputs.",simulated:true});save();renderSession();$("#sessionPanel").hidden=false;$("#sessionPanel").scrollIntoView({behavior:"smooth",block:"start"});toast("Mission created in local workspace.");
}
$("#launchBtn").onclick=launch;
function renderSession(){
 const t=state.tasks.find(x=>x.id===currentTask);if(!t)return;
 $("#sessionTitle").textContent=t.mission.length>48?t.mission.slice(0,48)+"…":t.mission;
 $("#agentResults").innerHTML=t.agents.map(id=>`<article class="result-card"><div class="result-head"><span class="agent-icon ${agents[id].color}">${agents[id].icon}</span><b>${agents[id].name}</b><small>SIMULATED OUTPUT</small></div><p>${esc(t.outputs[id]||"No response pasted yet.")}</p><div class="prompt-actions"><button class="mini-btn" data-copy="${id}">Copy task prompt</button><button class="mini-btn" data-paste="${id}">Paste response below</button></div></article>`).join("");
 $$("[data-copy]").forEach(b=>b.onclick=()=>copy(t.prompts[b.dataset.copy]));
 $$("[data-paste]").forEach(b=>b.onclick=()=>{$("#replyAgent").value=b.dataset.paste;$("#replyText").focus();toast("Paste the provider reply into the message field.")});
 renderMessages();$("#verdict").value=state.verdicts[t.id]||"";
}
async function copy(text){try{await navigator.clipboard.writeText(text);toast("Copied task prompt.")}catch(e){toast("Copy unavailable. Select and copy manually.")}}
function renderMessages(){
 const msgs=state.messages.filter(m=>m.taskId===currentTask);
 $("#discussion").innerHTML=msgs.length?msgs.map(m=>`<div class="message ${m.simulated?"simulated":""}"><div class="who">${esc(m.who)}${m.simulated?" · SIMULATED / SYSTEM":""}</div><p>${esc(m.text)}</p></div>`).join(""):'<div class="empty-state">No discussion yet.</div>';
 $("#discussion").scrollTop=$("#discussion").scrollHeight;
}
$("#sendReply").onclick=()=>{
 const txt=$("#replyText").value.trim();if(!txt){toast("Type or paste a reply.");return}if(!currentTask){toast("Start a mission first.");return}
 const id=$("#replyAgent").value;const who=id==="chairman"?"CHAIRMAN":agents[id].name;
 state.messages.push({taskId:currentTask,who,text:txt,simulated:false,created:Date.now()});$("#replyText").value="";save();renderMessages();toast("Discussion entry added.");
};
$("#saveVerdict").onclick=()=>{if(!currentTask){toast("Start a mission first.");return}state.verdicts[currentTask]=$("#verdict").value.trim();const t=state.tasks.find(x=>x.id===currentTask);if(t)t.status="Reviewed by chairman";save();$("#verdictStatus").textContent="Saved on this device.";toast("Chairman’s verdict saved locally.")};
function renderTasks(){
 $("#taskCount").textContent=`${state.tasks.length} TASK${state.tasks.length===1?"":"S"}`;
 $("#taskList").innerHTML=state.tasks.length?state.tasks.map(t=>`<button class="task-item" data-open="${t.id}" style="text-align:left;color:inherit;width:100%"><b>${esc(t.mission)}</b><p>${new Date(t.created).toLocaleString()} · ${t.agents.map(a=>agents[a].name).join(", ")} · ${esc(t.status)}</p></button>`).join(""):'<div class="empty-state">No missions yet. Start one in Council Room.</div>';
 $$("[data-open]").forEach(b=>b.onclick=()=>{currentTask=Number(b.dataset.open);tab("council");$("#sessionPanel").hidden=false;renderSession();$("#sessionPanel").scrollIntoView({behavior:"smooth"})});
}
function renderProviders(){
 $("#providerList").innerHTML=Object.entries(agents).map(([id,a])=>`<div class="provider-item"><span class="agent-icon ${a.color}">${a.icon}</span><div class="provider-info"><b>${a.name}</b><p>${a.role}</p></div><span class="provider-state">NOT CONNECTED</span></div>`).join("");
}
$("#clearData").onclick=()=>{if(confirm("Delete all local prototype missions, messages and verdicts from this device?")){state={tasks:[],messages:[],verdicts:{}};localStorage.removeItem(STORE);currentTask=null;$("#sessionPanel").hidden=true;save();renderMessages();toast("Local prototype data cleared.")}};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("#installBtn").hidden=false});
$("#installBtn").onclick=async()=>{if(!deferredInstall){toast("Use browser menu → Add to Home screen.");return}deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("#installBtn").hidden=true};
if("serviceWorker" in navigator && location.protocol!=="file:"){navigator.serviceWorker.register("/sw.js").catch(()=>{})}
renderTasks();renderProviders();