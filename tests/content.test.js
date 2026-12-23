import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {randomUUID} from "node:crypto";
const source=readFileSync(new URL("../src/content.js",import.meta.url),"utf8");
function harness(secret=false){
  let handler;
  class Field{
    constructor(){this._value="i am student";this.selectionStart=0;this.selectionEnd=12;this.isConnected=true;this.type=secret?"password":"text";this.events=0}
    get value(){return this._value}set value(v){this._value=v}
    closest(){return secret?this:null}
    dispatchEvent(){this.events++}
    setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}
  }
  class Area extends Field{get value(){return this._value}set value(v){this._value=v}}
  const element=new Field();
  vm.runInNewContext(source,{document:{activeElement:element},HTMLInputElement:Field,HTMLTextAreaElement:Area,Event:class{},crypto:{randomUUID},chrome:{runtime:{id:"test",onMessage:{addListener(fn){handler=fn}}}}});
  const send=msg=>{let result;handler(msg,{id:"test"},r=>result=r);return result};
  return {element,send};
}
test("capture, replace and undo preserves original",()=>{
  const {element,send}=harness();
  const s=send({type:"CAPTURE"});assert.equal(s.text,"i am student");assert.equal(s.editable,true);
  assert.equal(send({type:"REPLACE",token:s.token,text:"I am a student."}).ok,true);
  assert.equal(element.value,"I am a student.");
  assert.equal(send({type:"UNDO",token:s.token}).ok,true);
  assert.equal(element.value,"i am student");assert.equal(element.events,2);
});
test("email inputs report that capture is unsupported",()=>{
  const {element,send}=harness();element.type="email";
  const r=send({type:"CAPTURE"});assert.equal(r.ok,false);assert.match(r.error,/Email fields/);
});
test("stale text or invalid token cannot overwrite",()=>{
  const {element,send}=harness();const s=send({type:"CAPTURE"});
  assert.equal(send({type:"REPLACE",token:"other",text:"overwrite"}).ok,false);
  element.value="new typing";assert.equal(send({type:"REPLACE",token:s.token,text:"overwrite"}).ok,false);assert.equal(element.value,"new typing");
});
test("sensitive fields are not captured",()=>assert.equal(harness(true).send({type:"CAPTURE"}).ok,false));
