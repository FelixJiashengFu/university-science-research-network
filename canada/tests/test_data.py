"""Regressions for Canada's published directory, identity joins, study and export scopes."""
import csv
import gzip
import io
import json
import re
import sys
import unittest
import zipfile
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import build
from sync_nav import sync

SITE = build.ROOT / "_site"
CANADA = SITE / "canada"
FIELDS = ("26", "31", "16")
REGIONS = set("BC AB SK MB ON QC NL NB NS PE NT YT NU".split())
LEGACY = set("uoft ubc mcgill mcmaster waterloo udem ualberta".split())


def rows(name):
    return list(build.read_csv(name + ".csv"))


def is_web(url):
    value = urlsplit(url)
    return (value.scheme in ("http", "https") and value.hostname and "." in value.hostname
            and not value.username and not value.password and not re.search(r'[\s"<>\\]', url))


class CanadianNetwork(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.read_json(CANADA / "data/index.json")
        cls.schools = cls.data["schools"]
        cls.totals = cls.data["totals"]
        cls.profiles = {(p["slug"], p["id"]): p for p in rows("researchers")}

    def test_all_directory_rows_and_members(self):
        directory = rows("directory")
        self.assertEqual(len(directory), 230)
        self.assertEqual(len({r["id"] for r in directory}), len(directory))
        self.assertEqual(set(self.schools), {r["slug"] for r in directory} |
                         {"stpauls", "rmcsj", "guelphhumber", "bluequills", "aurora", "arctic"})
        self.assertEqual(set(self.schools), {r["slug"] for r in rows("institutions")})
        self.assertEqual({r["province"] for r in self.schools.values()}, REGIONS)
        self.assertEqual({k for k, r in self.schools.items() if r["legacy"]}, LEGACY)
        members = rows("members")
        self.assertEqual(len(members), 97)
        self.assertEqual({r["slug"] for r in members}, {k for k, r in self.schools.items() if r["member"]})
        self.assertEqual(self.totals["members"], 97)
        self.assertEqual(len(self.schools), self.totals["entries"])
        self.assertEqual(Counter(r["group"] for r in self.schools.values()),
                         Counter(university=139, other=63, external=14, north=2))
        self.assertEqual(len(self.schools["cbu"]["directory"]), 4)
        self.assertEqual(len(self.schools["mun"]["directory"]), 4)
        self.assertEqual(len(self.schools["yorkville"]["directory"]), 3)
        self.assertNotEqual(self.schools["smu"]["oa"], self.schools["stmuc"]["oa"])
        self.assertNotEqual(self.schools["concordia"]["oa"], self.schools["cue"]["oa"])
        self.assertIn("Ryerson", self.schools["tmu"]["aliases"])
        self.assertIn("UOIT", self.schools["ontariotech"]["aliases"])
        self.assertEqual({f["properties"]["code"] for f in build.read_json(CANADA / "data/provinces.json")["features"]}, REGIONS)

    def test_sources_and_unique_keys(self):
        ids = [s["oa"] for s in self.schools.values() if s["oa"]]
        self.assertEqual(len(set(ids)), len(ids))
        for k, s in self.schools.items():
            self.assertRegex(k, r"^[a-z0-9-]+$")
            self.assertTrue(s["directory"] or is_web(s["source"]), k)
            for u in [s["home"], s["source"], s["research"], s["ror"]]:
                self.assertTrue(not u or is_web(u), (k, u))
            if s["group"] == "external":
                self.assertIsNone(s["xy"])
            else:
                x, y = s["xy"]
                self.assertTrue(-141 < x < -50 and 40 < y < 84, k)
            for r in s["directory"]:
                for field in ("programs", "graduate", "url"):
                    if r[field]:
                        self.assertTrue(is_web(r[field]), (k, field, r[field]))
                self.assertIn("id=" + r["id"], r["url"])
        self.assertEqual(len(self.profiles), len(rows("researchers")))
        self.assertEqual(len(self.profiles), self.totals["profiles"])
        identifiers = set()
        for (k, pid), p in self.profiles.items():
            self.assertIn(k, self.schools)
            self.assertTrue(p["name"] and "@" not in p["name"])
            self.assertTrue(set(p["fields"].split("|")) <= set(FIELDS))
            self.assertIn(p["evidence"], ("DG","D","G","I"))
            self.assertEqual("G" in p["evidence"], bool(p["grants"]))
            self.assertEqual("D" in p["evidence"], bool(p["directory"]))
            for u in [p["profile"], p["orcid"], *p["directory"].split("|")]:
                self.assertTrue(not u or is_web(u), (k,pid,u))
            if p["orcid"]:
                self.assertNotIn((k,p["orcid"]), identifiers)
                identifiers.add((k,p["orcid"]))
            if p["openalex_id"]:
                self.assertEqual(p["openalex_id"], pid)
                self.assertRegex(pid, "^A[0-9]+$")
            if p["evidence"] == "I":
                self.assertTrue(p["openalex_id"])
                self.assertGreaterEqual(int(p["h_index"]), 8 if p["fields"] == "26" else 12)

    def test_all_awards_linked_once_per_institution(self):
        awards = rows("grants")
        recorded = Counter((x["slug"], x["application"]) for x in awards)
        represented = Counter((k, g) for (k, pid), p in self.profiles.items()
                              for g in p["grants"].split("|") if g)
        self.assertEqual(len(recorded), len(awards))
        self.assertEqual(recorded, represented)
        self.assertEqual(len({x["application"] for x in awards}), self.totals["grants"])
        self.assertEqual(len(awards), self.totals["grantLinks"])
        for r in awards:
            self.assertTrue(2022 <= int(r["first"]) <= int(r["last"]) <= 2025)
            self.assertTrue(r["project"] and r["field"] in FIELDS)

    def test_dual_affiliation_and_similarity(self):
        self.assertFalse(build.different_people(["A1"], ["A1"]))
        self.assertTrue(build.different_people(["A1"], ["A2"]))
        self.assertTrue(build.different_people(["A1","A2"], ["A1"]))
        self.assertFalse(build.different_people(["A1"], []))
        self.assertEqual(build.similarities({"A1":Counter(t=4), "A2":Counter(t=4)}), [])
        common = Counter(t=2, u=2)
        self.assertEqual(build.similarities({"A1":common, "A2":common}), [["A1","A2",1.0,2]])
        local = {"A1":dict(fields=["26"], evidence="D", grants=[], sources=[],
                           n=0,years=[0]*8,main=0,cites=0,large=0)}
        paper = ["W1","", "Example", "2023-03-02", 0, "article", "", "T1", 2, ["A1"], [], {"I1":"A1","I2":""}]
        detail = build.school_data({},local,[paper],{},{"T1":["test","2600","sub","26"]},
                                   {"I1":["self","company","CA"],"I2":["other","company","CA"]})
        self.assertEqual(detail["people"]["A1"]["orgs"],[("I2",1)])
        self.assertNotIn("I1", detail["orgs"])

    def test_recompute_all_edges_and_documents(self):
        topics = build.read_json(build.DATA / "topics.json")
        orgs = build.read_json(build.DATA / "institutions_external.json")
        with gzip.open(build.DATA / "bylines.json.gz", "rt", encoding="utf-8") as f:
            byline = json.load(f)
        seen, dois, labels = set(), set(), Counter()
        degrees, evidence, cross = Counter(), Counter(), defaultdict(Counter)
        for wid,doi,title,date,cited,kind,venue,topic,size,roster,other in build.publications():
            self.assertRegex(wid, "^W[0-9]+$")
            self.assertNotIn(wid, seen)
            seen.add(wid)
            if doi:
                self.assertNotIn(doi.casefold(), dois)
                dois.add(doi.casefold())
            self.assertTrue("2019-01-01" <= date <= self.data["through"], wid)
            self.assertIn(kind, ("article","review","preprint","letter"))
            self.assertTrue(roster)
            self.assertGreaterEqual(cited, 0)
            self.assertTrue(other.keys() <= orgs.keys())
            if size >= 100:
                self.assertEqual(other, {})
            f = topics[topic][3] if topic else ""
            labels[f if f in FIELDS else "other"] += 1
            for k, ids in roster.items():
                self.assertIn(k, self.schools)
                self.assertEqual(len(set(ids)),len(ids))
                self.assertTrue(ids)
                degrees[k, "core" if f in FIELDS else "extra"] += 1
                for pid in ids:
                    self.assertTrue(pid.startswith("#") or pid in byline, (k, pid))
                    if (k,pid) in self.profiles:
                        evidence[k,pid] += 1
                if f not in FIELDS:
                    self.assertTrue(any((k,p) in self.profiles and self.profiles[k,p]["evidence"] != "I"
                                        for p in ids), wid)
            if f in FIELDS:
                for a,b in combinations(sorted(roster), 2):
                    if len(set(roster[a] + roster[b]))>1:
                        cross[a,b]["large" if size>=100 else f] += 1
        self.assertEqual(len(seen),self.totals["papers"])
        self.assertEqual(labels, self.totals["fields"])
        self.assertEqual(sum(v for f,v in labels.items() if f in FIELDS),self.totals["core"])
        self.assertEqual([[a,b]+[cross[a,b][f] for f in (*FIELDS,"large")] for a,b in sorted(cross)],self.data["edges"])
        for k, row in self.schools.items():
            self.assertEqual([row["core"],row["extra"]],[degrees[k,"core"],degrees[k,"extra"]])
            directory = CANADA / k
            d = build.read_json(directory / "profile.json")
            main = (directory/"index.html").read_text()
            self.assertIn('data-school="'+k+'"',main)
            self.assertNotIn("{{", main)
            self.assertEqual(len(d["people"]), row["people"])
            self.assertEqual(len(d["networks"]),row["networks"])
            self.assertEqual((directory/"papers.json").exists(),bool(row["papers"]))
            if row["papers"]:
                works = build.read_json(directory / "papers.json")
                self.assertEqual(len({w[0] for w in works}),row["papers"])
                pairs = Counter()
                for w in works:
                    self.assertTrue(set(w[10])<=self.schools.keys())
                    self.assertNotIn(k,w[10])
                    for a,b in combinations(sorted(set(w[9]) & d["people"].keys()),2):
                        pairs[a,b,w[8]>=100] += 1
                self.assertEqual(len({(a,b) for a,b,big in pairs}), len(d["coauthor"]))
                for a,b,n,m in d["coauthor"]:
                    self.assertEqual((n,m),(pairs[a,b,False],pairs[a,b,True]))
            for pid, p in d["people"].items():
                self.assertEqual(p["n"],evidence[k,pid])
                self.assertEqual(p["n"],sum(p["years"]))
                self.assertEqual(pid.startswith("A"),bool(p["n"]))

    def test_old_registry_and_download(self):
        sync(check=True)
        nav = (SITE/"assets/nav.js").read_text()
        block = nav.split("  const SCHOOLS = [",1)[1].split("\n  ];",1)[0]
        links = [json.loads(x.strip().rstrip(",")) for x in block.splitlines() if x.strip().startswith("[")]
        self.assertEqual(len({r[0] for r in links}),len(links))
        self.assertEqual(len(links),165)
        self.assertEqual({r[0] for r in links if r[3]=="CA"}, {k for k,v in self.schools.items() if v["group"]=="university"})
        stats = build.read_json(SITE / "schools/stats.json")
        self.assertEqual(set(stats),{r[0] for r in links})
        for k, zh, name, cc, rel, *rest in links:
            self.assertTrue((SITE/rel/"index.html").is_file(),k)
            if k in LEGACY:
                self.assertEqual(rel,k+"/")
            elif cc=="CA":
                s = self.schools[k]
                self.assertEqual(stats[k][:3],[s["people"],s["papers"],s["networks"]])
        with zipfile.ZipFile(CANADA / "data/canada.zip") as z:
            self.assertIsNone(z.testzip())
            self.assertEqual(len([f for f in z.namelist() if f.endswith(".csv")]),13)
            with z.open("publications.csv") as src:
                reader = csv.DictReader(io.TextIOWrapper(src, encoding="utf-8-sig"))
                self.assertEqual(sum(r["openalex"] == "https://openalex.org/" + r["id"] for r in reader), self.totals["papers"])


if __name__ == "__main__":
    unittest.main()
