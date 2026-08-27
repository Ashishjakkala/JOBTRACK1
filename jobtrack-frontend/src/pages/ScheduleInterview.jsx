import { useState } from "react";
import client from "../api/client";
import "../App.css";

function ScheduleInterview({ application, onClose, onScheduled }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSchedule = (e) => {
    e.preventDefault();
    setError("");

    if (!date || !time) {
      setError("Please select both a date and time.");
      return;
    }

    setSaving(true);
    const start_time = `${date}T${time}:00`;

    client
      .post("/calendar/schedule/", {
        application_id: application.id,
        start_time,
        notes,
      })
      .then(() => {
        onScheduled();
        onClose();
      })
      .catch(() => {
        setError("Could not schedule interview. Check Gmail is connected and try again.");
      })
      .finally(() => setSaving(false));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            Schedule Interview — {application.role_title} @ {application.company}
          </h3>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>

        <form onSubmit={handleSchedule}>
          <div className="field">
            <label>Date</label>
            <input
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Time</label>
            <input
              type="time"
              className="input"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Notes (optional)</label>
            <input
              type="text"
              className="input"
              placeholder="e.g. Round 1 - Technical, Google Meet link, panel names"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {error && <p className="error-text">{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={saving} style={{ width: "100%" }}>
            {saving ? "Scheduling..." : "Add to Google Calendar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ScheduleInterview;