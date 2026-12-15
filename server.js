const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'invoices.json');

app.use(cors());
app.use(express.json());
app.use(express.json());

// File se invoices parhne ka helper function
function readInvoices() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
  }
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data || '[]');
}

// File mein invoices likhne ka helper function
function writeInvoices(invoices) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(invoices, null, 2));
}

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Invoice backend chal raha hai!' });
});

// Sab invoices lana
app.get('/api/invoices', (req, res) => {
  try {
    const invoices = readInvoices();
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: 'Invoices load nahi ho sakay' });
  }
});

// Naya invoice save karna
app.post('/api/invoices', (req, res) => {
  try {
    const invoices = readInvoices();
    const newInvoice = req.body;
    invoices.push(newInvoice);
    writeInvoices(invoices);
    res.status(201).json(newInvoice);
  } catch (err) {
    res.status(500).json({ error: 'Invoice save nahi ho saka' });
  }
});

// Mojooda invoice update karna
app.put('/api/invoices/:id', (req, res) => {
  try {
    const invoices = readInvoices();
    const index = invoices.findIndex((item) => item.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Invoice nahi mila' });
    }
    invoices[index] = req.body;
    writeInvoices(invoices);
    res.json(req.body);
  } catch (err) {
    res.status(500).json({ error: 'Invoice update nahi ho saka' });
  }
});

// Invoice delete karna
app.delete('/api/invoices/:id', (req, res) => {
  try {
    const invoices = readInvoices();
    const updated = invoices.filter((item) => item.id !== req.params.id);
    writeInvoices(updated);
    res.json({ message: 'Invoice delete ho gaya' });
  } catch (err) {
    res.status(500).json({ error: 'Invoice delete nahi ho saka' });
  }
});

app.listen(PORT, () => {
  console.log(`Server start ho gaya: http://localhost:${PORT}`);
});