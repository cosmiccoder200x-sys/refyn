import test from "node:test";
import assert from "node:assert/strict";
import {PROVIDERS,MODES,requestFor,extractText,rewrite,diffWords,validateRequest} from "../src/core.js";
const input={text:"i am student",mode:"grammar"};
for(const provider of Object.keys(PROVIDERS)){
  test(provider+" fixed endpoint and credential separation",()=>{
    const {url,options}=requestFor({provider,key:"secret-test",model:"example-model"},input);
    assert.ok(url.startsWith(PROVIDERS[provider].origin.slice(0,-1)));
    assert.ok(!url.includes("secret-test")&&!options.body.includes("secret-test"));
    assert.ok(Object.values(options.headers).some(v=>v.includes("secret-test")));
    assert.equal(options.redirect,"error");
  });
}
test("validates input, provider, model",()=>{
  for(const bad of [{text:"",mode:"grammar"},{text:"a",mode:"__proto__"},{text:"a",mode:"custom"},{text:"x".repeat(12001),mode:"grammar"}])assert.throws(()=>validateRequest(bad));
  assert.throws(()=>requestFor({provider:"evil",key:"x",model:"x"},input));
  assert.throws(()=>requestFor({provider:"openai",key:"x",model:"https://bad.example/?x"},input));
});
test("provider response parsing",()=>{
  assert.equal(extractText("gemini",{candidates:[{content:{parts:[{text:"hidden",thought:true},{text:"Good."}]}}]}),"Good.");
  assert.equal(extractText("anthropic",{content:[{type:"text",text:"Good."}]}),"Good.");
  assert.equal(extractText("openai",{choices:[{message:{content:"Good."}}]}),"Good.");
  assert.throws(()=>extractText("gemini",{}));
  assert.throws(()=>extractText("openai",{choices:[{finish_reason:"length",message:{content:"Incomplete"}}]}));
});
test("rewrite success and errors with mocked API",async()=>{
  const config={provider:"gemini",model:"test",key:"dummy"};
  assert.equal(await rewrite(config,input,async()=>({ok:true,json:async()=>({candidates:[{content:{parts:[{text:"I am a student."}]}}]})})),"I am a student.");
  await assert.rejects(rewrite(config,input,async()=>({ok:false,status:429})),/quota/);
  await assert.rejects(rewrite(config,input,async()=>{throw new TypeError("secret");}),/Network request failed/);
});
test("diff preserves original and revised strings",()=>{
  const a="I am a student.",b="I am an engineering student.";
  const d=diffWords(a,b);
  assert.equal(d.filter(x=>x.type!=="added").map(x=>x.text).join(""),a);
  assert.equal(d.filter(x=>x.type!=="removed").map(x=>x.text).join(""),b);
});
test("diff ignores spacing-only differences so unchanged words stay unmarked",()=>{
  const d=diffWords("This is the end","This is the end of it.");
  assert.deepEqual(d.filter(x=>x.type!=="same").map(x=>x.type),["added"]);
  assert.equal(d.filter(x=>x.type!=="removed").map(x=>x.text).join(""),"This is the end of it.");
});
test("diff marks only the changed word in a long passage",()=>{
  const a="word ".repeat(2000)+"teh end",b="word ".repeat(2000)+"the end";
  assert.deepEqual(diffWords(a,b).filter(x=>x.type==="added").map(x=>x.text),["the "]);
});
