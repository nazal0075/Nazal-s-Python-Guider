const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.static('public'));

// Helper to get today's date in YYYY-MM-DD format
const getTodayStr = () => new Date().toISOString().split('T')[0];

// Get all habits with their status for today and streaks
app.get('/api/habits', (req, res) => {
  const today = getTodayStr();

  const query = `
    SELECT h.*,
    (SELECT COUNT(*) FROM completions WHERE habit_id = h.id AND date = ?) as is_done_today
    FROM habits h
  `;

  db.all(query, [today], (err, habits) => {
    if (err) return res.status(500).json({ error: err.message });

    // Fetch all completions to calculate streaks (in a real app, this might be optimized)
    db.all('SELECT * FROM completions ORDER BY habit_id, date DESC', [], (err, allCompletions) => {
      if (err) return res.status(500).json({ error: err.message });

      const habitsWithStreaks = habits.map(habit => {
        const completions = allCompletions
          .filter(c => c.habit_id === habit.id)
          .map(c => c.date);

        let streak = 0;
        let checkDate = new Date();
        const todayStr = getTodayStr();

        // If not done today, start checking from yesterday for the streak
        if (!completions.includes(todayStr)) {
          checkDate.setDate(checkDate.getDate() - 1);
        }

        while (true) {
          const dateStr = checkDate.toISOString().split('T')[0];
          if (completions.includes(dateStr)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }

        return { ...habit, is_done_today: habit.is_done_today > 0, streak };
      });

      res.json(habitsWithStreaks);
    });
  });
});

// Create a new habit
app.post('/api/habits', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  db.run('INSERT INTO habits (name) VALUES (?)', [name], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, name, streak: 0, is_done_today: false });
  });
});

// Toggle habit completion for today
app.post('/api/habits/:id/toggle', (req, res) => {
  const { id } = req.params;
  const today = getTodayStr();

  db.get('SELECT * FROM completions WHERE habit_id = ? AND date = ?', [id, today], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });

    if (row) {
      // Already done, so un-toggle
      db.run('DELETE FROM completions WHERE habit_id = ? AND date = ?', [id, today], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ status: 'undone' });
      });
    } else {
      // Mark as done
      db.run('INSERT INTO completions (habit_id, date) VALUES (?, ?)', [id, today], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ status: 'done' });
      });
    }
  });
});

// Delete a habit
app.delete('/api/habits/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM habits WHERE id = ?', [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Habit deleted' });
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
