import {PROVIDERS} from "./core.js";
import {$,send,status} from "./client.js";
for(const [id,p] of Object.entries(PROVIDERS))$("provider").add(new Option(p.name,id));
function providerChanged(){
  const p=PROVIDERS[$("provider").value];$("model").placeholder=p.hint;$("keyLink").href=p.keyUrl;$("key").value="";
}
$("provider").addEventListener("change",()=>{$("model").value="";providerChanged();});
function showConsent(done){
  $("consent").hidden=done;$("consentDone").hidden=!done;
  for(const id of ["save","test","history"])$(id).disabled=!done;
}
$("consent").addEventListener("click",async()=>{try{await send("CONSENT");showConsent(true);status("Notice accepted. Connect your provider below.");}catch(e){status(e.message,true);}});
async function refresh(){
  const s=await send("STATUS");showConsent(s.consented);if(s.configured){$("provider").value=s.provider;providerChanged();$("model").value=s.model;$("remember").checked=s.remember;status("A key is saved. Enter a new key to change configuration.");}
  else {providerChanged();status("No key connected yet.");}
}
$("settingsForm").addEventListener("submit",async e=>{
  e.preventDefault();const provider=$("provider").value;
  $("save").disabled=true;
  try{
    if(!await chrome.permissions.request({origins:[PROVIDERS[provider].origin]}))throw Error("Provider access was not granted.");
    await send("SAVE",{config:{provider,key:$("key").value,model:$("model").value.trim(),remember:$("remember").checked}});
    $("key").value="";status("Configuration saved. Test the connection before rewriting.");
  }catch(e){status(e.message,true);}finally{$("save").disabled=false;}
});
$("test").addEventListener("click",async()=>{$("test").disabled=true;status("Testing provider…");try{await send("TEST");status("Connection successful.");}catch(e){status(e.message,true);}finally{$("test").disabled=false;}});
$("clear").addEventListener("click",async()=>{try{await send("CLEAR");$("key").value="";$("remember").checked=false;status("Key and saved rewrite history removed.");}catch(e){status(e.message,true);}});
$("theme").addEventListener("change",async()=>{await chrome.storage.local.set({theme:$("theme").value});document.documentElement.dataset.theme=$("theme").value;});
$("history").addEventListener("change",async()=>{await chrome.storage.local.set({historyEnabled:$("history").checked});if(!$("history").checked)await chrome.storage.local.remove("refynHistory");});
(async()=>{try{const s=await chrome.storage.local.get(["theme","historyEnabled"]);$("theme").value=s.theme||"light";document.documentElement.dataset.theme=$("theme").value;$("history").checked=!!s.historyEnabled;await refresh();}catch(e){status(e.message,true);}})();
