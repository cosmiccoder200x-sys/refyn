export async function send(type,extra={}){
  const response=await chrome.runtime.sendMessage({type,...extra});
  if(!response?.ok)throw Error(response?.error||"PolishT could not complete the request.");
  return response.data;
}
export const $=id=>document.getElementById(id);
export function status(message,error=false){$("status").textContent=message;$("status").dataset.level=error?"error":"normal";}
export async function activeTab(){return (await chrome.tabs.query({active:true,currentWindow:true}))[0];}
