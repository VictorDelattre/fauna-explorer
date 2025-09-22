// main.js

// Global variables
const appTitle = "Fauna Explorer";
const loadedScripts = new Set();
const viewCache = {};
const views = {
  'map': initializeMap,
  'graph': initializeGraphs,
};
let currentView;

// Process the animals array into objects
const regex = /^([a-z]+)_([^_]+)_([A-Z]{2})_(\d+)$/;
const allNames = animals.map(item => {
  const match = item.match(regex);
  if (match) {
    return {
      group: match[1],    // "amphibians", "mammals", etc.
      name: match[2],     // "Abavorana luctuosa", etc.
      cat: match[3],      // "LC", "VU", etc.
      line: match[4],     // "2335", etc.
    };
  } else {
    console.error(`String format is incorrect: ${item}`);
    return null; // Handle invalid entries gracefully
  }
})
.filter(item => item !== null) // Remove any null entries due to invalid formats
.sort((a, b) => a.name.localeCompare(b.name));

// Load default view
window.addEventListener('DOMContentLoaded', () => {
  const lastView = getCookie('lastView');
  currentView = lastView || 'map';
  loadView(currentView);

  // Save to cookie in case it's not already there
  if (!lastView) {
    setCookie('lastView', currentView);
  }
});

// Switch view
document.addEventListener('switchView', () => {
  const inverseView = {
    'map': 'graph',
    'graph': 'map',
  };
  currentView = inverseView[currentView];
  loadView(currentView);
});

async function loadView(viewId) {
  let html;
  let initFunction;

  try {
    // Check if the view is already cached
    if (!viewCache[viewId]) {
      const response = await fetch(`views/${viewId}-view.html`);
      if (!response.ok) throw new Error('View not found');

      html = await response.text();
      viewCache[viewId] = html;
    }

    html = viewCache[viewId];
    initFunction = views[viewId];
  } catch (error) {
    console.error(error);
    html = `<h1>Error</h1><p>${error.message}</p>`;
  } finally {
    document.body.innerHTML = html;

    // Initialize the view if it exists
    if (initFunction) {
      initFunction();
      document.title = `${appTitle} : ${viewId.replace(/-/g, ' ')}`;
    }
  }
}

async function initializeMap() {
  await loadScript('lib/components/Tooltip.js');
  await loadScript('lib/components/Legend.js');
  await loadScript('lib/components/MapComponent.js');
  await loadScript('lib/components/CityLayer.js');
  await loadScript('lib/components/AnimalLayer.js');
  await loadScript('lib/components/FilterComponent.js');

  // Initialize the tooltip
  const tooltip = new Tooltip();

  // Initialize the map component
  const map = new MapComponent({
    container: '#map-container',
    tooltip: tooltip,
    width: document.querySelector('#map-container').clientWidth,
    height: document.querySelector('#map-container').clientHeight,
  });

  // Initialize the legend
  const legend = new Legend({
    container: '#map-container', // place legend over the map
    mapComponent: map // We will define map shortly after
  });

  // Initialize the city layer
  const cityLayer = new CityLayer({
    mapComponent: map,
    tooltip: tooltip,
  });

  // Initialize the animal layer
  const animalLayer = new AnimalLayer({
    mapComponent: map,
    tooltip: tooltip,
    legend: legend,
  });

  // Load data files
  loadData([
    'data/maps/countries.json',
    'data/maps/cities.json',
  ])
  .then(([countries, cities]) => {
    // Draw the base map
    map.drawMap(countries);
    cityLayer.drawCities(cities);

    // Initialize filters
    const filterComponent = new FilterComponent({
      container: '#sidebar',
      animalLayer: animalLayer,
      map: map,
      cityLayer: cityLayer,
      allParsedAnimals: allNames,
    });
  })
  .catch((error) => {
    console.error('Error loading data:', error);
  });
}

