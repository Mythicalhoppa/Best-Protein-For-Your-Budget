# How Much Protein Can $10 Buy?

CIS 3755 Data Information Visualization final project, Temple University, Fall 2026

Live site: https://mythicalhoppa.github.io/Best-Protein-For-Your-Budget/

With a set budget and calorie limit, which fast food order near Temple gives the most protein for the money? We recorded prices at stores near campus and nutrition from each chain's website for 91 items at 10 chains.

Team: Caleb Chung, Christopher Diu, Edwin Siaw

## What is on the site

1. **Price vs. protein** (scrolly chart): scatter plot of all 91 items colored by chain. Scrolling shows all items, then a red line at $10, then the 3 best picks circled.
2. **The comparison**: one row per chain, dots placed by protein per $1. Budget buttons ($3, $5, $10, $15) redraw the chart and the "best deal" note.
3. **Find your meal** (dashboard): restaurant, max budget, max calories, and sort filters update a scatter plot and a Top 10 list. Click a Top 10 item to highlight its dot.

Every dot shows item, chain, price, protein, and calories on hover.

## Files

| File | What it does |
|---|---|
| `index.html` | The data story |
| `about.html` | Data, methods, sources, screencast, process book |
| `css/style.css` | All styles |
| `js/common.js` | Chain colors, number formats, legend, tooltip |
| `js/scrolly.js` | Scatter plot |
| `js/compare.js` | Comparsion Chart |
| `js/dashboard.js` | Dashboard Filtering |
| `js/main.js` | Loads `data/menu.csv` and starts all 3 charts |
| `data/menu.csv` | The dataset |

## Run it locally

The page loads the CSV with `fetch`, so open it through a local server, not by double clicking:

```
python -m http.server 8000
```

Then go to http://localhost:8000

## Running with Visual Studio Code

1. Download or you can clone the GitHub repository.
2. Open the project folder in Visual Studio Code. (Make sure to click Trust)
3. If you do not have Live Server Extension, then install it.
4. Right click the index.html file and select 'Open with Live Server'.
5. The website should open and you can test around it.
