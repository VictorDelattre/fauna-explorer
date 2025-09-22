// components/Legend.js

/**
 * Class representing the legend.
 */
class Legend {
  /**
   * Create a legend component.
   * @param {Object} options - Configuration options.
   * @param {string} options.container - CSS selector for the container element where to append the legend.
   * @param {Object} options.mapComponent - Reference to the MapComponent instance.
   */
  constructor(options) {
    this.container = options.container;
    this.mapComponent = options.mapComponent;

    // Initially, the legend is empty; just create the container
    this.initLegend();
  }

  /**
   * Initialize the legend container and title.
   */
  initLegend() {
    const container = d3.select(this.container);

    // Create a wrapper div for the legend
    this.legendContainer = container.append('div')
      .attr('class', 'legend')
      .style('padding', '10px')
      .style('background', 'rgba(255, 255, 255, 0.8)')
      .style('border', '1px solid #ccc')
      .style('border-radius', '3px')
      .style('font-family', 'sans-serif');

    this.legendTitle = this.legendContainer.append('h3')
      .style('margin-top', '0')
      .style('margin-bottom', '10px')
      .style('font-size', '16px')
      .text('Animal Species');
  }

  /**
   * Populate the legend with items corresponding to the given features.
   * Clears existing items before populating new ones.
   * @param {Array<Object>} features - Array of GeoJSON Features (each representing a species).
   */
  setupFeatures(features) {
    // Remove old legend items
    this.legendContainer.selectAll('.legend-item').remove();

    // If no features
    if (features.length === 0) {
      this.legendTitle.text('No Species Loaded');
      return;
    } else {
      this.legendTitle.text('Loaded Species');
    }

    const items = this.legendContainer.selectAll('.legend-item')
      .data(features)
      .enter()
      .append('div')
      .attr('class', 'legend-item')
      .style('display', 'flex')
      .style('align-items', 'center')
      .style('margin-bottom', '5px')
      .style('cursor', 'pointer')
      .on('click', (event, d) => {
        this.mapComponent.zoomToFeature(d);
      });

    // Use the chosenColor property
    items.append('div')
      .style('width', '20px')
      .style('height', '20px')
      .style('border', '1px solid #aaa')
      .style('margin-right', '10px')
      .style('background-color', d => d.properties.chosenColor);

    items.append('span')
      .style('font-size', '14px')
      .text(d => d.properties.sci_name);
  }
}
