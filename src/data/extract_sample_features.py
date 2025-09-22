import ijson
import os
import sys
import json
from decimal import Decimal

def extract_first_feature_geojson(file_path):
    """
    Extracts and returns the first feature from a GeoJSON file using ijson.

    Parameters:
        file_path (str): The path to the GeoJSON file.

    Returns:
        dict or None: The first feature as a dictionary, or None if no features are found.
    """
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            # Use ijson to iterate over each feature in the 'features' array
            objects = ijson.items(f, 'features.item')
            first_feature = next(objects, None)
            return first_feature
    except ijson.JSONError as e:
        print(f"Error parsing GeoJSON file {file_path}: {e}")
        return None
    except Exception as e:
        print(f"Unexpected error while extracting feature from {file_path}: {e}")
        return None

def convert_decimals(obj):
    """
    Recursively converts Decimal objects to float within a nested structure.

    Parameters:
        obj: The object to convert.

    Returns:
        The converted object with Decimals as floats.
    """
    if isinstance(obj, list):
        return [convert_decimals(item) for item in obj]
    elif isinstance(obj, dict):
        return {k: convert_decimals(v) for k, v in obj.items()}
    elif isinstance(obj, Decimal):
        return float(obj)
    else:
        return obj

def count_coordinates(coordinates):
    """
    Recursively counts the number of coordinate pairs in the geometry.

    Parameters:
        coordinates (list): The coordinates list from the geometry.

    Returns:
        int: Total number of coordinate pairs.
    """
    if isinstance(coordinates, list):
        if all(isinstance(coord, (int, float)) for coord in coordinates):
            # This is a single coordinate pair
            return 1
        else:
            # This is a nested list
            return sum(count_coordinates(coord) for coord in coordinates)
    else:
        return 0

def summarize_geometry(geometry):
    """
    Provides a summary of the geometry without listing coordinates.

    Parameters:
        geometry (dict): The geometry object from the feature.

    Returns:
        dict: A summary of the geometry with type and coordinate count.
    """
    if not geometry:
        return geometry

    geom_type = geometry.get('type', 'Unknown')
    coordinates = geometry.get('coordinates', [])

    # Count the total number of coordinate points
    total_coords = count_coordinates(coordinates)

    return {
        'type': geom_type,
        'total_coordinates': total_coords
    }

def summarize_properties(properties, max_keys=5):
    """
    Summarizes the properties by displaying only the first few key-value pairs.

    Parameters:
        properties (dict): The properties dictionary from the feature.
        max_keys (int): Maximum number of properties to display.

    Returns:
        dict: A summarized properties dictionary.
    """
    if not isinstance(properties, dict):
        return properties

    summarized = {}
    for idx, (k, v) in enumerate(properties.items()):
        if idx >= max_keys:
            summarized['...'] = '... (truncated)'
            break
        summarized[k] = v
    return summarized

def analyze_geojson_file(file_path, truncate_coords=True, max_keys=5):
    """
    Analyzes a GeoJSON file and extracts the first feature with optional coordinate omission.

    Parameters:
        file_path (str): The path to the GeoJSON file.
        truncate_coords (bool): Whether to omit coordinates for readability.
        max_keys (int): Maximum number of properties to display if truncating.
    """
    if not os.path.exists(file_path):
        print(f"File not found: {file_path}")
        return

    print(f"\n--- Extracting sample feature from GeoJSON file: {file_path} ---")
    feature = extract_first_feature_geojson(file_path)

    if feature:
        # Convert Decimals to floats
        feature = convert_decimals(feature)

        if truncate_coords and 'geometry' in feature:
            feature_summary = {
                'type': feature.get('type'),
                'properties': summarize_properties(feature.get('properties'), max_keys),
                'geometry_summary': summarize_geometry(feature.get('geometry'))
            }
            print(json.dumps(feature_summary, indent=2))
        else:
            # Pretty-print the full feature as JSON
            print(json.dumps(feature, indent=2))
    else:
        print("No features found in the GeoJSON file or an error occurred.")

def main(file_paths, truncate_coords=True, max_keys=5):
    """
    Main function to process multiple GeoJSON files.

    Parameters:
        file_paths (list of str): List of GeoJSON file paths to process.
        truncate_coords (bool): Whether to omit coordinates for readability.
        max_keys (int): Maximum number of properties to display if truncating.
    """
    if not file_paths:
        print("No file paths provided. Please specify the GeoJSON files to analyze.")
        return

    for file_path in file_paths:
        analyze_geojson_file(file_path, truncate_coords, max_keys)

if __name__ == '__main__':
    # Collect file paths and flags from command-line arguments
    import argparse

    parser = argparse.ArgumentParser(description='Extract and display sample features from GeoJSON files.')
    parser.add_argument('files', metavar='FILE', type=str, nargs='+',
                        help='GeoJSON file(s) to analyze')
    parser.add_argument('--max-keys', type=int, default=5,
                        help='Maximum number of properties to display (default: 5)')
    parser.add_argument('--omit-coordinates', action='store_true',
                        help='Omit coordinates from the geometry summary')

    args = parser.parse_args()

    main(args.files, truncate_coords=args.omit_coordinates, max_keys=args.max_keys)
