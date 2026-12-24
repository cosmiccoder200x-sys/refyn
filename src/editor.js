import {MODES,PROVIDERS,diffWords,MAX_TEXT} from "./core.js";
import {$,send,status,activeTab} from "./client.js";
import {readHistory,writeHistory} from "./vault.js";
let selection=null,output="",original="",busy=false,replaced=false;
const input=$("input"), result=$("result");
for(const [id,[name]] of Object.entries(MODES)){
  $("mode").add(new Option(name,id));
  const chip=document.createElement("button");chip.type="button";chip.textContent=name;chip.dataset.mode=id;
  chip.addEventListener("click",()=>{$("mode").value=id;update();});$("modes").append(chip);
}
function update(){
  $("count").textContent=input.value.length+" / "+MAX_TEXT;
  $("rewrite").disabled=busy||!input.value.trim();
  $("copy").disabled=!output;
  $("replace").disabled=!output||!selection?.editable||input.value!==selection.text||replaced;
  $("undo").disabled=!replaced;
  for(const chip of $("modes").children){chip.setAttribute("aria-pressed",String(chip.dataset.mode===$("mode").value));chip.disabled=busy;}
  $("customWrap").hidden=$("mode").value!=="custom";
  // Undo must stay reachable after the text is edited or a later rewrite fails.
  $("resultSection").hidden=!output&&!replaced;
  $("empty").hidden=!!output||replaced;
}
function clearResult(){output="";result.textContent="";update();}
function applySelection(s){
  if(typeof s.text!=="string" && !s.error)return;
  if(s.error){status(s.error,true);return;}
  selection=s;input.value=s.text;replaced=false;clearResult();status(s.editable?"Editable selection captured. Review before replacing.":"Selection captured. Copy the result when ready.");
}
async function capture(quiet=false){
  if(busy)return;
  try{const tab=await activeTab();applySelection(await send("CAPTURE",{tabId:tab?.id}));}
  catch(e){
    if(quiet)return;
    // The side panel cannot grant itself tab access; the context menu and shortcut can.
    status(/cannot access|cannot be scripted/i.test(e.message)?"PolishT has no access to this tab yet. Select your text, then right-click it and choose Polish with PolishT, or use the keyboard shortcut (Alt+Shift+R by default). Chrome system pages are not supported.":e.message,true);
  }
}
$("capture").addEventListener("click",()=>capture());
input.addEventListener("input",()=>{if(!busy)clearResult();update();});
$("clearInput").addEventListener("click",()=>{input.value="";selection=null;replaced=false;clearResult();status("Ready.");});
$("settings").addEventListener("click",()=>chrome.runtime.openOptionsPage());
$("openPanel")?.addEventListener("click",async()=>{try{const tab=await activeTab();await chrome.sidePanel.open({tabId:tab.id});if(input.value.trim())await chrome.storage.session.set({refynPending:selection&&input.value===selection.text?selection:{text:input.value,editable:false}});window.close();}catch{status("Open PolishT from the browser side panel.",true);}});
function renderResult(){
  result.replaceChildren();
  for(const part of diffWords(original,output)){const span=document.createElement("span");span.textContent=part.text;span.className="diff-"+part.type;result.append(span);}
  result.classList.toggle("show-removed",$("diff").checked);
  update();
}
$("diff").addEventListener("change",renderResult);
$("rewrite").addEventListener("click",async()=>{
  if(busy)return;busy=true;clearResult();update();input.disabled=true;$("capture").disabled=true;$("clearInput").disabled=true;$("rewrite").textContent="Polishing…";status("Sending your text to the selected AI provider…");
  const snapshot=input.value;
  try{
    output=await send("REWRITE",{input:{text:snapshot,mode:$("mode").value,custom:$("custom").value,language:$("language").value.trim()}});
    original=snapshot;renderResult();status("Rewrite ready. Review the result.");
    if((await chrome.storage.local.get("historyEnabled")).historyEnabled){
      const h=await readHistory();
      await writeHistory([{text:snapshot,output,mode:$("mode").value,time:Date.now()},...h].slice(0,20));await renderHistory();
    }
  }catch(e){status(e.message,true);}finally{busy=false;input.disabled=false;$("capture").disabled=false;$("clearInput").disabled=false;$("rewrite").textContent="Polish it";update();}
});
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(output);status("Copied to clipboard.");}catch{status("Clipboard unavailable. Select and copy the result manually.",true);}});
$("replace").addEventListener("click",async()=>{try{await send("REPLACE",{tabId:selection.tabId,token:selection.token,text:output});replaced=true;update();status("Replaced selected text. Undo is available.");}catch(e){status(e.message,true);}});
$("undo").addEventListener("click",async()=>{try{await send("UNDO",{tabId:selection.tabId,token:selection.token});replaced=false;update();status("Original text restored.");}catch(e){status(e.message,true);}});
async function renderHistory(){
  const s=await chrome.storage.local.get("historyEnabled");const entries=s.historyEnabled?await readHistory():[];$("historySection").hidden=!s.historyEnabled;
  $("historyList").replaceChildren();
  for(const h of entries){const b=document.createElement("button");b.className="history-item";b.textContent=h.text.slice(0,80);b.addEventListener("click",()=>{if(busy)return;selection=null;replaced=false;input.value=h.text;original=h.text;output=h.output;$("mode").value=h.mode;renderResult();status("Loaded a local history item.");});$("historyList").append(b);}
}
$("clearHistory").addEventListener("click",async()=>{await chrome.storage.local.remove("refynHistory");await renderHistory();});
async function pending(){const {refynPending:s}=await chrome.storage.session.get("refynPending");if(s){if(busy){setTimeout(pending,300);return;}applySelection(s);await chrome.storage.session.remove("refynPending");}}
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="session"&&changes.refynPending?.newValue&&document.body.dataset.surface==="panel")pending();});
async function refreshSettings(){
  const s=await send("STATUS");
  $("providerStatus").textContent=s.configured?PROVIDERS[s.provider].name+" · key saved":s.consented?"Connect AI provider":"Open Settings to get started";
  $("providerStatus").classList.toggle("connected",s.configured);
  document.documentElement.dataset.theme=(await chrome.storage.local.get("theme")).theme||"light";
  await renderHistory();
}
// The side panel stays open while Settings changes, so follow those changes.
chrome.storage.onChanged.addListener(changes=>{if(["refynConfig","refynConsent","theme","historyEnabled"].some(key=>key in changes))refreshSettings().catch(e=>status(e.message,true));});
(async()=>{try{await refreshSettings();if(document.body.dataset.surface==="panel")await pending();else await capture(true);}catch(e){status(e.message,true);}update();})();
