// components/FilterComponent.js

/**
 * Class representing the filter component.
 */
class FilterComponent {
  /**
   * Create a filter component.
   * @param {Object} options - Configuration options.
   */
  constructor(options) {
    this.container = options.container;
    this.animalLayer = options.animalLayer;
    this.map = options.map;
    this.cityLayer = options.cityLayer;
    this.allParsedAnimals = options.allParsedAnimals;

    // Initialize selected animals array
    this.selectedAnimals = [];
    this.selectedAnimalsColors = {};

    // Variables for main view
    this.selectize;
    this.colorPickerContainer;

    // Variables for game view
    this.userInputs = {};
    this.resultText;

    // Initialize default filters
    this.initMainFilters();
    // Add switch between filters on event (or maybe don't do event for this one, just change the thing yourself with a function)
  }

  /**
   * Switch to the other filter's view.
   */
  switchMapFilter(view) {
    // Cancel any ongoing fetch
    if (this.animalLayer.currentFetchController) {
      this.animalLayer.currentFetchController.abort();
    }
    if (view === "game") {
      this.initGameFilters();
    } else if (view === "main") {
      this.initMainFilters();
    } else {
      console.log(`Error. View: ${view} not supported.`);
    }
  }

  /**
   * Initialize main view's filter controls.
   */
  initMainFilters() {
    const container = d3.select(this.container);

    // Clear the container by removing all child elements
    container.selectAll("*").remove();

    // Filters Header
    container.append('h2').text('Main View');

    // Add a button to switch to the main page
    container.append('button')
      .attr('id', 'switch-view-button')
      .text('Switch to Graph View')
      .style('margin-top', '10px')
      .style('margin-bottom', '10px')
      .style('display', 'block')
      .on('click', () => document.dispatchEvent(new Event("switchView"))); // Dispatch event to switch view

    // Add a button to switch to the game page
    container.append('button')
      .attr('id', 'switch-game-button')
      .text('Switch to Game View')
      .style('margin-top', '10px')
      .style('margin-bottom', '10px')
      .style('display', 'block')
      .on('click', () => this.switchMapFilter("game"));
  
    // Animal Class Filter
    container.append('label')
      .attr('for', 'animal-class-filter')
      .text('Animal Class:');
    const animalClassFilter = container.append('select')
      .attr('id', 'animal-class-filter');

    const animalClasses = ['all', 'amphibians', 'mammals', 'reptiles'];
    animalClasses.forEach(animalClass => {
      animalClassFilter.append('option')
        .attr('value', animalClass)
        .text(animalClass.charAt(0).toUpperCase() + animalClass.slice(1));
    });

    // Extinction Category Filter
    container.append('label')
      .attr('for', 'extinction-category-filter')
      .text('Extinction Category:');
    const extinctionCategoryFilter = container.append('select')
      .attr('id', 'extinction-category-filter');

    const categories = ['all', 'DD', 'LC', 'NT', 'VU', 'EN', 'CR', 'EW', 'EX', 'NE'];
    categories.forEach(category => {
      extinctionCategoryFilter.append('option')
        .attr('value', category)
        .text(category);
    });

    // Search for Species with Autocomplete
    container.append('h2').text('Search Species');
    container.append('input')
      .attr('type', 'text')
      .attr('id', 'species-search')
      .attr('placeholder', 'Search for species')
      .style('width', '100%');

    // Initialize Selectize on the species search input
    const selectizeInput = $(this.container).find('#species-search').selectize({
      plugins: ['remove_button'],
      delimiter: ',',
      persist: false,
      create: false,
      maxItems: null,
      valueField: 'name',
      labelField: 'name',
      searchField: ['name'],
      options: [], // We populate this dynamically
      render: {
        option: function(item, escape) {
          return `<div>${escape(item.name)}</div>`;
        },
        item: function(item, escape) {
          return `<div>${escape(item.name)}</div>`;
        }
      },
      load: function(query, callback) {
        if (!query.length) return callback();
        // No need to implement dynamic loading here
        callback();
      }
    });

    this.selectize = selectizeInput[0].selectize;

    // Populate Selectize options with animal names
    this.populateSelectizeOptions();

    // Event listeners for dropdowns
    animalClassFilter.on('change', () => this.updateSelectedFilters());
    extinctionCategoryFilter.on('change', () => this.updateSelectedFilters());
    this.selectize.on('change', () => this.updateFilters());

    // Color pickers container
    this.colorPickerContainer = container.append('div')
      .attr('id', 'color-picker-container')
      .style('margin-top', '20px');

    // Add "Visualize on the Map" button
    container.append('button')
      .attr('id', 'visualize-button')
      .text('Visualize on the Map')
      .style('margin-top', '10px')
      .on('click', () => this.handleButtonVisualize());
  }

