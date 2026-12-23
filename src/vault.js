// AES-GCM encryption for data kept on disk. The key is non-extractable and stays in IndexedDB.
let keyPromise;
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
async function loadKey(){
  const open=indexedDB.open("refyn",1);open.onupgradeneeded=()=>open.result.createObjectStore("keys");
  const db=await request(open);
  const store=mode=>db.transaction("keys",mode).objectStore("keys");
  const found=await request(store("readonly").get("main"));if(found)return found;
  const fresh=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  // add() fails if another extension page created the key first; then that key is used.
  try{await request(store("readwrite").add(fresh,"main"));}catch{}
  return request(store("readonly").get("main"));
}
const getKey=()=>keyPromise||=loadKey();
export function useKey(key){keyPromise=Promise.resolve(key);}
const encode=bytes=>{let s="";for(const b of new Uint8Array(bytes))s+=String.fromCharCode(b);return btoa(s);};
const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
export const isSealed=value=>typeof value?.iv==="string"&&typeof value?.data==="string";
export async function seal(value){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},await getKey(),new TextEncoder().encode(JSON.stringify(value)));
  return {iv:encode(iv),data:encode(data)};
}
export async function unseal(box){
  const data=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(box.iv)},await getKey(),decode(box.data));
  return JSON.parse(new TextDecoder().decode(data));
}
export async function readHistory(){
  const stored=(await chrome.storage.local.get("refynHistory")).refynHistory;
  if(!stored)return [];
  if(Array.isArray(stored)){await writeHistory(stored);return stored;}
  try{return await unseal(stored);}catch{return [];}
}
export async function writeHistory(entries){await chrome.storage.local.set({refynHistory:await seal(entries)});}
