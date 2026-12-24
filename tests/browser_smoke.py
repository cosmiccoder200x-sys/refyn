"""Run via python tests/browser_smoke.py after npm run build. No live API calls."""
from pathlib import Path
import os
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from threading import Thread
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.send_header("Content-Type","text/html"); self.end_headers()
        self.wfile.write(b'<textarea id="editor">i am student</textarea><input id="secret" type="password" value="secret">')
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),Handler);Thread(target=server.serve_forever,daemon=True).start()
path=str(Path("dist").resolve())
with sync_playwright() as p, TemporaryDirectory() as profile:
    context=p.chromium.launch_persistent_context(profile,executable_path=os.environ.get("CHROME_EXECUTABLE"),headless=True,ignore_default_args=["--disable-extensions"],args=["--no-sandbox","--disable-extensions-except="+path,"--load-extension="+path])
    worker=context.service_workers[0] if context.service_workers else context.wait_for_event("serviceworker",timeout=15000)
    ext=worker.url.split("/")[2]
    options=context.new_page();options.goto(f"chrome-extension://{ext}/options.html")
    options.locator("#consent").click();options.locator("#consentDone").wait_for()
    options.locator("#provider").select_option("gemini")
    options.locator("#model").fill("test-model")
    options.locator("#key").fill("test-only-key")
    # Stub only network/permission boundary for an isolated, deterministic integration test.
    worker.evaluate("""() => { chrome.permissions.contains=async()=>true; globalThis.fetch=async()=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:'I am a student.'}]}}]}),{status:200,headers:{'Content-Type':'application/json'}}); }""")
    options.evaluate("""async()=>{const r=await chrome.runtime.sendMessage({type:"SAVE",config:{provider:"gemini",model:"test-model",key:"test-only-key",remember:false}});if(!r.ok)throw Error(r.error);}""")
    options.locator("#test").click();options.get_by_text("Connection successful.",exact=True).wait_for()
    panel=context.new_page();panel.goto(f"chrome-extension://{ext}/panel.html")
    panel.locator("#input").fill("i am student")
    panel.locator("#rewrite").click();panel.wait_for_function("document.querySelector('#result').innerText==='I am a student.'")
    panel.locator("#diff").check();assert panel.locator(".diff-added").count()>0
    panel.screenshot(path="/tmp/refyn-panel.png")
    # Test actual page content script selection/replace/undo in an isolated page.
    page=context.new_page();page.goto(f"http://127.0.0.1:{server.server_port}")
    page.evaluate("document.querySelector('#editor').focus();document.querySelector('#editor').select()")
    # Inject source in the test page's main context with a tiny message harness;
    # production injection and messaging require user-granted activeTab.
    page.evaluate("window.chrome={runtime:{id:'test',onMessage:{addListener(fn){window.refynListener=fn}}}}")
    page.add_script_tag(path="src/content.js")
    captured=page.evaluate("""()=>new Promise(resolve=>window.refynListener({type:'CAPTURE'},{id:'test'},resolve))""")
    assert captured["text"]=="i am student" and captured["editable"]
    assert page.evaluate("""token=>new Promise(resolve=>window.refynListener({type:'REPLACE',token,text:'I am a student.'},{id:'test'},resolve))""",captured["token"])["ok"]
    assert page.locator("#editor").input_value()=="I am a student."
    assert page.evaluate("""token=>new Promise(resolve=>window.refynListener({type:'UNDO',token},{id:'test'},resolve))""",captured["token"])["ok"]
    assert page.locator("#editor").input_value()=="i am student"
    page.locator("#secret").focus()
    assert not page.evaluate("""()=>new Promise(resolve=>window.refynListener({type:'CAPTURE'},{id:'test'},resolve))""")["ok"]
    options.locator("#clear").click();options.get_by_text("Key and saved rewrite history removed.",exact=True).wait_for()
    context.close()
server.shutdown()
print("Browser smoke passed: worker save/test/rewrite, panel diff, DOM replace/undo, sensitive field rejection, clear key.")
