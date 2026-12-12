
import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import ReactMarkdown from 'react-markdown';
import { jsPDF } from 'jspdf';
import './App.css';

const API = 'http://localhost:5000';
const socket = io(API);

const emptyNote = {
  title: '',
  content: '',
  tags: '',
  colour: '#fff1d6',
  pinned: false
};

const colours = [
  '#fff1d6',
  '#fce4ec',
  '#e2f0ff',
  '#e4f5e8',
  '#eee5ff',
  '#fff8c9'
];

export default function App() {
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('Connecting...');

  // Fetch notes and listen for live changes
  useEffect(() => {
    fetch(`${API}/notes`)
      .then(res => {
        if (!res.ok) throw new Error('Could not load notes');
        return res.json();
      })
      .then(data => setNotes(data))
      .catch(() => setError('Unable to connect to the server.'))
      .finally(() => setLoading(false));

    const handleChanges = data => setNotes(data);

    socket.on('connect', () => setStatus('Live sync active'));
    socket.on('disconnect', () => setStatus('Reconnecting...'));
    socket.on('notes:changed', handleChanges);

    return () => {
      socket.off('notes:changed', handleChanges);
      socket.disconnect();
    };
  }, []);

  // Collect all unique tags
  const allTags = useMemo(
    () => ['All', ...new Set(notes.flatMap(n => n.tags || []))],
    [notes]
  );

  // Search, filter and sort notes
  const visibleNotes = useMemo(() => {
    return notes
      .filter(n =>
        selectedTag === 'All' || (n.tags || []).includes(selectedTag)
      )
      .filter(n =>
        `${n.title} ${n.content} ${(n.tags || []).join(' ')}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
      .sort((a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        new Date(b.createdAt) - new Date(a.createdAt)
      );
  }, [notes, search, selectedTag]);

  // Open new note form
  function openNew() {
    setForm({ ...emptyNote });
    setEditId(null);
    setPreview(false);
    setError('');
  }

  // Open existing note
  function openEdit(note) {
    setForm({
      ...note,
      tags: (note.tags || []).join(', ')
    });
    setEditId(note.id);
    setPreview(false);
    setError('');
  }

  function closeForm() {
    setForm(null);
    setEditId(null);
    setError('');
  }

  // Create or update note
  async function saveNote() {
    if (!form.title.trim()) {
      setError('Please enter a note title.');
      return;
    }

    const body = {
      ...form,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean)
    };

    try {
      const response = await fetch(
        editId ? `${API}/notes/${editId}` : `${API}/notes`,
        {
          method: editId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Unable to save note.');
        return;
      }

      closeForm();
    } catch {
      setError('Server connection failed.');
    }
  }

  // Delete note
  async function deleteNote(id) {
    if (!window.confirm('Are you sure you want to delete this note?')) {
      return;
    }

    try {
      const response = await fetch(`${API}/notes/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        alert('Unable to delete note.');
      }
    } catch {
      alert('Server connection failed.');
    }
  }

  // Pin or unpin
  async function togglePin(note) {
    try {
      await fetch(`${API}/notes/${note.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned: !note.pinned })
      });
    } catch {
      alert('Unable to update pin.');
    }
  }

  // Export Markdown
  function exportMarkdown() {
    const content = notes.map(note =>
      `# ${note.title}\n\n${note.content}\n\nTags: ${(note.tags || []).join(', ')}\n\n---`
    ).join('\n\n');

    const blob = new Blob([content], {
      type: 'text/markdown;charset=utf-8'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'notenest-notes.md';
    link.click();
    URL.revokeObjectURL(url);
  }

  // Export PDF
  function exportPDF() {
    const doc = new jsPDF();
    let y = 18;

    doc.setFontSize(22);
    doc.text('NoteNest - My Notes', 15, y);
    y += 15;

    notes.forEach(note => {
      if (y > 265) {
        doc.addPage();
        y = 18;
      }

      doc.setFontSize(15);
      const titleLines = doc.splitTextToSize(note.title, 180);
      doc.text(titleLines, 15, y);
      y += titleLines.length * 7 + 3;

      doc.setFontSize(10);
      const contentLines = doc.splitTextToSize(note.content || '', 180);

      contentLines.forEach(line => {
        if (y > 280) {
          doc.addPage();
          y = 18;
        }
        doc.text(line, 15, y);
        y += 6;
      });

      y += 5;
      doc.setFontSize(9);
      doc.text(`Tags: ${(note.tags || []).join(', ')}`, 15, y);
      y += 12;
    });

    doc.save('notenest-notes.pdf');
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">N</div>
          <div>
            <h1>NoteNest</h1>
            <p>Your thoughts, beautifully organized.</p>
          </div>
        </div>

        <div className="header-actions">
          <button className="export-btn" onClick={exportPDF}>
            PDF Export
          </button>
          <button className="export-btn" onClick={exportMarkdown}>
            MD Export
          </button>
          <button className="primary-btn" onClick={openNew}>
            + New Note
          </button>
        </div>
      </header>

      <main>
        <section className="welcome">
          <div>
            <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
            <h2>Good ideas deserve a home.</h2>
            <p>Capture your thoughts, organize your plans and keep creating.</p>
          </div>
          <div className="welcome-icon">✦</div>
        </section>

        <section className="stats">
          <div className="stat-card">
            <span>📝</span>
            <div>
              <strong>{notes.length}</strong>
              <small>Total Notes</small>
            </div>
          </div>

          <div className="stat-card">
            <span>📌</span>
            <div>
              <strong>{notes.filter(n => n.pinned).length}</strong>
              <small>Pinned Notes</small>
            </div>
          </div>

          <div className="stat-card">
            <span>🏷️</span>
            <div>
              <strong>{allTags.length - 1}</strong>
              <small>Categories</small>
            </div>
          </div>
        </section>

        <section className="toolbar">
          <div>
            <h2>My Notes</h2>
            <p>All your important thoughts in one place.</p>
          </div>

          <input
            className="search"
            placeholder="🔍 Search your notes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </section>

        <div className="sync-status">
          <span className="status-dot"></span>
          {status}
        </div>

        <div className="tag-list">
          {allTags.map(t => (
            <button
              key={t}
              className={selectedTag === t ? 'tag active-tag' : 'tag'}
              onClick={() => setSelectedTag(t)}
            >
              {t}
            </button>
          ))}
        </div>

        {error && !form && <p className="error">{error}</p>}

        {loading ? (
          <div className="empty-state">Loading your notes...</div>
        ) : visibleNotes.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✎</div>
            <h3>{notes.length === 0 ? 'Your notebook is empty!' : 'No notes found'}</h3>
            <p>
              {notes.length === 0
                ? 'Start by creating your first note.'
                : 'Try another search or category.'}
            </p>
            {notes.length === 0 && (
              <button className="primary-btn" onClick={openNew}>
                + Create First Note
              </button>
            )}
          </div>
        ) : (
          <section className="notes-grid">
            {visibleNotes.map(note => (
              <article
                className="note-card"
                key={note.id}
                style={{ backgroundColor: note.colour }}
              >
                <div className="note-heading">
                  <h3>{note.title}</h3>
                  {note.pinned && <span title="Pinned">📌</span>}
                </div>

                <div className="note-content">
                  <ReactMarkdown>{note.content || '*No content yet*'}</ReactMarkdown>
                </div>

                <div className="note-tags">
                  {(note.tags || []).map(t => (
                    <span key={t}>#{t}</span>
                  ))}
                </div>

                <small className="note-date">
                  {new Date(note.createdAt).toLocaleDateString()}
                </small>

                <div className="note-actions">
                  <button onClick={() => togglePin(note)}>
                    {note.pinned ? 'Unpin' : '📌 Pin'}
                  </button>
                  <button onClick={() => openEdit(note)}>✎ Edit</button>
                  <button className="delete-btn" onClick={() => deleteNote(note.id)}>
                    🗑 Delete
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {form && (
        <div className="overlay" onClick={closeForm}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{editId ? 'Edit Note' : 'Create New Note'}</h2>
                <p>Write down your thoughts and ideas.</p>
              </div>
              <button className="close-btn" onClick={closeForm}>✕</button>
            </div>

            <label>Note Title</label>
            <input
              className="form-input"
              placeholder="Give your note a title..."
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
            />

            <div className="editor-heading">
              <label>Note Content (Markdown supported)</label>
              <div className="switch">
                <button
                  className={!preview ? 'selected' : ''}
                  onClick={() => setPreview(false)}
                >
                  Write
                </button>
                <button
                  className={preview ? 'selected' : ''}
                  onClick={() => setPreview(true)}
                >
                  Preview
                </button>
              </div>
            </div>

            {preview ? (
              <div className="preview-area">
                <ReactMarkdown>{form.content}</ReactMarkdown>
              </div>
            ) : (
              <textarea
                className="form-textarea"
                placeholder={'# My Note\n\n- First idea\n- Second idea\n\nWrite something wonderful...'}
                value={form.content}
                onChange={e => setForm({ ...form, content: e.target.value })}
              />
            )}

            <label>Tags (separate with commas)</label>
            <input
              className="form-input"
              placeholder="Study, Personal, Work"
              value={form.tags}
              onChange={e => setForm({ ...form, tags: e.target.value })}
            />

            <label>Choose Note Colour</label>
            <div className="colour-list">
              {colours.map(c => (
                <button
                  key={c}
                  aria-label={`Choose ${c}`}
                  className={form.colour === c ? 'colour selected-colour' : 'colour'}
                  style={{ backgroundColor: c }}
                  onClick={() => setForm({ ...form, colour: c })}
                />
              ))}
            </div>

            <label className="pin-label">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={e => setForm({ ...form, pinned: e.target.checked })}
              />
              Pin this note to the top
            </label>

            {error && <p className="error">{error}</p>}

            <div className="modal-actions">
              <button className="cancel-btn" onClick={closeForm}>Cancel</button>
              <button className="primary-btn" onClick={saveNote}>
                {editId ? 'Save Changes' : 'Create Note'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

