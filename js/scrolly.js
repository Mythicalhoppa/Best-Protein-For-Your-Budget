// Chart 1: Price vs Protein Scatter Plot
PD.ready.then((data) => {
    const box = document.getElementById("scrolly-chart");
    PD.legend(document.getElementById("scrolly-legend"));
  
    const BUDGET = 10;
    // 3 best picks = most protein per dollar, $10 or less
    const picks = data.filter((d) => d.price <= BUDGET)
      .sort((a, b) => b.perDollar - a.perDollar)
      .slice(0, 3);
    
    // Create the SVG elements.
    const svg = d3.select(box).append("svg");
    const gridG = svg.append("g").attr("class", "grid");
    const xAxisG = svg.append("g").attr("class", "axis");
    const yAxisG = svg.append("g").attr("class", "axis");
    const xTitle = svg.append("text").attr("class", "axis-title").attr("text-anchor", "middle").text("Price ($)");
    const yTitle = svg.append("text").attr("class", "axis-title").attr("text-anchor", "middle").text("Protein (g)");
    const limitLine = svg.append("line").attr("class", "limit-line").style("opacity", 0);
    const limitText = svg.append("text").attr("class", "limit-text").text("$10 budget").style("opacity", 0);
    const dotsG = svg.append("g");
    const picksG = svg.append("g").style("opacity", 0);
    const x = d3.scaleLinear().domain([0, 15]);
    const y = d3.scaleLinear().domain([0, 110]);
    const m = { top: 16, right: 20, bottom: 46, left: 50 };
    let step = 0;
    
    // Draw the chart.
    function draw() {
      const w = PD.width(box);
      const h = box.clientHeight - 16;
      const small = w < 500;
      svg.attr("width", w).attr("height", h);
      x.range([m.left, w - m.right]);
      y.range([h - m.bottom, m.top]);
  
      xAxisG.attr("transform", `translate(0,${h - m.bottom})`)
        .call(d3.axisBottom(x).ticks(small ? 5 : 8).tickFormat((v) => "$" + v));
      yAxisG.attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(6));
      gridG.selectAll("line").data(y.ticks(6)).join("line")
        .attr("x1", m.left).attr("x2", w - m.right).attr("y1", y).attr("y2", y);
      xTitle.attr("x", (m.left + w - m.right) / 2).attr("y", h - 8);
      yTitle.attr("transform", `translate(14,${(m.top + h - m.bottom) / 2}) rotate(-90)`);
  
      dotsG.selectAll("circle").data(data, (d) => d.id).join("circle")
        .attr("class", "dot")
        .attr("r", small ? 5 : 6)
        .attr("cx", (d) => x(d.price))
        .attr("cy", (d) => y(d.protein))
        .attr("fill", (d) => PD.color(d.chain))
        .call(PD.addTips);
  
      limitLine.attr("x1", x(BUDGET)).attr("x2", x(BUDGET)).attr("y1", m.top).attr("y2", h - m.bottom);
      limitText.attr("x", x(BUDGET) + 6).attr("y", m.top + 14);
  
      // Circles + numbers for the top 3 picks.
      picksG.selectAll("*").remove();
      const numSpot = [[14, -14], [14, -10], [-16, 16]]; 
      picks.forEach((d, i) => {
        const cx = x(d.price), cy = y(d.protein);
        picksG.append("circle").attr("class", "pick-ring").attr("cx", cx).attr("cy", cy).attr("r", small ? 10 : 12);
        picksG.append("text").attr("class", "pick-text").attr("text-anchor", "middle")
          .attr("x", cx + numSpot[i][0]).attr("y", cy + numSpot[i][1]).text(i + 1);
        picksG.append("text").attr("class", "pick-text")
          .attr("x", m.left + 12).attr("y", m.top + 18 + i * 20)
          .text(`${i + 1}. ${small ? PD.short(d.item).replace(/\s*\(.*\)/, "") : PD.short(d.item) + " (" + d.chain + ")"}: ${PD.one(d.perDollar)} g per $1`);
      });
  
      show(step, false);
    }
  
    // Change the chart for each scroll step.
    function show(i, animate) {
      step = i;
      const t = d3.transition().duration(animate ? 600 : 0);
      dotsG.selectAll("circle").transition(t)
        .style("opacity", (d) => {
          if (i === 0) return 0.9;
          if (i === 1) return d.price <= BUDGET ? 0.9 : 0.15;
          return picks.includes(d) ? 1 : d.price <= BUDGET ? 0.3 : 0.1;
        });
      limitLine.transition(t).style("opacity", i >= 1 ? 1 : 0);
      limitText.transition(t).style("opacity", i >= 1 ? 1 : 0);
      picksG.transition(t).style("opacity", i === 2 ? 1 : 0);
      picksG.raise();
  
      document.querySelectorAll("#scrolly .step").forEach((el) =>
        el.classList.toggle("active", +el.dataset.step === i));
    }
  
    // Fill the step text with the real pick names.
    const pickList = document.getElementById("pick-list");
    if (pickList) {
      pickList.innerHTML = picks.map((d) =>
        `<li><b>${PD.esc(PD.short(d.item))}</b>, ${PD.esc(d.chain)}: ${d.protein} g for ${PD.money(d.price)}</li>`).join("");
    }
  
    draw();
    PD.onResize(box, draw);
  
    // Scrollama shows which step is in the middle of the screen.
    const scroller = scrollama();
    scroller.setup({ step: "#scrolly .step", offset: 0.6 })
      .onStepEnter((r) => show(+r.element.dataset.step, true));
    window.addEventListener("resize", scroller.resize);
  });