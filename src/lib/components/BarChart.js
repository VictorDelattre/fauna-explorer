// lib/components/BarChart.js

/**
 * Class representing a Bar Chart.
 * Extends the base GraphComponent.
 */
class BarChart extends GraphComponent {
  /**
   * Create a BarChart instance.
   * @param {Object} options - Configuration options.
   */
  constructor(options) {
    super(options);
    this.sortDescending = false; // Initial sorting order
    this.activeGroups = new Set(); // To keep track of active groups
    this.activeCategories = new Set(); // To keep track of active categories

    this.addSortingButton();
  }

  /**
   * Render the bar chart.
   */
  render() {
    const data = this.data;

    // Define scales
    this.xScale = d3.scaleBand()
      .domain(data.map(d => d.group))
      .range([0, this.innerWidth])
      .padding(0.2);

    this.yScale = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.count) * 1.1]) // Add some padding on top
      .range([this.innerHeight, 0]);

    // Add axes
    this.addAxes(this.xScale, this.yScale, 'Animal Class', 'Number of Species');

    // Add title
    this.addTitle('Number of Species per Animal Class');

    // Create a group for the bars
    this.barsGroup = this.svg.append('g')
      .attr('class', 'bars-group');

    // Add bars with hover and click events
    this.barsGroup.selectAll('.bar')
      .data(data, d => d.group) // Use group as the key
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', d => this.xScale(d.group))
      .attr('y', d => this.yScale(d.count))
      .attr('width', this.xScale.bandwidth())
      .attr('height', d => this.innerHeight - this.yScale(d.count))
      .attr('fill', '#69b3a2')
      .on('mouseover', (event, d) => {
        // Highlight the bar
        d3.select(event.currentTarget)
          .attr('fill', '#40a9f3');

        // Show tooltip
        this.tooltip.show(event, `Class: ${d.group}<br>Count: ${d.count}`);
      })
      .on('mouseout', (event, d) => {
        // Reset the bar color
        d3.select(event.currentTarget)
          .attr('fill', '#69b3a2');

        // Hide tooltip
        this.tooltip.hide();
      });
  }

  /**
   * Add a button to toggle sorting order.
   */
  addSortingButton() {
    const container = d3.select(this.container.node().parentNode);

    container.append('button')
      .attr('id', 'sort-toggle-button')
      .text('Sort Descending')
      .style('margin-top', '10px')
      .on('click', () => this.toggleSortOrder());
  }

  /**
   * Toggle the sorting order between ascending and descending.
   */
  toggleSortOrder() {
    const data = this.data;

    // Toggle the sorting order
    this.sortDescending = !this.sortDescending;

    // Sort data based on the current sorting order
    data.sort((a, b) => this.sortDescending ? b.count - a.count : a.count - b.count);

    // Update sort button text
    d3.select('#sort-toggle-button')
      .text(!this.sortDescending ? 'Sort Descending' : 'Sort Ascending');

    // Update the xScale domain with the sorted data
    this.xScale.domain(data.map(d => d.group));

    // Transition for bars
    this.barsGroup.selectAll('.bar')
      .data(data, d => d.group) // Re-bind data with key
      .transition()
      .duration(1000)
      .attr('x', d => this.xScale(d.group));

    // Update X Axis using the assigned class
    this.svg.select('.x-axis')
      .transition()
      .duration(1000)
      .call(d3.axisBottom(this.xScale))
      .selectAll('text')
      .attr('transform', 'translate(0,5) rotate(0)')
      .style('text-anchor', 'middle');
  }
}