  handleButtonVisualize() {
    // Map selected animal names to their data
    const selectedAnimals = this.selectize.items.map(itemId => {
      const option = this.selectize.options[itemId]; // Look up the full data
      const color = this.selectedAnimalsColors[option.name] || this.getDefaultColorByCategory(option.cat);
      return {
        name: option.name,
        group: option.group,
        cat: option.cat,
        line: option.line,
        color: color
      };
    });

    this.visualizeOnMap(selectedAnimals);
  }

  /**
   * Initialize game view's filter controls.
   */
  initGameFilters() {
    const container = d3.select(this.container);
  
    // Clear the container by removing all child elements
    container.selectAll("*").remove();
  
    // Filters Header
    container.append('h2').text('Game View');
  
    // Add a button to switch to the graph page
    container.append('button')
      .attr('id', 'switch-view-button')
      .text('Switch to Graph View')
      .style('margin-top', '10px')
      .style('margin-bottom', '10px')
      .style('display', 'block')
      .on('click', () => document.dispatchEvent(new Event("switchView"))); // Dispatch event to switch view
  
    // Add a button to switch to the main page
    container.append('button')
      .attr('id', 'switch-main-button')
      .text('Switch to Main View')
      .style('margin-top', '10px')
      .style('margin-bottom', '10px')
      .style('display', 'block')
      .on('click', () => this.switchMapFilter("main"));
    
    // Add a button to select a random animal
    container.append('button')
      .attr('id', 'select-random-animal-button')
      .text('Select Random Animal') // Button text
      .style('margin-top', '10px')
      .style('margin-bottom', '10px')
      .style('display', 'block')
      .on('click', () => this.selectRandomAnimal()); // Attach function to handle random selection
  
    // Add a section for user to fill characteristics
    container.append('h3').text('Enter Animal Characteristics:').style('margin-top', '20px');
  
    // Create input fields for each characteristic
    const fields = ['Class', 'Family', 'Genus', 'Kingdom', 'Order', 'Phylum'];
  
    this.userInputs = {}; // Store references to each input field for later validation
  
    const form = container.append('div').attr('id', 'characteristics-form');
  
    fields.forEach(field => {
      const fieldContainer = form.append('div').style('margin-bottom', '10px');
  
      // Add label
      fieldContainer.append('label')
        .attr('for', `input-${field.toLowerCase()}`)
        .text(`${field}:`)
        .style('display', 'block')
        .style('font-weight', 'bold')
        .style('margin-bottom', '5px');
  
      // Add text input and a placeholder span for feedback
      this.userInputs[field] = fieldContainer.append('div')
        .attr('class', 'feedback-container') // Add class here
        .style('display', 'flex')
        .style('align-items', 'center');
  
      const inputField = this.userInputs[field].append('input')
        .attr('type', 'text')
        .attr('id', `input-${field.toLowerCase()}`)
        .attr('placeholder', `Enter ${field}`)
        .style('width', '85%')
        .style('padding', '5px')
        .style('border', '1px solid #ccc')
        .style('border-radius', '4px');
  
      // Add a span for the checkmark or X beside the input
      this.userInputs[field].append('span')
        .attr('class', 'feedback-icon')
        .style('margin-left', '10px')
        .style('font-size', '18px')
        .style('color', 'transparent'); // Initially hidden
  
      // **New:** Add a span for displaying the correct answer
      this.userInputs[field].append('span')
        .attr('class', 'correct-answer')
        .style('margin-left', '10px')
        .style('font-size', '14px')
        .style('color', '#555') // Gray color for readability
        .style('display', 'none') // Hidden by default
        .text(''); // Initialize with empty text
    });
  
    // Add a button to check answers
    container.append('button')
      .attr('id', 'check-answer-button')
      .text('Check Answers')
      .style('margin-top', '10px')
      .style('display', 'block')
      .on('click', () => this.checkAnswers());
  
    // Add a div below the button for displaying result messages
    this.resultText = container.append('div')
      .attr('id', 'result-text')
      .style('margin-top', '10px')
      .style('font-size', '16px')
      .style('font-weight', 'bold');
  }  

