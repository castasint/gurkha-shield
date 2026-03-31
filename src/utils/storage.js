/**
 * Persistence layer using localStorage.
 * All models are stored under the "gurkha-shield:" namespace.
 */

const PREFIX = "gurkha-shield:";

/**
 * Save a threat model to localStorage
 */
export function saveModel(name, data) {
  try {
    const key = PREFIX + name.trim().replace(/\s+/g, "-").toLowerCase();
    const payload = {
      ...data,
      name: name.trim(),
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch (err) {
    console.error("Failed to save model:", err);
    return false;
  }
}

/**
 * Load a threat model from localStorage
 */
export function loadModel(key) {
  try {
    const raw = localStorage.getItem(key.startsWith(PREFIX) ? key : PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error("Failed to load model:", err);
    return null;
  }
}

/**
 * List all saved model keys
 */
export function listModels() {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(PREFIX)) {
      keys.push(key);
    }
  }
  return keys.sort();
}

/**
 * Delete a saved model
 */
export function deleteModel(key) {
  try {
    localStorage.removeItem(key.startsWith(PREFIX) ? key : PREFIX + key);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get display name from storage key
 */
export function getDisplayName(key) {
  return key.replace(PREFIX, "").replace(/-/g, " ");
}
