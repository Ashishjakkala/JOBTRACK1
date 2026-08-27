import { useEffect, useState } from "react";
import client from "../api/client";
import "../App.css";

function ApplicationNotes({ application, onClose }) {
  const [notesList, setNotesList] = useState([]);
  const [newNote, setNewNote] = useState("");
  const [resumeUrl, setResumeUrl] = useState(application.resume_url || "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadNotes = () => {
    client
      .get("/notes/")
      .then((res) => {
        setNotesList(res.data.filter((n) => n.application === application.id));
        setError("");
      })
      .catch(() => setError("Could not load notes."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotes();
  }, []);

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setSaving(true);

    client
      .post("/notes/", { application: application.id, content: newNote })
      .then(() => {
        setNewNote("");
        loadNotes();
      })
      .catch(() => setError("Could not save note."))
      .finally(() => setSaving(false));
  };

  const handleSaveResume = () => {
    client
      .patch(`/applications/${application.id}/`, { resume_url: resumeUrl })
      .catch(() => setError("Could not save resume link."));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            Notes — {application.role_title} @ {application.company}
          </h3>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="field">
          <label>Resume Link</label>
          <input
            type="url"
            className="input"
            placeholder="https://drive.google.com/... or resume file link"
            value={resumeUrl}
            onChange={(e) => setResumeUrl(e.target.value)}
            onBlur={handleSaveResume}
          />
        </div>

        {error && <p className="error-text">{error}</p>}

        {loading && <p className="empty-text">Loading notes...</p>}

        {!loading && (
          <>
            {notesList.length === 0 && <p className="empty-text">No notes yet.</p>}
            <ul className="prep-list">
              {notesList.map((n) => (
                <li key={n.id}>{n.content}</li>
              ))}
            </ul>

            <form onSubmit={handleAddNote} style={{ marginTop: 12 }}>
              <div className="field">
                <label>Add a Note</label>
                <textarea
                  className="input textarea"
                  placeholder="Recruiter contact, referral info, follow-up reminders, salary discussed, etc."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={3}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving} style={{ width: "100%" }}>
                {saving ? "Saving..." : "Add Note"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default ApplicationNotes;