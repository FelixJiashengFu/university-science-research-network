# 大学数理化研究网络

[全部院校](https://felixjiashengfu.github.io/university-science-research-network/schools/) · [加拿大分省索引](../canada/INDEX.md) · [加拿大数据来源与方法](../canada/README.md)

共享导航含 165 所大学及相关学院。33 个原有校级网络保留各自网址，新增的 132 个加拿大条目使用 `canada/<slug>/`。七所原有加拿大大学可在校卡上切换到全国统一口径。院校选择器支持校名、简称、城市和部分旧名检索。

The Canadian chapter builds from a dated, offline evidence snapshot in [canada/](../canada/). The main site assembly derives the published school counts from the current graphs. Legacy author work counts can include a coauthored paper more than once.

## Original shared pipeline

The 18 original schools in `schools/<slug>/` use `schools/pipeline/`. Other legacy networks such as UofT and Stanford have independent scripts at the repository root.

```bash
export OPENALEX_API_KEY=...            # never commit it
cd schools/pipeline
python3 fetch.py mit                   # infer roster + download works  (raw/ is git-ignored)
python3 build_graph.py mit             # 17 networks -> schools/mit/site/data/
python3 make_site.py mit               # page from the Stanford template + schools/stats.json
```

**Rosters.** When `schools/<slug>/data/processed/roster.csv` exists (faculty lists taken from the department websites, same columns as Stanford's), `fetch.py` matches those names to the authors in the school's 2019–2025 corpus locally. It needs no author-search requests. Pinyin spellings, hyphens and swapped family/given order are handled; a match needs the full given name, or an initial plus most papers in the right field. Unmatched names stay in `matches.csv` without an OpenAlex id.

**Roster inference (fallback when no roster file).** These schools do not share a common faculty list, so the roster is inferred from publications (method in `fetch.py`):
- **Corpus.** Works from 2019 to 2025 with an author affiliated to the school and a primary topic in Mathematics, Physics or Chemistry.
- **Who counts.** A person is kept when, on papers carrying the school's affiliation, they meet all of these:

  | Requirement | Physics, Chemistry | Mathematics |
  |---|---|---|
  | Papers | ≥ 10 | ≥ 6 |
  | Papers in 2023–2025 | ≥ 2 | ≥ 2 |
  | Last-author share on papers with ≤ 50 authors | ≥ 30% | not used (alphabetical author order) |
  | h-index | ≥ 12 | ≥ 8 |
  | School among OpenAlex last-known institutions | required | required |

- **Department.** Assigned from the field of most of those papers.
- **Cap.** At most 260 people per school, keeping the highest h-index.

**Limits.** The list will include some senior research scientists. It misses faculty with few papers or with OpenAlex profiles split across several IDs. Chinese names are disambiguated less reliably.

**Research-area sub-networks** use OpenAlex subfields that make up at least 15% of a person's papers, instead of department area lists.
