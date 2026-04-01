const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data");
const DATA_FILE = path.join(DATA_DIR, "reviews.json");

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ reviews: [] }, null, 2), "utf-8");
  }
}

function readStore() {
  ensureStore();
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.reviews)) {
      return { reviews: [] };
    }
    return parsed;
  } catch (err) {
    console.warn("[HISTORY] Failed to read store, resetting:", err.message);
    return { reviews: [] };
  }
}

function writeStore(store) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf-8");
}

function saveReview(id, reviewData) {
  const store = readStore();
  const next = {
    id,
    ...reviewData,
    createdAt: new Date().toISOString(),
  };

  const withoutOld = store.reviews.filter((item) => item.id !== id);
  store.reviews = [next, ...withoutOld];
  writeStore(store);
}

function getReview(id) {
  const store = readStore();
  return store.reviews.find((item) => item.id === id) || null;
}

function getAllReviews() {
  const store = readStore();
  return store.reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function deleteReview(id) {
  const store = readStore();
  const initialCount = store.reviews.length;
  store.reviews = store.reviews.filter((item) => item.id !== id);
  const deleted = store.reviews.length !== initialCount;
  if (deleted) {
    writeStore(store);
  }
  return deleted;
}

function clearAll() {
  writeStore({ reviews: [] });
}

function getStorageInfo() {
  ensureStore();
  const stats = fs.statSync(DATA_FILE);
  return {
    storage: "file-json",
    path: DATA_FILE,
    bytes: stats.size,
    lastUpdated: stats.mtime.toISOString(),
  };
}

module.exports = {
  saveReview,
  getReview,
  getAllReviews,
  deleteReview,
  clearAll,
  getStorageInfo,
};
