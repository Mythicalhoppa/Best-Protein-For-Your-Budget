
function setupHomepageStats(data) {
  const stats = document.querySelector("#top .stats");

  if (!stats) return;

  const totalItems = data.length;

  const totalChains = new Set(
    data.map(d => d.chain)
  ).size;

  stats.innerHTML = `
    <div class="stat">
      <strong>${totalItems}</strong>
      menu items
    </div>

    <div class="stat">
      <strong>${totalChains}</strong>
      fast food chains near campus
    </div>

    <div class="stat">
      <strong>g per $1</strong>
      Protein ÷ Price = How much protein
      each dollar buys
    </div>
  `;
}

function setupTakeaways(data) {
  const section = document.getElementById("takeaways");

  if (!section || !data.length) return;

  const wrap = section.querySelector(".wrap");

  if (!wrap) return;

  const summary = PD.summarize(data);

  const bestOverall = summary.bestValue;

  const averageValue = summary.averagePerDollar;

  const medianValue = summary.medianPerDollar;

  const underFive = data.filter(
    d => d.price <= 5
  );

  const underTen = data.filter(
    d => d.price <= 10
  );

  const bestUnderFive = PD.sortItems(
    underFive,
    "perDollar"
  )[0];

  const highestUnderTen = PD.sortItems(
    underTen,
    "protein"
  )[0];

  const expensiveItems = data.filter(
    d => d.price >= 8
  );

  const cheaperItems = data.filter(
    d => d.price < 8
  );

  const expensiveAverage = d3.mean(
    expensiveItems,
    d => d.perDollar
  );

  const cheaperAverage = d3.mean(
    cheaperItems,
    d => d.perDollar
  );

  const affordablePercentage =
    underTen.length / data.length * 100;

  const bestValueMultiplier = averageValue > 0
    ? bestOverall.perDollar / averageValue
    : 0;

  const efficientItems = data.filter(
    d => d.perDollar >= 5
  );

  const efficientPercentage =
    efficientItems.length / data.length * 100;

  const cards = [];

  function createCard(value, title, description) {
    cards.push(`
      <article>
        <strong>${PD.esc(value)}</strong>
        <h3>${PD.esc(title)}</h3>
        <p>${PD.esc(description)}</p>
      </article>
    `);
  }

  createCard(
    `${PD.two(bestOverall.perDollar)} g per $1`,
    "Best deal overall",
    `${bestOverall.chain}'s ${bestOverall.item} provides ` +
    `${bestOverall.protein} g of protein for ` +
    `${PD.money(bestOverall.price)}. That is ` +
    `${PD.two(bestValueMultiplier)} times the average ` +
    `protein value of the dataset.`
  );

  if (bestUnderFive) {
    createCard(
      PD.money(bestUnderFive.price),
      "Best deal within $5",
      `${bestUnderFive.chain}'s ${bestUnderFive.item} ` +
      `provides ${bestUnderFive.protein} g of protein, ` +
      `or ${PD.two(bestUnderFive.perDollar)} g per dollar.`
    );
  } else {
    createCard(
      "No items",
      "Best deal within $5",
      "No menu items in the current dataset meet this budget."
    );
  }

  if (highestUnderTen) {
    createCard(
      `${highestUnderTen.protein} g`,
      "Most protein within $10",
      `${highestUnderTen.chain}'s ${highestUnderTen.item} ` +
      `provides ${highestUnderTen.protein} g of protein ` +
      `for ${PD.money(highestUnderTen.price)} and contains ` +
      `${highestUnderTen.calories} calories.`
    );
  } else {
    createCard(
      "No items",
      "Most protein within $10",
      "No menu items in the current dataset meet this budget."
    );
  }

  createCard(
    `${PD.two(averageValue)} g per $1`,
    "Average protein value",
    `Across ${data.length} menu items, the average ` +
    `protein value is ${PD.two(averageValue)} g per dollar. ` +
    `The median is ${PD.two(medianValue)} g per dollar.`
  );

  createCard(
    `${PD.one(affordablePercentage)}%`,
    "Affordable options",
    `${underTen.length} of the ${data.length} recorded ` +
    `menu items cost $10 or less.`
  );

  createCard(
    `${PD.one(efficientPercentage)}%`,
    "High-value options",
    `${efficientItems.length} menu items provide at least ` +
    `5 grams of protein per dollar.`
  );

  let priceConclusion = "";

  if (
    Number.isFinite(expensiveAverage) &&
    Number.isFinite(cheaperAverage)
  ) {
    if (cheaperAverage > expensiveAverage) {
      priceConclusion =
        `Items costing less than $8 average ` +
        `${PD.two(cheaperAverage)} g per dollar, ` +
        `compared with ${PD.two(expensiveAverage)} g ` +
        `per dollar for items costing $8 or more. ` +
        `In this dataset, spending more does not ` +
        `necessarily provide better protein value.`;
    } else if (expensiveAverage > cheaperAverage) {
      priceConclusion =
        `Items costing $8 or more average ` +
        `${PD.two(expensiveAverage)} g per dollar, ` +
        `compared with ${PD.two(cheaperAverage)} g ` +
        `per dollar for items costing less than $8.`;
    } else {
      priceConclusion =
        `Both price groups offer approximately the ` +
        `same average protein value.`;
    }
  } else {
    priceConclusion =
      "Compare protein per dollar rather than relying " +
      "only on the total price of an item.";
  }

  wrap.innerHTML = `
    <h2>Takeaways</h2>

    <p class="lead">
      What can we learn from the
      ${data.length} recorded menu items?
    </p>

    <div class="takeaways">
      ${cards.join("")}
    </div>

    <div class="note" style="margin-top:24px">

      <p class="label">
        Does spending more mean better value?
      </p>

      <p>
        ${PD.esc(priceConclusion)}
      </p>

    </div>

    <p class="lead" style="margin-top:24px">
      Next time you order, compare protein per dollar
      instead of just looking at the price.
      Use the interactive meal optimizer to discover
      combinations that match your budget and calorie limit.
    </p>

    <a class="button" href="#meal-builder">
      Try the meal optimizer
    </a>

    <p class="small" style="margin-top:18px">
      These findings are based on the recorded menu items
      in our dataset, not every available item at each
      restaurant. Prices and nutrition information may
      change over time. Protein per dollar measures
      affordability, not overall nutritional quality.
    </p>
  `;
}

PD.ready
  .then(data => {
    setupHomepageStats(data);
    setupTakeaways(data);
  })
  .catch(error => {
    console.error(
      "Could not load the dataset statistics:",
      error
    );

    const section = document.querySelector(
      "#takeaways .wrap"
    );

    if (section) {
      section.textContent =
        "Could not calculate the takeaways. " +
        "Please check that data/menu.csv is available.";
    }
  });

PD.ready
  .then(setupDashboard)
  .catch(error => {
    console.error(
      "Could not load the dashboard:",
      error
    );

    const count = document.getElementById(
      "dash-count"
    );

    if (count) {
      count.textContent =
        "Could not load the dashboard. " +
        "Check that data/menu.csv is available.";
    }
  });
