import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock3,
  Loader2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import client from "../api/client";

function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadEvents = () => {
    setLoading(true);
    client
      .get("/calendar/events/")
      .then((res) => {
        setEvents(res.data.events || []);
        setError("");
      })
      .catch(() => setError("Could not load calendar events."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const openEdit = (event) => {
    const date = new Date(event.scheduled_at);
    const pad = (n) => String(n).padStart(2, "0");

    setEditing({
      ...event,
      date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
      duration_minutes: event.duration_minutes || 60,
      title: event.title || "",
      description: event.description || "",
      location: event.location || "",
    });
  };

  const saveEdit = (e) => {
    e.preventDefault();
    if (!editing) return;

    setSaving(true);
    const start_time = `${editing.date}T${editing.time}:00`;

    client
      .patch(`/calendar/events/${editing.id}/`, {
        title: editing.title,
        start_time,
        duration_minutes: Number(editing.duration_minutes),
        notes: editing.description,
        location: editing.location,
      })
      .then(() => {
        setEditing(null);
        loadEvents();
      })
      .catch(() => setError("Could not update the calendar event."))
      .finally(() => setSaving(false));
  };

  const deleteEvent = (id) => {
    if (!window.confirm("Delete this calendar event?")) return;

    client
      .delete(`/calendar/events/${id}/delete/`)
      .then(() => setEvents((prev) => prev.filter((event) => event.id !== id)))
      .catch(() => setError("Could not delete the calendar event."));
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] px-5 py-7 sm:px-7 lg:px-10">
      <main className="mx-auto max-w-[1400px]">
        <section className="rounded-[28px] bg-[#111827] px-7 py-8 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-400/15 text-violet-300">
              <CalendarDays size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
                Interview schedule
              </p>
              <h1 className="mt-1 text-3xl font-semibold">
                Calendar events
              </h1>
            </div>
          </div>
        </section>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 flex min-h-[260px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <Loader2 size={22} className="animate-spin text-emerald-600" />
          </div>
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <CalendarDays className="mx-auto text-slate-300" size={30} />
            <h2 className="mt-4 text-lg font-semibold text-slate-800">
              No calendar events
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Schedule an interview from your Tracker.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {events.map((event) => (
              <article
                key={event.id}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="font-semibold text-slate-900">
                      {event.title || event.application_title || "Interview"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {event.company || event.application_company || ""}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} />
                        {new Date(event.scheduled_at).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 size={13} />
                        {event.duration_minutes || 60} minutes
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(event)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <Pencil size={13} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEvent(event.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <form
              onSubmit={saveEdit}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">
                  Update calendar event
                </h2>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  placeholder="Title"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    value={editing.date}
                    onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                  />
                  <input
                    type="time"
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    value={editing.time}
                    onChange={(e) => setEditing({ ...editing, time: e.target.value })}
                  />
                </div>
                <input
                  type="number"
                  min="15"
                  step="15"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={editing.duration_minutes}
                  onChange={(e) =>
                    setEditing({ ...editing, duration_minutes: e.target.value })
                  }
                />
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  placeholder="Location"
                  value={editing.location}
                  onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                />
                <textarea
                  rows="3"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  placeholder="Description"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#111827] px-4 py-3 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {saving ? "Updating..." : "Update event"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

export default CalendarPage;