// Loads the data once, then starts all 3 charts.
d3.csv("data/menu.csv").then(function (data) {
    // Turn the text from the CSV into numbers
    data.forEach(function (d) {
      d.price = +d.price;
      d.protein = +d.protein_g;
      d.calories = +d.calories;
      d.perDollar = d.protein / d.price; // grams of protein for each $1
    });
  
    setupScrolly(data);
    setupCompare(data);
    setupDashboard(data);
  
    // Redraw the charts when the window gets wider or narrower
    let lastWidth = window.innerWidth;
    window.addEventListener("resize", function () {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      drawScrollyChart();
      drawCompareChart();
      drawDashboard();
    });
  });