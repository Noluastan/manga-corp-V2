// Basic Express server for scanlation backend
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Storage config for chapter images (to be replaced by CDN integration)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Data models (in-memory for demo)
let series = [];
let chapters = [];
let users = [];

// API routes
app.get('/api/series', (req, res) => {
  res.json(series);
});


// Ajout d'une note à la création de la série
app.post('/api/series', (req, res) => {
  const { title, description, note } = req.body;
  const newSeries = { id: Date.now(), title, description, note: note || 0 };
  series.push(newSeries);
  res.status(201).json(newSeries);
});
// Mettre à jour la note d'une série
app.patch('/api/series/:id/note', (req, res) => {
  const { id } = req.params;
  const { note } = req.body;
  const serie = series.find(s => s.id == id);
  if (!serie) return res.status(404).json({ error: 'Série non trouvée' });
  serie.note = note;
  res.json(serie);
});

app.get('/api/chapters/:seriesId', (req, res) => {
  const { seriesId } = req.params;
  const filtered = chapters.filter(ch => ch.seriesId == seriesId);
  res.json(filtered);
});

app.post('/api/chapters', upload.array('images'), (req, res) => {
  const { seriesId, title } = req.body;
  const imagePaths = req.files.map(f => f.path);
  const newChapter = { id: Date.now(), seriesId, title, images: imagePaths };
  chapters.push(newChapter);
  res.status(201).json(newChapter);
});

// User registration (simple demo)
app.post('/api/users', (req, res) => {
  const { username } = req.body;
  const newUser = { id: Date.now(), username };
  users.push(newUser);
  res.status(201).json(newUser);
});

app.listen(PORT, () => {
  console.log(`Scanlation backend running on port ${PORT}`);
});
