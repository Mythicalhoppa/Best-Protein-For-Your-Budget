// Chart 3: Filtering Dashboard
// A scatter plot with restaurant, max budget, max calories, and sort filters.
// And shows the top 10 list which shows items sorted by protein per dollar.
// Clicking a Top 10 item highlights its dot on the chart. Click it again to clear.

PD.ready.then((data) => {
    const box = document.getElementById("dash-chart");
    const chainSelect = document.getElementById("f-chain");
    const budgetSlider = document.getElementById("f-budget");
    const calSlider = document.getElementById("f-cal");
    const sortSelect = document.getElementById("f-sort");
    const list = document.getElementById("top-list");
  
    let selectedItem = null; // the item clicked in the Top 10 list
  
    // Add each chain to the restaurant dropdown (after "All restaurants").
    PD.chains.forEach((chain) => {
      const option = document.createElement("option");
      option.value = chain;
      option.textContent = chain;
      chainSelect.appendChild(option);
    });
  
    // Draw the whole dashboard: read the filters, then draw the chart and the list.
    function draw() {
      // 1. Read the filters
      const chain = chainSelect.value;
      const budget = +budgetSlider.value;
      const maxCal = +calSlider.value;
      const sortBy = sortSelect.value;
  
      document.getElementById("f-budget-out").textContent = PD.money(budget);
      document.getElementById("f-cal-out").textContent = maxCal + " cal";
  
      // 2. Does an item pass every filter?
      const fits = (d) =>
        (chain === "all" || d.chain === chain) && d.price <= budget && d.calories <= maxCal;
  
      const matches = data.filter(fits);
  
      // If the clicked item does not fit anymore, clear it
      if (selectedItem && !fits(selectedItem)) selectedItem = null;
  
      // 3. Sort what fits and keep the top 10
      if (sortBy === "perDollar") matches.sort((a, b) => b.perDollar - a.perDollar);
      if (sortBy === "protein") matches.sort((a, b) => b.protein - a.protein);
      if (sortBy === "price") matches.sort((a, b) => a.price - b.price);
      const top10 = matches.slice(0, 10);
  
      document.getElementById("dash-count").textContent = matches.length + " items fit your filters";
  
      drawChart(fits, budget);
      drawList(top10, sortBy);
    }
  
    // ---------- Scatter plot ----------
    function drawChart(fits, budget) {
      const w = PD.width(box);
      const h = w < 500 ? 320 : 440;
      const m = { top: 16, right: 20, bottom: 46, left: 50 };
  
      // Start fresh every time
      d3.select(box).selectAll("svg").remove();
      const svg = d3.select(box).append("svg").attr("width", w).attr("height", h);
  
      const x = d3.scaleLinear().domain([0, 15]).range([m.left, w - m.right]);
      const y = d3.scaleLinear().domain([0, 110]).range([h - m.bottom, m.top]);
  
      // Grid lines
      svg.append("g").attr("class", "grid")
        .selectAll("line").data(y.ticks(6)).join("line")
        .attr("x1", m.left).attr("x2", w - m.right)
        .attr("y1", (v) => y(v)).attr("y2", (v) => y(v));
  
      // Axes
      svg.append("g").attr("class", "axis")
        .attr("transform", `translate(0,${h - m.bottom})`)
        .call(d3.axisBottom(x).ticks(w < 500 ? 5 : 8).tickFormat((v) => "$" + v));
      svg.append("g").attr("class", "axis")
        .attr("transform", `translate(${m.left},0)`)
        .call(d3.axisLeft(y).ticks(6));
  
      // Axis titles
      svg.append("text").attr("class", "axis-title").attr("text-anchor", "middle")
        .attr("x", (m.left + w - m.right) / 2).attr("y", h - 8).text("Price ($)");
      svg.append("text").attr("class", "axis-title").attr("text-anchor", "middle")
        .attr("transform", `translate(14,${(m.top + h - m.bottom) / 2}) rotate(-90)`).text("Protein (g)");
  
      // Dashed red line at the max budget
      svg.append("line").attr("class", "limit-line").attr("stroke-dasharray", "6 4")
        .attr("x1", x(budget)).attr("x2", x(budget))
        .attr("y1", m.top).attr("y2", h - m.bottom);
      svg.append("text").attr("class", "limit-text").attr("text-anchor", "end")
        .attr("x", x(budget) - 6).attr("y", m.top + 14).text("Max " + PD.money(budget));
  
      // Draw gray dots first, colored dots next, and the clicked dot last so it sits on top
      const order = data.filter((d) => !fits(d)).concat(data.filter((d) => fits(d)));
      if (selectedItem) {
        order.splice(order.indexOf(selectedItem), 1);
        order.push(selectedItem);
      }
  
      svg.append("g").selectAll("circle").data(order).join("circle")
        .attr("class", (d) => {
          if (d === selectedItem) return "dot chosen";
          if (!fits(d)) return "dot faded";
          if (selectedItem) return "dot dim"; // another item is clicked, so fade this one
          return "dot";
        })
        .attr("cx", (d) => x(d.price))
        .attr("cy", (d) => y(d.protein))
        .attr("r", (d) => (d === selectedItem ? 11 : fits(d) ? 6 : 4))
        .attr("fill", (d) => PD.color(d.chain))
        .call(PD.addTips);
    }
  
    // ---------- Top 10 list ----------
    function drawList(top10, sortBy) {
      const titles = { perDollar: "protein per $1", protein: "most protein", price: "lowest price" };
      document.getElementById("top-title").textContent = "Top 10 by " + titles[sortBy];
  
      if (top10.length === 0) {
        list.innerHTML = '<li class="empty">Nothing fits. Try a bigger budget or more calories.</li>';
        return;
      }
  
      list.innerHTML = "";
      top10.forEach((d) => {
        // The number on the right matches what we sorted by
        let value = PD.one(d.perDollar) + " g/$";
        if (sortBy === "protein") value = d.protein + " g";
        if (sortBy === "price") value = PD.money(d.price);
  
        const li = document.createElement("li");
        li.tabIndex = 0;
        if (d === selectedItem) li.className = "chosen";
        li.innerHTML = `
          <span class="swatch" style="background:${PD.color(d.chain)}"></span>
          <span><b>${PD.esc(PD.short(d.item))}</b>
            <small>${PD.esc(d.chain)} · ${PD.money(d.price)} · ${d.protein} g · ${d.calories} cal</small></span>
          <span class="val">${value}</span>`;
  
        // Click once to highlight the dot, click again to clear it
        li.addEventListener("click", () => {
          selectedItem = selectedItem === d ? null : d;
          draw();
        });
        li.addEventListener("keydown", (e) => {
          if (e.key === "Enter") li.click();
        });
  
        list.appendChild(li);
      });
    }
  
    // Every filter redraws the dashboard
    [chainSelect, budgetSlider, calSlider, sortSelect].forEach((el) => el.addEventListener("input", draw));
  
    draw();
    PD.onResize(box, draw);
  });