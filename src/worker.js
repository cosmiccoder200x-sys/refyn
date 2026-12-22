import {PROVIDERS,validateConfig,rewrite} from "./core.js";
const trusted=chrome.storage.local.setAccessLevel({accessLevel:"TRUSTED_CONTEXTS"});
const KEY="refynConfig";
async function config(){await trusted;return (await chrome.storage.session.get(KEY))[KEY]||(await chrome.storage.local.get(KEY))[KEY];}
async function invoke(message){
  switch(message.type){
    case "STATUS":{const c=await config();return c?{provider:c.provider,model:c.model,remember:!!c.remember,configured:true}: {configured:false};}
    case "SAVE": {
      const c=validateConfig(message.config);
      if(!await chrome.permissions.contains({origins:[PROVIDERS[c.provider].origin]}))throw Error("Allow access to your provider first.");
      await trusted;
      await chrome.storage.local.remove(KEY);
      await chrome.storage.session.remove(KEY);
      const storage=c.remember?chrome.storage.local:chrome.storage.session;
      await storage.set({[KEY]:{provider:c.provider,model:c.model,key:c.key.trim(),remember:!!c.remember}});
      return true;
    }
    case "CLEAR":await trusted;await chrome.storage.local.remove([KEY,"refynHistory"]);await chrome.storage.session.remove(KEY);return true;
    case "TEST":
    case "REWRITE": {
      const c=await config();if(!c)throw Error("Configure an API key in Settings first.");
      if(!await chrome.permissions.contains({origins:[PROVIDERS[c.provider].origin]}))throw Error("Provider access was revoked. Reconnect in Settings.");
      return rewrite(c,message.type==="TEST"?{mode:"grammar",text:"This is a connection test."}:message.input);
    }
    case "CAPTURE":return capture(message.tabId);
    case "REPLACE":
    case "UNDO":{
      if(!Number.isInteger(message.tabId)||typeof message.token!=="string")throw Error("No saved editable selection.");
      if(message.type==="REPLACE"&&(typeof message.text!=="string"||message.text.length>30000))throw Error("Invalid replacement.");
      const result=await chrome.tabs.sendMessage(message.tabId,{type:message.type,token:message.token,text:message.text},{frameId:0});
      if(!result?.ok)throw Error(result?.error||"Selection no longer available.");
      return result;
    }
    default:throw Error("Unknown request.");
  }
}
async function capture(tabId){
  if(!Number.isInteger(tabId))throw Error("No active tab.");
  await chrome.scripting.executeScript({target:{tabId},files:["src/content.js"]});
  const result=await chrome.tabs.sendMessage(tabId,{type:"CAPTURE"},{frameId:0});
  if(!result?.ok)throw Error(result?.error||"No selected text.");
  return {...result,tabId};
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(sender.id!==chrome.runtime.id||!sender.url?.startsWith(chrome.runtime.getURL(""))||sender.tab && !sender.url.startsWith(chrome.runtime.getURL("")))return false;
  invoke(message).then(data=>respond({ok:true,data}),error=>respond({ok:false,error:error?.message||"Request failed."}));
  return true;
});
chrome.runtime.onInstalled.addListener(()=>{
  chrome.contextMenus.removeAll(()=>chrome.contextMenus.create({id:"refyn",title:"Refine with Refyn",contexts:["selection"]}));
});
async function openSelection(tab){
  if(!tab?.id)return;
  // Open synchronously from the user gesture; capture progressively.
  const opened=chrome.sidePanel.open({tabId:tab.id});
  await chrome.storage.session.remove("refynPending");
  try{const selection=await capture(tab.id);await chrome.storage.session.set({refynPending:selection});}
  catch(e){await chrome.storage.session.set({refynPending:{error:"Select text on a supported webpage, then try again."}});}
  await opened;
}
chrome.contextMenus.onClicked.addListener((info,tab)=>{if(info.menuItemId==="refyn")openSelection(tab).catch(()=>{});});
chrome.commands.onCommand.addListener((command,tab)=>{if(command==="refyn-selection")openSelection(tab).catch(()=>{});});
