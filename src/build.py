"""Build Brand Astra from the master source (rules.js + check.js + app.html + Code.gs).

rules.js is the Recykal brand rulebook. It goes at the top of Code.gs and replaces the
/*@BRAND_RULES@*/ marker in app.html, so the server and the page always use the same rules.
prompts.js is the Prompt Library (it reads the rulebook); it replaces /*@BRAND_PROMPTS@*/.
check.js is the automatic check (no AI) that runs on the file in the browser; it replaces /*@BRAND_CHECK@*/.

Outputs (in the parent folder):
  brand-astra.html                      the app: runs inside Google Apps Script (opened on its own, it points to the company link)
  brand-astra-apps-script/Index.html    same file, for pasting into Apps Script
  brand-astra-apps-script/Code.gs       server code (rulebook + Code.gs)
  brand-astra-render/app/               the same Index.html and Code.gs, for the Render (Node) server, plus
                                        Demo.html: the sample-data preview the server shows until it is set up
Run: python3 build.py
The sample-data preview (code between /*@DEMO_START@*/ and /*@DEMO_END@*/) is left out unless you run
python3 build.py --demo, which also writes brand-check-demo.html for a hosted preview.
"""
import os, re, shutil, subprocess, sys, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
IN_REPO = os.path.exists(os.path.join(OUT, "server.js"))   # run from src/ inside the Render repository: build app/ only
app = open(os.path.join(HERE, "app.html"), encoding="utf-8").read()
rules = open(os.path.join(HERE, "rules.js"), encoding="utf-8").read()
check = open(os.path.join(HERE, "check.js"), encoding="utf-8").read()
prompts = open(os.path.join(HERE, "prompts.js"), encoding="utf-8").read()
code = rules + "\n" + open(os.path.join(HERE, "Code.gs"), encoding="utf-8").read()
assert app.count("/*@BRAND_RULES@*/") == 1, "app.html needs one /*@BRAND_RULES@*/ marker"
assert app.count("/*@BRAND_CHECK@*/") == 1, "app.html needs one /*@BRAND_CHECK@*/ marker"
assert app.count("/*@BRAND_PROMPTS@*/") == 1, "app.html needs one /*@BRAND_PROMPTS@*/ marker"
app = app.replace("/*@BRAND_PROMPTS@*/", prompts).replace("/*@BRAND_RULES@*/", rules).replace("/*@BRAND_CHECK@*/", check)
DEMO = "--demo" in sys.argv

# The browser tab icon: the Recykal icon from the official logo, black on light tabs and white on dark ones, as on recykal.com.
# app/icons/ holds the same icon, white on black, for browsers and phones that ask for a file.
MARK = "M88.6,154.1c-12.91-26.19-26.83-52.83-28.95-82.2-.29-4.6-.29-9.22,0-13.81,0-2.46.38-4.92.68-7.57.19-1.47,0-5.86,1.1-6.96C31.34,76.29,0,120.57,0,145.74c0,36.71,68.12,115.84,99.91,137,31.79,21.15,77.7.68,40.95-40.3-4.16-4.62-50.03-58.05-52.26-88.33 M99.91,8.47c-10.73,7.69-20.71,16.38-29.78,25.97-4.37,16.63-4.48,34.1-.34,50.78,4.58,18.36,10.92,36.22,18.92,53.36,2.12-28.83,46.93-84.01,52.15-89.84C167.56,18.96,150.64,0,127.17,0c-8.82,0-18.56,2.68-27.27,8.47 M184.68,242.43c-36.75,40.98,9.12,61.5,40.95,40.3,10.73-7.7,20.71-16.4,29.78-26,4.36-16.64,4.48-34.1.34-50.79-4.57-18.35-10.91-36.22-18.92-53.36-2.19,29.06-46.93,84.05-52.15,89.84 M236.95,137.07c12.83,26.22,26.83,52.83,28.95,82.42.28,4.59.28,9.19,0,13.78,0,2.5-.38,4.96-.68,7.57,0,1.48,0,5.9-1.1,7,30.09-32.92,61.35-77.24,61.35-102.41,0-36.71-68.12-115.84-99.91-136.96-31.79-21.12-77.62-.72-40.87,40.27,4.16,4.65,49.95,58.09,52.26,88.33"
def icon(fill):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -17.7 326.6 326.6"><path fill="{fill}" d="{MARK}"/></svg>'
    return "data:image/svg+xml," + urllib.parse.quote(svg, safe=" =:/,'()-.")
