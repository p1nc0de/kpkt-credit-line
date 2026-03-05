const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/customers', require('./routes/customers'));
app.use('/api/tranches', require('./routes/tranches'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/mandates', require('./routes/mandates'));

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`KPKT Credit Line API running on http://localhost:${PORT}`);
});
