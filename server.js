const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
const PORT = 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Independent Product Database
const dbPath = './product_service.db';
const db = new sqlite3.Database(dbPath);

// Create products table
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    stock INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Product Service Routes
app.get('/products', (req, res) => {
  db.all('SELECT * FROM products ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ 
      products: rows, 
      service: 'PRODUCT-SERVICE',
      database: 'Independent SQLite',
      port: PORT
    });
  });
});

app.post('/products', (req, res) => {
  const { name, price, stock } = req.body;
  db.run('INSERT INTO products (name, price, stock) VALUES (?, ?, ?)', 
    [name, price, stock], function(err) {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ 
      id: this.lastID, 
      name, 
      price, 
      stock,
      service: 'PRODUCT-SERVICE',
      database: 'Independent SQLite',
      message: 'Product created in isolated service!'
    });
  });
});

app.get('/products/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM products WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ 
      product: row, 
      service: 'PRODUCT-SERVICE',
      database: 'Independent SQLite'
    });
  });
});

// Crash endpoint
app.post('/crash', (req, res) => {
  res.json({ 
    message: 'Crashing PRODUCT SERVICE in 2 seconds...',
    impact: 'Only product operations will fail, users and orders continue!'
  });
  setTimeout(() => {
    console.log('💥 PRODUCT SERVICE CRASHED - But users and orders still work!');
    process.exit(1);
  }, 2000);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'PRODUCT-SERVICE',
    database: `Independent SQLite (${dbPath})`,
    port: PORT
  });
});

app.listen(PORT, () => {
  console.log(`🔵 PRODUCT SERVICE running on port ${PORT}`);
  console.log(`💾 Database: Independent SQLite (${dbPath})`);
  console.log(`⚠️  Crash Test: POST /crash (only affects PRODUCT operations)`);
});

process.on('SIGINT', () => {
  db.close();
  process.exit(0);
});