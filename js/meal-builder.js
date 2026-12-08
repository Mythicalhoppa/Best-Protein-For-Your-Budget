
function setupMealBuilder(data) {
  const dashboard = document.getElementById("dashboard");

  const section = document.createElement("section");

  section.id = "meal-builder";

  section.innerHTML = `
    <div class="wrap">

      <p class="label">Interactive Meal Optimizer</p>

      <h2>Build your perfect protein meal</h2>

      <p class="lead">
        Find the combination of menu items that provides
        the most protein without exceeding your budget
        or calorie limit.
      </p>

      <div class="filters">

        <label for="meal-chain">
          Restaurant
          <select id="meal-chain">
            <option value="all">All restaurants</option>
          </select>
        </label>

        <label for="meal-budget">
          Maximum budget
          <output id="meal-budget-out">$10.00</output>
          <input
            id="meal-budget"
            type="range"
            min="1"
            max="20"
            step="0.25"
            value="10">
        </label>

        <label for="meal-calories">
          Maximum calories
          <output id="meal-calories-out">1000 cal</output>
          <input
            id="meal-calories"
            type="range"
            min="100"
            max="2000"
            step="10"
            value="1000">
        </label>

        <label for="meal-mode">
          Order preference
          <select id="meal-mode">
            <option value="single">
              One restaurant only
            </option>
            <option value="multiple">
              Multiple restaurants
            </option>
          </select>
        </label>

      </div>

      <div class="buttons">

        <button id="meal-calculate" type="button">
          Find best meal
        </button>

        <button id="meal-reset" type="button">
          Reset
        </button>

      </div>

      <p id="meal-status"
        class="count"
        aria-live="polite">
      </p>

      <div class="stats">

        <div class="stat">
          <strong id="meal-total-protein">—</strong>
          Total protein
        </div>

        <div class="stat">
          <strong id="meal-total-price">—</strong>
          Total cost
        </div>

        <div class="stat">
          <strong id="meal-total-calories">—</strong>
          Total calories
        </div>

        <div class="stat">
          <strong id="meal-total-value">—</strong>
          Protein per dollar
        </div>

        <div class="stat">
          <strong id="meal-remaining-budget">—</strong>
          Budget remaining
        </div>

        <div class="stat">
          <strong id="meal-remaining-calories">—</strong>
          Calories remaining
        </div>

      </div>

      <div class="dash-layout" style="margin-top:24px">

        <div class="chart-box">

          <h3>Meal breakdown</h3>

          <div id="meal-chart"></div>

          <p class="small">
            Each bar represents the total protein
            contributed by a selected menu item.
          </p>

        </div>

        <div class="top-list">

          <h3>Your recommended order</h3>

          <ol id="meal-items"></ol>

        </div>

      </div>

      <div class="note" style="margin-top:20px">

        <p class="label">Your meal summary</p>

        <p id="meal-insight"></p>

        <p class="small">
          Results are calculated from our recorded menu
          prices and nutrition information. Taxes, delivery
          fees, availability, and price changes are not included.
        </p>

      </div>

      <p class="small" style="margin-top:18px">
        The optimizer maximizes total protein using price
        and calorie constraints. Multiple quantities of an
        item are allowed. Protein value does not represent
        overall nutritional quality.
      </p>

    </div>
  `;

  dashboard.insertAdjacentElement("afterend", section);

  const chain = document.getElementById("meal-chain");
  const budget = document.getElementById("meal-budget");
  const calories = document.getElementById("meal-calories");
  const mode = document.getElementById("meal-mode");
  const calculateButton = document.getElementById(
    "meal-calculate"
  );

  const resetButton = document.getElementById("meal-reset");

  const chartBox = document.getElementById("meal-chart");

  const itemsList = document.getElementById("meal-items");

  let currentResult = null;

  PD.chains.forEach(name => {
    const option = document.createElement("option");

    option.value = name;
    option.textContent = name;

    chain.appendChild(option);
  });

  const nav = document.querySelector(".nav-links");

  if (nav && !nav.querySelector('a[href="#meal-builder"]')) {
    const link = document.createElement("a");

    link.href = "#meal-builder";
    link.textContent = "Meal optimizer";

    const takeaways = nav.querySelector(
      'a[href="#takeaways"]'
    );

    nav.insertBefore(link, takeaways || null);
  }

  function setText(id, value) {
    document.getElementById(id).textContent = value;
  }

  function updateOutputs() {
    setText(
      "meal-budget-out",
      PD.money(+budget.value)
    );

    setText(
      "meal-calories-out",
      `${calories.value} cal`
    );

    mode.disabled = chain.value !== "all";
  }

  function isBetter(a, b) {
    if (!b) return true;

    if (a.protein !== b.protein) {
      return a.protein > b.protein;
    }

    if (a.cost !== b.cost) {
      return a.cost < b.cost;
    }

    if (a.calories !== b.calories) {
      return a.calories < b.calories;
    }

    return a.quantity < b.quantity;
  }

  function removeDominatedItems(items) {
    return items.filter((item, i) =>
      !items.some((other, j) => {
        if (i === j) return false;

        const noWorse =
          other.priceCents <= item.priceCents &&
          other.calories <= item.calories &&
          other.protein >= item.protein;

        const strictlyBetter =
          other.priceCents < item.priceCents ||
          other.calories < item.calories ||
          other.protein > item.protein;

        return noWorse && strictlyBetter;
      })
    );
  }

  function pruneStates(states) {
    const entries = [...states.entries()]
      .sort((a, b) => a[0] - b[0]);

    const result = new Map();

    let highestProtein = -1;

    for (const [cal, state] of entries) {
      if (state.protein > highestProtein) {
        result.set(cal, state);

        highestProtein = state.protein;
      }
    }

    return result;
  }

  function optimize(items, maxBudget, maxCalories) {
    const validItems = removeDominatedItems(
      items.filter(d =>
        Number.isInteger(d.priceCents) &&
        Number.isInteger(d.calories) &&
        d.priceCents > 0 &&
        d.priceCents <= maxBudget &&
        d.calories > 0 &&
        d.calories <= maxCalories &&
        d.protein > 0
      )
    );

    if (!validItems.length) {
      return null;
    }

    const states = Array.from(
      { length: maxBudget + 1 },
      () => null
    );

    states[0] = new Map();

    states[0].set(0, {
      protein: 0,
      cost: 0,
      calories: 0,
      quantity: 0,
      previous: null,
      item: null
    });

    let best = null;

    for (let cost = 0; cost <= maxBudget; cost++) {
      if (!states[cost]) continue;

      const currentStates = pruneStates(
        states[cost]
      );

      states[cost] = null;

      for (const state of currentStates.values()) {
        if (
          state.quantity > 0 &&
          isBetter(state, best)
        ) {
          best = state;
        }

        for (const item of validItems) {
          const nextCost =
            cost + item.priceCents;

          const nextCalories =
            state.calories + item.calories;

          if (
            nextCost > maxBudget ||
            nextCalories > maxCalories
          ) {
            continue;
          }

          const candidate = {
            protein: state.protein + item.protein,
            cost: nextCost,
            calories: nextCalories,
            quantity: state.quantity + 1,
            previous: state,
            item
          };

          if (!states[nextCost]) {
            states[nextCost] = new Map();
          }

          const existing = states[nextCost].get(
            nextCalories
          );

          if (isBetter(candidate, existing)) {
            states[nextCost].set(
              nextCalories,
              candidate
            );
          }
        }
      }
    }

    if (!best) return null;

    const quantities = new Map();

    let current = best;

    while (current && current.item) {
      const item = current.item;

      if (!quantities.has(item.id)) {
        quantities.set(item.id, {
          ...item,
          quantity: 0
        });
      }

      quantities.get(item.id).quantity++;

      current = current.previous;
    }

    return {
      protein: best.protein,
      cost: best.cost,
      calories: best.calories,
      quantity: best.quantity,

      items: [...quantities.values()]
        .sort((a, b) =>
          b.protein * b.quantity -
          a.protein * a.quantity
        )
    };
  }

  function findBestMeal() {
    const maxBudget = Math.round(
      +budget.value * 100
    );

    const maxCalories = +calories.value;

    if (chain.value !== "all") {
      const filtered = data.filter(
        d => d.chain === chain.value
      );

      return optimize(
        filtered,
        maxBudget,
        maxCalories
      );
    }

    if (mode.value === "multiple") {
      return optimize(
        data,
        maxBudget,
        maxCalories
      );
    }

    let best = null;

    for (const restaurant of PD.chains) {
      const filtered = data.filter(
        d => d.chain === restaurant
      );

      const result = optimize(
        filtered,
        maxBudget,
        maxCalories
      );

      if (result && isBetter(result, best)) {
        best = result;
      }
    }

    return best;
  }

  function drawChart(result) {
    d3.select(chartBox).selectAll("*").remove();

    if (!result || !result.items.length) {
      d3.select(chartBox)
        .append("p")
        .attr("class", "small")
        .text("No meal combination available.");

      return;
    }

    const w = Math.max(220, PD.width(chartBox));

    const small = w < 450;

    const rowHeight = 46;

    const m = {
      top: 18,
      right: 48,
      bottom: 45,
      left: small ? 105 : 155
    };

    const h =
      m.top +
      result.items.length * rowHeight +
      m.bottom;

    const svg = d3.select(chartBox)
      .append("svg")
      .attr("width", "100%")
      .attr("height", h)
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("role", "img")
      .attr(
        "aria-label",
        "Bar chart showing protein contributions by menu item"
      );

    const rows = result.items.map(d => ({
      ...d,
      totalProtein: d.protein * d.quantity,
      totalPrice: d.price * d.quantity,
      totalCalories: d.calories * d.quantity
    }));

    const x = d3.scaleLinear()
      .domain([
        0,
        d3.max(rows, d => d.totalProtein)
      ])
      .nice()
      .range([m.left, w - m.right]);

    const y = d3.scaleBand()
      .domain(rows.map(d => d.id))
      .range([m.top, h - m.bottom])
      .padding(0.25);

    svg.append("g")
      .attr(
        "transform",
        `translate(0,${h - m.bottom})`
      )
      .attr("class", "axis")
      .call(
        d3.axisBottom(x)
          .ticks(small ? 3 : 6)
          .tickFormat(v => `${v} g`)
      );

    const bars = svg.selectAll("rect")
      .data(rows)
      .join("rect")
      .attr("x", m.left)
      .attr("y", d => y(d.id))
      .attr(
        "width",
        d => x(d.totalProtein) - m.left
      )
      .attr("height", y.bandwidth())
      .attr("rx", 4)
      .attr("fill", d => PD.color(d.chain));

    bars.append("title")
      .text(d =>
        `${d.quantity} × ${d.item}\n` +
        `${d.chain}\n` +
        `${d.totalProtein} g protein\n` +
        `${PD.money(d.totalPrice)}\n` +
        `${d.totalCalories} calories`
      );

    svg.selectAll(".meal-name")
      .data(rows)
      .join("text")
      .attr("class", "meal-name")
      .attr("x", m.left - 8)
      .attr(
        "y",
        d => y(d.id) + y.bandwidth() / 2
      )
      .attr("dy", "0.35em")
      .attr("text-anchor", "end")
      .attr("fill", "#182f24")
      .attr("font-size", small ? 10 : 12)
      .text(d => {
        const label =
          `${d.quantity}× ${PD.short(d.item)}`;

        const maxLength = small ? 16 : 23;

        return label.length > maxLength
          ? label.slice(0, maxLength - 1) + "…"
          : label;
      });

    svg.selectAll(".meal-value")
      .data(rows)
      .join("text")
      .attr("class", "meal-value")
      .attr(
        "x",
        d => x(d.totalProtein) + 6
      )
      .attr(
        "y",
        d => y(d.id) + y.bandwidth() / 2
      )
      .attr("dy", "0.35em")
      .attr("font-size", 12)
      .attr("font-weight", "bold")
      .attr("fill", "#182f24")
      .text(d => `${d.totalProtein} g`);

    svg.append("text")
      .attr("class", "axis-title")
      .attr("text-anchor", "middle")
      .attr(
        "x",
        (m.left + w - m.right) / 2
      )
      .attr("y", h - 7)
      .text("Total protein (g)");
  }

  function clearResults() {
    [
      "meal-total-protein",
      "meal-total-price",
      "meal-total-calories",
      "meal-total-value",
      "meal-remaining-budget",
      "meal-remaining-calories"
    ].forEach(id => setText(id, "—"));

    itemsList.replaceChildren();
  }

  function displayResult(result) {
    clearResults();

    if (!result) {
      setText(
        "meal-status",
        "No meal matches your current limits."
      );

      setText(
        "meal-insight",
        "Try increasing your budget or calorie limit, or selecting a different restaurant."
      );

      drawChart(null);

      return;
    }

    const totalPrice = result.cost / 100;

    const remainingBudget =
      Math.round(+budget.value * 100) -
      result.cost;

    const remainingCalories =
      +calories.value - result.calories;

    const value =
      result.protein / totalPrice;

    const restaurants = [...new Set(
      result.items.map(d => d.chain)
    )];

    setText(
      "meal-total-protein",
      `${result.protein} g`
    );

    setText(
      "meal-total-price",
      PD.money(totalPrice)
    );

    setText(
      "meal-total-calories",
      `${result.calories} cal`
    );

    setText(
      "meal-total-value",
      `${PD.two(value)} g/$`
    );

    setText(
      "meal-remaining-budget",
      PD.money(remainingBudget / 100)
    );

    setText(
      "meal-remaining-calories",
      `${remainingCalories} cal`
    );

    setText(
      "meal-status",
      `Optimal combination: ${result.quantity} menu items from ${restaurants.length} ${restaurants.length === 1 ? "restaurant" : "restaurants"}`
    );

    result.items.forEach(d => {
      const li = document.createElement("li");

      const swatch = document.createElement("span");

      swatch.className = "swatch";

      swatch.style.background =
        PD.color(d.chain);

      const details = document.createElement("div");

      const name = document.createElement("strong");

      name.textContent =
        `${d.quantity} × ${PD.short(d.item)}`;

      const chainName = document.createElement("small");

      chainName.textContent = d.chain;

      const nutrition = document.createElement("small");

      nutrition.textContent =
        `${d.protein * d.quantity} g protein · ` +
        `${d.calories * d.quantity} cal`;

      details.append(
        name,
        chainName,
        nutrition
      );

      const price = document.createElement("span");

      price.className = "val";

      price.textContent = PD.money(
        d.priceCents * d.quantity / 100
      );

      li.append(
        swatch,
        details,
        price
      );

      itemsList.appendChild(li);
    });

    const bestSingle = PD.sortItems(
      data.filter(d =>
        (chain.value === "all" ||
          d.chain === chain.value) &&
        d.priceCents <=
          Math.round(+budget.value * 100) &&
        d.calories <= +calories.value
      ),
      "protein"
    )[0];

    const difference = bestSingle
      ? result.protein - bestSingle.protein
      : 0;

    let insight =
      `This combination provides ${result.protein} grams of protein ` +
      `for ${PD.money(totalPrice)} and ${result.calories} calories.`;

    if (difference > 0) {
      insight +=
        ` That is ${difference} grams more protein than the ` +
        `highest-protein individual item available within your limits.`;
    }

    insight +=
      ` Order from ${restaurants.join(", ")}.`;

    setText("meal-insight", insight);

    drawChart(result);
  }

  function calculateMeal() {
    updateOutputs();

    currentResult = findBestMeal();

    displayResult(currentResult);
  }

  function markChanged() {
    updateOutputs();

    currentResult = null;

    clearResults();

    d3.select(chartBox).selectAll("*").remove();

    setText(
      "meal-status",
      "Your preferences have changed. Click Find best meal to recalculate."
    );

    setText(
      "meal-insight",
      "Calculate a new meal using your selected limits."
    );
  }

  function resetMeal() {
    chain.value = "all";
    budget.value = 10;
    calories.value = 1000;
    mode.value = "single";

    calculateMeal();
  }

  chain.addEventListener("change", markChanged);
  budget.addEventListener("input", markChanged);
  calories.addEventListener("input", markChanged);
  mode.addEventListener("change", markChanged);

  calculateButton.addEventListener(
    "click",
    calculateMeal
  );

  resetButton.addEventListener(
    "click",
    resetMeal
  );

  PD.onResize(chartBox, () => {
    if (currentResult) {
      drawChart(currentResult);
    }
  });

  updateOutputs();

  calculateMeal();
}

PD.ready
  .then(setupMealBuilder)
  .catch(error => {
    console.error(
      "Could not initialize the meal optimizer:",
      error
    );
  });
