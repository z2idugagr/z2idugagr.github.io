"""Check the tracked Pages site without submitting forms or logging visitor data."""
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
import sys
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import urlopen
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parents[1]
domain = (root / "CNAME").read_text().strip()
base = "https://" + domain + "/"
assert domain in {"locrank.com", "hankloc.com"}
loc = domain == "locrank.com"
critical = (["", "portfolio/short-video/", "enterprise-pilot/", "resume-en/", "en/", "b2b/", "trial/", "pricing/", "en/steam-store-tc-pack/"]
            if loc else ["", "store/global-short-video-localizer-pro/", "zh-tw/", "store/", "services/", "try/", "zh-tw/try/"])
errors, links, pages, scripts = [], [], {}, []


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path, self.ids, self.canonical = path, set(), []
        self.noindex = self.description = self.viewport = self.has_title = False
        self.script = None
        self.h1 = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "title":
            self.has_title = True
        if tag == "h1":
            self.h1 += 1
        if tag == "script" and not a.get("src"):
            self.script = a.get("type") or "text/javascript"
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical.append(a.get("href"))
        if tag == "meta":
            name = a.get("name")
            content = a.get("content") or ""
            self.description |= name == "description" and bool(content.strip())
            self.viewport |= name == "viewport"
            self.noindex |= name == "robots" and "noindex" in content.lower()
        refs = {"a":"href", "link":"href", "img":"src", "script":"src", "source":"src",
                "video":"src", "iframe":"src", "form":"action"}
        for ref in [a.get(refs.get(tag)), a.get("poster")]:
            if ref:
                links.append((self.path, ref, tag))

    def handle_data(self, data):
        if self.script == "application/ld+json":
            json.loads(data)
        if self.script in ("text/javascript", "application/javascript", "module"):
            scripts.append([self.path, data, self.script == "module"])

    def handle_endtag(self, tag):
        if tag == "script":
            self.script = None


def local(url):
    path = unquote(urlsplit(url).path).lstrip("/")
    if (root / path).is_dir():
        path = (path.rstrip("/") + "/" if path else "") + "index.html"
    return path


for f in root.rglob("*"):
    if any(part in {".git", "node_modules", "_site"} for part in f.relative_to(root).parts):
        continue
    if f.suffix == ".html":
        p = f.relative_to(root).as_posix()
        page = pages[p] = Page(p)
        page.feed(f.read_text(encoding="utf-8-sig"))
        page.close()
    if f.suffix == ".js":
        scripts.append([str(f.relative_to(root)), f.read_text(), False])

subprocess.run(["node", "--experimental-vm-modules", "-e", """
const vm=require("node:vm");
for (const [filename,src,mod] of JSON.parse(require("node:fs").readFileSync(0,"utf8"))) {
  if (mod) new vm.SourceTextModule(src,{identifier:filename});
  else new vm.Script(src,{filename});
}
"""], input=json.dumps(scripts), text=True, check=True)

for p, ref, tag in links:
    url = urlsplit(urljoin(base + p.removesuffix("index.html"), ref))
    if url.hostname != domain:
        continue
    target = local(url.geturl())
    if ".." in Path(target).parts or not (root / target).is_file():
        errors.append(f"{p} missing target {target}")
    elif tag == "a" and url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
        errors.append(f"{p} missing fragment {target}#{url.fragment}")

maps = ET.parse(root / "sitemap-index.xml").findall(".//{*}loc")
assert [m.text for m in maps] == [base + "sitemap.xml"]
urls = [x.text for x in ET.parse(root / "sitemap.xml").findall(".//{*}loc")]
assert urls and len(set(urls)) == len(urls)
assert "Sitemap: " + base + "sitemap.xml" in (root / "robots.txt").read_text()
for u in urls:
    page = pages.get(local(u))
    if not u.startswith(base) or not page or page.noindex or page.canonical != [u]:
        errors.append("Invalid sitemap target " + u)
for suffix in critical:
    pg = pages[suffix + "index.html"]
    if base + suffix not in urls or not (pg.has_title and pg.description and pg.viewport and pg.h1 == 1):
        errors.append("Critical page metadata " + suffix)
if loc:
    assert "/v1/lead" not in (root / "b2b/index.html").read_text()
    for path, slug in [("en", "srt-bilingual-subtitle-template-pack"), ("resume-en", "bilingual-resume-template-pack")]:
        assert "https://zidug.gumroad.com/l/" + slug in (root / path / "index.html").read_text()
    # Check customer-facing copy, including social metadata, FAQs and the search index.
    import re
    obsolete = re.compile(
        r"先把\s+常見|免費(?:試[譯審])?一頁|一頁免費|第一頁.{0,6}免費|免費試譯\s*500|"
        r"free (?:one|first)[ -]page|first page (?:is )?free|trial page costs nothing|"
        r"free 500[- ]word|Erste Seite kostenlos|Primera página de prueba gratuita|"
        r"Première page d.essai gratuite|最初の1ページは無料|첫 1페이지는 무료", re.I)
    for source in [*root.rglob("*.html"), root / "search-index.json", root / "llms.txt"]:
        if obsolete.search(source.read_text(encoding="utf-8")):
            errors.append(f"Obsolete sample offer or CTA spacing in {source.relative_to(root)}")
    assert "mailto:hello@hankloc.com?subject=Steam%20localization%20inquiry" in (root/"en/steam-store-tc-pack/index.html").read_text()
else:
    for path in ["try", "zh-tw/try"]:
        assert "/subtitle-qa.js" in (root/path/"index.html").read_text()
    subprocess.run(["node","scripts/test-subtitles.cjs"], check=True, cwd=root)

print(f"{domain} — {len(pages)} pages, {len(links)} links/assets, {len(scripts)} scripts, {len(urls)} sitemap URLs")
if errors:
    sys.exit("\n".join(errors[:20]) + f"\n{len(errors)} errors")
if "--live" in sys.argv:
    alias = "https://www." + domain + "/"
    with urlopen(alias, timeout=16) as res:
        if res.status != 200 or res.geturl() != base or not res.read(200):
            sys.exit("Unexpected www redirect for " + domain)
        print(res.status, alias, "->", base)
    product_urls = (["https://zidug.gumroad.com/l/" + name for name in
                    ("srt-bilingual-subtitle-template-pack", "bilingual-resume-template-pack")]
                    if loc else ["https://zidug.gumroad.com/l/" + name for name in
                    ("global-short-video-localizer-lite", "global-short-video-localizer-pro",
                     "product-photo-to-selling-video", "viral-quiz-kit", "taiwan-wording-checklist-free", "eufcpy")])
    for url in [base+p for p in critical + ["sitemap.xml", "robots.txt"]] + product_urls:
        with urlopen(url,timeout=16) as res:
            if res.status != 200 or not res.read(200):
                sys.exit("Availability failure " + url)
            print(res.status, url)
