// lib/components/PieChart.js

/**
 * Class representing a Pie Chart.
 * Extends the base GraphComponent.
 */
class PieChart extends GraphComponent {
  /**
   * Create a PieChart instance.
   * @param {Object} options - Configuration options.
   */
  constructor(options) {
    super(options);
    this.activeCategories = new Set(); // To keep track of active categories
  }

  /**
   * Render the pie chart.
   */
  render() {
    const data = this.data;

    // Define color scale
    const color = d3.scaleOrdinal()
      .domain(data.map(d => d.category))
      .range(d3.schemeSet3);

    // Define pie generator
    const pie = d3.pie()
      .value(d => d.count)
      .sort(null);

    const data_ready = pie(data);

    // Define arc generator
    const radius = Math.min(this.innerWidth, this.innerHeight) / 2;
    const arc = d3.arc()
      .innerRadius(0)
      .outerRadius(radius);

    // Move the group to the center
    const g = this.svg
      .append('g')
      .attr('transform', `translate(${this.innerWidth / 2}, ${this.innerHeight / 2})`);

    // Add slices with hover and click events
    g.selectAll('path')
      .data(data_ready)
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', d => color(d.data.category))
      .attr('stroke', 'white')
      .style('stroke-width', '2px')
      .on('mouseover', (event, d) => {
        // Highlight the slice
        d3.select(event.currentTarget)
          .transition()
          .duration(200)
          .attr('d', d3.arc()
            .innerRadius(0)
            .outerRadius(radius + 10)
          );

        // Show tooltip
        this.tooltip.show(event, `Category: ${d.data.category}<br>Count: ${d.data.count}`);
      })
      .on('mouseout', (event, d) => {
        // Reset the slice size
        d3.select(event.currentTarget)
          .transition()
          .duration(200)
          .attr('d', arc);

        // Hide tooltip
        this.tooltip.hide();
      });

    // Add labels
    g.selectAll('text')
      .data(data_ready)
      .enter()
      .append('text')
      .text(d => d.data.category)
      .attr('transform', d => `translate(${arc.centroid(d)})`)
      .style('text-anchor', 'middle')
      .style('font-size', '12px');

    // Add title
    this.addTitle('Distribution of Extinction Categories');
  }
}