  /**
   * Function to select a random animal and show it on the map.
   */
  selectRandomAnimal() {
    //get a random animal from animal_array.js
    this.currentAnimal = [this.allParsedAnimals[Math.floor(Math.random() * (this.allParsedAnimals.length - 1))]];
    this.visualizeOnMap(this.currentAnimal);

    // Clear input values, borders, and feedback icons
    Object.keys(this.userInputs).forEach(field => {
      // Select the input element and feedback icon
      const inputElement = this.userInputs[field].select("input");
      const feedbackIcon = this.userInputs[field].select(".feedback-icon");

      // Reset input value and styles
      inputElement.property("value", "")       // Clear text input
                  .style("border", "1px solid #ccc"); // Reset border

      // Clear feedback icon
      feedbackIcon.text("").style("color", "transparent");
    });

    // Clear result text
    this.resultText.text("");
  }

  /**
   * Checks if answers are correct.
   */
  checkAnswers() {
    if (!this.currentAnimal) {
      alert("Please select a random animal first!");
      return;
    }
  
    // Get all features from AnimalLayer
    const allFeatures = this.animalLayer.getFeatures();
  
    const correctAnswers = {
      Class: allFeatures.class,
      Family: allFeatures.family,
      Genus: allFeatures.genus,   
      Kingdom: allFeatures.kingdom,
      Order: allFeatures.order_,
      Phylum: allFeatures.phylum
    };
    
    let allCorrect = true;
  
    // Loop through each input field and compare answers
    Object.keys(this.userInputs).forEach(field => {
      const userValue = this.userInputs[field].select("input").property("value").trim();
      const correctValue = correctAnswers[field];
      const inputElement = this.userInputs[field].select("input");
      const feedbackIcon = this.userInputs[field].select(".feedback-icon");
      const correctAnswerSpan = this.userInputs[field].select(".correct-answer");
  
      if (userValue.toLowerCase() === correctValue.toLowerCase()) {
          inputElement.style("border", "2px solid green"); // Correct answer
          feedbackIcon.text("✅").style("color", "green"); 
          correctAnswerSpan.style("display", "none").text(""); // Hide correct answer
      } else {
          inputElement.style("border", "2px solid red");   // Incorrect answer
          feedbackIcon.text("❌").style("color", "red");    
          correctAnswerSpan.style("display", "inline").text(`Correct answer: ${correctValue}`); // Show correct answer
          allCorrect = false;
      }
    });
  
    // Display a success or failure message
    if (allCorrect) {
      this.resultText.text("🎉 Congratulations! You answered all characteristics correctly!")
        .style("color", "green");
    } else {
      this.resultText.text("Some answers are incorrect. Please see the correct answers above.")
        .style("color", "red");
    }
  }  

  /**
   * Populate Selectize options with animal names from animal_names.js
   */
  populateSelectizeOptions() {
    // Add options to Selectize
    this.selectize.addOption(this.allParsedAnimals);
    this.selectize.refreshOptions(false);
  }

  updateSelectedFilters() {
    const selectedClass = d3.select('#animal-class-filter').property('value');
    const selectedCategory = d3.select('#extinction-category-filter').property('value');

    // Filter the parsed animals based on selectedClass and selectedCategory
    let filteredAnimals = this.allParsedAnimals;
    if (selectedClass !== 'all') {
      filteredAnimals = filteredAnimals.filter(animal => animal.group === selectedClass);
    }
    if (selectedCategory !== 'all') {
      filteredAnimals = filteredAnimals.filter(animal => animal.cat === selectedCategory);
    }

    // Get currently selected items
    const currentlySelected = this.selectize.items.map(itemId => this.selectize.options[itemId].name);

    // Find selected items not in the filtered list
    const extraSelectedAnimals = this.allParsedAnimals.filter(animal => 
      currentlySelected.includes(animal.name) && 
      !filteredAnimals.some(filtered => filtered.name === animal.name)
    );

    // Combine the filtered animals with the extra selected animals to preserve selections
    const newOptions = filteredAnimals.concat(extraSelectedAnimals);

    // To avoid duplicates, create a unique list based on animal names
    const uniqueOptionsMap = {};
    newOptions.forEach(animal => {
      uniqueOptionsMap[animal.name] = animal; // Last occurrence will overwrite, which is fine
    });
    const uniqueOptions = Object.values(uniqueOptionsMap);

    // Update Selectize options
    this.selectize.clearOptions();
    this.selectize.addOption(uniqueOptions);
    this.selectize.refreshOptions(false);

    // Update the Selectize value to include all selected items
    this.selectize.setValue(currentlySelected, false);
  }

