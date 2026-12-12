
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { randomUUID } = require('crypto');

const app = express();

app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*' }
});

let notes = [];

const sync = () => {
  io.emit('notes:changed', notes);
};

// Get all notes
app.get('/notes', (req, res) => {
  res.json(notes);
});

// Create a note
app.post('/notes', (req, res) => {
  const {
    title,
    content = '',
    tags = [],
    colour = '#fff9c4',
    pinned = false
  } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({
      error: 'Title is required'
    });
  }

  const note = {
    id: randomUUID(),
    title: title.trim(),
    content,
    tags,
    colour,
    pinned,
    createdAt: new Date().toISOString()
  };

  notes.push(note);
  sync();

  res.status(201).json(note);
});

// Update a note
app.put('/notes/:id', (req, res) => {
  const i = notes.findIndex(
    n => n.id === req.params.id
  );

  if (i === -1) {
    return res.status(404).json({
      error: 'Note not found'
    });
  }

  if (
    req.body.title !== undefined &&
    (typeof req.body.title !== 'string' ||
      !req.body.title.trim())
  ) {
    return res.status(400).json({
      error: 'Title is required'
    });
  }

  notes[i] = {
    ...notes[i],
    ...req.body,
    id: notes[i].id,
    createdAt: notes[i].createdAt
  };

  sync();
  res.json(notes[i]);
});

// Delete a note
app.delete('/notes/:id', (req, res) => {
  const before = notes.length;

  notes = notes.filter(
    n => n.id !== req.params.id
  );

  if (notes.length === before) {
    return res.status(404).json({
      error: 'Note not found'
    });
  }

  sync();
  res.status(204).end();
});

// Start server
server.listen(5000, () => {
  console.log('NoteNest API running on http://localhost:5000');
});

