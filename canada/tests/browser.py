"""Exercise every school in a local build with Chromium.

Run ./build_site.sh, then python3 canada/tests/browser.py --all-views.
Requires Playwright and its Chromium runtime. No logged-in browser is used.
"""
import argparse
import asyncio
import functools
import json
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.async_api import async_playwright

SITE = Path(__file__).resolve().parents[2] / "_site"


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def server():
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(SITE)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


async def check_one(context, root, s, idx, all_views):
    errors = []
    slug = s["slug"]
    width = (320, 390, 768, 1024, 1440)[idx % 5]
    page = await context.new_page()
    page.set_default_timeout(14000)
    await page.set_viewport_size({"width": width, "height": 930})
    page.on("pageerror", lambda e: errors.append("JS: " + str(e)[:200]))
    page.on("response", lambda r: errors.append(str(r.status)+" "+r.url) if r.status >= 400 else None)
    rendered = 0
    try:
        await page.goto(f"{root}/canada/{slug}/", wait_until="domcontentloaded")
        await page.locator("#sources").wait_for()
        await page.locator("#loading").wait_for(state="detached")
        assert await page.locator("h1").text_content() == s["zh"], "heading"
        if s["networks"]:
            await page.locator("#net .graph-points circle").first.wait_for(state="attached")
            choices = await page.locator("#network option").evaluate_all("rows => rows.map(r => r.value)")
            assert len(choices) == s["networks"], choices
            for i, choice in enumerate(choices if all_views else choices[:1]):
                if i:
                    await page.select_option("#network", choice)
                check = await page.locator("#net").evaluate("""svg => {
                  const points = [...svg.querySelectorAll("circle")];
                  const lines = [...svg.querySelectorAll("line")];
                  const keys = new Set(points.map(el => el.dataset.node));
                  return [points.length,lines.length,keys.size,
                    points.concat(lines).some(el =>
                      (el.tagName === "circle" ? ["cx","cy","r"] : ["x1","y1","x2","y2"])
                        .some(attr => !el.hasAttribute(attr) || !Number.isFinite(Number(el.getAttribute(attr))))),
                    document.documentElement.scrollWidth - document.documentElement.clientWidth];
                }""")
                if not check[0] or check[0] != check[2] or check[3] or check[4] > 1:
                    errors.append(f"{choice} {check} width={width}")
                rendered += 1
            if s["papers"]:
                await page.locator('[data-tab="works"]').click()
                assert await page.locator("[data-type=paper]").count(), "missing works"
            if s["grants"]:
                await page.locator('[data-tab="funding"]').click()
                assert await page.locator("[data-type=grant]").count(), "missing grants"
        else:
            assert await page.locator(".source-intro").count(), "no coverage note"
        assert await page.locator("#sources a").count(), "no source"
        plain_links = await page.locator("#sources a.out").evaluate_all(
            "links => links.filter(el => !getComputedStyle(el).textDecorationLine.includes('underline')).length")
        assert not plain_links, "inline source links must be distinguished without relying on colour"
        overflow = await page.evaluate("document.documentElement.scrollWidth - innerWidth")
        if overflow > 1:
            errors.append(f"overflow={overflow} at {width}")
    except Exception as e:
        errors.append(str(e)[:300] or repr(e))
    finally:
        await page.close()
    return slug, rendered, errors


async def verify(url, opts):
    full = json.loads((SITE / "canada/data/index.json").read_text())
    entries = list(full["schools"].values())
    if opts.only:
        entries = [x for x in entries if x["slug"] in opts.only]
        assert entries
    async with async_playwright() as api:
        browser = await api.chromium.launch()
        context = await browser.new_context(reduced_motion="reduce")
        async def allow_local(route):
            if route.request.url.startswith(url + "/"):
                await route.continue_()
            else:
                await route.abort()
        await context.route("**/*", allow_local)
        sem = asyncio.Semaphore(opts.workers)

        async def step(i, row):
            async with sem:
                return await check_one(context, url, row, i, opts.all_views)

        errors, total = {}, 0
        tasks = [step(i, row) for i, row in enumerate(entries)]
        for i, task in enumerate(asyncio.as_completed(tasks), start=1):
            slug, rendered, issues = await task
            total += rendered
            if issues:
                errors[slug] = issues
                print("Failed", slug, issues[:3], flush=True)
            if i % 20 == 0:
                print(i, "pages,", total, "graphs", flush=True)
        await browser.close()
    print(len(entries), "pages,", total, "graphs,", len(errors), "failed pages")
    if errors:
        raise SystemExit(1)
    if opts.all_views:
        assert total == sum(s["networks"] for s in entries)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workers", default=3, type=int)
    parser.add_argument("--all-views", action="store_true")
    parser.add_argument("--only", nargs="+")
    opts = parser.parse_args()
    httpd = server()
    try:
        asyncio.run(verify(f"http://127.0.0.1:{httpd.server_port}", opts))
    finally:
        httpd.shutdown()
