// components/AnimalLayer.js

/**
 * Class representing the animal layer with optimized data loading.
 */
class AnimalLayer {
  /**
   * Create an animal layer.
   * @param {Object} options - Configuration options.
   */
  constructor(options) {
    this.mapComponent = options.mapComponent;
    this.tooltip = options.tooltip;
    this.legend = options.legend;

    // Add layer to the map
    this.layer = this.mapComponent.addLayer('animals');

    // Current active fetch controller for cancellation
    this.currentFetchController = null;
    //copy of data used for the game
    this.copyAllFeatures = [];
  }

  /**
   * Load and render animals based on current filters.
   * @param {Object} filters - Current filter criteria.
   * @returns {Promise<void>}
   */
  async loadAnimals(filters) {
    // Cancel any ongoing fetch
    if (this.currentFetchController) {
      this.currentFetchController.abort();
    }

    // Initialize a new AbortController for the current fetch
    this.currentFetchController = new AbortController();
    const { signal } = this.currentFetchController;

    // Determine which files to load based on selected animals
    const filesToLoad = this.determineFilesToLoad(filters);

    try {
      const allFeatures = [];

      // We'll store a map of name -> chosenColor for quick lookup
      const nameColorMap = {};
      filters.animals.forEach(animal => {
        nameColorMap[animal.name] = animal.color;
      });

      for (const [filePath, lines] of filesToLoad) {
        const features = await extractFeaturesFromFile(
          filePath,
          lines,
          signal
        );

        features.forEach(feature => {
          const name = feature.properties.sci_name;
          const chosenColor = nameColorMap[name] || '#9E9E9E';
          feature.properties.chosenColor = chosenColor;

          allFeatures.push(feature)
        });
      }

      //copy of data for the game
      this.copyAllFeatures = allFeatures[0].properties;

      // Render the filtered features
      this.renderFeatures(allFeatures);
    } catch (error) {
      if (error.name === 'AbortError') {
        console.warn('Fetch aborted:', error);
      } else {
        console.error('Error loading animal data:', error);
      }
    }
  }

  /**
   * Determine which GeoJSON files to load based on selected animals.
   * @param {Object} filters - Current filter criteria.
   * @returns {Array<string>} - List of file paths to load.
   */
  determineFilesToLoad(filters) {
    const selectedAnimals = filters.animals;
    const filesNeeded = new Map();
  
    selectedAnimals.forEach(animal => {
      const path = `data/animals/${animal.group}/${animal.cat}.json`;
      const line = parseInt(animal.line);
  
      // Check if the file path is already tracked
      if (filesNeeded.has(path)) {
        // Add the line to the existing entry
        filesNeeded.get(path).push(line);
      } else {
        // Add a new entry for this file path
        filesNeeded.set(path, [line]);
      }
    });
  
    return filesNeeded;
  }

  /**
   * Render the filtered features onto the map.
   * @param {Array<Object>} features - Array of GeoJSON Features to render.
   */
  renderFeatures(features) {
    // Call the legend to setup with current features
    this.legend.setupFeatures(features);

    this.layer.raise();
    const path = this.mapComponent.path;

    // Bind data
    const animals = this.layer.selectAll('path')
      .data(features, d => d.properties.id_no); // Unique identifier

    // Remove exiting elements
    animals.exit().remove();

    // Update existing elements
    animals
      .attr('d', d => path(d))
      .attr('fill', d => d.properties.chosenColor);

    // Add new elements
    animals.enter()
      .append('path')
      .attr('d', d => path(d))
      .attr('fill', d => d.properties.chosenColor)
      .attr('stroke', '#555')
      .attr('stroke-width', 0.5)
      .attr('opacity', 0.7)
      .on('mouseover', (event, d) => {
        this.tooltip.show(event, `
          <strong>Species:</strong> ${d.properties.sci_name}<br>
          <strong>Status:</strong> ${this.getCategoryName(d.properties.category)}<br>
          <strong>Family:</strong> ${d.properties.family}
        `);
      })
      .on('mouseout', () => {
        this.tooltip.hide();
      });
  }

  /**
   * Get full category name from code.
   * @param {string} category - Extinction category code.
   * @returns {string} - Full category name.
   */
  getCategoryName(category) {
    const categoryNames = {
      'LC': 'Least Concern',
      'NT': 'Near Threatened',
      'VU': 'Vulnerable',
      'EN': 'Endangered',
      'CR': 'Critically Endangered',
      'EW': 'Extinct in the Wild',
      'EX': 'Extinct',
    };
    return categoryNames[category] || 'Unknown';
  }
  //get animal data
  getFeatures() {
    return this.copyAllFeatures;
  }
}