ICONS = "".join(f'<link rel="icon" type="image/svg+xml" media="(prefers-color-scheme: {m})" href="{icon(c)}">\n' for m, c in (("light", "#000"), ("dark", "#fff")))
ICONS += '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'

def page(app, demo):
    """The full HTML page, with the sample-data preview kept (demo) or removed (production)."""
    if demo:
        app = app.replace("/*@DEMO_START@*/", "").replace("/*@DEMO_END@*/", "")
    else:
        app, n = re.subn(r"\n[ \t]*/\*@DEMO_START@\*/.*?/\*@DEMO_END@\*/[ \t]*", "", app, flags=re.S)
        assert n >= 2, "expected the demo blocks"
    m = re.match(r"\s*<title>(.*?)</title>\n", app)
    assert m, "app.html must start with its <title>"
    body = app[m.end():]
    full = (
        "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n"
        "<base target=\"_top\">\n<title>Brand Astra</title>\n" + ICONS + "</head>\n<body>\n" + body + "\n</body>\n</html>\n"
    )
    return full, body

full, body = page(app, DEMO)
demo_full, demo_body = page(app, True)          # always built: the Render server shows it until it is set up
artifact = "<title>Brand Astra Demo</title>\n" + demo_body

if IN_REPO:
    os.makedirs(os.path.join(OUT, "app"), exist_ok=True)
    open(os.path.join(OUT, "app", "Index.html"), "w", encoding="utf-8").write(full)
    open(os.path.join(OUT, "app", "Code.gs"), "w", encoding="utf-8").write(code)
    open(os.path.join(OUT, "app", "Demo.html"), "w", encoding="utf-8").write(demo_full)
else:
    os.makedirs(os.path.join(OUT, "brand-astra-apps-script"), exist_ok=True)
    open(os.path.join(OUT, "brand-astra.html"), "w", encoding="utf-8").write(full)
    open(os.path.join(OUT, "brand-astra-apps-script", "Index.html"), "w", encoding="utf-8").write(full)
    open(os.path.join(OUT, "brand-astra-apps-script", "Code.gs"), "w", encoding="utf-8").write(code)
    if DEMO:
        open(os.path.join(OUT, "brand-check-demo.html"), "w", encoding="utf-8").write(artifact)
    # The Render repository gets the built app and a copy of this source.
    repo = os.path.join(OUT, "brand-astra-render")
    if os.path.isdir(repo):
        os.makedirs(os.path.join(repo, "app"), exist_ok=True)
        open(os.path.join(repo, "app", "Index.html"), "w", encoding="utf-8").write(full)
        open(os.path.join(repo, "app", "Code.gs"), "w", encoding="utf-8").write(code)
        open(os.path.join(repo, "app", "Demo.html"), "w", encoding="utf-8").write(demo_full)
        os.makedirs(os.path.join(repo, "src"), exist_ok=True)
        for f in ("app.html", "rules.js", "check.js", "prompts.js", "Code.gs", "build.py"):
            shutil.copyfile(os.path.join(HERE, f), os.path.join(repo, "src", f))

# Syntax-check the page script and the server code with Node, if available.
tmp = os.path.join(HERE, ".check")
os.makedirs(tmp, exist_ok=True)
open(os.path.join(tmp, "page.js"), "w", encoding="utf-8").write(full.split("<script>")[1].split("</script>")[0])
open(os.path.join(tmp, "demo.js"), "w", encoding="utf-8").write(demo_full.split("<script>")[1].split("</script>")[0])
open(os.path.join(tmp, "code.js"), "w", encoding="utf-8").write(code)
for f in ("page.js", "demo.js", "code.js"):
    r = subprocess.run(["node", "--check", os.path.join(tmp, f)], capture_output=True, text=True)
    if r.returncode:
        print(r.stderr); sys.exit(1)
print("built:", "demo" if DEMO else "production", len(full), "bytes, plus the demo page", len(demo_full), "bytes · syntax OK")
