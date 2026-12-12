
import React, { useEffect, useState } from 'react';

export default function App() {
  const [notes, setNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('notenest_notes')) || [];
    } catch {
      return [];
    }
  });

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState('Study');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    localStorage.setItem('notenest_notes', JSON.stringify(notes));
  }, [notes]);

  const saveNote = () => {
    if (!title.trim()) return alert('Please enter a title');

    if (editing) {
      setNotes(notes.map(n => n.id === editing
        ? { ...n, title, content, tag }
        : n
      ));
      setEditing(null);
    } else {
      setNotes([{
        id: Date.now(),
        title,
        content,
        tag,
        pinned: false,
        date: new Date().toLocaleDateString()
      }, ...notes]);
    }

    setTitle('');
    setContent('');
    setTag('Study');
  };

  const editNote = n => {
    setTitle(n.title);
    setContent(n.content);
    setTag(n.tag);
    setEditing(n.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteNote = id => {
    if (window.confirm('Delete this note?')) {
      setNotes(notes.filter(n => n.id !== id));
    }
  };

  const togglePin = id => {
    setNotes(notes.map(n =>
      n.id === id ? { ...n, pinned: !n.pinned } : n
    ));
  };

  const visibleNotes = notes
    .filter(n => filter === 'All' ||
      (filter === 'Pinned' ? n.pinned : n.tag === filter))
    .filter(n => (n.title + ' ' + n.content + ' ' + n.tag)
      .toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const card = {
    background: '#fff',
    borderRadius: 14,
    padding: 18,
    boxShadow: '0 3px 15px #24144b12',
    border: '1px solid #eee'
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f5f2ff',
      color: '#29213d',
      fontFamily: 'Arial, sans-serif',
      padding: '20px',
      boxSizing: 'border-box'
    }}>
      <style>{`
        * { box-sizing: border-box; }
        input, textarea, select, button { font: inherit; }
        button { cursor: pointer; }
        .note-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill,minmax(250px,1fr));
          gap: 16px;
        }
        .note-input {
          width: 100%; padding: 12px; border: 1px solid #ddd;
          border-radius: 9px; margin: 7px 0 14px;
        }
        .action {
          border: 0; border-radius: 8px; padding: 10px 14px;
          background: #7252c7; color: white; margin: 4px;
        }
        .secondary {
          background: #eee9fa; color: #49377b;
        }
        @media(max-width:600px) {
          .page { padding: 12px !important; }
          .note-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="page" style={{ maxWidth: 1100, margin: 'auto' }}>
        <header style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', flexWrap: 'wrap', gap: 10,
          marginBottom: 25
        }}>
          <div>
            <h1 style={{ margin: 0, color: '#6243ae' }}>✦ NoteNest</h1>
            <p style={{ margin: '6px 0', color: '#777' }}>
              Your personal space for ideas and notes
            </p>
          </div>
          <strong>{notes.length} Notes</strong>
        </header>

        <section style={{ ...card, marginBottom: 22 }}>
          <h2>{editing ? 'Edit Note' : 'Create a New Note'}</h2>

          <input
            className="note-input"
            placeholder="Note title"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />

          <textarea
            className="note-input"
            placeholder="Write your note here..."
            rows="5"
            value={content}
            onChange={e => setContent(e.target.value)}
          />

          <select
            className="note-input"
            value={tag}
            onChange={e => setTag(e.target.value)}
          >
            <option>Study</option>
            <option>Programming</option>
            <option>Projects</option>
            <option>Personal</option>
            <option>Important</option>
            <option>To-do</option>
          </select>

          <button className="action" onClick={saveNote}>
            {editing ? 'Update Note' : 'Add Note'}
          </button>

          {editing && (
            <button className="action secondary" onClick={() => {
              setEditing(null);
              setTitle('');
              setContent('');
              setTag('Study');
            }}>
              Cancel
            </button>
          )}
        </section>

        <input
          className="note-input"
          placeholder="Search your notes..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <div style={{
          display: 'flex', flexWrap: 'wrap', gap: 7,
          marginBottom: 20
        }}>
          {['All', 'Pinned', 'Study', 'Programming',
            'Projects', 'Personal', 'Important', 'To-do'].map(f => (
            <button
              key={f}
              className={`action ${filter === f ? '' : 'secondary'}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="note-grid">
          {visibleNotes.map(n => (
            <article key={n.id} style={card}>
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                gap: 8, alignItems: 'center'
              }}>
                <span style={{
                  background: '#eee8ff', color: '#6243ae',
                  padding: '5px 10px', borderRadius: 20,
                  fontSize: 12
                }}>{n.tag}</span>
                <button
                  onClick={() => togglePin(n.id)}
                  style={{ border: 0, background: 'none' }}
                  title="Pin note"
                >{n.pinned ? '📌' : '📍'}</button>
              </div>

              <h3>{n.title}</h3>
              <p style={{ whiteSpace: 'pre-wrap', color: '#625d6c' }}>
                {n.content}
              </p>
              <small style={{ color: '#999' }}>{n.date}</small>

              <div style={{ marginTop: 14 }}>
                <button className="action" onClick={() => editNote(n)}>
                  Edit
                </button>
                <button className="action secondary"
                  onClick={() => deleteNote(n.id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>

        {visibleNotes.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: '#777' }}>
            No notes found. Create your first note!
          </div>
        )}
      </div>
    </div>
  );
}
