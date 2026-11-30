"""Add canonical, Open Graph, X card, theme colour, manifest and JSON-LD tags to every real page
shell. Idempotent: the block between the SEO markers is replaced on each run.
  python scripts/seo-heads.py
"""
import json
import re
from pathlib import Path

SITE = "https://midnight-cipher.cv"
ROOT = Path(__file__).resolve().parents[1]
PAGES = {"/": "index.html", "/diner": "diner/index.html", "/motel": "motel/index.html", "/map": "map/index.html", "/visitors": "visitors/index.html"}
START, END = "<!-- seo:start -->", "<!-- seo:end -->"

GAME = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    "name": "Mile 404: Hollow Mile",
    "url": SITE + "/",
    "description": "A haunted-town browser game built as an interactive 404 page. Drive a 1953 Cadillac into Hollow Mile, a Route 66 town bypassed by Interstate 40 on 17 November 1961, and every missing URL on the site becomes a broken road into a ruined version of it.",
    "genre": ["Horror", "Exploration", "Interactive fiction"],
    "gamePlatform": "Web browser",
    "applicationCategory": "Game",
    "operatingSystem": "Any (WebGL2)",
    "inLanguage": "en",
    "isAccessibleForFree": True,
    "accessibilityFeature": ["captions", "transcript", "reducedMotionSupport", "keyboardNavigation"],
    "accessMode": ["visual", "auditory", "textual"],
}

for path, file in PAGES.items():
    html_path = ROOT / file
    html = html_path.read_text(encoding="utf-8")
    title = re.search(r"<title>(.*?)</title>", html).group(1)
    description = re.search(r'<meta name="description" content="(.*?)"', html).group(1)
    url = SITE + (path if path == "/" else path + "/")
    page = GAME if path == "/" else {"@context": "https://schema.org", "@type": "WebPage", "name": title, "url": url, "description": description, "isPartOf": {"@type": "WebSite", "name": "Mile 404: Hollow Mile", "url": SITE + "/"}}
    block = f"""{START}
    <link rel="canonical" href="{url}" />
    <meta name="theme-color" content="#12090c" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="apple-touch-icon" href="/icon-512.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Mile 404: Hollow Mile" />
    <meta property="og:title" content="{title}" />
    <meta property="og:description" content="{description}" />
    <meta property="og:url" content="{url}" />
    <meta property="og:image" content="{SITE}/og.jpg" />
    <meta property="og:image:alt" content="A dusty 1953 Cadillac at night outside Hollow Mile, under a billboard lit with a broken URL." />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{title}" />
    <meta name="twitter:description" content="{description}" />
    <meta name="twitter:image" content="{SITE}/og.jpg" />
    <script type="application/ld+json">{json.dumps(page)}</script>
    {END}"""
    if START in html:
        html = re.sub(re.escape(START) + ".*?" + re.escape(END), block, html, flags=re.S)
    else:
        html = html.replace("  </head>", "    " + block + "\n  </head>", 1)
    html_path.write_text(html, encoding="utf-8")
    print("seo", file)
