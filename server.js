const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'database.db');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Database
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database.');
    createTables();
  }
});

// Helper function to run DB commands with Promises
function dbRun(query, params = []) {
  return new Promise((resolve, reject) => {
    db.run(query, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

// Helper function to query multiple rows with Promises
function dbAll(query, params = []) {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// Create database tables
function createTables() {
  db.serialize(async () => {
    try {
      await dbRun(`
        CREATE TABLE IF NOT EXISTS calendar_marks (
          date TEXT PRIMARY KEY,
          status TEXT CHECK(status IN ('success', 'fail'))
        )
      `);
      await dbRun(`
        CREATE TABLE IF NOT EXISTS notes (
          date TEXT PRIMARY KEY,
          content TEXT
        )
      `);
      await dbRun(`
        CREATE TABLE IF NOT EXISTS journals (
          date TEXT PRIMARY KEY,
          content TEXT
        )
      `);
      console.log('Database tables verified/created successfully.');
    } catch (err) {
      console.error('Error creating tables:', err.message);
    }
  });
}

/**
 * API ENDPOINTS
 */

// 1. Get all data (marks, notes, journals) for a specific month (YYYY-MM)
app.get('/api/calendar', async (req, res) => {
  const { month } = req.query;
  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ error: 'Invalid or missing month parameter (format: YYYY-MM)' });
  }

  const datePattern = `${month}-%`;

  try {
    const marksRows = await dbAll('SELECT date, status FROM calendar_marks WHERE date LIKE ?', [datePattern]);
    const notesRows = await dbAll('SELECT date, content FROM notes WHERE date LIKE ?', [datePattern]);
    const journalsRows = await dbAll('SELECT date, content FROM journals WHERE date LIKE ?', [datePattern]);

    // Format data into key-value objects for easy frontend consumption
    const marks = {};
    marksRows.forEach(row => { marks[row.date] = row.status; });

    const notes = {};
    notesRows.forEach(row => { notes[row.date] = row.content; });

    const journals = {};
    journalsRows.forEach(row => { journals[row.date] = row.content; });

    res.json({
      month,
      marks,
      notes,
      journals
    });
  } catch (err) {
    console.error('Error fetching calendar data:', err.message);
    res.status(500).json({ error: 'Failed to fetch calendar data' });
  }
});

// 2. Save or update cross status for a date
app.post('/api/marks', async (req, res) => {
  const { date, status } = req.body;

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Invalid or missing date parameter (format: YYYY-MM-DD)' });
  }

  if (status !== 'success' && status !== 'fail' && status !== null) {
    return res.status(400).json({ error: 'Status must be "success", "fail", or null' });
  }

  try {
    if (status === null) {
      await dbRun('DELETE FROM calendar_marks WHERE date = ?', [date]);
      res.json({ success: true, message: `Mark deleted for date ${date}` });
    } else {
      await dbRun('INSERT OR REPLACE INTO calendar_marks (date, status) VALUES (?, ?)', [date, status]);
      res.json({ success: true, message: `Mark saved as ${status} for date ${date}` });
    }
  } catch (err) {
    console.error('Error saving mark:', err.message);
    res.status(500).json({ error: 'Failed to save calendar mark' });
  }
});

// 3. Save or update short note for a date
app.post('/api/notes', async (req, res) => {
  const { date, content } = req.body;

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Invalid or missing date parameter (format: YYYY-MM-DD)' });
  }

  try {
    if (!content || content.trim() === '') {
      await dbRun('DELETE FROM notes WHERE date = ?', [date]);
      res.json({ success: true, message: `Note deleted for date ${date}` });
    } else {
      await dbRun('INSERT OR REPLACE INTO notes (date, content) VALUES (?, ?)', [date, content.trim()]);
      res.json({ success: true, message: `Note saved for date ${date}` });
    }
  } catch (err) {
    console.error('Error saving note:', err.message);
    res.status(500).json({ error: 'Failed to save note' });
  }
});

// 4. Save or update journal entry for a date
app.post('/api/journals', async (req, res) => {
  const { date, content } = req.body;

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Invalid or missing date parameter (format: YYYY-MM-DD)' });
  }

  try {
    if (!content || content.trim() === '') {
      await dbRun('DELETE FROM journals WHERE date = ?', [date]);
      res.json({ success: true, message: `Journal deleted for date ${date}` });
    } else {
      await dbRun('INSERT OR REPLACE INTO journals (date, content) VALUES (?, ?)', [date, content]);
      res.json({ success: true, message: `Journal saved for date ${date}` });
    }
  } catch (err) {
    console.error('Error saving journal:', err.message);
    res.status(500).json({ error: 'Failed to save journal' });
  }
});

// 5. Search journals by keyword
app.get('/api/journals/search', async (req, res) => {
  const { q } = req.query;

  if (!q || q.trim() === '') {
    return res.status(400).json({ error: 'Search query cannot be empty' });
  }

  try {
    const searchPattern = `%${q.trim()}%`;
    const results = await dbAll(
      'SELECT date, content FROM journals WHERE content LIKE ? ORDER BY date DESC',
      [searchPattern]
    );
    res.json(results);
  } catch (err) {
    console.error('Error searching journals:', err.message);
    res.status(500).json({ error: 'Failed to search journals' });
  }
});

// 6. Export all database data
app.get('/api/export', async (req, res) => {
  try {
    const marks = await dbAll('SELECT date, status FROM calendar_marks');
    const notes = await dbAll('SELECT date, content FROM notes');
    const journals = await dbAll('SELECT date, content FROM journals');
    res.json({
      marks,
      notes,
      journals
    });
  } catch (err) {
    console.error('Error exporting database data:', err.message);
    res.status(500).json({ error: 'Failed to export database data' });
  }
});

// 7. Reset all database data
app.post('/api/reset', async (req, res) => {
  try {
    await dbRun('DELETE FROM calendar_marks');
    await dbRun('DELETE FROM notes');
    await dbRun('DELETE FROM journals');
    res.json({ success: true, message: 'Database reset successfully' });
  } catch (err) {
    console.error('Error resetting database:', err.message);
    res.status(500).json({ error: 'Failed to reset database' });
  }
});

// Catch-all route to serve the SPA for any other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
