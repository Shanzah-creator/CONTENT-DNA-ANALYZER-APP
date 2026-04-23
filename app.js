const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(express.static('public'));
app.use(express.json());

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(5001, () => {
  console.log('🚀 Running on http://localhost:5001');
});