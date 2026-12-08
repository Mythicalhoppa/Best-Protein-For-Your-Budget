
PD.ready.then((data) => {
  const box = document.getElementById("compare-chart");
  const note = document.getElementById("compare-note");
  const budgetButtons = document.getElementById("budget-buttons");

  let budget = 10;
  let rankingMode = "best";

  const controls = document.createElement("div");
  controls.className = "filters";

  controls.innerHTML = `
    <label for="compare-budget">
      Custom budget
      <output id="compare-budget-out">$10.00</output>
      <input
        id="compare-budget"
        type="range"
        min="0"
        max="20"
        step="0.25"
        value="10">
    </label>

    <label for="compare-mode">
      Rank restaurants by
      <select id="compare-mode">
        <option value="best">Best individual item</option>
        <option value="average">Average protein per dollar</option>
        <option value="median">Median protein per dollar</option>
      </select>
    </label>
  `;

  budgetButtons.insertAdjacentElement("afterend", controls);

  const budgetSlider = document.getElementById(
    "compare-budget"
  );

  const budgetOutput = document.getElementById(
    "compare-budget-out"
  );

  const modeSelect = document.getElementById(
    "compare-mode"
  );

  budgetSlider.max = Math.max(
    15,
    Math.ceil(d3.max(data, d => d.price))
  );

  const buttons = Array.from(
    budgetButtons.querySelectorAll("button")
  );

  const keyList = box.parentElement.querySelector(
    ".key-list"
  );

  const modeLabels = {
    best: "Best individual item",
    average: "Average protein per dollar",
    median: "Median protein per dollar"
  };

  const svg = d3.select(box)
    .append("svg")
    .attr("role", "group")
    .attr(
      "aria-label",
      "Interactive restaurant protein value comparison"
    );

  const gridG = svg.append("g")
    .attr("class", "grid");

  const xAxisG = svg.append("g")
    .attr("class", "axis");

  const xTitle = svg.append("text")
    .attr("class", "axis-title")
    .attr("text-anchor", "middle")
    .text("Protein per $1 (grams)");

  const rowsG = svg.append("g");

  const avgLine = svg.append("line")
    .attr("class", "avg-line")
    .attr("pointer-events", "none");

  const avgText = svg.append("text")
    .attr("class", "avg-text")
    .attr("text-anchor", "middle")
    .attr("pointer-events", "none");

  const x = d3.scaleLinear()
    .domain([
      0,
      Math.max(1, d3.max(data, d => d.perDollar))
    ])
    .nice();

  const ROW = 52;

  const m = {
    top: 38,
    right: 20,
    bottom: 46,
    left: 115
  };

  function getScore(items, best) {
    if (!items.length) {
      return -1;
    }

    if (rankingMode === "average") {
      return d3.mean(items, d => d.perDollar);
    }

    if (rankingMode === "median") {
      return d3.median(items, d => d.perDollar);
    }

    return best.perDollar;
  }

  function getRows(fit) {
    return PD.chains.map(chain => {
      const items = fit.filter(
        d => d.chain === chain
      );

      const best = PD.sortItems(
        items,
        "perDollar"
      )[0] || null;

      const average = items.length
        ? d3.mean(items, d => d.perDollar)
        : 0;

      const median = items.length
        ? d3.median(items, d => d.perDollar)
        : 0;

      return {
        chain,
        items,
        best,
        average,
        median,
        score: getScore(items, best)
      };
    }).sort((a, b) =>
      b.score - a.score ||
      d3.ascending(a.chain, b.chain)
    );
  }

  function updateControls() {
    budgetOutput.textContent = PD.money(budget);

    buttons.forEach(button => {
      const active = +button.dataset.budget === budget;

      button.classList.toggle("active", active);

      button.setAttribute(
        "aria-pressed",
        String(active)
      );
    });

    if (keyList) {
      const markerLabel = rankingMode === "best"
        ? "Chain's best item"
        : rankingMode === "average"
          ? "Chain's average value"
          : "Chain's median value";

      keyList.innerHTML = `
        <span>
          <i class="key-small"></i>
          One menu item
        </span>

        <span>
          <i class="key-big"></i>
          ${markerLabel}
        </span>

        <span>
          <i class="key-avg"></i>
          Overall average
        </span>
      `;
    }
  }

  function updateNote(fit, rows) {
    const percentage = data.length
      ? fit.length / data.length * 100
      : 0;

    if (!fit.length) {
      note.innerHTML = `
        <p class="label">
          Budget: ${PD.money(budget)}
        </p>

        <p>
          <b>No qualifying menu items</b>
        </p>

        <p class="small">
          Increase your budget to compare more restaurants.
        </p>
      `;

      return;
    }

    const winner = rows.find(
      d => d.items.length > 0
    );

    const bestItem = PD.sortItems(
      fit,
      "perDollar"
    )[0];

    const qualifyingChains = rows.filter(
      d => d.items.length > 0
    ).length;

    note.innerHTML = `
      <p class="label">
        Best restaurant at ${PD.money(budget)}
      </p>

      <p>
        <b>${PD.esc(winner.chain)}</b>
      </p>

      <p class="small">
        Ranking method:
        ${PD.esc(modeLabels[rankingMode])}
      </p>

      <p style="margin-top:12px;font-size:30px">
        <b>${PD.two(winner.score)} g/$</b>
      </p>

      <p class="small">
        ${winner.items.length} qualifying menu items
      </p>

      <hr style="opacity:0.25;margin:16px 0">

      <p class="label">
        Best individual item
      </p>

      <p>
        <b>${PD.esc(PD.short(bestItem.item))}</b>
      </p>

      <p class="small">
        ${PD.esc(bestItem.chain)}
        <br>
        ${bestItem.protein} g protein
        <br>
        ${PD.money(bestItem.price)}
        <br>
        ${PD.two(bestItem.perDollar)} g per $1
      </p>

      <hr style="opacity:0.25;margin:16px 0">

      <p class="label">
        Budget coverage
      </p>

      <p class="small">
        ${fit.length} of ${data.length} menu items
        (${PD.one(percentage)}%)
        <br>
        ${qualifyingChains} of ${PD.chains.length}
        restaurants
      </p>

      <p class="small">
        Overall average:
        ${PD.two(d3.mean(fit, d => d.perDollar))}
        g per $1
      </p>
    `;
  }

  function draw(animate = false) {
    PD.hideTip();

    const fit = data.filter(
      d => d.price <= budget
    );

    const rows = getRows(fit);

    const w = Math.max(220, PD.width(box));
    const small = w < 500;

    m.left = small ? 88 : 115;

    const h = m.top +
      ROW * PD.chains.length +
      m.bottom;

    svg
      .attr("width", w)
      .attr("height", h)
      .attr("viewBox", `0 0 ${w} ${h}`);

    x.range([m.left, w - m.right]);

    const duration = animate &&
      !window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
      ? 400
      : 0;

    const t = d3.transition()
      .duration(duration);

    const yPos = i =>
      m.top + i * ROW + ROW / 2;

    xAxisG
      .attr(
        "transform",
        `translate(0,${h - m.bottom})`
      )
      .call(
        d3.axisBottom(x)
          .ticks(small ? 5 : 10)
      );

    gridG.selectAll("line")
      .data(x.ticks(small ? 5 : 10))
      .join("line")
      .attr("x1", x)
      .attr("x2", x)
      .attr("y1", m.top)
      .attr("y2", h - m.bottom);

    xTitle
      .attr(
        "x",
        (m.left + w - m.right) / 2
      )
      .attr("y", h - 8);

    const row = rowsG.selectAll("g.row")
      .data(rows, d => d.chain)
      .join(enter => {
        const g = enter.append("g")
          .attr("class", "row")
          .attr(
            "transform",
            (d, i) => `translate(0,${yPos(i)})`
          );

        g.append("line")
          .attr("class", "row-line");

        g.append("text")
          .attr("class", "row-name")
          .attr("text-anchor", "end");

        g.append("text")
          .attr("class", "row-count")
          .attr("text-anchor", "end")
          .attr("font-size", 11)
          .attr("fill", "#5b6b5e");

        g.append("text")
          .attr("class", "row-empty")
          .attr("dy", "0.35em");

        g.append("g")
          .attr("class", "item-dots");

        g.append("g")
          .attr("class", "ranking-markers");

        return g;
      });

    row.transition(t)
      .attr(
        "transform",
        (d, i) => `translate(0,${yPos(i)})`
      );

    row.select(".row-line")
      .attr("x1", m.left)
      .attr("x2", w - m.right);

    row.select(".row-name")
      .attr("x", m.left - 10)
      .attr("y", -3)
      .style(
        "font-size",
        small ? "11px" : "14px"
      )
      .text(d => d.chain);

    row.select(".row-count")
      .attr("x", m.left - 10)
      .attr("y", 12)
      .text(d =>
        `${d.items.length} ${d.items.length === 1
          ? "item"
          : "items"}`
      );

    row.select(".row-empty")
      .attr("x", m.left + 8)
      .style("font-size", small ? "10px" : "13px")
      .text(d =>
        d.items.length
          ? ""
          : "No qualifying items"
      );

    row.select(".item-dots")
      .selectAll("circle")
      .data(
        d => d.items.map(item => ({
          ...item,
          isBest: item.id === d.best?.id
        })),
        d => d.id
      )
      .join(
        enter => enter.append("circle")
          .attr("cx", d => x(d.perDollar))
          .attr("r", 0),

        update => update,

        exit => exit.remove()
      )
      .attr("class", d =>
        "dot" +
        (
          rankingMode === "best" && d.isBest
            ? " best-dot"
            : ""
        )
      )
      .attr("fill", d => PD.color(d.chain))
      .style("opacity", d =>
        rankingMode === "best" && d.isBest
          ? 1
          : 0.55
      )
      .call(PD.addTips)
      .transition(t)
      .attr("cx", d => x(d.perDollar))
      .attr("r", d =>
        rankingMode === "best" && d.isBest
          ? 9
          : 5
      );

    row.selectAll(".best-dot").raise();

    const markers = row.select(".ranking-markers")
      .selectAll("circle")
      .data(d =>
        d.items.length && rankingMode !== "best"
          ? [d]
          : [],
        d => d.chain
      )
      .join("circle")
      .attr("class", "best-dot")
      .attr("fill", "#fffdf6")
      .attr("r", 9)
      .attr("tabindex", 0)
      .attr("aria-label", d =>
        `${d.chain}, ${modeLabels[rankingMode]}, ${PD.two(d.score)} grams per dollar`
      );

    markers.selectAll("title")
      .data(d => [d])
      .join("title")
      .text(d =>
        `${d.chain}: ${PD.two(d.score)} g/$`
      );

    markers.transition(t)
      .attr("cx", d => x(d.score));

    const average = d3.mean(
      fit,
      d => d.perDollar
    );

    if (Number.isFinite(average)) {
      avgLine
        .style("display", null)
        .attr("y1", m.top - 4)
        .attr("y2", h - m.bottom)
        .transition(t)
        .attr("x1", x(average))
        .attr("x2", x(average));

      avgText
        .style("display", null)
        .style("font-size", small ? "11px" : "13px")
        .text(`Average: ${PD.one(average)} g/$`)
        .attr("y", m.top - 12)
        .transition(t)
        .attr(
          "x",
          Math.max(
            m.left + 55,
            Math.min(w - 65, x(average))
          )
        );
    } else {
      avgLine.style("display", "none");
      avgText.style("display", "none");
    }

    updateControls();
    updateNote(fit, rows);
  }

  buttons.forEach(button => {
    button.addEventListener("click", () => {
      budget = +button.dataset.budget;

      budgetSlider.value = budget;

      draw(true);
    });
  });

  budgetSlider.addEventListener("input", () => {
    budget = +budgetSlider.value;

    draw(false);
  });

  modeSelect.addEventListener("change", () => {
    rankingMode = modeSelect.value;

    draw(true);
  });

  draw(false);

  PD.onResize(box, () => draw(false));
});
