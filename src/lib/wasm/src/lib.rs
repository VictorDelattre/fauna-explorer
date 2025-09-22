use serde_json::Value;
use std::error::Error;
use std::fs::File;
use std::io::{BufRead, BufReader};
use wasm_bindgen::prelude::*;
use js_sys::Array;
use serde_wasm_bindgen::to_value;

/// Extract multiple GeoJSON features from a local file based on an array of line numbers.
///
/// # Arguments
///
/// * `file_path` - Path to the GeoJSON file.
/// * `target_lines` - Slice of line numbers containing the desired features.
///
/// # Returns
///
/// * `Ok(Vec<Value>)` containing the extracted GeoJSON Feature objects.
/// * `Err(Box<dyn Error>)` if an error occurs during processing.
pub fn extract_features_from_file(
    file_path: &str,
    target_lines: &[usize],
) -> Result<Vec<Value>, Box<dyn Error>> {
    // Validate input
    if target_lines.is_empty() {
        return Err("target_lines must be a non-empty array of positive integers".into());
    }
    if !target_lines.iter().all(|&line| line > 0) {
        return Err("target_lines must be a non-empty array of positive integers".into());
    }

    // Sort and deduplicate target lines for efficient processing
    let mut sorted_target_lines: Vec<usize> = target_lines.iter().cloned().collect();
    sorted_target_lines.sort_unstable();
    sorted_target_lines.dedup();

    let mut extracted_features = Vec::with_capacity(sorted_target_lines.len());
    let mut remaining_lines = sorted_target_lines.iter().copied().collect::<Vec<usize>>();

    // Open the file in read-only mode with buffered reading for efficiency
    let file = File::open(file_path)?;
    let reader = BufReader::new(file);

    // Iterate over each line in the file
    for (current_line, line_result) in reader.lines().enumerate() {
        let line_number = current_line + 1; // Lines are 1-indexed

        // Check if the current line is in the remaining target lines
        if let Some(&target_line) = remaining_lines.first() {
            if line_number == target_line {
                let line = line_result?;
                // Clean the line by removing trailing commas and whitespace
                let clean_line = line.trim_end_matches(',').trim();

                // Parse the cleaned line as JSON
                match serde_json::from_str::<Value>(clean_line) {
                    Ok(feature) => {
                        extracted_features.push(feature);
                        // Move to the next target line only if parsed successfully
                        remaining_lines.remove(0);
                    }
                    Err(e) => {
                        eprintln!("Error parsing JSON on line {}: {}", line_number, e);
                        // Do not remove the line from remaining_lines since it was not parsed
                    }
                }

                // If all target lines have been processed, exit early
                if remaining_lines.is_empty() {
                    break;
                }
            }
        }
    }

    // After processing, check if any target lines were not found or could not be parsed
    if !extracted_features.is_empty() {
        // We found some features
        if !remaining_lines.is_empty() {
            // Some lines were not found or could not be parsed
            return Err(format!(
                "Some lines were not found or could not be parsed: {:?}",
                remaining_lines
            ).into());
        }
        Ok(extracted_features)
    } else {
        // No features were successfully extracted
        if !remaining_lines.is_empty() {
            // We expected some lines but couldn't parse them
            return Err(format!(
                "Some lines were not found or could not be parsed: {:?}",
                remaining_lines
            ).into());
        } else {
            // No remaining lines and no features found: just no matches
            return Err("No features found for the specified lines.".into());
        }
    }
}

/// WASM binding for `extract_features_from_file`.
///
/// # Arguments
///
/// * `file_path` - Path to the GeoJSON file.
/// * `target_lines` - JavaScript array of line numbers.
///
/// # Returns
///
/// * JavaScript array of extracted GeoJSON Feature objects or throws an error.
#[wasm_bindgen]
pub fn extract_features_from_file_wasm(file_path: &str, target_lines: &Array) -> Result<JsValue, JsValue> {
    // Convert JS array to Rust Vec<usize>
    let target_lines_rust: Result<Vec<usize>, _> = target_lines.iter().map(|v| {
        if let Some(n) = v.as_f64() {
            if n.fract() == 0.0 && n > 0.0 {
                Ok(n as usize)
            } else {
                Err("Line numbers must be positive integers")
            }
        } else {
            Err("Invalid line number type")
        }
    }).collect();
    let target_lines_rust = target_lines_rust.map_err(|e| JsValue::from_str(e))?;

    // Call the Rust function
    match extract_features_from_file(file_path, &target_lines_rust) {
        Ok(features) => to_value(&features).map_err(|e| JsValue::from_str(&format!("Serialization error: {}", e))),
        Err(e) => Err(JsValue::from_str(&format!("Error: {}", e))),
    }
}
