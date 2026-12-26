"""Derive the Canadian university rows in the shared registry. Leave legacy URLs unchanged."""
import argparse
import json
from build import ROOT, load_institutions

START = "    // BEGIN Canadian entries"
END = "    // END Canadian entries"


def sync(check=False):
    schools = load_institutions()
    script = ROOT / "assets/nav.js"
    source = script.read_text("utf-8")
    prefix, rest = source.split(START, 1)
    _, tail = rest.split(END, 1)
    new = []
    dictionary = ROOT / "i18n/en.json"
    en = json.loads(dictionary.read_text("utf-8"))
    for row in sorted(schools.values(), key=lambda r: (not r["member"], r["name"].casefold())):
        if row["group"] != "university":
            continue
        slug = row["slug"]
        path = f"{slug}/" if row["legacy"] else f"canada/{slug}/"
        record = [slug, row["zh"], row["name"], "CA", path, row["province"],
                  " ".join((row["aliases"], row["city"])).strip()]
        assert all("<" not in v and ">" not in v for v in record)
        line = "    " + json.dumps(record, ensure_ascii=False) + ","
        if row["legacy"]:
            lines = prefix.splitlines()
            matches = [i for i, value in enumerate(lines) if value.startswith('    ["' + slug + '",')]
            if len(matches) != 1:
                raise ValueError("missing legacy link " + slug)
            lines[matches[0]] = line
            prefix = "\n".join(lines) + "\n"
        else:
            new.append(line)
        en[row["zh"]] = row["name"]
    updated = prefix + START + "\n" + "\n".join(new) + "\n" + END + tail
    if check:
        if source != updated or en != json.loads(dictionary.read_text("utf-8")):
            raise SystemExit("Refresh the school registry with python3 canada/scripts/sync_nav.py")
    else:
        script.write_text(updated, encoding="utf-8")
        dictionary.write_text(json.dumps(en, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    sync(parser.parse_args().check)
