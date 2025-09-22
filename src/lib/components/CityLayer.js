// components/CityLayer.js

/**
 * Class representing the city layer.
 */
class CityLayer {
  /**
   * Create a city layer.
   * @param {Object} options - Configuration options.
   */
  constructor(options) {
    this.mapComponent = options.mapComponent;
    this.tooltip = options.tooltip;

    // Add layer to the map
    this.layer = this.mapComponent.addLayer('cities');
  }

  /**
   * Draw cities on the map.
   */
  drawCities(cities) {
    const projection = this.mapComponent.getProjection();
    const filteredCities = [];
    const radius = 20;
  
    // Check if a city is within the radius of any already-filtered city
    const isTooClose = (city, filteredCities) => {
      const [x1, y1] = projection(d3.geoCentroid(city));
      return filteredCities.some(filteredCity => {
        const [x2, y2] = projection(d3.geoCentroid(filteredCity));
        return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2) < radius;
      });
    };
  
    // Format city names (capitalize and truncate if necessary)
    const formatCityName = name => 
      name
        .split(/\s+/) // Split by spaces
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ') // Rejoin with spaces
        .replace(/^(.{10}).*$/, '$1.'); // Truncate to 10 characters
  
    // Filter cities to exclude ones too close to others
    cities.features.forEach(city => {
      if (!isTooClose(city, filteredCities)) {
        filteredCities.push(city); // Add to the list of cities to display
      }
    });
  
    // Draw city names as text elements
    this.layer.raise();
    this.layer.selectAll('text')
      .data(filteredCities)
      .join('text')
      .attr('x', d => {
        const centroid = d3.geoCentroid(d); // Calculate centroid of the polygon
        return projection(centroid)[0];
      })
      .attr('y', d => {
        const centroid = d3.geoCentroid(d);
        return projection(centroid)[1];
      })
      .text(d => formatCityName(d.properties.NAME)) // Format and display the city name
      .attr('font-size', '5px') // Adjust font size as needed
      .attr('fill', 'black') // Set text color
      .attr('text-anchor', 'middle') // Center the text horizontally
      .attr('alignment-baseline', 'central'); // Center the text vertically
  }  
}
