// load the data and add "protein per dollar".
const PD = {};

// One color per chain. The same chain is the same color in every chart.
PD.chainColors = {
  "Chick-fil-A": "#4e79a7", // blue
  "Chipotle": "#9c755f",    // brown
  "Dunkin'": "#ff9da7",     // pink
  "Five Guys": "#f28e2c",   // orange
  "McDonald's": "#d4a017",  // gold
  "Popeyes": "#af7aa1",     // purple
  "Subway": "#59a14f",      // green
  "Taco Bell": "#76b7b2",   // teal
  "Wendy's": "#1f4e8c",     // navy
  "Wingstop": "#7f7f7f",    // gray
};
PD.color = (chain) => PD.chainColors[chain] || "#999";

PD.money = d3.format("$.2f");
PD.one = d3.format(".1f");

// Text from the CSV goes into HTML, so make it safe first.
PD.esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Load the CSV and add "protein per dollar".
PD.ready = d3.csv("data/menu.csv", (row, i) => ({
  id: i,
  chain: row.chain,
  item: row.item,
  price: +row.price,
  protein: +row.protein_g,
  calories: +row.calories,
  perDollar: +row.protein_g / +row.price,
})).then((data) => {
  PD.data = data;
  PD.chains = Object.keys(PD.chainColors).filter((c) => data.some((d) => d.chain === c));
  return data;
});

// Tooltip for the scatter plot and dashboard.
const tip = d3.select("body").append("div").attr("class", "tooltip");

PD.tipText = (d) => `<span class="tip-chain">${PD.esc(d.chain)}</span>
  <b>${PD.esc(d.item)}</b>
  Price: ${PD.money(d.price)}<br>
  Protein: ${d.protein} g<br>
  Calories: ${d.calories}<br>
  Protein per $1: ${PD.one(d.perDollar)} g`;

PD.showTip = (event, d) => {
  tip.html(PD.tipText(d)).style("opacity", 1);
  PD.moveTip(event);
};
PD.moveTip = (event) => {
  const box = tip.node().getBoundingClientRect();
  let x = event.clientX + 14;
  let y = event.clientY + 14;
  if (x + box.width > window.innerWidth - 8) x = event.clientX - box.width - 14;
  if (y + box.height > window.innerHeight - 8) y = event.clientY - box.height - 14;
  tip.style("left", Math.max(8, x) + "px").style("top", Math.max(8, y) + "px");
};
PD.hideTip = () => tip.style("opacity", 0);

// Add hover and keyboard focus tooltips to a D3 selection of dots.
PD.addTips = (selection) => selection
  .attr("tabindex", 0)
  .on("mouseenter", (e, d) => PD.showTip(e, d))
  .on("mousemove", (e) => PD.moveTip(e))
  .on("mouseleave", PD.hideTip)
  .on("focus", function (e, d) {
    const r = this.getBoundingClientRect();
    PD.showTip({ clientX: r.right, clientY: r.top }, d);
  })
  .on("blur", PD.hideTip);

// Chart width without the box padding.
PD.width = (el) => {
  const cs = getComputedStyle(el);
  return el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
};

// Redraw when the chart box changes width.
PD.onResize = (el, fn) => {
  let last = 0;
  new ResizeObserver(() => {
    const w = el.clientWidth;
    if (w !== last) { last = w; fn(); }
  }).observe(el);
};

// Build the chain color legend inside an unordered list.
PD.legend = (ul) => {
  ul.innerHTML = PD.chains.map((c) =>
    `<li><span class="swatch" style="background:${PD.color(c)}"></span>${PD.esc(c)}</li>`).join("");
};

// Make long item names shorter for labels.
PD.short = (name) => name.replace(/\s*\(white rice, black beans\)/, "").replace(" - plain", "");