async function initializeGraphs() {
  await loadScript('lib/components/Tooltip.js');
  await loadScript('lib/components/GraphComponent.js');
  await loadScript('lib/components/BarChart.js');
  await loadScript('lib/components/PieChart.js');

  // Initialize the tooltip
  const tooltip = new Tooltip();

  // Append the "Switch to Map View" button to the header
  d3.select('#graph-view header')
    .append('button')
    .attr('id', 'switch-view-button')
    .text('Switch to Map View')
    .style('margin-right', '20px') // Adjust spacing as needed
    .on('click', () => document.dispatchEvent(new Event("switchView"))); // Dispatch event to switch view

  // Function to get container width
  function getContainerWidth(selector) {
    const container = document.querySelector(selector);
    return container ? container.clientWidth : 800; // Default width if container not found
  }

  // Initialize the graphs with all data
  const barChart = new BarChart({
    container: '#bar-chart-container',
    data: getBarChartData(),
    width: getContainerWidth('#bar-chart-container'),
    height: 500, // Adjust as needed
    tooltip: tooltip,
    allNames: allNames,
  });

  const pieChart = new PieChart({
    container: '#pie-chart-container',
    data: getPieChartData(),
    width: getContainerWidth('#pie-chart-container'),
    height: 500, // Adjust as needed
    tooltip: tooltip,
    allNames: allNames,
  });

  // Render the graphs
  barChart.render();
  pieChart.render();

  // Set up filter event listeners
  setupFilterListeners(barChart, pieChart);

  // Handle window resize to make charts responsive
  window.addEventListener('resize', () => {
    const newBarChartWidth = getContainerWidth('#bar-chart-container');
    const newPieChartWidth = getContainerWidth('#pie-chart-container');

    barChart.width = newBarChartWidth;
    pieChart.width = newPieChartWidth;

    // Update SVG sizes
    barChart.svg.attr('width', newBarChartWidth);
    pieChart.svg.attr('width', newPieChartWidth);

    // Re-render the charts with new dimensions
    barChart.clear();
    barChart.render();

    pieChart.clear();
    pieChart.render();
  });
}

/**
 * Sets up filter event listeners with synchronized reset behavior.
 * @param {BarChart} barChart - Instance of BarChart.
 * @param {PieChart} pieChart - Instance of PieChart.
 */
function setupFilterListeners(barChart, pieChart) {
  // Category Filter Change
  d3.select('#category-filter').on('change', (event) => {
    const selectedCategory = event.target.value;

    // Reset Group Filter to 'all' if not already 'all'
    const groupFilter = d3.select('#group-filter');
    if (groupFilter.property('value') !== 'all') {
      groupFilter.property('value', 'all');
    }

    updateGraphs("", selectedCategory, barChart, pieChart);
  });

  // Group Filter Change
  d3.select('#group-filter').on('change', (event) => {
    const selectedGroup = event.target.value;

    // Reset Category Filter to 'all' if not already 'all'
    const categoryFilter = d3.select('#category-filter');
    if (categoryFilter.property('value') !== 'all') {
      categoryFilter.property('value', 'all');
    }

    updateGraphs(selectedGroup, "", barChart, pieChart);
  });
}

/**
 * Update the graphs based on the selected group and category.
 * @param {string} group - Selected animal group.
 * @param {string} category - Selected extinction category.
 * @param {BarChart} barChart - Instance of BarChart.
 * @param {PieChart} pieChart - Instance of PieChart.
 */
function updateGraphs(group, category, barChart, pieChart) {
  let filteredData;

  if (group === "") {
    if (category === 'all') {
      filteredData = allNames;
    } else {
      filteredData = allNames.filter(d => d.cat === category);
    }
  } else if (category === "") {
    if (group === 'all') {
      filteredData = allNames;
    } else {
      filteredData = allNames.filter(d => d.group === group);
    }
  } else {
    filteredData = allNames;
  }

  // Update Bar Chart Data
  const barData = d3.rollups(
    filteredData,
    v => v.length,
    d => d.group
  ).map(([group, count]) => ({ group, count }));

  barChart.updateData(barData);

  // Update Pie Chart Data
  const pieData = d3.rollups(
    filteredData,
    v => v.length,
    d => d.cat
  ).map(([cat, count]) => ({ category: cat, count }));
  
  pieChart.updateData(pieData);
}

async function loadScript(scriptPath) {
  if (loadedScripts.has(scriptPath)) {
    console.log(`Script ${scriptPath} already loaded.`);
    return Promise.resolve(); // Skip loading
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = scriptPath;
    script.onload = () => {
      loadedScripts.add(scriptPath);
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load script: ${scriptPath}`));
    document.head.appendChild(script);
  });
}

/**
 * Function to process and return data for the bar chart.
 * @returns {Array} - Processed data for the bar chart.
 */
function getBarChartData() {
  const classCounts = d3.rollups(
    allNames,
    v => v.length,
    d => d.group
  );

  // Convert to a format suitable for the bar chart
  return classCounts.map(([group, count]) => ({ group, count }));
}

/**
 * Function to process and return data for the pie chart.
 * @returns {Array} - Processed data for the pie chart.
 */
function getPieChartData() {
  const categoryCounts = d3.rollups(
    allNames,
    v => v.length,
    d => d.cat
  );

  // Convert to a format suitable for the pie chart
  return categoryCounts.map(([cat, count]) => ({ category: cat, count }));
}
