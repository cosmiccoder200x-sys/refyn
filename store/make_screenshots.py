"""Regenerate store images from the real extension. Run after npm run build. The AI reply is stubbed."""
import base64, json, os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
path, out = str(root / "dist"), root / "store" / "screenshots"
font = base64.b64encode((root / "src/fonts/nunito-latin-wght-normal.woff2").read_bytes()).decode()
url = lambda png: "data:image/png;base64," + base64.b64encode(png).decode()

with sync_playwright() as p, TemporaryDirectory() as profile:
    ctx = p.chromium.launch_persistent_context(profile, executable_path=os.environ.get("CHROME_EXECUTABLE"), headless=True,
        ignore_default_args=["--disable-extensions"], args=["--no-sandbox", f"--disable-extensions-except={path}", f"--load-extension={path}"])
    worker = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event("serviceworker")
    ext = worker.url.split("/")[2]

    def reply(text):
        body = json.dumps({"candidates": [{"content": {"parts": [{"text": text}]}}]})
        worker.evaluate("b=>{chrome.permissions.contains=async()=>true;globalThis.fetch=async()=>new Response(b,{status:200})}", body)

    def open_page(name, width, height):
        page = ctx.new_page(); page.set_viewport_size({"width": width, "height": height})
        page.goto(f"chrome-extension://{ext}/{name}.html"); page.wait_for_timeout(600)
        return page

    def edit(page, mode, before, after, removed=False):
        reply(after)
        page.click(f"#modes button[data-mode={mode}]"); page.fill("#input", before); page.click("#rewrite")
        try: page.wait_for_selector("#resultSection:not([hidden])", timeout=8000)
        except Exception:
            print("STUCK:", page.inner_text("body")[:600]); raise
        if removed: page.check("#diff")
        page.wait_for_timeout(300)
        return page.screenshot(full_page=True)

    reply("ok")
    options = open_page("options", 700, 800)
    options.click("#consent"); options.wait_for_timeout(200)
    options.evaluate("async()=>chrome.runtime.sendMessage({type:'SAVE',config:{provider:'gemini',model:'example-model',key:'example-key',remember:false}})")

    shots = []
    popup = open_page("popup", 400, 600)
    shots.append(("1-fix-grammar", "Fix grammar in one click", "Changes are highlighted, so you can check them before you use them.",
        edit(popup, "grammar", "thanks for you're email. i will sends the report by friday.", "Thanks for your email. I will send the report by Friday.")))
    popup = open_page("popup", 400, 600)
    shots.append(("2-change-tone", "Pick the tone you need", "Professional, concise, friendly email and more.",
        edit(popup, "professional", "hey, cant make the meeting today. can we do tomorrow instead?", "Hello, I am unable to attend today's meeting. Could we meet tomorrow instead?")))
    popup = open_page("popup", 400, 600)
    shots.append(("3-see-removed", "See exactly what changed", "Turn on removed words to compare with your original.",
        edit(popup, "concise", "I just wanted to quickly let you know that the files are now ready for you.", "The files are ready for you.", removed=True)))
    popup.close()
    settings = open_page("options", 620, 800)
    settings.evaluate("document.querySelector('#consentSection').hidden=true;document.querySelector('#status').textContent=''")
    shots.append(("4-your-own-key", "Use your own AI key", "Gemini, OpenAI, Groq, OpenRouter or Anthropic. No PolishT account.", settings.screenshot()))

    canvas = ctx.browser.new_page() if ctx.browser else ctx.new_page()
    css = f"@font-face{{font-family:N;font-weight:200 900;src:url(data:font/woff2;base64,{font})}}body{{margin:0;font-family:N;background:#ffe14d;color:#1d1b16;overflow:hidden}}"
    def render(name, size, html):
        canvas.set_viewport_size({"width": size[0], "height": size[1]})
        canvas.set_content(f"<style>{css}</style>{html}"); canvas.evaluate("document.fonts.ready"); canvas.wait_for_timeout(300)
        canvas.screenshot(path=str(out / f"{name}.png"), scale="css")
    for name, title, line, png in shots:
        render(name, (1280, 800), f"""<div style="display:flex;width:1280px;height:800px;align-items:center;justify-content:center;gap:80px">
          <div style="width:520px"><div style="font-size:30px;font-weight:900;margin-bottom:28px">PolishT</div>
          <h1 style="font-size:64px;line-height:1.08;margin:0 0 24px;font-weight:900">{title}</h1><p style="font-size:26px;line-height:1.45;margin:0;font-weight:600">{line}</p></div>
          <div style="width:480px;height:720px;display:flex;align-items:center;justify-content:center"><img src="{url(png)}" style="max-width:480px;max-height:720px;border:3px solid #1d1b16;border-radius:14px;background:#fff"></div></div>""")
    render("promo-440x280", (440, 280), """<div style="width:440px;height:280px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#1d1b16;color:#fff">
      <div style="font-size:72px;font-weight:900">Polish<span style="background:#ffe14d;color:#1d1b16;padding:0 8px">T</span></div><div style="font-size:21px;font-weight:700;margin-top:10px">Better writing with your own AI key</div></div>""")
    ctx.close()
print("Store images written to store/screenshots/")
