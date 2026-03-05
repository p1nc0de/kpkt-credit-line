const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/customers', require('./routes/customers'));
app.use('/api/tranches', require('./routes/tranches'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/mandates', require('./routes/mandates'));
app.use('/api/wallet', require('./routes/wallet'));

app.post('/api/reset', (req, res) => {
  try {
    require('./seed');
    res.json({ ok: true, message: 'Database reset to seed state.' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Serve built frontend in production
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../frontend/dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`KPKT Credit Line API running on port ${PORT}`);
});
