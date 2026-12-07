// chart 3: filtering dashboard
function setupDashboard(data) {
  const box = document.getElementById("dash-chart");
  const chain = document.getElementById("f-chain");
  const budget = document.getElementById("f-budget");
  const calories = document.getElementById("f-cal");
  const sort = document.getElementById("f-sort");
  const list = d3.select("#top-list");
  let selected = null;

  // fill the restaurant dropdown from the dataset
  PD.chains.forEach(function (name) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    chain.appendChild(option);
  });

  const svg = d3.select(box).append("svg")
    .attr("role", "group")
    .attr("aria-label", "Menu items plotted by price and protein");
  const grid = svg.append("g").attr("class", "grid");
  const xAxis = svg.append("g").attr("class", "axis");
  const yAxis = svg.append("g").attr("class", "axis");
  const xLabel = svg.append("text").attr("class", "axis-title")
    .attr("text-anchor", "middle").text("Price ($)");
  const yLabel = svg.append("text").attr("class", "axis-title")
    .attr("text-anchor", "middle").text("Protein (g)");
  const dots = svg.append("g");

  // use the same chain colors as the other charts
  const legend = document.createElement("ul");
  legend.className = "legend";
  box.insertAdjacentElement("afterend", legend);
  PD.legend(legend);

  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.price)]).nice();
  const y = d3.scaleLinear().domain([0, d3.max(data, d => d.protein)]).nice();

  function fits(d) {
    return (chain.value === "all" || d.chain === chain.value) &&
      d.price <= +budget.value && d.calories <= +calories.value;
  }

  function highlight() {
    const circles = dots.selectAll("circle");
    circles.classed("chosen", d => d.id === selected)
      .classed("dim", d => selected !== null && fits(d) && d.id !== selected)
      .attr("r", d => d.id === selected ? 10 : 6);
    circles.filter(d => d.id === selected).raise();
    list.selectAll("li").classed("chosen", d => d && d.id === selected);
  }

  function choose(d) {
    if (!fits(d)) return;
    selected = selected === d.id ? null : d.id;
    highlight();
  }

  function draw() {
    document.getElementById("f-budget-out").textContent = PD.money(+budget.value);
    document.getElementById("f-cal-out").textContent = calories.value + " cal";
    const matching = data.filter(fits);
    if (!matching.some(d => d.id === selected)) selected = null;
    document.getElementById("dash-count").textContent =
      matching.length + " of " + data.length + " items match your filters";

    // draw a scatter plot using a fixed domains so filters do not move other side
    const w = Math.max(200, PD.width(box));
    const h = 380;
    const m = { top: 18, right: 20, bottom: 48, left: 50 };
    svg.attr("width", w).attr("height", h).attr("viewBox", `0 0 ${w} ${h}`);
    x.range([m.left, w - m.right]);
    y.range([h - m.bottom, m.top]);
    xAxis.attr("transform", `translate(0,${h - m.bottom})`)
      .call(d3.axisBottom(x).ticks(w < 450 ? 4 : 7).tickFormat(v => "$" + v));
    yAxis.attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(6));
    grid.selectAll("line").data(y.ticks(6)).join("line")
      .attr("x1", m.left).attr("x2", w - m.right)
      .attr("y1", y).attr("y2", y);
    xLabel.attr("x", (m.left + w - m.right) / 2).attr("y", h - 8);
    yLabel.attr("transform", `translate(14,${(m.top + h - m.bottom) / 2}) rotate(-90)`);

    const circles = dots.selectAll("circle").data(data, d => d.id).join("circle")
      .attr("class", "dot")
      .attr("cx", d => x(d.price)).attr("cy", d => y(d.protein))
      .attr("fill", d => PD.color(d.chain))
      .classed("faded", d => !fits(d))
      .attr("aria-label", d => `${d.chain}: ${d.item}, ${PD.money(d.price)}, ${d.protein} grams protein`)
      .call(PD.addTips)
      .on("click", (event, d) => choose(d))
      .on("keydown", (event, d) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          choose(d);
        }
      });
    circles.filter(fits).raise();

    // Sort the matching items and show the top 10.
    const mode = sort.value;
    matching.sort((a, b) => mode === "price" ? a.price - b.price : b[mode] - a[mode]);
    const top = matching.slice(0, 10);
    list.selectAll("li").remove();
    if (top.length === 0) {
      list.append("li").attr("class", "empty").text("No items match your filters.");
    } else {
      const rows = list.selectAll("li").data(top).join("li")
        .attr("tabindex", 0)
        .on("click", (event, d) => choose(d))
        .on("keydown", (event, d) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            choose(d);
          }
        });
      rows.append("span").attr("class", "swatch").style("background", d => PD.color(d.chain));
      const names = rows.append("div");
      names.append("strong").text(d => PD.short(d.item));
      names.append("small").text(d => `${d.chain} · ${PD.money(d.price)} · ${d.protein} g · ${d.calories} cal`);
      rows.append("span").attr("class", "val").text(d =>
        mode === "price" ? PD.money(d.price) : mode === "protein" ? d.protein + " g" : PD.one(d.perDollar) + " g/$");
    }
    highlight();
  }

  chain.addEventListener("change", draw);
  budget.addEventListener("input", draw);
  calories.addEventListener("input", draw);
  sort.addEventListener("change", draw);
  draw();
  PD.onResize(box, draw);
}
