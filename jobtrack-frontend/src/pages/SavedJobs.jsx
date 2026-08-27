import { useEffect, useState } from "react";
import {
  BookmarkCheck,
  ExternalLink,
  MapPin,
  Building2,
  Loader2,
  Trash2,
  BriefcaseBusiness,
} from "lucide-react";
import client from "../api/client";

function SavedJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(null);

  const loadSavedJobs = () => {
    setLoading(true);
    client
      .get("/jobs/saved/")
      .then((res) => {
        setJobs(res.data.saved_jobs || []);
        setError("");
      })
      .catch(() => setError("Could not load saved jobs."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSavedJobs();
  }, []);

  const removeJob = (jobId) => {
    setRemoving(jobId);
    client
      .delete(`/jobs/${jobId}/unsave/`)
      .then(() => setJobs((prev) => prev.filter((job) => job.job_id !== jobId)))
      .catch(() => setError("Could not remove this saved job."))
      .finally(() => setRemoving(null));
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] px-5 py-7 sm:px-7 lg:px-10">
      <main className="mx-auto max-w-[1400px]">
        <section className="rounded-[28px] bg-[#111827] px-7 py-8 text-white shadow-[0_20px_60px_rgba(15,23,42,0.12)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <BookmarkCheck size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                Job collection
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em]">
                Saved jobs
              </h1>
            </div>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">
            Keep promising opportunities here so you can review them before
            deciding which ones to track or apply to.
          </p>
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
        ) : jobs.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <BookmarkCheck className="mx-auto text-slate-300" size={30} />
            <h2 className="mt-4 text-lg font-semibold text-slate-800">
              No saved jobs yet
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Save jobs from Discovery and they will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            {jobs.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                      <BriefcaseBusiness size={18} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-bold text-slate-900">
                        {item.title}
                      </h2>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Building2 size={12} />
                        {item.company}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeJob(item.job_id)}
                    disabled={removing === item.job_id}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 disabled:opacity-50"
                    title="Remove saved job"
                  >
                    {removing === item.job_id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500">
                  {item.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} />
                      {item.location}
                    </span>
                  )}
                  <span>Saved {new Date(item.saved_at).toLocaleDateString()}</span>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-amber-700">
                    Saved
                  </span>

                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2.5 text-[10px] font-bold text-white hover:bg-emerald-600"
                    >
                      View job
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default SavedJobs;