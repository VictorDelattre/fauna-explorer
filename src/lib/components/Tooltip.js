// components/Tooltip.js

/**
 * Class representing the tooltip.
 */
class Tooltip {
  /**
   * Create a tooltip.
   */
  constructor() {
    this.tooltip = d3.select('body')
      .append('div')
      .attr('class', 'tooltip hidden')
      .style('position', 'absolute')
      .style('padding', '10px')
      .style('background-color', 'rgba(255,255,255,0.9)')
      .style('border', '1px solid #ccc')
      .style('border-radius', '3px')
      .style('pointer-events', 'none')
      .style('font-size', '14px');
  }

  /**
   * Show the tooltip.
   * @param {Object} event - Mouse event.
   * @param {string} content - HTML content to display.
   */
  show(event, content) {
    this.tooltip
      .html(content)
      .style('left', `${event.pageX + 15}px`)
      .style('top', `${event.pageY + 15}px`)
      .classed('hidden', false);
  }

  /**
   * Hide the tooltip.
   */
  hide() {
    this.tooltip.classed('hidden', true);
  }
}
