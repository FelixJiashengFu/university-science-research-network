"""Regenerate the human-readable list after running ./build_site.sh."""
from collections import defaultdict
from urllib.parse import quote
from build import ROOT, HERE, TYPES, read_json

URL = "https://felixjiashengfu.github.io/university-science-research-network/canada/"
PROVINCES = {
    "AB": "阿尔伯塔省", "BC": "不列颠哥伦比亚省", "MB": "曼尼托巴省", "NB": "新不伦瑞克省",
    "NL": "纽芬兰与拉布拉多省", "NS": "新斯科舍省", "ON": "安大略省", "PE": "爱德华王子岛省",
    "QC": "魁北克省", "SK": "萨斯喀彻温省", "YT": "育空地区", "NT": "西北地区", "NU": "努纳武特地区",
}


def institution_links(row):
    sources = [(p["url"], "CICIC " + p["id"]) for p in row["directory"]]
    if row["source"]:
        sources.append((row["source"], "机构资料"))
    if row["home"] and row["home"] != row["source"]:
        sources.append((row["home"], "官网"))
    if row["research"] and row["research"] != row["source"]:
        sources.append((row["research"], "科研"))
    return " · ".join(f'[{name}](<{link}>)' for link, name in sources)


def text(summary):
    groups = defaultdict(list)
    for row in summary["schools"].values():
        groups[row["province"]].append(row)
    lines = [
        "# 加拿大分省院校索引",
        "",
        f"[查看地图]({URL}) · [只看本次新增]({URL}?scope=new#directory) · [研究人员]({URL}?mode=people#directory) · [文献检索]({URL}?mode=works#directory)",
        "",
        "以学校页面为单位。按登记地或代表性地点分组，同校多条记录在来源列展开。"
        "档案按人和学校计数，三科文献按本校署名的 OpenAlex 作品计数，跨校合写会在相关学校各计一次。"
        "横线表示本次未匹配到记录。附属、专业、北部及境外院校在加项目均保留相应类别。",
        "",
        "| 省区 | 大学及相关学院 | 其中协会成员 | 其中有三科文献 | 其他条目 |",
        "| --- | ---: | ---: | ---: | ---: |",
    ]
    for code, name in PROVINCES.items():
        subset = [r for r in groups[code] if r["group"] == "university"]
        n = len(subset)
        lines.append(f'| [{name} · {code}]({URL}?province={code}#directory) | {n} | '
                     f'{sum(r["member"] for r in subset)} | {sum(r["core"]>0 for r in subset)} | {len(groups[code])-n} |')
    for code, name in PROVINCES.items():
        lines.extend(["", f"## {name} · {code}", "", "| 院校与页面 | 类别 | 档案 | 三科文献 | 资助项目 | 出处 |",
                      "| --- | --- | ---: | ---: | ---: | --- |"])
        key = lambda r: (r["group"] != "university", not r["member"], r["name"].casefold())
        for s in sorted(groups[code], key=key):
            typ = "协会成员" if s["member"] else TYPES[s["group"]]
            public = URL + quote(s["slug"]) + "/"
            nums = [f'{s[k]:,}' if s[k] else "—" for k in ("people","core","grants")]
            name_cell = f'[{s["zh"]}]({public})<br>{s["name"]}'
            if s["legacy"]:
                name_cell += f' · [原版]({URL.removesuffix("canada/")}{s["slug"]}/)'
            lines.append(f'| {name_cell} | {typ} | {" | ".join(nums)} | {institution_links(s)} |')
    return "\n".join(lines)+"\n"


if __name__ == "__main__":
    summary = read_json(ROOT / "_site" / "canada" / "data" / "index.json")
    (HERE / "INDEX.md").write_text(text(summary), encoding="utf-8")
