import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import client from "../api/client";

const STATUS_OPTIONS = [
  "received",
  "interview",
  "assessment",
  "offer",
  "rejected",
  "follow_up",
  "other",
];

function ResponseTracking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    email_subject: "",
    classified_status: "received",
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      client.get(`/applications/${id}/`),
      client.get(`/applications/${id}/responses/`),
    ])
      .then(([appRes, responseRes]) => {
        setApplication(appRes.data);
        setResponses(responseRes.data.responses || []);
        setError("");
      })
      .catch(() => setError("Could not load response tracking."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const addResponse = (e) => {
    e.preventDefault();
    if (!form.email_subject.trim()) return;

    setSaving(true);
    client
      .post(`/applications/${id}/responses/create/`, form)
      .then(() => {
        setForm({ email_subject: "", classified_status: "received" });
        load();
      })
      .catch(() => setError("Could not add the response."))
      .finally(() => setSaving(false));
  };

  const updateResponse = (responseId, classified_status) => {
    client
      .patch(`/responses/${responseId}/`, { classified_status })
      .then(() => {
        setResponses((prev) =>
          prev.map((item) =>
            item.id === responseId
              ? { ...item, classified_status }
              : item
          )
        );
      })
      .catch(() => setError("Could not update the response."));
  };

  const deleteResponse = (responseId) => {
    if (!window.confirm("Delete this response?")) return;

    client
      .delete(`/responses/${responseId}/delete/`)
      .then(() =>
        setResponses((prev) =>
          prev.filter((item) => item.id !== responseId)
        )
      )
      .catch(() => setError("Could not delete the response."));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8fc] flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc] px-5 py-7 sm:px-7 lg:px-10">
      <main className="mx-auto max-w-[1100px]">
        <button
          type="button"
          onClick={() => navigate(`/tracker/${id}`)}
          className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-emerald-600"
        >
          <ArrowLeft size={14} />
          Back to application
        </button>

        <section className="rounded-[26px] bg-[#111827] px-6 py-7 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
            Response tracking
          </p>
          <h1 className="mt-2 text-2xl font-semibold">
            {application?.role_title}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {application?.company}
          </p>
        </section>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form
          onSubmit={addResponse}
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-semibold text-slate-900">
            Record a response
          </h2>

          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_220px_auto]">
            <input
              value={form.email_subject}
              onChange={(e) =>
                setForm({ ...form, email_subject: e.target.value })
              }
              placeholder="Email subject"
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-300"
            />

            <select
              value={form.classified_status}
              onChange={(e) =>
                setForm({
                  ...form,
                  classified_status: e.target.value,
                })
              }
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111827] px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              <Plus size={14} />
              {saving ? "Adding..." : "Add"}
            </button>
          </div>
        </form>

        <section className="mt-6 space-y-3">
          {responses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No responses recorded yet.
            </div>
          ) : (
            responses.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {item.email_subject}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.received_at
                        ? new Date(item.received_at).toLocaleString()
                        : "No date"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={item.classified_status}
                      onChange={(e) =>
                        updateResponse(item.id, e.target.value)
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status.replace("_", " ")}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => deleteResponse(item.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default ResponseTracking;