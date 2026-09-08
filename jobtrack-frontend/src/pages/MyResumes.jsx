import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import client from "../api/client";

function MyResumes() {
  const navigate = useNavigate();

  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const loadResumes = async (showRefresh = false) => {
    try {
      setError("");

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await client.get("/resumes/");
      const items = Array.isArray(response.data)
        ? response.data
        : response.data?.results || [];

      setResumes(items);
    } catch (requestError) {
      setError(
        requestError?.response?.data?.detail ||
          "Could not load your resumes."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const handleDelete = async (resume) => {
    const confirmed = window.confirm(
      `Delete "${resume.title || "My Resume"}"? This resume will also disappear from the ATS resume selector.`
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(resume.id);
    setError("");

    try {
      await client.delete(`/resumes/${resume.id}/`);

      setResumes((current) =>
        current.filter(
          (item) => String(item.id) !== String(resume.id)
        )
      );
    } catch (requestError) {
      setError(
        requestError?.response?.data?.detail ||
          "Could not delete this resume."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="min-h-[calc(100vh-72px)] bg-white px-6 py-7 lg:px-8">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate("/resume-ats")}
              className="mb-5 inline-flex h-9 items-center gap-2 rounded-lg border border-[#D9D0C3] px-3 text-xs font-semibold text-[#1B2A4A] hover:bg-[#F8F8F8]"
            >
              <ArrowLeft size={14} />
              Back to Resume & ATS
            </button>

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B2A4A] text-white">
                <FileText size={18} strokeWidth={1.8} />
              </div>

              <span className="text-sm font-semibold uppercase tracking-[0.16em] text-[#B8925A]">
                My Resumes
              </span>
            </div>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1B2A4A] sm:text-4xl">
              Your resume library.
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#7A7266] sm:text-base">
              View every resume saved to your JobTrack account, edit any
              resume in Resume Builder, or remove resumes you no longer need.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadResumes(true)}
              disabled={refreshing || loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D9D0C3] px-4 text-sm font-semibold text-[#1B2A4A] hover:bg-[#F8F8F8] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => navigate("/resume-ats/create")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1B2A4A] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#14213A]"
            >
              <Plus size={17} />
              Create Resume
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-[#F1C7C5] bg-[#FCEDEC] p-4 text-sm text-[#8C3634]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#E3DACB] bg-[#FCFBF8] p-10 text-center text-sm text-[#7A7266]">
            Loading your resumes...
          </div>
        ) : resumes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8CDBD] bg-[#FCFBF8] p-12 text-center">
            <FileText
              className="mx-auto text-[#B8925A]"
              size={38}
            />

            <h2 className="mt-4 text-xl font-semibold text-[#1B2A4A]">
              No resumes yet
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#7A7266]">
              Create a new ATS-friendly resume or import an existing PDF/DOCX
              from the Resume & ATS page.
            </p>

            <div className="mt-6 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/resume-ats")}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D9D0C3] px-4 text-xs font-semibold text-[#1B2A4A] hover:bg-white"
              >
                <FileText size={15} />
                Go to Resume & ATS
              </button>

              <button
                type="button"
                onClick={() => navigate("/resume-ats/create")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1B2A4A] px-4 text-xs font-semibold text-white hover:bg-[#14213A]"
              >
                <Plus size={15} />
                Create Resume
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {resumes.map((resume) => (
              <article
                key={resume.id}
                className="rounded-2xl border border-[#E3DACB] bg-white p-5 shadow-[0_8px_30px_rgba(27,42,74,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF1F8] text-[#1B2A4A]">
                      <FileText size={20} />
                    </div>

                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-[#1B2A4A]">
                        {resume.title || "My Resume"}
                      </h2>

                      <p className="mt-1 text-xs text-[#8A8176]">
                        Updated{" "}
                        {resume.updated_at
                          ? new Date(
                              resume.updated_at
                            ).toLocaleDateString()
                          : "recently"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-xl bg-[#FCFBF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B8925A]">
                    Resume
                  </p>

                  <p className="mt-1 text-sm text-[#6F685E]">
                    Saved to your JobTrack account and available for ATS
                    analysis.
                  </p>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/resume-ats/create?resume=${resume.id}`
                      )
                    }
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B2A4A] px-3 text-xs font-semibold text-white hover:bg-[#14213A]"
                  >
                    <Pencil size={14} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(resume)}
                    disabled={deletingId === resume.id}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E5B9B7] px-3 text-xs font-semibold text-[#9F3B38] hover:bg-[#FCEDEC] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    {deletingId === resume.id
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default MyResumes;
