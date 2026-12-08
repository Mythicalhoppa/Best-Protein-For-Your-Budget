
# How Much Protein Can $10 Buy?

CIS 3755 Data Information Visualization Final Project  
Temple University | Fall 2026

**Team:** Caleb Chung, Christopher Diu, Edwin Siaw

**Live Site:** https://mythicalhoppa.github.io/Best-Protein-For-Your-Budget/

## Project Overview

How much protein can a college student buy without exceeding their budget or calorie limit?

This project explores affordable high-protein fast food options near Temple University's main campus. We collected local restaurant prices and nutritional information to help students make more informed food purchasing decisions.

Our interactive website allows users to explore menu items, compare restaurants, customize nutritional preferences, and calculate optimal meal combinations.

## Dataset

The dataset contains:

- 91 menu items
- 10 fast food chains
- 18 food categories

The dataset includes menu item names, restaurant names, prices, protein, calories, food categories, and source information.

Prices were collected from restaurants near Temple University's main campus. Nutritional information was obtained from restaurant nutrition sources.

## Interactive Visualizations

### 1. Price vs. Protein

An interactive scatter plot showing the relationship between menu item prices and protein content.

Features:

- Four scrolling storytelling steps
- Restaurant-specific colors
- Interactive restaurant legend
- $10 budget reference line
- Dynamic top three recommendations
- Protein-per-dollar reference lines
- Interactive nutritional tooltips
- Dynamic item counts and percentages

### 2. Restaurant Comparison

An interactive dot plot comparing protein value across restaurants.

Features:

- Preset budgets of $3, $5, $10, and $15
- Custom budget slider
- Best individual item ranking
- Average protein-per-dollar ranking
- Median protein-per-dollar ranking
- Qualifying menu item counts
- Overall average reference line
- Dynamic restaurant recommendations

### 3. Find Your Meal Dashboard

An interactive dashboard that allows users to explore individual menu items based on their preferences.

Available filters:

- Restaurant
- Menu category
- Maximum budget
- Maximum calories
- Minimum protein

Available sorting options:

- Protein per dollar
- Highest protein
- Lowest price
- Lowest calories
- Protein per 100 calories

Additional features:

- Dynamic summary statistics
- Interactive Top 10 recommendations
- Linked scatter plot highlighting
- Reset filters button
- Empty result handling

### 4. Meal Combination Optimizer

The meal optimizer calculates combinations of menu items that maximize total protein while satisfying budget and calorie constraints.

Features:

- Custom meal budget
- Custom calorie limit
- Restaurant selection
- Single restaurant ordering
- Multiple restaurant ordering
- Multiple quantities of the same item
- Recommended meal combinations
- Interactive protein breakdown bar chart
- Total price, protein, and calories
- Remaining budget and calories

The optimizer uses dynamic programming based on a variation of the unbounded knapsack problem with two constraints.

Prices are represented as integer cents to improve monetary calculation accuracy.

The optimization prioritizes:

1. Highest total protein
2. Lowest total cost
3. Lowest total calories
4. Fewest menu items

## Dynamic Takeaways

The website automatically calculates findings from the dataset, including:

- Best-value menu item overall
- Best-value menu item within $5
- Highest-protein individual item within $10
- Average and median protein value
- Percentage of affordable menu items
- Percentage of high-value menu items
- Comparison of protein efficiency across price groups

These findings automatically update when the dataset changes.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- D3.js v7
- Scrollama
- CSV
- Git
- GitHub
- GitHub Pages

## Project Structure

    Best-Protein-For-Your-Budget/
    ├── css/
    │   └── style.css
    ├── data/
    │   └── menu.csv
    ├── js/
    │   ├── common.js
    │   ├── scrolly.js
    │   ├── compare.js
    │   ├── dashboard.js
    │   ├── meal-builder.js
    │   └── main.js
    ├── notebooks/
    ├── index.html
    ├── about.html
    ├── .gitignore
    └── README.md

## File Descriptions

| File | Description |
| --- | --- |
| index.html | Main website and visualization sections |
| about.html | Project background, methodology, and sources |
| css/style.css | Website styling and responsive layouts |
| js/common.js | Data loading, validation, calculations, and shared functions |
| js/scrolly.js | Interactive scrolling scatter plot |
| js/compare.js | Restaurant comparison visualization |
| js/dashboard.js | Dashboard filtering, sorting, and statistics |
| js/meal-builder.js | Meal combination optimization and visualization |
| js/main.js | Dashboard initialization and dynamic takeaways |
| data/menu.csv | Menu pricing and nutritional dataset |
| notebooks/ | Supporting project notebooks |

## Running Locally

### Option 1: Python HTTP Server

Clone the repository:

    git clone https://github.com/Mythicalhoppa/Best-Protein-For-Your-Budget.git

Navigate to the project folder:

    cd Best-Protein-For-Your-Budget

Start a local server:

    python -m http.server 8000

Open the following address in your browser:

    http://localhost:8000

A local server is required because the website loads the CSV dataset using JavaScript.

### Option 2: Visual Studio Code

1. Clone or download the repository.
2. Open the project folder in Visual Studio Code.
3. Install the Live Server extension.
4. Right-click index.html.
5. Select Open with Live Server.
6. Explore the interactive visualizations.

## Testing

The updated project was tested using automated JavaScript checks in the browser console.

| Test Category | Passed |
| --- | --- |
| Dataset and initialization | 13/13 |
| Dashboard interactions | 7/7 |
| Restaurant legend interactions | 2/2 |
| Restaurant comparison | 4/4 |
| Meal optimizer | 5/5 |
| Total | 31/31 |

Testing covered:

- Dataset integrity
- Unique menu item identifiers
- Valid price and nutritional values
- Visualization initialization
- Dashboard filtering and sorting
- Restaurant selection
- Budget constraints
- Calorie constraints
- Empty results
- Reset functionality
- Dynamic statistics

These tests verify selected initialization and interaction behaviors. They do not represent exhaustive testing of every possible meal combination or browser environment.

## Accessibility and Usability

The website includes:

- Keyboard-accessible interactive controls
- Visible keyboard focus indicators
- Accessible chart descriptions
- Interactive chart tooltips
- Responsive layouts
- Reduced-motion support
- Helpful empty result messages

## Limitations

- Prices may change over time.
- The dataset does not include every available menu item.
- Taxes, delivery fees, and additional charges are excluded.
- Nutritional information may vary depending on preparation and customization.
- The meal optimizer assumes items can be purchased individually at their recorded prices.
- Protein per dollar measures affordability rather than overall nutritional quality.

## Academic Purpose

This project was developed for CIS 3755 Data Information Visualization at Temple University during the Fall 2026 semester.
