// Optional regeneration of the homepage illustration from the same map and coauthorship data.
const fs = require("node:fs");
const path = require("node:path");
const d3 = require("../../assets/vendor/d3.min.js");
const data = require("../../_site/canada/data/index.json");
const land = require("../site/data/provinces.json");
const projection = d3.geoConicConformal().rotate([96, 0]).parallels([49, 77]).center([0, 62])
  .fitExtent([[2, 0],[318, 196]], land);
const geoPath = d3.geoPath(projection).digits(1);
const byID = Object.fromEntries(Object.values(data.schools).filter(s => s.xy && s.core)
  .map(s => [s.slug,projection(s.xy).map(n=>+n.toFixed(1))]));
let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 64 320 138">\n';
out += land.features.map(f=>`<path fill="#649a85" fill-opacity=".23" stroke="#659681" stroke-width=".28" d="${geoPath(f)}"/>`).join("\n");
for (const [a,b,m,p,c] of data.edges) {
  if (!byID[a] || !byID[b] || m+p+c<40) continue;
  const [x,y]=byID[a], [u,v]=byID[b];
  const dx=((x+u)/2).toFixed(1), dy=((y+v)/2-Math.hypot(x-u,y-v)*.36).toFixed(1);
  out+=`\n<path stroke="#25775c" stroke-width=".65" opacity=".37" fill="none" d="M${x},${y} Q${dx},${dy} ${u},${v}"/>`;
}
for(const [id,[x,y]] of Object.entries(byID)){
  const r=Math.sqrt(data.schools[id].core/2100)+.7;
  out+=`\n<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${id==="ucalgary"?"#bb3f2d":"#206649"}" stroke-width=".4" stroke="#eff5ef"/>`;
}
fs.writeFileSync(path.join(__dirname,"../site/preview.svg"),out+"\n</svg>\n");
