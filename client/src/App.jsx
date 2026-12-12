
import React, { useEffect, useMemo, useState } from "react";
import { db } from "./firebase";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot
} from "firebase/firestore";

const categories = [
  "Study", "Programming", "Projects",
  "Personal", "Important", "To-do"
];

const colors = {
  Study: "#e9e5ff",
  Programming: "#dff4ff",
  Projects: "#ffe9d8",
  Personal: "#ffe4ef",
  Important: "#fff0c9",
  "To-do": "#dff5e7"
};

export default function App() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tag, setTag] = useState("Study");
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Firebase real-time synchronization
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "notes"),
      snapshot => {
        const items = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));

        items.sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );

        setNotes(items);
        setLoading(false);
        setError("");
      },
      err => {
        console.error(err);
        setError("Unable to connect to Firebase. Check your internet or database rules.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Clear note form
  const clearForm = () => {
    setTitle("");
    setContent("");
    setTag("Study");
    setEditing(null);
    setShowForm(false);
  };

  // Create or update note
  const saveNote = async e => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      alert("Please enter both title and content.");
      return;
    }

    try {
      if (editing) {
        await updateDoc(doc(db, "notes", editing), {
          title: title.trim(),
          content: content.trim(),
          tag
        });
      } else {
        await addDoc(collection(db, "notes"), {
          title: title.trim(),
          content: content.trim(),
          tag,
          pinned: false,
          date: new Date().toLocaleDateString(),
          createdAt: Date.now()
        });
      }

      clearForm();
      setError("");
    } catch (err) {
      console.error(err);
      setError("Could not save your note. Please try again.");
    }
  };

  // Edit note
  const editNote = note => {
    setTitle(note.title || "");
    setContent(note.content || "");
    setTag(note.tag || "Study");
    setEditing(note.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Delete note
  const removeNote = async id => {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "notes", id));
    } catch (err) {
      console.error(err);
      setError("Could not delete the note.");
    }
  };

  // Pin and unpin notes
  const togglePin = async note => {
    try {
      await updateDoc(doc(db, "notes", note.id), {
        pinned: !note.pinned
      });
    } catch (err) {
      console.error(err);
      setError("Could not update pin.");
    }
  };

  // Download helper
  const downloadFile = (filename, content, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  // Export all notes as JSON
  const exportJSON = () => {
    if (notes.length === 0) {
      alert("There are no notes to export.");
      return;
    }

    const data = JSON.stringify(notes, null, 2);

    downloadFile(
      "notenest-notes.json",
      data,
      "application/json"
    );
  };

  // Export all notes as CSV
  const exportCSV = () => {
    if (notes.length === 0) {
      alert("There are no notes to export.");
      return;
    }

    const headers = [
      "Title", "Content", "Category", "Pinned", "Date"
    ];

    const rows = notes.map(note => [
      note.title,
      note.content,
      note.tag,
      note.pinned ? "Yes" : "No",
      note.date || ""
    ]);

    const csv = [headers, ...rows]
      .map(row =>
        row.map(value =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\r\n");

    downloadFile(
      "notenest-notes.csv",
      "\uFEFF" + csv,
      "text/csv;charset=utf-8;"
    );
  };

  // Export an individual note as TXT
  const exportText = note => {
    const text = [
      "NOTENEST - MY NOTE",
      "-------------------------",
      `Title: ${note.title}`,
      `Category: ${note.tag || "General"}`,
      `Date: ${note.date || ""}`,
      `Pinned: ${note.pinned ? "Yes" : "No"}`,
      "",
      "CONTENT",
      "-------------------------",
      note.content
    ].join("\n");

    const filename = (note.title || "note")
      .replace(/[<>:"/\\|?*]/g, "_")
      .trim();

    downloadFile(
      `${filename}.txt`,
      text,
      "text/plain;charset=utf-8"
    );
  };

  // Search and category filtering
  const filteredNotes = useMemo(() => {
    return notes.filter(note => {
      const matchesSearch =
        (note.title || "").toLowerCase().includes(search.toLowerCase()) ||
        (note.content || "").toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        filter === "All" ||
        (filter === "Pinned"
          ? note.pinned
          : note.tag === filter);

      return matchesSearch && matchesCategory;
    });
  }, [notes, search, filter]);

  const pinnedCount = notes.filter(n => n.pinned).length;
  const categoryCount = new Set(notes.map(n => n.tag)).size;

  return (
    <div className="app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

        * { box-sizing: border-box; }
        body { margin: 0; }
        button, input, textarea, select { font: inherit; }
        button { cursor: pointer; }

        .app {
          min-height: 100vh;
          background: #f7f6fc;
          color: #28243b;
          font-family: 'DM Sans', sans-serif;
        }

        .layout { display: flex; min-height: 100vh; }

        .sidebar {
          width: 250px;
          background: white;
          border-right: 1px solid #eeeaf6;
          padding: 28px 19px;
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 0 10px 35px;
          font: 800 23px 'Plus Jakarta Sans', sans-serif;
        }

        .brand-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          color: white;
          background: linear-gradient(135deg,#9877f7,#6844d9);
          font-size: 20px;
        }

        .side-label {
          color: #aaa4ba;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.5px;
          padding: 0 12px 12px;
        }

        .nav {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          border: 0;
          background: transparent;
          color: #777187;
          text-align: left;
          padding: 12px 13px;
          border-radius: 11px;
          margin-bottom: 5px;
          font-size: 13px;
          font-weight: 600;
        }

        .nav.active {
          background: #f0ebff;
          color: #7048e8;
        }

        .nav:hover { background: #f6f2ff; color: #7048e8; }
        .nav-icon { width: 19px; text-align: center; font-size: 16px; }

        .side-bottom {
          margin-top: auto;
          background: linear-gradient(140deg,#f1ebff,#faf5ff);
          border-radius: 15px;
          padding: 17px;
        }

        .side-bottom strong {
          font: 700 13px 'Plus Jakarta Sans';
        }

        .side-bottom p {
          color: #89819c;
          font-size: 11px;
          line-height: 1.6;
        }

        .main {
          flex: 1;
          min-width: 0;
          padding: 34px 4.5%;
          max-width: 1600px;
          margin: 0 auto;
        }

        .topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 29px;
        }

        .welcome h1 {
          font: 800 clamp(23px,3vw,30px) 'Plus Jakarta Sans';
          margin: 0 0 6px;
        }

        .welcome p { color: #9690a5; font-size: 13px; margin: 0; }
        .top-actions { display: flex; align-items: center; gap: 12px; }

        .sync {
          background: #e7f8ed;
          color: #29975a;
          padding: 9px 13px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
        }

        .avatar {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          background: #eae3ff;
          color: #7048e8;
          font-weight: 800;
        }

        .hero {
          background: linear-gradient(110deg,#7653df,#9678ef);
          color: white;
          padding: 27px 30px;
          border-radius: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 25px;
          box-shadow: 0 10px 25px #7653df24;
        }

        .hero h2 {
          font: 800 21px 'Plus Jakarta Sans';
          margin: 0 0 8px;
        }

        .hero p { margin: 0; color: #eee8ff; font-size: 13px; }
        .hero-art { font-size: 57px; padding-right: 20px; }

        .stats {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 16px;
          margin-bottom: 31px;
        }

        .stat {
          background: white;
          border: 1px solid #f0edf6;
          border-radius: 16px;
          padding: 19px;
          display: flex;
          align-items: center;
          gap: 14px;
          box-shadow: 0 4px 15px #31205b06;
        }

        .stat-icon {
          width: 43px;
          height: 43px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          font-size: 19px;
        }

        .stat small {
          display: block;
          color: #9992a9;
          font-size: 11px;
          margin-bottom: 5px;
        }

        .stat strong { font: 800 23px 'Plus Jakarta Sans'; }

        .section-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 17px;
          flex-wrap: wrap;
        }

        .section-head h2 {
          font: 800 19px 'Plus Jakarta Sans';
          margin: 0;
        }

        .export-actions { display: flex; gap: 8px; flex-wrap: wrap; }

        .add-btn {
          border: 0;
          background: #7048e8;
          color: white;
          padding: 11px 17px;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 700;
          box-shadow: 0 5px 12px #7048e833;
        }

        .add-btn:hover { background: #5e37d2; }

        .export-btn {
          border: 1px solid #e8e1f8;
          background: white;
          color: #7048e8;
          padding: 10px 13px;
          border-radius: 9px;
          font-size: 11px;
          font-weight: 700;
        }

        .export-btn:hover { background: #f1edff; }

        .search {
          width: 100%;
          padding: 13px 16px;
          background: white;
          border: 1px solid #eeeaf5;
          border-radius: 11px;
          outline: none;
          font-size: 13px;
          margin-bottom: 14px;
        }

        .search:focus, .field:focus {
          border-color: #a58bf2;
          box-shadow: 0 0 0 3px #eee8ff;
        }

        .filters {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 20px;
        }

        .filter {
          padding: 8px 13px;
          border: 1px solid #eeeaf5;
          border-radius: 20px;
          background: white;
          color: #817b91;
          font-size: 11px;
          font-weight: 600;
        }

        .filter.active {
          background: #7048e8;
          border-color: #7048e8;
          color: white;
        }

        .notes-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill,minmax(235px,1fr));
          gap: 15px;
        }

        .note {
          border: 1px solid #efecf5;
          border-radius: 15px;
          background: white;
          padding: 18px;
          min-height: 190px;
          display: flex;
          flex-direction: column;
          transition: .2s;
        }

        .note:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 25px #35205b12;
        }

        .note-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .tag {
          border-radius: 20px;
          padding: 6px 10px;
          font-size: 10px;
          font-weight: 700;
          color: #594c7e;
        }

        .pin { border: 0; background: transparent; font-size: 17px; }

        .note h3 {
          font: 700 15px 'Plus Jakarta Sans';
          margin: 17px 0 8px;
          overflow-wrap: anywhere;
        }

        .note-content {
          color: #827c91;
          font-size: 12px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          flex: 1;
        }

        .note-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-top: 17px;
          padding-top: 12px;
          border-top: 1px solid #f2eff7;
          flex-wrap: wrap;
        }

        .date { font-size: 10px; color: #aaa4b6; }
        .note-buttons { display: flex; gap: 6px; flex-wrap: wrap; }

        .mini-btn {
          border: 0;
          background: #f1edff;
          color: #7048e8;
          padding: 7px 9px;
          border-radius: 7px;
          font-size: 10px;
          font-weight: 700;
        }

        .mini-btn.delete { background: #fff0f0; color: #d45b5b; }
        .mini-btn.export { background: #e7f8ed; color: #29975a; }

        .empty {
          background: white;
          border: 1px dashed #dcd3f0;
          border-radius: 15px;
          padding: 45px 15px;
          text-align: center;
          color: #938ba5;
          font-size: 13px;
        }

        .form-panel {
          background: white;
          padding: 22px;
          border-radius: 16px;
          border: 1px solid #eeeaf5;
          margin-bottom: 22px;
        }

        .form-panel h3 {
          font: 700 17px 'Plus Jakarta Sans';
          margin: 0 0 16px;
        }

        .field {
          width: 100%;
          padding: 12px 14px;
          border: 1px solid #eeeaf5;
          border-radius: 9px;
          margin-bottom: 12px;
          outline: none;
          font-size: 13px;
          background: white;
        }

        .form-actions { display: flex; gap: 9px; }

        .cancel {
          border: 0;
          background: #f1eff6;
          color: #716a81;
          padding: 11px 16px;
          border-radius: 9px;
        }

        .error {
          padding: 12px;
          background: #fff0f0;
          color: #b43d3d;
          border-radius: 9px;
          font-size: 12px;
          margin-bottom: 15px;
        }

        .footer {
          text-align: center;
          padding: 30px 0 10px;
          color: #aaa4b6;
          font-size: 11px;
        }

        @media(max-width:800px) {
          .sidebar { width: 205px; }
          .main { padding: 27px 3%; }
        }

        @media(max-width:600px) {
          .layout { display: block; }
          .sidebar {
            width: 100%;
            padding: 14px 16px;
            border-right: 0;
            border-bottom: 1px solid #eeeaf6;
          }
          .brand { padding: 0 3px 12px; }
          .side-label, .side-bottom { display: none; }
          .sidebar nav { display: flex; overflow-x: auto; gap: 5px; }
          .nav {
            width: auto;
            flex-shrink: 0;
            padding: 9px 11px;
            margin: 0;
            font-size: 11px;
          }
          .main { padding: 23px 16px; }
          .topbar { align-items: flex-start; }
          .sync { font-size: 10px; }
          .hero { padding: 21px; }
          .hero-art { font-size: 39px; padding: 0; }
          .hero h2 { font-size: 17px; }
          .hero p { font-size: 11px; }
          .stats { gap: 9px; }
          .stat { padding: 12px 9px; gap: 8px; }
          .stat-icon { width: 31px; height: 31px; font-size: 14px; }
          .stat strong { font-size: 18px; }
          .stat small { font-size: 9px; }
          .section-head h2 { font-size: 17px; }
          .notes-grid { grid-template-columns: 1fr; }
          .export-actions { width: 100%; }
        }
      `}</style>

      <div className="layout">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-icon">✎</span>
            NoteNest
          </div>

          <div className="side-label">WORKSPACE</div>

          <nav>
            <button
              className={`nav ${filter === "All" ? "active" : ""}`}
              onClick={() => setFilter("All")}
            >
              <span className="nav-icon">▦</span> Dashboard
            </button>

            <button
              className={`nav ${filter === "Pinned" ? "active" : ""}`}
              onClick={() => setFilter("Pinned")}
            >
              <span className="nav-icon">📌</span> Pinned Notes
            </button>
          </nav>

          <div className="side-label" style={{ marginTop: 25 }}>
            CATEGORIES
          </div>

          <nav>
            {categories.map(c => (
              <button
                key={c}
                className={`nav ${filter === c ? "active" : ""}`}
                onClick={() => setFilter(c)}
              >
                <span className="nav-icon">◈</span> {c}
              </button>
            ))}
          </nav>

          <div className="side-bottom">
            <strong>✦ Your ideas matter!</strong>
            <p>Keep your thoughts organized and make every idea count.</p>
          </div>
        </aside>

        <main className="main">
          <div className="topbar">
            <div className="welcome">
              <h1>Good to see you! 👋</h1>
              <p>Here's what's happening in your NoteNest today.</p>
            </div>

            <div className="top-actions">
              <span className="sync">● Live Sync</span>
              <div className="avatar">N</div>
            </div>
          </div>

          <section className="hero">
            <div>
              <h2>Your thoughts, beautifully organized.</h2>
              <p>Capture ideas, save knowledge and stay productive.</p>
            </div>
            <div className="hero-art">📚</div>
          </section>

          <section className="stats">
            <div className="stat">
              <div className="stat-icon" style={{ background: "#eee9ff" }}>📝</div>
              <div>
                <small>Total Notes</small>
                <strong>{notes.length}</strong>
              </div>
            </div>

            <div className="stat">
              <div className="stat-icon" style={{ background: "#fff0d9" }}>📌</div>
              <div>
                <small>Pinned Notes</small>
                <strong>{pinnedCount}</strong>
              </div>
            </div>

            <div className="stat">
              <div className="stat-icon" style={{ background: "#e1f5eb" }}>🗂️</div>
              <div>
                <small>Categories Used</small>
                <strong>{categoryCount}</strong>
              </div>
            </div>
          </section>

          {error && <div className="error">{error}</div>}

          {showForm && (
            <section className="form-panel">
              <h3>{editing ? "✏️ Edit your note" : "✨ Create a new note"}</h3>

              <form onSubmit={saveNote}>
                <input
                  className="field"
                  placeholder="Give your note a title..."
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                />

                <textarea
                  className="field"
                  rows="5"
                  placeholder="Write down your ideas here..."
                  value={content}
                  onChange={e => setContent(e.target.value)}
                />

                <select
                  className="field"
                  value={tag}
                  onChange={e => setTag(e.target.value)}
                >
                  {categories.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <div className="form-actions">
                  <button className="add-btn" type="submit">
                    {editing ? "Save Changes" : "Create Note"}
                  </button>

                  <button className="cancel" type="button" onClick={clearForm}>
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          <section>
            <div className="section-head">
              <h2>{filter === "All" ? "Your Notes" : filter}</h2>

              <div className="export-actions">
                <button className="export-btn" onClick={exportCSV}>
                  ↓ Export CSV
                </button>

                <button className="export-btn" onClick={exportJSON}>
                  ↓ Export JSON
                </button>

                <button
                  className="add-btn"
                  onClick={() => {
                    clearForm();
                    setShowForm(true);
                  }}
                >
                  ＋ New Note
                </button>
              </div>
            </div>

            <input
              className="search"
              placeholder="⌕   Search your notes..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <div className="filters">
              {["All", "Pinned", ...categories].map(c => (
                <button
                  key={c}
                  className={`filter ${filter === c ? "active" : ""}`}
                  onClick={() => setFilter(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="empty">Loading your notes...</div>
            ) : filteredNotes.length === 0 ? (
              <div className="empty">
                🌱
                <br /><br />
                No notes here yet.
                <br />
                Create a new note to get started!
              </div>
            ) : (
              <div className="notes-grid">
                {filteredNotes.map(note => (
                  <article className="note" key={note.id}>
                    <div className="note-head">
                      <span
                        className="tag"
                        style={{
                          background: colors[note.tag] || "#eee9ff"
                        }}
                      >
                        {note.tag || "General"}
                      </span>

                      <button
                        className="pin"
                        onClick={() => togglePin(note)}
                        title="Pin or unpin note"
                      >
                        {note.pinned ? "📌" : "♧"}
                      </button>
                    </div>

                    <h3>{note.title}</h3>

                    <div className="note-content">
                      {note.content}
                    </div>

                    <div className="note-footer">
                      <span className="date">{note.date || ""}</span>

                      <div className="note-buttons">
                        <button
                          className="mini-btn export"
                          onClick={() => exportText(note)}
                        >
                          Export
                        </button>

                        <button
                          className="mini-btn"
                          onClick={() => editNote(note)}
                        >
                          Edit
                        </button>

                        <button
                          className="mini-btn delete"
                          onClick={() => removeNote(note.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <footer className="footer">
            Made with ♡ · NoteNest © 2026
          </footer>
        </main>
      </div>
    </div>
  );
}
