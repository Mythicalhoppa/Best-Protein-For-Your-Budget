
function setupDashboard(data) {
  const box = document.getElementById("dash-chart");
  const chain = document.getElementById("f-chain");
  const category = document.getElementById("f-category");
  const budget = document.getElementById("f-budget");
  const calories = document.getElementById("f-cal");
  const protein = document.getElementById("f-protein");
  const sort = document.getElementById("f-sort");
  const reset = document.getElementById("f-reset");
  const list = d3.select("#top-list");

  let selected = null;
  let matchingIds = new Set();

  PD.chains.forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    chain.appendChild(option);
  });

  PD.categories.forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = PD.capitalize(name);
    category.appendChild(option);
  });

  budget.min = Math.floor(PD.ranges.price[0]);
  budget.max = Math.max(15, Math.ceil(PD.ranges.price[1]));
  budget.step = 0.01;
  budget.value = 10;

  calories.min = Math.floor(PD.ranges.calories[0] / 10) * 10;
  calories.max = Math.max(
    800,
    Math.ceil(PD.ranges.calories[1] / 10) * 10
  );
  calories.step = 10;
  calories.value = 800;

  protein.min = 0;
  protein.max = Math.ceil(PD.ranges.protein[1]);
  protein.step = 1;
  protein.value = 0;

  const svg = d3.select(box)
    .append("svg")
    .attr("role", "group")
    .attr(
      "aria-label",
      "Interactive scatter plot of menu item price and protein"
    );

  const grid = svg.append("g")
    .attr("class", "grid");

  const xAxis = svg.append("g")
    .attr("class", "axis");

  const yAxis = svg.append("g")
    .attr("class", "axis");

  const xLabel = svg.append("text")
    .attr("class", "axis-title")
    .attr("text-anchor", "middle")
    .text("Price ($)");

  const yLabel = svg.append("text")
    .attr("class", "axis-title")
    .attr("text-anchor", "middle")
    .text("Protein (g)");

  const budgetLine = svg.append("line")
    .attr("stroke", "#c94c4c")
    .attr("stroke-width", 1.5)
    .attr("stroke-dasharray", "5 5")
    .attr("pointer-events", "none");

  const budgetLabel = svg.append("text")
    .attr("fill", "#c94c4c")
    .attr("font-size", 11)
    .attr("text-anchor", "end")
    .attr("pointer-events", "none");

  const dots = svg.append("g");

  const legend = document.createElement("ul");
  legend.className = "legend";

  box.insertAdjacentElement("afterend", legend);

  PD.legend(legend);

  const x = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.price)])
    .nice();

  const y = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.protein)])
    .nice();

  const sortLabels = {
    perDollar: "Best protein per dollar",
    protein: "Highest protein",
    price: "Lowest price",
    calories: "Lowest calories",
    per100Calories: "Best protein per 100 calories"
  };

  function setText(id, value) {
    document.getElementById(id).textContent = value;
  }

  function itemName(d) {
    return d ? `${d.chain} · ${PD.short(d.item)}` : "";
  }

  function getFilters() {
    return {
      chain: chain.value,
      category: category.value,
      maxBudget: +budget.value,
      maxCalories: +calories.value,
      minProtein: +protein.value
    };
  }

  function fits(d) {
    return matchingIds.has(d.id);
  }

  function updateSummary(matching) {
    const summary = PD.summarize(matching);

    setText("dash-total", summary.count);

    setText(
      "dash-best-value",
      summary.bestValue
        ? `${PD.two(summary.bestValue.perDollar)} g/$`
        : "—"
    );

    setText(
      "dash-best-name",
      itemName(summary.bestValue)
    );

    setText(
      "dash-high-protein",
      summary.highestProtein
        ? `${summary.highestProtein.protein} g`
        : "—"
    );

    setText(
      "dash-high-name",
      itemName(summary.highestProtein)
    );

    setText(
      "dash-low-price",
      summary.cheapestItem
        ? PD.money(summary.cheapestItem.price)
        : "—"
    );

    setText(
      "dash-low-name",
      itemName(summary.cheapestItem)
    );
  }

  function highlight() {
    const circles = dots.selectAll("circle");

    circles
      .classed("chosen", d => d.id === selected)
      .classed(
        "dim",
        d => selected !== null &&
          fits(d) &&
          d.id !== selected
      )
      .attr("r", d => d.id === selected ? 10 : 6)
      .attr("aria-pressed", d =>
        String(d.id === selected)
      );

    circles.filter(d => d.id === selected).raise();

    list.selectAll("li")
      .classed(
        "chosen",
        d => d && d.id === selected
      );

    list.selectAll("li[role='button']")
      .attr("aria-pressed", d =>
        String(d.id === selected)
      );
  }

  function choose(d) {
    if (!fits(d)) return;

    selected = selected === d.id
      ? null
      : d.id;

    highlight();
  }

  function selectWithKeyboard(event, d) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(d);
    }
  }

  function formatValue(d, mode) {
    switch (mode) {
      case "price":
        return PD.money(d.price);

      case "protein":
        return `${d.protein} g`;

      case "calories":
        return `${d.calories} cal`;

      case "per100Calories":
        return `${PD.one(d.per100Calories)} g/100 cal`;

      default:
        return `${PD.two(d.perDollar)} g/$`;
    }
  }

  function updateTopList(matching) {
    const mode = sort.value;

    const sorted = PD.sortItems(matching, mode);
    const top = sorted.slice(0, 10);

    setText(
      "top-title",
      `Top ${Math.min(10, matching.length)} — ${sortLabels[mode]}`
    );

    list.selectAll("li").remove();

    if (top.length === 0) {
      list.append("li")
        .attr("class", "empty")
        .text(
          "No items match your filters. Try increasing your budget or calorie limit, or lowering your protein requirement."
        );

      return;
    }

    const rows = list.selectAll("li")
      .data(top, d => d.id)
      .join("li")
      .attr("tabindex", 0)
      .attr("role", "button")
      .attr("aria-pressed", "false")
      .on("click", (event, d) => choose(d))
      .on("keydown", selectWithKeyboard);

    rows.append("span")
      .attr("class", "swatch")
      .style("background", d => PD.color(d.chain));

    const names = rows.append("div");

    names.append("strong")
      .text(d => PD.short(d.item));

    names.append("small")
      .text(d =>
        `${d.chain} · ${PD.money(d.price)} · ${d.protein} g · ${d.calories} cal`
      );

    names.append("small")
      .text(d =>
        `${PD.capitalize(d.category)} · ${PD.two(d.perDollar)} g/$`
      );

    rows.append("span")
      .attr("class", "val")
      .text(d => formatValue(d, mode));
  }

  function draw() {
    PD.hideTip();

    setText(
      "f-budget-out",
      PD.money(+budget.value)
    );

    setText(
      "f-cal-out",
      `${calories.value} cal`
    );

    setText(
      "f-protein-out",
      `${protein.value} g`
    );

    const matching = PD.filterItems(
      data,
      getFilters()
    );

    matchingIds = new Set(
      matching.map(d => d.id)
    );

    if (!matchingIds.has(selected)) {
      selected = null;
    }

    const percentage = data.length
      ? matching.length / data.length * 100
      : 0;

    setText(
      "dash-count",
      `${matching.length} of ${data.length} items match your filters (${PD.one(percentage)}%)`
    );

    updateSummary(matching);

    const w = Math.max(200, PD.width(box));
    const h = 380;

    const m = {
      top: 25,
      right: 20,
      bottom: 48,
      left: 50
    };

    svg
      .attr("width", w)
      .attr("height", h)
      .attr("viewBox", `0 0 ${w} ${h}`);

    x.range([m.left, w - m.right]);
    y.range([h - m.bottom, m.top]);

    xAxis
      .attr(
        "transform",
        `translate(0,${h - m.bottom})`
      )
      .call(
        d3.axisBottom(x)
          .ticks(w < 450 ? 4 : 7)
          .tickFormat(v => "$" + v)
      );

    yAxis
      .attr("transform", `translate(${m.left},0)`)
      .call(d3.axisLeft(y).ticks(6));

    grid.selectAll("line")
      .data(y.ticks(6))
      .join("line")
      .attr("x1", m.left)
      .attr("x2", w - m.right)
      .attr("y1", y)
      .attr("y2", y);

    xLabel
      .attr("x", (m.left + w - m.right) / 2)
      .attr("y", h - 8);

    yLabel.attr(
      "transform",
      `translate(14,${(m.top + h - m.bottom) / 2}) rotate(-90)`
    );

    const showBudget = +budget.value <= x.domain()[1];
    const budgetX = x(+budget.value);

    budgetLine
      .attr("x1", budgetX)
      .attr("x2", budgetX)
      .attr("y1", m.top)
      .attr("y2", h - m.bottom)
      .style("display", showBudget ? null : "none");

    budgetLabel
      .attr(
        "x",
        budgetX < m.left + 70
          ? budgetX + 5
          : budgetX - 5
      )
      .attr(
        "text-anchor",
        budgetX < m.left + 70
          ? "start"
          : "end"
      )
      .attr("y", m.top - 8)
      .text(`${PD.money(+budget.value)} limit`)
      .style("display", showBudget ? null : "none");

    const circles = dots.selectAll("circle")
      .data(data, d => d.id)
      .join("circle")
      .attr("class", "dot")
      .attr("cx", d => x(d.price))
      .attr("cy", d => y(d.protein))
      .attr("fill", d => PD.color(d.chain))
      .classed("faded", d => !fits(d))
      .call(PD.addTips)
      .attr("tabindex", d => fits(d) ? 0 : -1)
      .attr("role", "button")
      .attr("aria-disabled", d => String(!fits(d)))
      .on("click", (event, d) => choose(d))
      .on("keydown", selectWithKeyboard);

    circles.filter(fits).raise();

    updateTopList(matching);
    highlight();
  }

  function resetFilters() {
    chain.value = "all";
    category.value = "all";
    budget.value = 10;
    calories.value = 800;
    protein.value = 0;
    sort.value = "perDollar";
    selected = null;

    draw();
  }

  chain.addEventListener("change", draw);
  category.addEventListener("change", draw);
  budget.addEventListener("input", draw);
  calories.addEventListener("input", draw);
  protein.addEventListener("input", draw);
  sort.addEventListener("change", draw);
  reset.addEventListener("click", resetFilters);

  draw();

  PD.onResize(box, draw);
}
