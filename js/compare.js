// Chart 2: Comparison Chart
// One row per chain. Small dots = items that fit the budget, placed by protein per dollar. 
// Big dot = the chain's best item. 
// Dotted line = average of all items that fit.

PD.ready.then((data) => {
    const box = document.getElementById("compare-chart");
    const note = document.getElementById("compare-note");
    let budget = 10;
    
    // Add the SVG elements.
    const svg = d3.select(box).append("svg");
    const gridG = svg.append("g").attr("class", "grid");
    const xAxisG = svg.append("g").attr("class", "axis");
    const xTitle = svg.append("text").attr("class", "axis-title").attr("text-anchor", "middle")
      .text("Protein per $1 (grams)");
    const rowsG = svg.append("g");
    const avgLine = svg.append("line").attr("class", "avg-line");
    const avgText = svg.append("text").attr("class", "avg-text").attr("text-anchor", "middle");
    const x = d3.scaleLinear().domain([0, 11]);
    const ROW = 40;
    const m = { top: 30, right: 20, bottom: 46, left: 100 };
    
    // Draw the chart.
    function draw(animate) {
      const w = PD.width(box);
      const small = w < 500;
      m.left = small ? 86 : 100;
      const h = m.top + ROW * PD.chains.length + m.bottom;
      svg.attr("width", w).attr("height", h);
      x.range([m.left, w - m.right]);
      const t = d3.transition().duration(animate ? 600 : 0);
  
      // Items that fit the budget, grouped by chain
      const fit = data.filter((d) => d.price <= budget);
      const rows = PD.chains.map((chain) => {
        const items = fit.filter((d) => d.chain === chain);
        const best = items.slice().sort((a, b) => b.perDollar - a.perDollar)[0] || null;
        return { chain, items, best };
      }).sort((a, b) => (b.best ? b.best.perDollar : -1) - (a.best ? a.best.perDollar : -1));
  
      const yPos = (i) => m.top + i * ROW + ROW / 2;
  
      // Axis + grid
      xAxisG.attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x).ticks(small ? 6 : 11));
      gridG.selectAll("line").data(x.ticks(small ? 6 : 11)).join("line")
        .attr("x1", x).attr("x2", x).attr("y1", m.top).attr("y2", h - m.bottom);
      xTitle.attr("x", (m.left + w - m.right) / 2).attr("y", h - 8);
  
      // One <g> per chain row
      const row = rowsG.selectAll("g.row").data(rows, (d) => d.chain).join((enter) => {
        const g = enter.append("g").attr("class", "row")
          .attr("transform", (d, i) => `translate(0,${yPos(i)})`);
        g.append("line").attr("class", "row-line");
        g.append("text").attr("class", "row-name").attr("text-anchor", "end").attr("dy", "0.35em");
        g.append("text").attr("class", "row-empty").attr("dy", "0.35em");
        return g;
      });
      row.transition(t).attr("transform", (d, i) => `translate(0,${yPos(i)})`);
      row.select(".row-line").attr("x1", m.left).attr("x2", w - m.right);
      row.select(".row-name").attr("x", m.left - 10).text((d) => d.chain);
      row.select(".row-empty").attr("x", m.left + 8)
        .text((d) => (d.items.length ? "" : `No items at $${budget} or less`));
  
      // Item dots: small for most, big for each chain's best item
      row.selectAll("circle").data((d) => d.items.map((it) => ({ ...it, isBest: it === d.best })), (d) => d.id)
        .join(
          (enter) => enter.append("circle").attr("cx", (d) => x(d.perDollar)).attr("r", 0),
          (update) => update,
          (exit) => exit.transition(t).attr("r", 0).remove()
        )
        .attr("class", (d) => "dot" + (d.isBest ? " best-dot" : ""))
        .attr("fill", (d) => PD.color(d.chain))
        .style("opacity", (d) => (d.isBest ? 1 : 0.6))
        .call(PD.addTips)
        .transition(t)
        .attr("cx", (d) => x(d.perDollar))
        .attr("r", (d) => (d.isBest ? 9 : 5));
      row.selectAll("circle.best-dot").raise();
  
      // Dotted average line
      const avg = d3.mean(fit, (d) => d.perDollar);
      avgLine.transition(t).attr("x1", x(avg)).attr("x2", x(avg)).attr("y1", m.top - 4).attr("y2", h - m.bottom);
      avgText.transition(t).attr("x", x(avg)).attr("y", m.top - 10);
      avgText.text(`Average: ${PD.one(avg)} g per $1`);
  
      // Note beside the chart
      const top = fit.slice().sort((a, b) => b.perDollar - a.perDollar)[0];
      note.innerHTML = `<p class="label">Best deal at $${budget}</p>
        <p><b>${PD.esc(PD.short(top.item))}</b> at <b>${PD.esc(top.chain)}</b></p>
        <p class="small">${top.protein} g of protein for ${PD.money(top.price)}, which is ${PD.one(top.perDollar)} g per $1.
        ${fit.length} of ${data.length} items cost $${budget} or less.</p>`;
    }
  
    // Budget buttons
    const buttons = document.querySelectorAll("#budget-buttons button");
    buttons.forEach((btn) => btn.addEventListener("click", () => {
      budget = +btn.dataset.budget;
      buttons.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", b === btn);
      });
      draw(true);
    }));
  
    draw(false);
    PD.onResize(box, () => draw(false));
  });