  /**
   * Gather current filter values and update the Selectize options accordingly.
   */
  updateFilters() {
    // const selectedAnimals = preservedSelections.map(name => {
    //   return filteredAnimals.find(animal => animal.name === name);
    // }).filter(animal => animal !== undefined); // Ensure no undefined entries

    const selectedAnimals = this.selectize.items.map(itemId => {
      const option = this.selectize.options[itemId]; // Look up the full data
      return {
        name: option.name,
        group: option.group,
        cat: option.cat,
        line: option.line
      };
    }).filter(animal => animal !== undefined); // Ensure no undefined entries

    // Rebuild color pickers for selected animals
    this.buildColorPickers(selectedAnimals);
  }

  /**
   * Function to build the color pickers.
   */
  buildColorPickers(selectedAnimals) {
    const container = this.colorPickerContainer;
    container.html(''); // Clear old content

    if (selectedAnimals.length > 0) {
      container.append('h3').text('Choose Colors for Selected Animals:');

      const pickerItems = container.selectAll('.color-picker-item')
        .data(selectedAnimals, d => d.name);

      pickerItems.exit().remove();

      const enterItems = pickerItems.enter()
        .append('div')
        .attr('class', 'color-picker-item')
        .style('display', 'flex')
        .style('align-items', 'center')
        .style('margin-bottom', '5px');

      enterItems.append('span')
        .text(d => d.name)
        .style('margin-right', '10px');

      enterItems.append('input')
        .attr('type', 'color')
        .attr('value', d => {
          // If we have a previously chosen color, use it; else default
          if (this.selectedAnimalsColors[d.name]) {
            return this.selectedAnimalsColors[d.name];
          } else {
            // Default color based on category
            return this.getDefaultColorByCategory(d.cat);
          }
        })
        .on('input', (event, d) => {
          this.selectedAnimalsColors[d.name] = event.target.value;
        });
    }
  }

  /**
   * Handle the "Visualize on the Map" button click.
   */
  visualizeOnMap(selectedAnimals) {
    const filters = {
      animals: selectedAnimals,
    };

    if (selectedAnimals.length === 0) {
      alert('Please select at least one animal to visualize.');
      return;
    }

    // Show loading indicator
    this.showLoadingIndicator();
    
    // Load animals based on filters
    this.animalLayer.loadAnimals(filters)
      .finally(() => {
        // Hide loading indicator
        this.hideLoadingIndicator();
      });
  }

  /**
   * Display a loading indicator.
   */
  showLoadingIndicator() {
    let loader = d3.select(this.container).select('.loading-indicator');
    if (loader.empty()) {
      loader = d3.select(this.container)
        .append('div')
        .attr('class', 'loading-indicator')
        .style('margin-top', '10px')
        .text('Loading animals...');
    }
    loader.style('display', 'block');
  }

  /**
   * Hide the loading indicator.
   */
  hideLoadingIndicator() {
    d3.select(this.container).select('.loading-indicator').style('display', 'none');
  }

  /**
   * Get default color based on extinction category.
   * @param {string} category - Extinction category code.
   * @returns {string} - Color code.
   */
  getDefaultColorByCategory(category) {
    const categoryColors = {
      'LC': '#8BC34A', // Least Concern
      'NT': '#CDDC39', // Near Threatened
      'VU': '#FFC107', // Vulnerable
      'EN': '#FF9800', // Endangered
      'CR': '#F44336', // Critically Endangered
      'EW': '#9C27B0', // Extinct in the Wild
      'EX': '#000000', // Extinct
    };
    return categoryColors[category] || '#9E9E9E'; // Default color
  }
}
