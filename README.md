> Copyright © 2025 Victor Delattre — Restrictive Source-Available (RSAL-VD-1.0). **NOT open source.**
> See `LICENSE` for terms. View/run locally allowed; **redistribution & commercial use prohibited**.
> Contact the author for special agreements.

![Fauna Explorer Screenshot](PICTURE.png)

# Fauna Explorer

## Overview

An interactive data visualization project that raises awareness about biodiversity and animal conservation through detailed maps and engaging quiz games. Users can explore animal distributions, extinction statuses, and other vital information interactively.
Please read the [LICENSE](LICENSE) first.

## Features
- **Interactive Maps**: Explore geographic distribution of species by continent or country.
- **Detailed Species Information**: View scientific names, extinction statuses, and taxonomic classifications.
- **Quiz Mode**: Test your knowledge about biodiversity with random species-based quizzes.
- **Random Animal Selection**: Discover random animals and learn about their characteristics.

## Getting Started

### Prerequisites
- Install the `megatools` CLI for data downloads.
- Ensure a local web server is available (e.g., Python's `http.server` or any equivalent).

### Setup Instructions
1. Go to the repository:
   ```bash
   cd fauna-explorer
   ```
2. Install required tools:
   ```bash
   sudo apt-get install megatools
   ```
3. Download the data sets:
   ```bash
   cd src/data
   bash download_data.sh
   ```
4. Start a local web server:
   ```bash
   cd ../
   python -m http.server
   ```
5. Open your browser and visit:
   ```
   http://localhost:8000/
   ```

## Project Structure
- **src/data**: Contains scripts and datasets (GeoJSON files) for maps and animals.
- **src/pages**: Contains HTML and JavaScript files for the front-end, powered by D3.js version 7.

## Data Sources
- **Maps**: City and country datasets from [GeoJSON World Cities](https://github.com/drei01/geojson-world-cities) and [TopoJSON World Atlas](https://github.com/topojson/world-atlas).
- **Animals**: IUCN Red List of Threatened Species data.

## Picture
Find the picture of the project in the `PICTURE.png` file.
