"""Build the Canadian collection from the committed evidence snapshot, offline.

No network or non-standard Python packages are needed at publish time. Run
./build_site.sh from the repository root. The two audiences are a compact
national browser and independently addressable school pages with local data.
"""
from __future__ import annotations

import argparse
import csv
import gzip
import html
import io
import json
import math
import shutil
import zipfile
from collections import Counter, defaultdict
from itertools import chain
from itertools import combinations
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
ROOT = HERE.parent
DATA = HERE / "data"
FIELDS = ("26", "31", "16")
YEARS = tuple(range(2019, 2027))
SNAPSHOT = "2026-12-26"
CUTOFF = "2026-12-25"
TYPES = {
    "university": "大学及相关学院", "other": "其他教育机构",
    "north": "北部学院", "external": "境外院校在加项目",
}


def read_csv(name):
    with (DATA / name).open(encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)


def read_json(file):
    return json.loads(file.read_text(encoding="utf-8"))


def put_json(file, obj):
    file.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def publications():
    for year in YEARS:
        with gzip.open(DATA / "papers" / f"{year}.jsonl.gz", "rt", encoding="utf-8") as f:
            for line in f:
                yield json.loads(line)


def csv_cell(value):
    # Spreadsheet export is a separate presentation layer. Preserve raw metadata in JSON.
    s = str(value)
    return "'" + s if s.lstrip().startswith(("=", "+", "-", "@")) else s


