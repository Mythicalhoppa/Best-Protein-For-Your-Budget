
const PD = {};

PD.chainColors = {
  "Chick-fil-A": "#4e79a7",
  "Chipotle": "#9c755f",
  "Dunkin'": "#ff9da7",
  "Five Guys": "#f28e2c",
  "McDonald's": "#d4a017",
  "Popeyes": "#af7aa1",
  "Subway": "#59a14f",
  "Taco Bell": "#76b7b2",
  "Wendy's": "#1f4e8c",
  "Wingstop": "#7f7f7f",
};

PD.color = (chain) => PD.chainColors[chain] || "#999";

PD.money = d3.format("$.2f");
PD.one = d3.format(".1f");
PD.two = d3.format(".2f");
PD.integer = d3.format(",.0f");

PD.esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c])
);

PD.capitalize = (s) => String(s ?? "").replace(
  /\b\w/g,
  c => c.toUpperCase()
);

PD.ready = d3.csv("data/menu.csv", (row, i) => {
  const price = +row.price;
  const protein = +row.protein_g;
  const calories = +row.calories;

  if (
    !row.chain?.trim() ||
    !row.item?.trim() ||
    !String(row.price ?? "").trim() ||
    !String(row.protein_g ?? "").trim() ||
    !String(row.calories ?? "").trim() ||
    !Number.isFinite(price) ||
    !Number.isFinite(protein) ||
    !Number.isFinite(calories) ||
    price <= 0 ||
    protein < 0 ||
    calories <= 0
  ) {
    console.warn("Invalid menu item skipped:", row);
    return null;
  }

  return {
    id: i,
    chain: row.chain.trim(),
    item: row.item.trim(),
    category: row.category?.trim() || "Other",
    price: price,
    priceCents: Math.round(price * 100),
    protein: protein,
    calories: calories,
    perDollar: protein / price,
    per100Calories: (protein / calories) * 100,
    storeAddress: row.store_address || "",
    dateCollected: row.date_collected || "",
    nutritionSource: row.nutrition_source || "",
    sourceUrl: row.url || ""
  };
}).then((data) => {
  if (!data.length) {
    throw new Error("No valid menu items were found.");
  }

  PD.data = data;

  PD.chains = Array.from(
    new Set(data.map(d => d.chain))
  ).sort(d3.ascending);

  PD.categories = Array.from(
    new Set(data.map(d => d.category))
  ).sort(d3.ascending);

  PD.ranges = {
    price: d3.extent(data, d => d.price),
    protein: d3.extent(data, d => d.protein),
    calories: d3.extent(data, d => d.calories),
    perDollar: d3.extent(data, d => d.perDollar),
    per100Calories: d3.extent(data, d => d.per100Calories)
  };

  PD.stats = {
    totalItems: data.length,
    totalChains: PD.chains.length,
    totalCategories: PD.categories.length,
    averagePrice: d3.mean(data, d => d.price),
    averageProtein: d3.mean(data, d => d.protein),
    averagePerDollar: d3.mean(data, d => d.perDollar),
    medianPerDollar: d3.median(data, d => d.perDollar),
    bestValue: d3.greatest(data, d => d.perDollar),
    highestProtein: d3.greatest(data, d => d.protein),
    cheapestItem: d3.least(data, d => d.price),
    bestCalorieEfficiency: d3.greatest(
      data,
      d => d.per100Calories
    )
  };

  console.log("Menu data loaded successfully.");
  console.log("Total menu items:", PD.stats.totalItems);
  console.log("Total restaurants:", PD.stats.totalChains);
  console.log("Total categories:", PD.stats.totalCategories);
  console.log("Data ranges:", PD.ranges);
  console.log("Dataset statistics:", PD.stats);

  return data;
});

const tip = d3.select("body")
  .append("div")
  .attr("class", "tooltip")
  .attr("role", "tooltip");

PD.tipText = (d) => `
  <span class="tip-chain">
    ${PD.esc(d.chain)}
  </span>
  <b>${PD.esc(d.item)}</b>
  Category: ${PD.esc(PD.capitalize(d.category))}<br>
  Price: ${PD.money(d.price)}<br>
  Protein: ${d.protein} g<br>
  Calories: ${d.calories}<br>
  Protein per $1: ${PD.one(d.perDollar)} g<br>
  Protein per 100 calories: ${PD.one(d.per100Calories)} g
`;

