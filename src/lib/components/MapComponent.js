// components/MapComponent.js

/**
 * Class representing the map component.
 */
class MapComponent {
  /**
   * Create a map component.
   * @param {Object} options - Configuration options.
   */
  constructor(options) {
    this.container = options.container;
    this.tooltip = options.tooltip;
    this.width = options.width;
    this.height = options.height;

    // Create SVG element
    this.svg = d3.select(this.container)
      .append('svg')
      .attr('width', this.width)
      .attr('height', this.height);

    // Define projection
    this.projection = d3.geoNaturalEarth1()
      .scale((this.width / 630) * 100)
      .translate([this.width / 2, this.height / 2]);

    // Define path generator
    this.path = d3.geoPath().projection(this.projection);

    // Initialize layers object
    this.layers = {};
  }

  /**
   * Initialize zoom and pan functionality.
   * @param {Array} translateExtent - The extent to which the map can be translated.
   */
  initZoom(translateExtent) {
    this.zoom = d3.zoom()
      .scaleExtent([1, 8])
      .translateExtent(translateExtent)
      .on('zoom', (event) => {
        this.svg.selectAll('.map-layer').attr('transform', event.transform);
      });

    this.svg.call(this.zoom);
  }

  /**
   * Draw the base map.
   * @param {Object} countries - GeoJSON data for the countries.
   */
  drawMap(countries) {
    // Draw the countries
    this.svg.append('g')
      .attr('class', 'map-layer countries')
      .selectAll('path')
      .data(countries.features)
      .join('path')
      .attr('d', this.path)
      .attr('fill', '#eee')
      .attr('stroke', '#999')
      .on('mouseover', (event, d) => {
        this.tooltip.show(event, `<strong>Country:</strong> ${d.properties.name}`);
      })
      .on('mouseout', () => {
        this.tooltip.hide();
      });

    // Compute the bounds of the map features
    const [[x0, y0], [x1, y1]] = d3.geoPath(this.projection).bounds({
      type: 'FeatureCollection',
      features: countries.features,
    });

    // Add padding to the bounds
    const padding = 50;
    const minX = x0 - padding;
    const minY = y0 - padding;
    const maxX = x1 + padding;
    const maxY = y1 + padding;

    // Initialize zoom with translateExtent based on the map bounds
    this.initZoom([[minX, minY], [maxX, maxY]]);
  }

  /**
   * Add a new layer to the map.
   * @param {string} layerName - Name of the layer.
   * @returns {Object} - D3 selection of the layer group.
   */
  addLayer(layerName) {
    const layer = this.svg.append('g')
      .attr('class', `map-layer ${layerName}`);
    this.layers[layerName] = layer;
    return layer;
  }

  /**
   * Get the D3 projection.
   * @returns {Object} - D3 projection.
   */
  getProjection() {
    return this.projection;
  }

  /**
   * Zoom to a specific feature on the map.
   * @param {Object} feature - GeoJSON feature to zoom to.
   */
  zoomToFeature(feature) {
    // Get the bounding box of the feature
    const [[minLng, minLat], [maxLng, maxLat]] = d3.geoBounds(feature);

    // Project the bounding box to screen coordinates
    const [x0, y0] = this.projection([minLng, minLat]);
    const [x1, y1] = this.projection([maxLng, maxLat]);

    // Calculate the center of the bounding box
    const centerX = (x0 + x1) / 2;
    const centerY = (y0 + y1) / 2;

    // Calculate the scale (zoom level) to fit the feature in the map
    const scale = Math.min(
      this.width / Math.abs(x1 - x0),
      this.height / Math.abs(y1 - y0),
      8 // Limit the maximum zoom level
    );

    // Apply the zoom and pan
    this.svg.transition()
      .duration(1000)
      .call(
        this.zoom.transform,
        d3.zoomIdentity
          .translate(
            this.width / 2 - centerX * scale,
            this.height / 2 - centerY * scale
          )
          .scale(scale)
      );
  }
}
