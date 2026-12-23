(()=>{
  if(globalThis.__refynContent)return;
  globalThis.__refynContent=true;
  let saved=null;
  const isSecret=element=>!!element?.closest?.('input[type="password"],input[autocomplete*="password"],input[autocomplete="one-time-code"],input[autocomplete*="cc-"],[data-refyn-private]');
  const field=el=>el instanceof HTMLTextAreaElement||el instanceof HTMLInputElement&&["text","search","url","tel"].includes(el.type);
  const dispatch=el=>el.dispatchEvent(new Event("input",{bubbles:true,composed:true}));
  const fail=message=>({ok:false,error:message});
  function capture(){
    const el=document.activeElement;
    if(isSecret(el))return fail("Sensitive input is excluded.");
    // Chrome exposes no selection offsets for email inputs, so the text cannot be read.
    if(el?.type==="email")return fail("Email fields do not allow selection capture. Copy and paste the text instead.");
    const token=crypto.randomUUID();
    if(field(el)&&Number.isInteger(el.selectionStart)&&Number.isInteger(el.selectionEnd)){
      const start=el.selectionStart,end=el.selectionEnd,text=el.value.slice(start,end);
      if(!text.trim())return fail("Select some text first.");
      if(text.length>12000)return fail("Selection exceeds 12,000 characters.");
      saved={token,el,start,end,text,kind:!el.readOnly&&!el.disabled?"field":"readonly",value:el.value};
    }else{
      const selection=getSelection();
      if(!selection?.rangeCount||!selection.toString().trim())return fail("Select some text first.");
      const range=selection.getRangeAt(0).cloneRange();
      const root=range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer:range.commonAncestorContainer.parentElement;
      if(isSecret(root))return fail("Sensitive input is excluded.");
      const editable=root?.isContentEditable?root:null;
      const text=range.toString();
      if(text.length>12000)return fail("Selection exceeds 12,000 characters.");
      // Restrict DOM replacement to a single text node to preserve markup.
      const simple=editable&&range.startContainer===range.endContainer&&range.startContainer.nodeType===3;
      saved={token,text,range,el:editable,kind:simple?"range":"readonly",node:simple?range.startContainer:null,start:range.startOffset,end:range.endOffset,value:simple?range.startContainer.data:null};
    }
    return {ok:true,text:saved.text,token,editable:saved.kind!=="readonly"};
  }
  // execCommand is deprecated but is still the way to make an edit that Ctrl+Z can revert.
  const nativeInsert=text=>{try{return !!document.execCommand?.("insertText",false,text);}catch{return false;}};
  function writeField(s,from,to,insert){
    const el=s.el,next=el.value.slice(0,from)+insert+el.value.slice(to);
    el.focus?.();el.setSelectionRange?.(from,to);
    if(el.setSelectionRange&&nativeInsert(insert)&&el.value===next)return;
    const proto=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto,"value").set.call(el,next);
    dispatch(el);
  }
  function writeNode(s,from,to,insert){
    const next=s.node.data.slice(0,from)+insert+s.node.data.slice(to);
    // Line breaks would add new elements, so those are written directly into the text node.
    if(!insert.includes("\n")&&document.createRange){
      s.el.focus?.();
      const range=document.createRange();range.setStart(s.node,from);range.setEnd(s.node,to);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
      if(nativeInsert(insert)){
        const node=selection.anchorNode;
        if(node?.nodeType===3&&node.data===next){s.node=node;return;}
        document.execCommand("undo");
        if(!s.node.isConnected)throw Error("Editor changed");
      }
    }
    s.node.data=next;dispatch(s.el);
  }
  function replace(message,undo){
    const s=saved;
    if(!s||s.token!==message.token||s.kind==="readonly")return fail("Selection no longer available. Capture again.");
    if(!s.el?.isConnected||isSecret(s.el))return fail("Editor is no longer available.");
    if(undo&&s.after==null)return fail("Nothing to undo.");
    if(!undo&&s.after!=null)return fail("Undo first or capture a new selection.");
    const expected=undo?s.after:s.value;
    const current=()=>s.kind==="field"?s.el.value:s.node.data;
    if(s.kind==="field"){
      if(current()!==expected||s.el.readOnly||s.el.disabled)return fail("Text changed. Capture again instead of overwriting.");
    }else if(!s.node?.isConnected||current()!==expected||!s.el.isContentEditable)return fail("Text changed. Capture again.");
    const to=undo?s.end+s.after.length-s.value.length:s.end;
    const insert=undo?s.value.slice(s.start,s.end):message.text;
    (s.kind==="field"?writeField:writeNode)(s,s.start,to,insert);
    if(s.kind==="field")try{s.el.setSelectionRange(s.start,undo?s.end:s.end+current().length-s.value.length);}catch{}
    s.after=undo?null:current();
    return {ok:true};
  }
  chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    if(sender.id!==chrome.runtime.id)return;
    try{
      if(message.type==="CAPTURE")respond(capture());
      else if(message.type==="REPLACE"||message.type==="UNDO")respond(replace(message,message.type==="UNDO"));
    }catch{respond(fail("This editor is not supported. Use Copy instead."));}
  });
})();