PD.showTip = (event, d) => {
  tip.html(PD.tipText(d))
    .style("opacity", 1);

  PD.moveTip(event);
};

PD.moveTip = (event) => {
  const box = tip.node().getBoundingClientRect();

  let x = event.clientX + 14;
  let y = event.clientY + 14;

  if (x + box.width > window.innerWidth - 8) {
    x = event.clientX - box.width - 14;
  }

  if (y + box.height > window.innerHeight - 8) {
    y = event.clientY - box.height - 14;
  }

  tip.style("left", Math.max(8, x) + "px")
    .style("top", Math.max(8, y) + "px");
};

PD.hideTip = () => tip.style("opacity", 0);

PD.addTips = (selection) => selection
  .attr("tabindex", 0)
  .attr("aria-label", d =>
    `${d.item} from ${d.chain}, ` +
    `${PD.money(d.price)}, ` +
    `${d.protein} grams of protein, ` +
    `${d.calories} calories, ` +
    `${PD.one(d.perDollar)} grams of protein per dollar`
  )
  .on("mouseenter", (e, d) => PD.showTip(e, d))
  .on("mousemove", (e) => PD.moveTip(e))
  .on("mouseleave", PD.hideTip)
  .on("focus", function (e, d) {
    const r = this.getBoundingClientRect();

    PD.showTip({
      clientX: r.right,
      clientY: r.top
    }, d);
  })
  .on("blur", PD.hideTip);

PD.width = (el) => {
  const cs = getComputedStyle(el);

  return Math.max(
    0,
    el.clientWidth -
    parseFloat(cs.paddingLeft) -
    parseFloat(cs.paddingRight)
  );
};

PD.onResize = (el, fn) => {
  let last = 0;

  const observer = new ResizeObserver(() => {
    const w = el.clientWidth;

    if (w > 0 && w !== last) {
      last = w;
      fn();
    }
  });

  observer.observe(el);

  return observer;
};

PD.legend = (ul) => {
  ul.innerHTML = PD.chains.map(c => `
    <li>
      <span class="swatch"
        style="background:${PD.color(c)}">
      </span>
      ${PD.esc(c)}
    </li>
  `).join("");
};

PD.short = (name) => String(name ?? "")
  .replace(/\s*\(white rice, black beans\)/, "")
  .replace(" - plain", "");

PD.filterItems = (data, filters = {}) => {
  const {
    chain = "all",
    category = "all",
    maxBudget = Infinity,
    maxCalories = Infinity,
    minProtein = 0
  } = filters;

  return data.filter(d =>
    (chain === "all" || d.chain === chain) &&
    (category === "all" || d.category === category) &&
    d.price <= maxBudget &&
    d.calories <= maxCalories &&
    d.protein >= minProtein
  );
};

PD.sortItems = (data, sortBy = "perDollar") => {
  const result = [...data];

  switch (sortBy) {
    case "protein":
      return result.sort((a, b) =>
        b.protein - a.protein || a.price - b.price
      );

    case "price":
      return result.sort((a, b) =>
        a.price - b.price || b.protein - a.protein
      );

    case "calories":
      return result.sort((a, b) =>
        a.calories - b.calories || b.protein - a.protein
      );

    case "per100Calories":
      return result.sort((a, b) =>
        b.per100Calories - a.per100Calories ||
        a.price - b.price
      );

    case "perDollar":
    default:
      return result.sort((a, b) =>
        b.perDollar - a.perDollar ||
        b.protein - a.protein ||
        a.price - b.price
      );
  }
};

PD.summarize = (data) => ({
  count: data.length,
  bestValue: d3.greatest(data, d => d.perDollar) || null,
  highestProtein: d3.greatest(data, d => d.protein) || null,
  cheapestItem: d3.least(data, d => d.price) || null,
  averagePerDollar: d3.mean(data, d => d.perDollar) ?? 0,
  averagePrice: d3.mean(data, d => d.price) ?? 0,
  averageProtein: d3.mean(data, d => d.protein) ?? 0,
  medianPerDollar: d3.median(data, d => d.perDollar) ?? 0
});
