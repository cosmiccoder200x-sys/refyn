import test from "node:test";
import assert from "node:assert/strict";
function area(){let values={};return {async setAccessLevel(){},async get(k){return typeof k==="string"?{[k]:values[k]}:{...values}},async set(x){Object.assign(values,x)},async remove(keys){for(const k of [keys].flat())delete values[k]}}}
test("worker isolates credentials, validates sender, rewrites and clears",async()=>{
  let handler,permitted=true;
  globalThis.chrome={storage:{local:area(),session:area()},permissions:{contains:async()=>permitted},runtime:{id:"refyn-id",getURL:(s)=>"chrome-extension://refyn-id/"+s,onMessage:{addListener(fn){handler=fn}},onInstalled:{addListener(){}}},contextMenus:{onClicked:{addListener(){}}},commands:{onCommand:{addListener(){}}}};
  globalThis.fetch=async()=> new Response(JSON.stringify({choices:[{message:{content:"I am a student."}}]}),{status:200});
  await import("../src/worker.js");
  const send=(message)=>new Promise(resolve=>handler(message,{id:"refyn-id",url:"chrome-extension://refyn-id/options.html"},resolve));
  assert.equal(handler({type:"CLEAR"},{id:"refyn-id",url:"https://evil.example"},()=>assert.fail("unexpected reply")),false);
  assert.equal((await send({type:"REWRITE",input:{text:"hello",mode:"grammar"}})).ok,false);
  const config={provider:"openai",model:"test-model",key:"test-key",remember:false};
  permitted=false;assert.equal((await send({type:"SAVE",config})).ok,false);
  permitted=true;assert.equal((await send({type:"SAVE",config})).ok,true);
  const status=await send({type:"STATUS"});assert.equal(status.data.provider,"openai");assert.equal("key" in status.data,false);
  assert.equal((await send({type:"REWRITE",input:{text:"i am student",mode:"grammar"}})).data,"I am a student.");
  permitted=false;assert.equal((await send({type:"TEST"})).ok,false);
  await send({type:"CLEAR"});assert.equal((await send({type:"STATUS"})).data.configured,false);
});
