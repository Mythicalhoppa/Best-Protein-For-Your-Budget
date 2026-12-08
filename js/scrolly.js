
PD.ready.then((data) => {
  const box = document.getElementById("scrolly-chart");
  const legend = document.getElementById("scrolly-legend");
  const reset = document.getElementById("scrolly-reset");
  const efficiencyButton = document.getElementById(
    "scrolly-efficiency"
  );

  const BUDGET = 10;

  const activeChains = new Set(PD.chains);

  const references = [
    { rate: 2, color: "#64748b" },
    { rate: 5, color: "#b07d16" },
    { rate: 10, color: "#39804a" }
  ];

  let step = 0;
  let manualEfficiency = false;
  let visibleData = [...data];
  let picks = [];

  const svg = d3.select(box)
    .append("svg")
    .attr("role", "group")
    .attr(
      "aria-label",
      "Interactive scatter plot comparing price and protein"
    );

  const gridG = svg.append("g")
    .attr("class", "grid");

  const xAxisG = svg.append("g")
    .attr("class", "axis");

  const yAxisG = svg.append("g")
    .attr("class", "axis");

  const xTitle = svg.append("text")
    .attr("class", "axis-title")
    .attr("text-anchor", "middle")
    .text("Price ($)");

  const yTitle = svg.append("text")
    .attr("class", "axis-title")
    .attr("text-anchor", "middle")
    .text("Protein (g)");

  const efficiencyG = svg.append("g")
    .attr("pointer-events", "none")
    .style("opacity", 0);

  const limitLine = svg.append("line")
    .attr("class", "limit-line")
    .attr("pointer-events", "none")
    .style("opacity", 0);

  const limitText = svg.append("text")
    .attr("class", "limit-text")
    .attr("pointer-events", "none")
    .text("$10 budget")
    .style("opacity", 0);

  const dotsG = svg.append("g");

  const picksG = svg.append("g")
    .attr("pointer-events", "none")
    .style("opacity", 0);

  const x = d3.scaleLinear()
    .domain([
      0,
      Math.max(15, d3.max(data, d => d.price))
    ])
    .nice();

  const y = d3.scaleLinear()
    .domain([
      0,
      Math.max(10, d3.max(data, d => d.protein))
    ])
    .nice();

  const m = {
    top: 28,
    right: 25,
    bottom: 46,
    left: 50
  };

  function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
      element.textContent = value;
    }
  }

  function updateData() {
    visibleData = data.filter(
      d => activeChains.has(d.chain)
    );

    picks = PD.sortItems(
      visibleData.filter(d => d.price <= BUDGET),
      "perDollar"
    ).slice(0, 3);

    updateStory();
  }

  function updateStory() {
    const affordable = visibleData.filter(
      d => d.price <= BUDGET
    );

    const percentage = visibleData.length
      ? affordable.length / visibleData.length * 100
      : 0;

    setText(
      "scrolly-count",
      `${visibleData.length} of ${data.length} items displayed · ${activeChains.size} restaurants selected`
    );

    setText(
      "scrolly-item-heading",
      `Explore ${visibleData.length} menu items`
    );

    setText(
      "scrolly-budget-summary",
      visibleData.length
        ? `${affordable.length} of ${visibleData.length} selected items (${PD.one(percentage)}%) cost $10 or less.`
        : "Select a restaurant to explore its menu items."
    );

    const pickList = document.getElementById("pick-list");

    pickList.replaceChildren();

    if (picks.length === 0) {
      const li = document.createElement("li");

      li.textContent = "No qualifying items.";

      pickList.appendChild(li);
    } else {
      picks.forEach(d => {
        const li = document.createElement("li");
        const name = document.createElement("strong");

        name.textContent = PD.short(d.item);

        li.appendChild(name);

        li.append(
          `, ${d.chain}: ${d.protein} g for ${PD.money(d.price)} (${PD.two(d.perDollar)} g/$)`
        );

        pickList.appendChild(li);
      });
    }

    const efficient = visibleData.filter(
      d => d.perDollar >= 5
    );

    setText(
      "scrolly-efficiency-summary",
      visibleData.length
        ? `${efficient.length} of ${visibleData.length} selected items provide at least 5 grams of protein per dollar.`
        : "No restaurants are currently selected."
    );
  }

  function buildLegend() {
    legend.replaceChildren();

    PD.chains.forEach(chain => {
      const li = document.createElement("li");
      const button = document.createElement("button");
      const swatch = document.createElement("span");
      const name = document.createElement("span");

      button.type = "button";

      button.className = "chain-toggle";

      button.dataset.chain = chain;

      button.setAttribute(
        "aria-pressed",
        String(activeChains.has(chain))
      );

      swatch.className = "swatch";

      swatch.style.background = PD.color(chain);

      name.textContent = chain;

      button.append(swatch, name);

      button.addEventListener("click", () => {
        if (activeChains.has(chain)) {
          activeChains.delete(chain);
        } else {
          activeChains.add(chain);
        }

        refresh();
      });

      li.appendChild(button);

      legend.appendChild(li);
    });
  }

  function updateLegend() {
    legend.querySelectorAll(".chain-toggle").forEach(button => {
      const active = activeChains.has(button.dataset.chain);

      button.classList.toggle("inactive", !active);

      button.setAttribute(
        "aria-pressed",
        String(active)
      );
    });
  }

  function drawReferences() {
    const maxX = x.domain()[1];
    const maxY = y.domain()[1];

    const groups = efficiencyG
      .selectAll(".efficiency-reference")
      .data(references, d => d.rate)
      .join("g")
      .attr("class", "efficiency-reference");

    groups.each(function(d) {
      const group = d3.select(this);

      const endPrice = Math.min(
        maxX,
        maxY / d.rate
      );

      const endProtein = endPrice * d.rate;

      group.selectAll("line")
        .data([d])
        .join("line")
        .attr("x1", x(0))
        .attr("y1", y(0))
        .attr("x2", x(endPrice))
        .attr("y2", y(endProtein))
        .attr("stroke", d.color)
        .attr("stroke-width", 1.5)
        .attr("stroke-dasharray", "5 5");

      group.selectAll("text")
        .data([d])
        .join("text")
        .attr("x", x(endPrice) - 5)
        .attr("y", y(endProtein) - 7)
        .attr("text-anchor", "end")
        .attr("font-size", 11)
        .attr("font-weight", 600)
        .attr("fill", d.color)
        .text(`${d.rate} g/$`);
    });
  }

  function drawPicks() {
    picksG.selectAll("*").remove();

    picks.forEach((d, i) => {
      const cx = x(d.price);
      const cy = y(d.protein);

      picksG.append("circle")
        .attr("class", "pick-ring")
        .attr("cx", cx)
        .attr("cy", cy)
        .attr("r", 12)
        .attr("fill", "none")
        .attr("stroke", PD.color(d.chain))
        .attr("stroke-width", 2);

      picksG.append("text")
        .attr("class", "pick-text")
        .attr("x", cx + 13)
        .attr("y", cy - 13)
        .attr("text-anchor", "middle")
        .text(i + 1);
    });
  }

  function draw() {
    PD.hideTip();

    const w = Math.max(220, PD.width(box));
    const h = Math.max(260, box.clientHeight - 16);
    const small = w < 500;

    svg
      .attr("width", w)
      .attr("height", h)
      .attr("viewBox", `0 0 ${w} ${h}`);

    x.range([m.left, w - m.right]);

    y.range([h - m.bottom, m.top]);

    xAxisG
      .attr(
        "transform",
        `translate(0,${h - m.bottom})`
      )
      .call(
        d3.axisBottom(x)
          .ticks(small ? 5 : 8)
          .tickFormat(v => "$" + v)
      );

    yAxisG
      .attr("transform", `translate(${m.left},0)`)
      .call(d3.axisLeft(y).ticks(6));

    gridG.selectAll("line")
      .data(y.ticks(6))
      .join("line")
      .attr("x1", m.left)
      .attr("x2", w - m.right)
      .attr("y1", y)
      .attr("y2", y);

    xTitle
      .attr("x", (m.left + w - m.right) / 2)
      .attr("y", h - 8);

    yTitle.attr(
      "transform",
      `translate(14,${(m.top + h - m.bottom) / 2}) rotate(-90)`
    );

    dotsG.selectAll("circle")
      .data(visibleData, d => d.id)
      .join("circle")
      .attr("class", "dot")
      .attr("r", small ? 5 : 6)
      .attr("cx", d => x(d.price))
      .attr("cy", d => y(d.protein))
      .attr("fill", d => PD.color(d.chain))
      .call(PD.addTips);

    limitLine
      .attr("x1", x(BUDGET))
      .attr("x2", x(BUDGET))
      .attr("y1", m.top)
      .attr("y2", h - m.bottom);

    limitText
      .attr("x", x(BUDGET) + 6)
      .attr("y", m.top + 14);

    drawReferences();

    drawPicks();

    show(step, false);
  }

  function show(i, animate = true) {
    step = i;

    const duration =
      animate &&
      !window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
        ? 500
        : 0;

    const t = d3.transition()
      .duration(duration);

    const showEfficiency =
      manualEfficiency || i === 3;

    const pickIds = new Set(
      picks.map(d => d.id)
    );

    dotsG.selectAll("circle")
      .transition(t)
      .style("opacity", d => {
        if (i === 0) {
          return 0.9;
        }

        if (i === 1 || i === 3) {
          return d.price <= BUDGET ? 0.9 : 0.15;
        }

        return pickIds.has(d.id)
          ? 1
          : d.price <= BUDGET
            ? 0.3
            : 0.1;
      });

    limitLine.transition(t)
      .style("opacity", i >= 1 ? 1 : 0);

    limitText.transition(t)
      .style("opacity", i >= 1 ? 1 : 0);

    picksG.transition(t)
      .style("opacity", i === 2 ? 1 : 0);

    efficiencyG.transition(t)
      .style("opacity", showEfficiency ? 1 : 0);

    picksG.raise();

    efficiencyButton.setAttribute(
      "aria-pressed",
      String(showEfficiency)
    );

    efficiencyButton.textContent = i === 3
      ? "Efficiency lines shown"
      : showEfficiency
        ? "Hide efficiency lines"
        : "Show efficiency lines";

    efficiencyButton.disabled = i === 3;

    document.querySelectorAll(
      "#scrolly .step"
    ).forEach(element => {
      element.classList.toggle(
        "active",
        +element.dataset.step === i
      );
    });
  }

  function refresh() {
    updateData();

    updateLegend();

    draw();
  }

  reset.addEventListener("click", () => {
    activeChains.clear();

    PD.chains.forEach(chain => {
      activeChains.add(chain);
    });

    refresh();
  });

  efficiencyButton.addEventListener("click", () => {
    manualEfficiency = !manualEfficiency;

    show(step, true);
  });

  buildLegend();

  refresh();

  PD.onResize(box, draw);

  const scroller = scrollama();

  scroller.setup({
    step: "#scrolly .step",
    offset: 0.6
  }).onStepEnter(response => {
    show(
      +response.element.dataset.step,
      true
    );
  });

  window.addEventListener(
    "resize",
    scroller.resize
  );
});
