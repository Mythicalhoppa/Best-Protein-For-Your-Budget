// common.js loads and prepares the CSV once through PD.ready.
// scrolly.js and compare.js already initialize themselves using PD.ready.
// Start the dashboard after the same data is ready.
PD.ready.then(setupDashboard).catch(function (error) {
  console.error("Could not load the dashboard:", error);
  document.getElementById("dash-count").textContent =
    "Could not load the dashboard. Check that data/menu.csv is available.";
});