def add_csv(bundle, name, head, records):
    entry = zipfile.ZipInfo(name, (2026, 12, 26, 0, 0, 0))
    entry.compress_type = zipfile.ZIP_DEFLATED
    with bundle.open(entry, "w") as f, io.TextIOWrapper(f, encoding="utf-8-sig", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(head)
        for row in records:
            writer.writerow([csv_cell(v) for v in row])


def different_people(left, right):
    """A sole author listing both addresses is not a coauthor pair."""
    return bool(left and right and (len(left) > 1 or len(right) > 1 or left[0] != right[0]))


def similarities(person_topics):
    """Top four positive TF-IDF cosine matches per person. No fabricated coauthorship."""
    eligible = {p: c for p, c in person_topics.items() if sum(c.values()) >= 3}
    if len(eligible) < 2:
        return []
    df = Counter(t for c in eligible.values() for t in c)
    inverse = {t: 1 + math.log((len(eligible) + 1) / (n + 1)) for t, n in df.items()}
    index = defaultdict(list)
    for p, c in eligible.items():
        weights = {t: math.log1p(count) * inverse[t] for t, count in c.items()}
        norm = math.sqrt(sum(x * x for x in weights.values()))
        for t, v in weights.items():
            index[t].append((p, v / norm))
    sim, shared = Counter(), Counter()
    for authors in index.values():
        for (a, wa), (b, wb) in combinations(sorted(authors), 2):
            sim[a, b] += wa * wb
            shared[a, b] += 1
    ranked = defaultdict(list)
    for (a, b), v in sim.items():
        if v >= 0.25 and shared[a, b] >= 2:
            ranked[a].append((-v, b))
            ranked[b].append((-v, a))
    keep = {tuple(sorted((p, q))) for p, values in ranked.items() for _, q in sorted(values)[:4]}
    return [[a, b, round(sim[a, b], 4), shared[a, b]] for a, b in sorted(keep)]


def school_page(row, template):
    links = [(row["home"], "学校官网"), (row["research"], "科研入口")]
    links += [(u["url"], u["name"]) for u in row["directory"]]
    if row["source"] and row["source"] not in {u for u, _ in links}:
        links.append((row["source"], "院校资料"))
    values = {
        "SLUG": row["slug"], "CHINESE": row["zh"], "SCHOOL": row["name"],
        "PLACE": row["city"], "PROVINCE": row["province"], "GROUP": TYPES[row["group"]],
    }
    out = template
    for key, value in values.items():
        out = out.replace("{{" + key + "}}", html.escape(value))
    return out.replace("{{FALLBACK}}", " · ".join(
        f'<a href="{html.escape(url)}">{html.escape(label)}</a>' for url, label in links if url))


def load_institutions():
    schools = {}
    for r in read_csv("institutions.csv"):
        for flag in ("legacy", "member"):
            r[flag] = r[flag] == "1"
        r["xy"] = [float(r["lon"]), float(r["lat"])] if r["lon"] and r["lat"] else None
        del r["lon"], r["lat"]
        r["directory"] = []
        schools[r["slug"]] = r
    for line in read_csv("directory.csv"):
        schools[line.pop("slug")]["directory"].append(line)
    return schools


def load_people():
    projects = defaultdict(dict)
    for r in read_csv("grants.csv"):
        projects[r["slug"]][r["application"]] = [
            r["application"], r["project"], r["field"], r["program"], int(r["competition"]),
            int(r["first"]), int(r["last"]), r["subject"], r["department"]]
    people = defaultdict(dict)
    for r in read_csv("researchers.csv"):
        k, pid = r["slug"], r["id"]
        if pid in people[k]:
            raise ValueError(f"duplicate profile {k} {pid}")
        people[k][pid] = dict(
            name=r["name"], fields=r["fields"].split("|"), evidence=r["evidence"],
            campus=r["campus"], url=r["profile"], sources=r["directory"].split("|") if r["directory"] else [],
            h=int(r["h_index"]) if r["h_index"] else None, orcid=r["orcid"],
            grants=[projects[k][n] for n in r["grants"].split("|") if n],
            years=[0] * len(YEARS), cites=0, n=0, main=0, large=0)
    return people, projects


def school_data(row, people, works, names, topics, orgs):
    """Store exact IDs in the detail file. View-specific graphs are derived from this one set."""
    count, total_topics, award_fields, directory = Counter(), Counter(), Counter(), defaultdict(set)
    person_topics = defaultdict(Counter)
    personal = defaultdict(Counter)
    coauthor, large, partner, institutions = Counter(), Counter(), Counter(), Counter()
    local_names, topic_ids, org_ids, all_years = set(), set(), set(), Counter()
    subject_names = {f: set() for f in FIELDS}
    for pid, p in people.items():
        for f in p["fields"]:
            subject_names[f].add(pid)
        for url in p["sources"]:
            directory[url].update(p["fields"])
        award_fields.update(x[2] for x in p["grants"])
    for rec in works:
        wid, _, _, date, citations, _, _, topic, size, authors, partners, outside = rec
        subject = topics[topic][3] if topic else ""
        core = subject in FIELDS
        count[subject if core else "other"] += 1
        all_years[int(date[:4])] += 1
        count["large"] += int(size >= 100)
        if topic:
            topic_ids.add(topic)
            total_topics[topic] += 1
        local_names.update(authors)
        ids = sorted(p for p in authors if p in people)
        for pid in ids:
            p = people[pid]
            p["n"] += 1
            p["main"] += int(core)
            p["large"] += int(size >= 100)
            p["cites"] += citations
            p["years"][int(date[:4]) - YEARS[0]] += 1
            if topic:
                person_topics[pid][topic] += 1
        for pair in combinations(ids, 2):
            (coauthor if size < 100 else large)[pair] += 1
        if size >= 100:
            continue
        for other in partners:
            partner[other] += 1
        for org, only in outside.items():
            # A person's own second address alone cannot count as their collaborator.
            if len(authors) == 1 and only == authors[0]:
                continue
            org_ids.add(org)
            institutions[org] += 1
            for pid in ids:
                if only != pid:
                    personal[pid][org] += 1
    for pid, p in people.items():
        p["topics"] = person_topics[pid].most_common(12)
        p["orgs"] = personal[pid].most_common()
    summaries = [[a, b, coauthor[a, b], large[a, b]] for a, b in sorted(coauthor.keys() | large.keys())]
    sim = similarities(person_topics)
    source_count = Counter("D" if p["evidence"].startswith("D") else p["evidence"] for p in people.values())
    n_primary = sum(count[f] for f in FIELDS)
    fields = {f: [count[f], len(subject_names[f]), award_fields[f]] for f in FIELDS}
    enterprises = sum(orgs[o][1] == "company" for o in institutions)
    cross = sum(not set(people[a]["fields"]).intersection(people[b]["fields"]) for a, b in coauthor)
    networks = []
    if works:
        networks += ["main", "topics", "papers"]
        networks += [f for f in FIELDS if count[f]]
    if coauthor:
        networks.append("coauthor")
    if large:
        networks.append("large")
    if cross:
        networks.append("cross")
    if sim:
        networks.append("similarity")
    if partner:
        networks.append("schools")
    if enterprises:
        networks.append("companies")
    if len(institutions) > enterprises:
        networks.append("institutes")
    if award_fields:
        networks.append("grants")
    status = "profiles" if people and works else "papers" if works else "directory"
    row.update(
        core=n_primary, extra=count["other"], papers=len(works), people=len(people),
        signed=sum(p["n"] > 0 for p in people.values()), grants=sum(award_fields.values()),
        faculty=source_count["D"], inferred=source_count["I"], nAuthors=len(local_names),
        fields=fields, status=status, networks=len(networks), collaborations=len(coauthor),
        large=count["large"], partnerships=len(partner), companies=enterprises,
        top=total_topics.most_common(4), years=[all_years[y] for y in YEARS])
    return {
        "people": people, "networks": networks, "coauthor": summaries, "similar": sim,
        "partners": partner.most_common(), "institutions": institutions.most_common(),
        "orgs": {k: orgs[k] for k in sorted(org_ids)}, "topics": {k: topics[k] for k in sorted(topic_ids)},
        "top": total_topics.most_common(), "departments": [[url, sorted(fs)] for url, fs in sorted(directory.items())],
        "bylines": {k: names[k] for k in sorted(local_names) if k in names and k not in people},
    }


def merge_hub_stats(target, schools):
    """Recount the graphs we actually publish instead of duplicating historical constants."""
    stats = {}
    for pattern in ("*/data/profs.json", "schools/*/data/profs.json"):
        for file in sorted(target.glob(pattern)):
            slug = file.parent.parent.name
            index = file.with_name("index.json")
            if not index.exists():
                continue
            networks, profiles = read_json(index), read_json(file)
            if not isinstance(networks, list) or not isinstance(profiles, dict):
                continue
            main = next((net for net in networks if net.get("id") == "main"), None)
            if main is None:
                continue
            stats[slug] = [len(profiles), sum(p.get("n_works", 0) for p in profiles.values()),
                           len(networks), main["nodes"]]
    for slug, school in schools.items():
        if school["group"] == "university" and not school["legacy"]:
            if slug in stats:
                raise ValueError("Conflicting school key: " + slug)
            stats[slug] = [school["people"], school["papers"], school["networks"], None]
    if (target / "schools" / "index.html").is_file():
        put_json(target / "schools" / "stats.json", stats)


def produce(target):
    """Write only to a new site assembly. Keep source CSV and compressed evidence read-only."""
    dest = target / "canada"
    shutil.copytree(HERE / "site", dest, dirs_exist_ok=True)
    folder = dest / "data"
    template = (HERE / "templates" / "school.html").read_text(encoding="utf-8")
    schools = load_institutions()
    people, funding = load_people()
    topics = read_json(DATA / "topics.json")
    orgs = read_json(DATA / "institutions_external.json")
    with gzip.open(DATA / "bylines.json.gz", "rt", encoding="utf-8") as f:
        names = json.load(f)
    # The two chapter snapshots have different criteria. A deep link requires
    # both the author identifier and the exact institution to agree.
    quantum_file = ROOT / "na-quantum-chem-map" / "site" / "data" / "network.json"
    if quantum_file.is_file():
        inst = {v["oa"]: k for k, v in schools.items() if v["oa"]}
        for node in read_json(quantum_file)["nodes"]:
            k = inst.get(node["i"])
            if k and node["id"] in people[k]:
                people[k][node["id"]]["quantum"] = node["a"]
    papers, national = defaultdict(list), defaultdict(Counter)
    by_year = defaultdict(list)
    big_national = Counter()
    core, extra, big = 0, 0, 0
    all_ids, all_doi = set(), set()
    field_counts = Counter()
    links = []
    for record in publications():
        wid, doi, title, date, cited, kind, venue, topic, size, roster, org = record
        assert wid not in all_ids and (not doi or doi.casefold() not in all_doi), wid
        all_ids.add(wid)
        if doi:
            all_doi.add(doi.casefold())
        f = topics[topic][3] if topic else ""
        primary = f in FIELDS
        core += int(primary)
        extra += int(not primary)
        big += int(size >= 100)
        field_counts[f if primary else "other"] += 1
        partners = defaultdict(list)
        for a, b in combinations(sorted(roster), 2):
            if not different_people(roster[a], roster[b]):
                continue
            if primary:
                if size < 100:
                    national[a, b][f] += 1
                else:
                    big_national[a, b] += 1
            if size < 100:
                partners[a].append(b)
                partners[b].append(a)
        for k, authors in roster.items():
            assert k in schools
            papers[k].append(record[:9] + [authors, partners[k], org])
        by_year[date[:4]].append([wid, doi, title, date, cited, topic, list(roster)])
        links.append([wid, "https://openalex.org/" + wid, "https://doi.org/" + doi if doi else "",
                      title, date, venue, kind, f, topic, cited, size, "|".join(roster)])
    # These files load on demand only when the visitor switches to publication search.
    for year, records in by_year.items():
        put_json(folder / f"find-{year}.json", records)
    scholar_index, roster_links, coauth, org_links = [], [], [], []
    for k, r in schools.items():
        path = dest / k
        path.mkdir(exist_ok=True)
        works = sorted(papers[k], key=lambda w: (w[3], w[0]), reverse=True)
        details = school_data(r, people[k], works, names, topics, orgs)
        assert all(p["n"] for aid, p in people[k].items() if aid.startswith("A")), k
        assert r["grants"] == len(funding[k]), k
        for pid, p in people[k].items():
            scholar_index.append([k, pid, p["name"], p["fields"], p["evidence"], p["n"],
                                  [t for t, _ in p["topics"][:6]],
                                  [v[1] for v in p["grants"]], p["campus"], p.get("quantum", "")])
            for grant in p["grants"]:
                roster_links.append([k, pid, p["name"], grant[0]])
        coauth.extend([k, *e] for e in details["coauthor"])
        org_links.extend([k, oid, *orgs[oid], num] for oid, num in details["institutions"])
        put_json(path / "profile.json", details)
        if works:
            put_json(path / "papers.json", works)
        (path / "index.html").write_text(school_page(r, template), encoding="utf-8")
    school_links = [[a, b] + [national[a, b][f] for f in FIELDS] + [big_national[a, b]]
                    for a, b in sorted(national.keys() | big_national.keys())]
    summary = {
        "snapshot": SNAPSHOT, "through": CUTOFF, "years": YEARS, "schools": schools, "edges": school_links,
        "totals": {
            "entries": len(schools), "members": sum(s["member"] for s in schools.values()),
            "records": sum(len(s["directory"]) for s in schools.values()),
            "university": sum(s["group"] == "university" for s in schools.values()),
            "legacy": sum(s["legacy"] for s in schools.values()),
            "profiles": len(scholar_index), "papers": len(all_ids), "core": core, "extra": extra, "large": big,
            "institutionsWithWorks": sum(s["core"] > 0 for s in schools.values()),
            "institutionsWithProfiles": sum(s["people"] > 0 for s in schools.values()),
            "grants": len({a for _, _, _, a in roster_links}), "grantLinks": len(roster_links),
            "pairs": sum(sum(row[2:5]) > 0 for row in school_links),
            "networks": sum(s["networks"] for s in schools.values()), "fields": dict(field_counts),
            "quantumLinks": sum(bool(p[9]) for p in scholar_index),
            "evidence": dict(Counter(p[4] for p in scholar_index)),
        }}
    put_json(folder / "index.json", summary)
    put_json(folder / "search.json", scholar_index)
    shutil.copy2(DATA / "topics.json", folder / "topics.json")
    with zipfile.ZipFile(folder / "canada.zip", "w") as z:
        for key in ("institutions", "directory", "members", "researchers", "departments", "grants"):
            rows = read_csv(key + ".csv")
            first = next(rows)
            add_csv(z, key + ".csv", first.keys(), (row.values() for row in chain([first], rows)))
        add_csv(z, "grant-links.csv", ["school", "researcher", "name", "application"], roster_links)
        add_csv(z, "profile-works.csv", ["school", "researcher", "work_id"],
                ([k, aid, rec[0]] for k in schools for rec in papers[k] for aid in rec[9] if aid in people[k]))
        add_csv(z, "coauthors.csv", ["school", "first_id", "second_id", "standard", "large"], coauth)
        add_csv(z, "organization-links.csv", ["school", "institution", "name", "type", "country", "works"], org_links)
        add_csv(z, "cross-school.csv", ["a", "b", "mathematics", "physics", "chemistry", "large"], school_links)
        add_csv(z, "publications.csv", ["id", "openalex", "doi", "title", "date", "venue", "type",
                "field", "topic", "citations", "byline_size", "schools"], links)
        add_csv(z, "topics.csv", ["id", "topic", "subfield_id", "subfield", "field"],
                ([t, *v] for t, v in topics.items()))
        entry = zipfile.ZipInfo("README.md", (2026, 12, 26, 0, 0, 0))
        z.writestr(entry, (HERE / "README.md").read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    merge_hub_stats(target, schools)
    print("Canada:", json.dumps(summary["totals"], ensure_ascii=False))
    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=ROOT / "_site")
    args = parser.parse_args()
    if args.site.resolve() in (ROOT, HERE, DATA, HERE / "site"):
        parser.error("Choose a separate build destination")
    produce(args.site)
