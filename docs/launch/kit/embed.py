#!/usr/bin/env python3
"""Write a page's fonts into one stylesheet: a sandboxed frame may not load font files.
   python3 kit/embed.py <page-folder> <family>[:style[:weight]] ..."""
import base64, os, re, sys
kit = os.path.dirname(os.path.abspath(__file__)); page, wanted = sys.argv[1], sys.argv[2:]
out = ["/* Made by kit/embed.py from kit/fonts.css. All SIL Open Font License 1.1. */"]
for rule in re.findall(r"@font-face\{.*?\}", open(f"{kit}/fonts.css").read()):
    family = re.search(r'font-family:"?([^;"]+)', rule)[1]
    style = "italic" if "font-style:italic" in rule else "normal"
    weight = (re.search(r"font-weight:(\d+)", rule) or [0, "400"])[1]
    if not any(w in (family, f"{family}:{style}", f"{family}:{style}:{weight}") for w in wanted): continue
    data = lambda m: "url(data:font/woff2;base64," + base64.b64encode(open(f"{kit}/{m[1]}", "rb").read()).decode() + ")"
    out.append(re.sub(r"url\(([^)]+)\)", data, rule))
open(f"{page}/fonts.css", "w").write("\n".join(out) + "\n")
print(page, len(out) - 1, "faces")
