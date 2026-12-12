
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { randomUUID } = require('crypto');
const path = require('path');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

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

  if (!title || typeof title !== 'string' || !title.trim()) {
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
  const index = notes.findIndex(
    note => note.id === req.params.id
  );

  if (index === -1) {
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

  notes[index] = {
    ...notes[index],
    ...req.body,
    id: notes[index].id,
    createdAt: notes[index].createdAt
  };

  sync();
  res.json(notes[index]);
});

// Delete a note
app.delete('/notes/:id', (req, res) => {
  const previousLength = notes.length;

  notes = notes.filter(
    note => note.id !== req.params.id
  );

  if (notes.length === previousLength) {
    return res.status(404).json({
      error: 'Note not found'
    });
  }

  sync();
  res.status(204).end();
});

// Serve frontend
const frontendPath = path.join(__dirname, '../client/dist');

app.use(express.static(frontendPath));

// Express 5 fallback route
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`NoteNest running on port ${PORT}`);
});
