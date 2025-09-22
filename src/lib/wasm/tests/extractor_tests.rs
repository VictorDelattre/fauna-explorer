use wasm::extract_features_from_file; // Adjust if your crate name differs
use std::error::Error;

#[test]
fn test_extract_features_success() -> Result<(), Box<dyn Error>> {
    let file_path = "tests/data/test.json";
    let target_lines = vec![4, 5, 6]; // Lines with id_no 1, 2, 3 in the provided file

    let features = extract_features_from_file(file_path, &target_lines)?;

    assert_eq!(features.len(), 3);

    // Verify the first feature
    if let Some(feature) = features.get(0) {
        assert_eq!(feature["properties"]["id_no"], 1);
        assert_eq!(feature["properties"]["name"], "Feature 1");
    } else {
        panic!("Feature 1 not found");
    }

    // Verify the second feature
    if let Some(feature) = features.get(1) {
        assert_eq!(feature["properties"]["id_no"], 2);
        assert_eq!(feature["properties"]["name"], "Feature 2");
    } else {
        panic!("Feature 2 not found");
    }

    // Verify the third feature
    if let Some(feature) = features.get(2) {
        assert_eq!(feature["properties"]["id_no"], 3);
        assert_eq!(feature["properties"]["name"], "Feature 3");
    } else {
        panic!("Feature 3 not found");
    }

    Ok(())
}

#[test]
fn test_extract_features_invalid_line() {
    let file_path = "tests/data/test.json";
    let target_lines = vec![10]; // Line does not exist

    let result = extract_features_from_file(file_path, &target_lines);

    assert!(result.is_err());
    assert_eq!(
        result.unwrap_err().to_string(),
        "Some lines were not found or could not be parsed: [10]"
    );
}

#[test]
fn test_extract_features_invalid_json() -> Result<(), Box<dyn Error>> {
    // Create a temporary file with invalid JSON on line 5
    use tempfile::NamedTempFile;
    use std::io::Write;

    let mut temp_file = NamedTempFile::new()?;
    // Using raw strings to avoid formatting issues with braces
    writeln!(temp_file, "{}", r#"{"#)?;
    writeln!(temp_file, "{}", r#""type": "FeatureCollection","#)?;
    writeln!(temp_file, "{}", r#""features": ["#)?;
    writeln!(
        temp_file,
        "{}",
        r#"{"type": "Feature", "properties": {"id_no": 1}, "geometry": {"type": "Point", "coordinates": [102.0, 0.5]}}, "#
    )?;
    writeln!(temp_file, "{}", r#"INVALID_JSON,"#)?;
    writeln!(
        temp_file,
        "{}",
        r#"{"type": "Feature", "properties": {"id_no": 2}, "geometry": {"type": "Point", "coordinates": [103.0, 1.5]}}"#
    )?;
    writeln!(temp_file, "{}", r#"]"#)?;
    writeln!(temp_file, "{}", r#"}"#)?;

    let file_path = temp_file.path().to_str().unwrap();
    let target_lines = vec![5]; // Line with invalid JSON

    let features = extract_features_from_file(file_path, &target_lines);

    assert!(features.is_err());
    assert_eq!(
        features.unwrap_err().to_string(),
        "Some lines were not found or could not be parsed: [5]"
    );

    Ok(())
}
