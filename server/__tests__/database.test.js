const fs = require('fs');
const path = require('path');

const TEST_DB_PATH = path.join(__dirname, 'test-history.json');

beforeEach(() => {
  process.env.DB_PATH = TEST_DB_PATH;
  // Write a fresh empty array file before each test
  fs.writeFileSync(TEST_DB_PATH, JSON.stringify([], null, 2));
  // Clear require cache so database.js picks up the fresh file
  const resolved = require.resolve('../db/database');
  delete require.cache[resolved];
});

afterAll(() => {
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
});

test('insertEntry and getAllEntries', () => {
  const db = require('../db/database');
  const entry = {
    id: 'test-1',
    text: 'Hello world',
    format: 'mp3',
    filename: 'test-1.mp3',
    url: '/audio/test-1.mp3',
    createdAt: new Date().toISOString(),
  };

  db.insertEntry(entry);
  const all = db.getAllEntries();

  expect(all).toHaveLength(1);
  expect(all[0].id).toBe('test-1');
  expect(all[0].text).toBe('Hello world');
});

test('getEntryById returns correct entry', () => {
  const db = require('../db/database');
  db.insertEntry({ id: 'a', text: 'first', format: 'mp3', filename: 'a.mp3', url: '/audio/a.mp3', createdAt: '2026-01-01T00:00:00Z' });
  db.insertEntry({ id: 'b', text: 'second', format: 'wav', filename: 'b.wav', url: '/audio/b.wav', createdAt: '2026-01-02T00:00:00Z' });

  expect(db.getEntryById('b').text).toBe('second');
  expect(db.getEntryById('nonexistent')).toBeNull();
});

test('deleteEntry removes the entry', () => {
  const db = require('../db/database');
  db.insertEntry({ id: 'del-1', text: 'delete me', format: 'mp3', filename: 'del-1.mp3', url: '/audio/del-1.mp3', createdAt: '2026-01-01T00:00:00Z' });

  expect(db.getAllEntries()).toHaveLength(1);
  db.deleteEntry('del-1');
  expect(db.getAllEntries()).toHaveLength(0);
});

test('getAllEntries returns newest first', () => {
  const db = require('../db/database');
  db.insertEntry({ id: '1', text: 'old', format: 'mp3', filename: '1.mp3', url: '/audio/1.mp3', createdAt: '2026-01-01T00:00:00Z' });
  db.insertEntry({ id: '2', text: 'new', format: 'mp3', filename: '2.mp3', url: '/audio/2.mp3', createdAt: '2026-02-01T00:00:00Z' });

  const all = db.getAllEntries();
  expect(all[0].id).toBe('2');
  expect(all[1].id).toBe('1');
});
