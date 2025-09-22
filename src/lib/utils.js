// utils.js

/**
 * Loads JSON data from an array of file paths.
 *
 * @param {string[]} pathArray - An array of file paths to JSON files.
 * @returns {Promise<Object[]>} A promise that resolves to an array of JSON data from the files.
 */
const loadData = (pathArray) => {
  const jsonPromises = pathArray.map(path => d3.json(path));
  return Promise.all(jsonPromises);
};

const setCookie = (name, value, days = 7, sameSite = 'Lax') => {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=${sameSite}`;
};

const getCookie = (name) => {
  const cookieString = document.cookie;
  const cookies = cookieString.split('; ').reduce((acc, cookie) => {
    const [key, val] = cookie.split('=');
    acc[key] = val;
    return acc;
  }, {});
  return cookies[name];
};

/**
 * Extract multiple GeoJSON features from a local file based on an array of line numbers.
 * @param {string} filePath - Path or URL to the GeoJSON file.
 * @param {number[]} targetLines - Array of line numbers containing the desired features.
 * @param {AbortSignal} signal - AbortSignal to handle cancellation.
 * @returns {Promise<Object[]>} - Array of extracted GeoJSON Feature objects.
 */
const extractFeaturesFromFile = async (filePath, targetLines, signal) => {
  // Validate input
  if (typeof filePath !== 'string') {
    throw new TypeError('filePath must be a string');
  }
  if (
    !Array.isArray(targetLines) ||
    targetLines.length === 0 ||
    !targetLines.every(
      (line) => typeof line === 'number' && Number.isInteger(line) && line > 0
    )
  ) {
    throw new TypeError(
      'targetLines must be a non-empty array of positive integers'
    );
  }

  // Sort target lines in ascending order for efficient processing
  const sortedTargetLines = [...new Set(targetLines)].sort((a, b) => a - b);
  const remainingLines = new Set(sortedTargetLines);
  const extractedFeatures = [];

  let currentLine = 0;
  let reader, stream, decoder, buffer;

  try {
    // Fetch the file as a stream
    const response = await fetch(filePath, { signal });
    if (!response.ok) {
      throw new Error(`Failed to load ${filePath}: ${response.statusText}`);
    }

    // Set up the stream reader
    stream = response.body;
    reader = stream.getReader();
    decoder = new TextDecoder('utf-8');
    buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      // Decode the current chunk and append to buffer
      buffer += decoder.decode(value, { stream: true });

      // Split buffer into lines
      const lines = buffer.split('\n');

      // Keep the last partial line in the buffer
      buffer = lines.pop();

      for (const line of lines) {
        currentLine += 1;

        // Skip header lines if necessary
        if (currentLine <= 3) continue;

        if (remainingLines.has(currentLine)) {
          // Clean the line by removing trailing commas and whitespace
          const cleanLine = line.trim().replace(/,$/, '');
          try {
            const feature = JSON.parse(cleanLine);
            extractedFeatures.push(feature);
          } catch (e) {
            console.error(
              `Error parsing JSON on line ${currentLine}: ${e.message}`
            );
          }

          // Remove the line from remainingLines
          remainingLines.delete(currentLine);

          // If all desired features have been extracted, abort the reader
          if (remainingLines.size === 0) {
            reader.cancel();
            break;
          }
        }
      }

      // Exit the loop if all features have been extracted
      if (remainingLines.size === 0) break;
    }

    // Handle any remaining buffer after the stream ends
    if (remainingLines.size > 0 && buffer.trim() !== '') {
      currentLine += 1;
      if (remainingLines.has(currentLine)) {
        const cleanLine = buffer.trim().replace(/,$/, '');
        try {
          const feature = JSON.parse(cleanLine);
          extractedFeatures.push(feature);
        } catch (e) {
          console.error(
            `Error parsing JSON on line ${currentLine}: ${e.message}`
          );
        }
        remainingLines.delete(currentLine);
      }
    }

    if (extractedFeatures.length > 0) {
      if (remainingLines.size > 0) {
        console.warn(
          `Some lines were not found or could not be parsed: ${[
            ...remainingLines,
          ].join(', ')}`
        );
      }
      return extractedFeatures;
    } else {
      throw new Error(`No features found for the specified lines.`);
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      console.warn(`Fetch aborted for ${filePath}`);
    } else {
      console.error(`Error extracting features from ${filePath}:`, error);
    }
    throw error; // Re-throw the error after logging
  }
};
