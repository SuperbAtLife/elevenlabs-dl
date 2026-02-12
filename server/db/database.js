const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'history.json');

// Ensure the directory exists
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

// Initialize the file if it doesn't exist
if (!fs.existsSync(DB_PATH)) {
  fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2));
}

function readAll() {
  const data = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(data);
}

function writeAll(entries) {
  fs.writeFileSync(DB_PATH, JSON.stringify(entries, null, 2));
}

function getAllEntries() {
  return readAll().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getEntryById(id) {
  return readAll().find((e) => e.id === id) || null;
}

function insertEntry(entry) {
  const entries = readAll();
  entries.push(entry);
  writeAll(entries);
}

function deleteEntry(id) {
  const entries = readAll().filter((e) => e.id !== id);
  writeAll(entries);
}

module.exports = { getAllEntries, getEntryById, insertEntry, deleteEntry };
