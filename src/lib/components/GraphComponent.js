// lib/components/GraphComponent.js

/**
 * Base class for all graph components.
 */
class GraphComponent {
  /**
   * Create a graph component.
   * @param {Object} options - Configuration options.
   */
  constructor(options) {
    this.container = d3.select(options.container);
    this.data = options.data;
    this.width = options.width || 800;
    this.height = options.height || 500;
    this.margin = options.margin || { top: 50, right: 30, bottom: 50, left: 60 };
    this.tooltip = options.tooltip;
    this.allNames = options.allNames;

    // Create SVG element
    this.svg = this.container.append('svg')
      .attr('width', this.width)
      .attr('height', this.height)
      .append('g')
      .attr('transform', `translate(${this.margin.left},${this.margin.top})`);

    // Compute inner width and height
    this.innerWidth = this.width - this.margin.left - this.margin.right;
    this.innerHeight = this.height - this.margin.top - this.margin.bottom;
  }

  /**
   * Render the graph. To be implemented by subclasses.
   */
  render() {
    throw new Error('Render method should be implemented by subclasses.');
  }

  /**
   * Clear the existing graph elements.
   */
  clear() {
    this.svg.selectAll('*').remove();
  }

  /**
   * Update the graph with new data.
   * @param {Array} newData - New data array.
   */
  updateData(newData) {
    this.data = newData;
    this.clear();
    this.render();
  }

  /**
   * Add X and Y axis to the SVG.
   * @param {Object} xScale - D3 scale for the X axis.
   * @param {Object} yScale - D3 scale for the Y axis.
   * @param {string} xLabel - Label for the X axis.
   * @param {string} yLabel - Label for the Y axis.
   */
  addAxes(xScale, yScale, xLabel, yLabel) {
    // X Axis
    this.svg.append('g')
      .attr('class', 'x-axis') // Assign a class for easy selection
      .attr('transform', `translate(0, ${this.innerHeight})`)
      .call(d3.axisBottom(xScale))
      .selectAll('text')
      .attr('transform', 'translate(0,5) rotate(0)')
      .style('text-anchor', 'middle');

    // Y Axis
    this.svg.append('g')
      .attr('class', 'y-axis') // Assign a class for easy selection
      .call(d3.axisLeft(yScale));

    // X Axis Label
    this.svg.append('text')
      .attr('x', this.innerWidth / 2)
      .attr('y', this.innerHeight + this.margin.bottom - 10)
      .attr('text-anchor', 'middle')
      .text(xLabel);

    // Y Axis Label
    this.svg.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -this.innerHeight / 2)
      .attr('y', -this.margin.left + 15)
      .attr('text-anchor', 'middle')
      .text(yLabel);
  }

  /**
   * Add a title to the graph.
   * @param {string} title - The title text.
   */
  addTitle(title) {
    this.svg.append('text')
      .attr('x', this.innerWidth / 2)
      .attr('y', -this.margin.top / 2)
      .attr('text-anchor', 'middle')
      .attr('font-size', '24px')
      .attr('font-weight', 'bold')
      .text(title);
  }
}
