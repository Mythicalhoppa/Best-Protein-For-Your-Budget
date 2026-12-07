PD.ready.then(setupDashboard).catch(function (error) {
  console.error("Could not load the dashboard:", error);
  document.getElementById("dash-count").textContent =
    "Could not load the dashboard. Check that data/menu.csv is available.";
});
