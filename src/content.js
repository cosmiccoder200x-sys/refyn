(()=>{
  if(globalThis.__refynContent)return;
  globalThis.__refynContent=true;
  let saved=null;
  const isSecret=element=>!!element?.closest?.('input[type="password"],input[autocomplete*="password"],input[autocomplete="one-time-code"],input[autocomplete*="cc-"],[data-refyn-private]');
  const field=el=>el instanceof HTMLTextAreaElement||el instanceof HTMLInputElement&&["text","search","url","tel","email"].includes(el.type);
  const dispatch=el=>el.dispatchEvent(new Event("input",{bubbles:true,composed:true}));
  const fail=message=>({ok:false,error:message});
  function capture(){
    const el=document.activeElement;
    if(isSecret(el))return fail("Sensitive input is excluded.");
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
      const editable=root?.closest('[contenteditable="true"],[contenteditable="plaintext-only"]');
      const text=range.toString();
      if(text.length>12000)return fail("Selection exceeds 12,000 characters.");
      // Restrict DOM replacement to a single text node to preserve markup.
      const simple=editable&&range.startContainer===range.endContainer&&range.startContainer.nodeType===3;
      saved={token,text,range,el:editable,kind:simple?"range":"readonly",node:simple?range.startContainer:null,start:range.startOffset,end:range.endOffset,value:simple?range.startContainer.data:null};
    }
    return {ok:true,text:saved.text,token,editable:saved.kind!=="readonly"};
  }
  function replace(message,undo){
    const s=saved;
    if(!s||s.token!==message.token||s.kind==="readonly")return fail("Selection no longer available. Capture again.");
    if(!s.el?.isConnected||isSecret(s.el))return fail("Editor is no longer available.");
    if(undo&&!s.after)return fail("Nothing to undo.");
    if(!undo&&s.after)return fail("Undo first or capture a new selection.");
    const text=undo?s.value: s.value.slice(0,s.start)+message.text+s.value.slice(s.end);
    const expected=undo?s.after:s.value;
    if(s.kind==="field"){
      if(s.el.value!==expected||s.el.readOnly||s.el.disabled)return fail("Text changed. Capture again instead of overwriting.");
      const proto=s.el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto,"value").set.call(s.el,text);
      dispatch(s.el);
      const end=undo?s.end:s.start+message.text.length;
      try{s.el.setSelectionRange(s.start,end);}catch{}
    }else{
      if(!s.node?.isConnected||s.node.data!==expected||!s.el.isContentEditable)return fail("Text changed. Capture again.");
      s.node.data=text;dispatch(s.el);
    }
    s.after=undo?null:text;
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
