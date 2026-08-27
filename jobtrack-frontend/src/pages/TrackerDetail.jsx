import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Trash2,
  FileText,
  Calendar,
  Sparkles,
  Clock3,
  ExternalLink,
  Plus,
  CheckCircle2,
  BriefcaseBusiness,
  StickyNote,
  ChevronDown,
  Loader2,
  Building2,
  Mail,
  Reply,
  Link2,
  Copy,
} from "lucide-react";

import client from "../api/client";

const STATUS_OPTIONS = [
  "interested",
  "applied",
  "interview_scheduled",
  "offer",
  "rejected",
];

const STATUS_STYLES = {
  interested: {
    label: "Interested",
    dot: "bg-violet-500",
    text: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
  },

  applied: {
    label: "Applied",
    dot: "bg-blue-500",
    text: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
  },

  interview_scheduled: {
    label: "Interview",
    dot: "bg-amber-500",
    text: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
  },

  offer: {
    label: "Offer",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
  },

  rejected: {
    label: "Rejected",
    dot: "bg-rose-500",
    text: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200",
  },
};

function formatEmailDate(value) {
  if (!value) return "Unknown date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString([], {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getSenderName(from = "") {
  if (!from) return "Unknown sender";

  const match = from.match(/^(.*?)\s*<[^>]+>$/);

  if (match && match[1]) {
    return match[1].replace(/^["']|["']$/g, "").trim();
  }

  return from;
}

function getInitials(value = "") {
  const name = getSenderName(value);

  const words = name
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  return name.slice(0, 2).toUpperCase() || "GM";
}

function renderEmailBody(body = "") {
  const parts = body.split(
    /(https?:\/\/[^\s<]+)/gi
  );

  return parts.map((part, index) => {
    if (/^https?:\/\//i.test(part)) {
      const cleanUrl = part.replace(
        /[),.;!?]+$/,
        ""
      );

      const trailing = part.slice(
        cleanUrl.length
      );

      return (
        <span key={`url-${index}`}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald-700 underline decoration-emerald-300 underline-offset-2 transition-colors hover:text-emerald-900"
          >
            {cleanUrl}
          </a>
          {trailing}
        </span>
      );
    }

    return (
      <span key={`text-${index}`}>
        {part}
      </span>
    );
  });
}

function formatClassification(value = "") {
  if (!value) return "Not classified";

  return value
    .replace(/_/g, " ")
    .replace(/\\b\\w/g, (letter) => letter.toUpperCase());
}

function TrackerDetail({ onPrep, onSchedule }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [app, setApp] = useState(null);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumes, setResumes] = useState([]);
  const [latestAts, setLatestAts] = useState(null);
  const [loadingResumes, setLoadingResumes] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savingResume, setSavingResume] = useState(false);

  // ============================================================
  // GMAIL MESSAGE
  // ============================================================

  const [emailDetails, setEmailDetails] = useState(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailError, setEmailError] = useState("");

  // ============================================================
  // LOAD APPLICATION
  // ============================================================

  const loadApp = async () => {
    try {
      const res = await client.get(`/applications/${id}/`);
      setApp(res.data);
      setResumeUrl(res.data.resume_url || "");
      setResumeId(res.data.selected_resume ? String(res.data.selected_resume) : "");

      try {
        const atsResponse = await client.get(`/ats-analyses/?application=${id}`);
        const atsItems = Array.isArray(atsResponse.data)
          ? atsResponse.data
          : atsResponse.data?.results || [];
        setLatestAts(atsItems[0] || null);
        setJobDescription(atsItems[0]?.job_description || "");
      } catch {
        setLatestAts(null);
        setJobDescription("");
      }

      setError("");
    } catch {
      setError("Could not load this application.");
    }
  };

  // ============================================================
  // LOAD NOTES
  // ============================================================

  const loadNotes = () => {
    client
      .get("/notes/")
      .then((res) => {
        setNotes(
          res.data.filter(
            (n) => n.application === Number(id)
          )
        );
      })
      .catch(() => {});
  };

  const loadResumes = () => {
    setLoadingResumes(true);
    client.get("/resumes/")
      .then((res) => {
        const items = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setResumes(items);
      })
      .catch(() => {})
      .finally(() => setLoadingResumes(false));
  };

  // ============================================================
  // LOAD GMAIL MESSAGE
  // ============================================================

  const loadEmail = () => {
    setEmailLoading(true);
    setEmailError("");

    client
      .get(`/applications/${id}/email/`)
      .then((res) => {
        setEmailDetails(res.data || null);
      })
      .catch((err) => {
        setEmailDetails(null);
        setEmailError(
          err?.response?.data?.detail ||
            "Could not load the original Gmail message."
        );
      })
      .finally(() => {
        setEmailLoading(false);
      });
  };

  // ============================================================
  // COPY EMAIL ADDRESS
  // ============================================================

  const handleCopyEmail = async (value) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard access can be unavailable in some browsers.
    }
  };

  // ============================================================
  // INITIAL LOAD
  // ============================================================

  useEffect(() => {
    loadApp();
    loadNotes();
    loadEmail();
    loadResumes();
  }, [id]);

  // ============================================================
  // STATUS CHANGE
  // ============================================================

  const handleStatusChange = (newStatus) => {
    client
      .patch(`/applications/${id}/`, {
        status: newStatus,
      })
      .then(() => {
        loadApp();
      })
      .catch(() => {
        setError("Could not update the application status.");
      });
  };

  // ============================================================
  // DELETE
  // ============================================================

  const handleDelete = () => {
    if (!window.confirm("Delete this application?")) return;

    setDeleting(true);

    client
      .delete(`/applications/${id}/`)
      .then(() => {
        navigate("/tracker");
      })
      .catch(() => {
        setError("Could not delete this application.");
        setDeleting(false);
      });
  };

  // ============================================================
  // SAVE RESUME
  // ============================================================

  const handleSaveResume = async () => {
    setSavingResume(true);
    setError("");
    try {
      const response = await client.patch(`/applications/${id}/`, {
        selected_resume: resumeId || null,
        resume_url: resumeUrl,
      });
      setApp(response.data);
    } catch {
      setError("Could not save the resume settings for this application.");
    } finally {
      setSavingResume(false);
    }
  };

  const handleAnalyzeForApplication = async () => {
    if (!resumeId) {
      setError("Select a JobTrack resume before analyzing this application.");
      return;
    }
    if (jobDescription.trim().length < 80) {
      setError("Add the complete job description before running ATS analysis.");
      return;
    }
    try {
      await client.patch(`/applications/${id}/`, {
        selected_resume: Number(resumeId),
        resume_url: resumeUrl,
      });
      navigate(`/resume-ats?application=${id}`);
    } catch {
      setError("Could not prepare this application for ATS analysis.");
    }
  };

  // ============================================================
  // ADD NOTE
  // ============================================================

  const handleAddNote = (e) => {
    e.preventDefault();

    if (!newNote.trim()) return;

    setSaving(true);

    client
      .post("/notes/", {
        application: Number(id),
        content: newNote,
      })
      .then(() => {
        setNewNote("");
        loadNotes();
      })
      .catch(() => {
        setError("Could not save note.");
      })
      .finally(() => {
        setSaving(false);
      });
  };

  // ============================================================
  // LOADING
  // ============================================================

  if (!app && !error) {
    return (
      <div className="min-h-full bg-[#F1F4F2] px-5 py-8 sm:px-7 lg:px-10">
        <div className="mx-auto max-w-[1250px]">

          <div className="flex min-h-[500px] items-center justify-center rounded-[28px] border border-[#DCE5E1] bg-white shadow-[0_12px_40px_rgba(23,35,31,0.06)]">

            <div className="text-center">

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
                <Loader2
                  size={20}
                  className="animate-spin text-emerald-600"
                />
              </div>

              <p className="mt-4 text-sm font-semibold text-[#17201D]">
                Loading application
              </p>

              <p className="mt-1 text-xs text-[#78857F]">
                Please wait a moment...
              </p>

            </div>

          </div>

        </div>
      </div>
    );
  }

  // ============================================================
  // ERROR
  // ============================================================

  if (error && !app) {
    return (
      <div className="min-h-full bg-[#F1F4F2] px-5 py-8 sm:px-7 lg:px-10">
        <div className="mx-auto max-w-[1250px]">

          <div className="rounded-[28px] border border-rose-200 bg-white p-10 text-center shadow-[0_12px_40px_rgba(23,35,31,0.06)]">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50">
              <FileText
                size={22}
                className="text-rose-500"
              />
            </div>

            <h2 className="mt-5 text-lg font-semibold text-[#17201D]">
              Something went wrong
            </h2>

            <p className="mt-2 text-sm text-[#78857F]">
              {error}
            </p>

            <button
              type="button"
              onClick={() => navigate("/tracker")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#17231F] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition-all hover:bg-[#008F76]"
            >
              <ArrowLeft size={14} />
              Back to Tracker
            </button>

          </div>

        </div>
      </div>
    );
  }

  // ============================================================
  // STATUS
  // ============================================================

  const status =
    STATUS_STYLES[app.status] ||
    STATUS_STYLES.interested;

  // ============================================================
  // MAIN UI
  // ============================================================

  return (
    <div className="relative min-h-full overflow-hidden bg-[#F1F4F2] text-[#17201D]">

      {/* ========================================================
          BACKGROUND ATMOSPHERE
      ======================================================== */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">

        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-emerald-100/40 blur-[120px]" />

        <div className="absolute right-[-180px] top-[25%] h-[500px] w-[500px] rounded-full bg-teal-100/30 blur-[130px]" />

      </div>


      {/* ========================================================
          PAGE
      ======================================================== */}

      <div className="relative mx-auto w-full max-w-[1250px] px-5 py-7 sm:px-7 lg:px-10">

        {/* ======================================================
            BACK BUTTON
        ====================================================== */}

        <button
          type="button"
          onClick={() => navigate("/tracker")}
          className="group mb-6 inline-flex items-center gap-2 text-xs font-semibold text-[#66736D] transition-colors hover:text-[#008F76]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#DCE5E1] bg-white shadow-sm transition-all group-hover:border-emerald-200 group-hover:bg-emerald-50">
            <ArrowLeft size={14} />
          </span>

          <span>
            Back to Tracker
          </span>
        </button>


        {/* ======================================================
            ERROR ALERT
        ====================================================== */}

        {error && app && (
          <div className="mb-6 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">

            <p className="text-xs font-medium text-rose-700">
              {error}
            </p>

            <button
              type="button"
              onClick={() => setError("")}
              className="text-xs font-bold text-rose-500 hover:text-rose-700"
            >
              Dismiss
            </button>

          </div>
        )}


        {/* ======================================================
            APPLICATION HEADER
        ====================================================== */}

        <section className="relative overflow-hidden rounded-[28px] border border-[#DCE5E1] bg-white shadow-[0_14px_45px_rgba(23,35,31,0.07)]">

          {/* subtle green atmosphere */}

          <div className="pointer-events-none absolute right-[-80px] top-[-120px] h-80 w-80 rounded-full bg-emerald-100/50 blur-[100px]" />

          <div className="relative p-6 sm:p-8">

            <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">

              {/* =================================================
                  COMPANY / ROLE
              ================================================= */}

              <div className="flex min-w-0 items-start gap-4">

                {/* company logo */}

                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#DCE5E1] bg-gradient-to-br from-[#17231F] to-[#30423B] text-sm font-bold text-white shadow-sm">

                  {app.company
                    ?.slice(0, 2)
                    .toUpperCase() || "??"}

                </div>


                <div className="min-w-0">

                  <div className="mb-2 flex flex-wrap items-center gap-2">

                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.16em] text-emerald-700">

                      <BriefcaseBusiness size={10} />

                      Application

                    </span>

                    {app.source && (
                      <span className="text-[10px] text-[#8A9691]">
                        via {app.source}
                      </span>
                    )}

                  </div>


                  <h1 className="max-w-3xl text-2xl font-semibold tracking-[-0.035em] text-[#17201D] sm:text-[30px]">

                    {app.role_title || "Untitled Position"}

                  </h1>


                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#66736D]">

                    <Building2 size={14} />

                    <span className="font-medium">
                      {app.company || "Unknown Company"}
                    </span>

                  </div>

                </div>

              </div>


              {/* =================================================
                  ACTIONS
              ================================================= */}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

                {/* status */}

                <div className="relative">

                  <select
                    value={app.status}
                    onChange={(e) =>
                      handleStatusChange(e.target.value)
                    }
                    className={`h-11 appearance-none rounded-xl border pl-4 pr-10 text-xs font-bold capitalize outline-none transition-all focus:ring-2 focus:ring-emerald-500/20 ${status.bg} ${status.border} ${status.text}`}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={14}
                    className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${status.text}`}
                  />

                </div>


                {/* delete */}

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-xs font-bold text-rose-600 transition-all hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {deleting ? (
                    <Loader2
                      size={14}
                      className="animate-spin"
                    />
                  ) : (
                    <Trash2 size={14} />
                  )}

                  {deleting ? "Deleting..." : "Delete"}

                </button>

              </div>

            </div>


            {/* =================================================
                STATUS BAR
            ================================================= */}

            <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#E8EEEB] pt-5">

              <div
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 ${status.bg} ${status.border}`}
              >

                <span
                  className={`h-2 w-2 rounded-full ${status.dot}`}
                />

                <span
                  className={`text-[9px] font-bold uppercase tracking-[0.14em] ${status.text}`}
                >
                  {status.label}
                </span>

              </div>


              <div className="inline-flex items-center gap-2 rounded-xl bg-[#F5F7F6] px-3 py-2">

                <Clock3
                  size={12}
                  className="text-[#84918B]"
                />

                <span className="text-[9px] font-semibold text-[#78857F]">
                  Application #{id}
                </span>

              </div>

            </div>

          </div>

        </section>


        {/* ======================================================
            MAIN GRID
        ====================================================== */}

        <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1fr)_350px]">


          {/* ====================================================
              LEFT COLUMN
          ==================================================== */}

          <main className="min-w-0">


            {/* ==================================================
                ORIGINAL GMAIL MESSAGE
            ================================================== */}

            <section className="mb-7 overflow-hidden rounded-[26px] border border-[#DCE5E1] bg-white shadow-[0_12px_40px_rgba(23,35,31,0.06)]">

              {/* EMAIL HEADER */}

              <div className="border-b border-[#E8EEEB] px-6 py-5 sm:px-7">

                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                  <div className="flex min-w-0 items-start gap-3">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50">
                      <Mail
                        size={18}
                        className="text-red-500"
                      />
                    </div>

                    <div className="min-w-0">

                      <div className="flex flex-wrap items-center gap-2">

                        <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#17201D]">
                          Original Gmail message
                        </h2>

                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                          Gmail
                        </span>

                      </div>

                      <p className="mt-1 text-[11px] text-[#87938E]">
                        The original email connected to this application.
                      </p>

                    </div>

                  </div>

                  <div className="flex shrink-0 items-center gap-2">

                    {emailDetails?.gmail_url && (
                      <a
                        href={emailDetails.gmail_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#17231F] px-3.5 py-2.5 text-[9px] font-bold uppercase tracking-[0.11em] text-white transition-all hover:bg-[#008F76]"
                      >
                        Open in Gmail
                        <ExternalLink size={11} />
                      </a>
                    )}

                  </div>

                </div>

              </div>


              {/* EMAIL CONTENT */}

              <div className="px-6 py-6 sm:px-7">

                {emailLoading ? (

                  <div className="flex min-h-[180px] items-center justify-center">
                    <div className="text-center">

                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
                        <Loader2
                          size={20}
                          className="animate-spin text-emerald-600"
                        />
                      </div>

                      <p className="mt-3 text-sm font-semibold text-[#34413B]">
                        Loading email
                      </p>

                      <p className="mt-1 text-xs text-[#87938E]">
                        Fetching the original Gmail message...
                      </p>

                    </div>
                  </div>

                ) : emailError ? (

                  <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-5">

                    <div className="flex items-start gap-3">

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white">
                        <Mail
                          size={15}
                          className="text-rose-500"
                        />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-rose-700">
                          Email unavailable
                        </p>

                        <p className="mt-1 text-xs leading-5 text-rose-600">
                          {emailError}
                        </p>
                      </div>

                    </div>

                    <button
                      type="button"
                      onClick={loadEmail}
                      className="mt-4 rounded-xl bg-[#17231F] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition-all hover:bg-[#008F76]"
                    >
                      Try again
                    </button>

                  </div>

                ) : !emailDetails ? (

                  <div className="rounded-2xl border border-dashed border-[#DCE5E1] bg-[#F8FAF9] px-6 py-10 text-center">

                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                      <Mail
                        size={19}
                        className="text-[#A0ABA6]"
                      />
                    </div>

                    <p className="mt-4 text-sm font-semibold text-[#34413B]">
                      No email details available
                    </p>

                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-[#87938E]">
                      This application does not currently have a Gmail
                      message attached to it.
                    </p>

                  </div>

                ) : (

                  <div>

                    {/* SUBJECT */}

                    <div className="mb-6">

                      <h3 className="text-xl font-semibold leading-7 tracking-[-0.025em] text-[#17201D] sm:text-2xl">
                        {emailDetails.subject ||
                          app.email_subject ||
                          "No subject"}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#F3F6F4] px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.12em] text-[#78857F]">
                          {emailDetails.source || "Email"}
                        </span>

                        {emailDetails.classification && (
                          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.12em] text-blue-700">
                            {emailDetails.classification.replace(
                              /_/g,
                              " "
                            )}
                          </span>
                        )}
                      </div>

                    </div>


                    {/* SENDER ROW */}

                    <div className="rounded-2xl border border-[#E1E8E4] bg-[#F8FAF9] p-4 sm:p-5">

                      <div className="flex items-start gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#17231F] text-[10px] font-bold text-white">
                          {getInitials(
                            emailDetails.from
                          )}
                        </div>

                        <div className="min-w-0 flex-1">

                          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">

                            <div className="min-w-0">

                              <p className="truncate text-sm font-semibold text-[#17201D]">
                                {getSenderName(
                                  emailDetails.from
                                )}
                              </p>

                              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[#78857F]">

                                <span className="break-all">
                                  {emailDetails.from ||
                                    "Unknown sender"}
                                </span>

                              </div>

                            </div>

                            <span className="shrink-0 text-[10px] font-medium text-[#87938E]">
                              {formatEmailDate(
                                emailDetails.received_at ||
                                  emailDetails.date
                              )}
                            </span>

                          </div>


                          <div className="mt-3 flex flex-wrap items-center gap-2">

                            <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#9AA59F]">
                              To
                            </span>

                            <span className="break-all text-xs text-[#52615B]">
                              {emailDetails.to ||
                                "Unknown recipient"}
                            </span>

                            {emailDetails.to && (
                              <button
                                type="button"
                                title="Copy recipient"
                                onClick={() =>
                                  handleCopyEmail(
                                    emailDetails.to
                                  )
                                }
                                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[#9AA59F] transition-colors hover:bg-white hover:text-emerald-700"
                              >
                                <Copy size={11} />
                              </button>
                            )}

                          </div>


                          {emailDetails.cc && (
                            <div className="mt-2 flex flex-wrap items-center gap-2">

                              <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#9AA59F]">
                                Cc
                              </span>

                              <span className="break-all text-xs text-[#52615B]">
                                {emailDetails.cc}
                              </span>

                            </div>
                          )}

                        </div>

                      </div>

                    </div>


                    {/* EMAIL INSIGHTS */}

                    <div className="mt-5 overflow-hidden rounded-2xl border border-[#DCE5E1] bg-[#F8FAF9]">

                      <div className="flex items-center gap-3 border-b border-[#E4EBE7] px-5 py-4">

                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50">
                          <Sparkles
                            size={15}
                            className="text-emerald-600"
                          />
                        </div>

                        <div>
                          <h4 className="text-sm font-semibold text-[#17201D]">
                            Email insights
                          </h4>

                          <p className="mt-0.5 text-[10px] text-[#87938E]">
                            Key information detected from this Gmail message.
                          </p>
                        </div>

                      </div>


                      <div className="grid grid-cols-1 gap-px bg-[#E4EBE7] sm:grid-cols-2 lg:grid-cols-4">

                        <div className="bg-[#F8FAF9] px-5 py-4">

                          <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#9AA59F]">
                            Company
                          </p>

                          <p className="mt-1.5 truncate text-sm font-semibold text-[#34413B]">
                            {emailDetails.company ||
                              app.company ||
                              "Not available"}
                          </p>

                        </div>


                        <div className="bg-[#F8FAF9] px-5 py-4">

                          <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#9AA59F]">
                            Role
                          </p>

                          <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-[#34413B]">
                            {emailDetails.role_title ||
                              app.role_title ||
                              "Unknown role"}
                          </p>

                        </div>


                        <div className="bg-[#F8FAF9] px-5 py-4">

                          <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#9AA59F]">
                            Detected status
                          </p>

                          <span className="mt-2 inline-flex rounded-full bg-white px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-emerald-700 shadow-sm ring-1 ring-inset ring-emerald-100">
                            {formatClassification(
                              emailDetails.classification
                            )}
                          </span>

                        </div>


                        <div className="bg-[#F8FAF9] px-5 py-4">

                          <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#9AA59F]">
                            Received
                          </p>

                          <p className="mt-1.5 text-sm font-semibold text-[#34413B]">
                            {formatEmailDate(
                              emailDetails.received_at ||
                                emailDetails.date
                            )}
                          </p>

                        </div>

                      </div>

                    </div>


                    {/* MESSAGE */}

                    <div className="mt-5 overflow-hidden rounded-2xl border border-[#E1E8E4] bg-white">

                      <div className="flex items-center justify-between border-b border-[#E8EEEB] bg-[#F8FAF9] px-5 py-3">

                        <div className="flex items-center gap-2">

                          <Mail
                            size={12}
                            className="text-[#78857F]"
                          />

                          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#66736D]">
                            Email content
                          </span>

                        </div>

                        {emailDetails.gmail_url && (
                          <a
                            href={emailDetails.gmail_url}
                            target="_blank"
                            rel="noreferrer"
                            className="hidden items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-emerald-700 hover:text-emerald-900 sm:inline-flex"
                          >
                            View original
                            <ExternalLink size={10} />
                          </a>
                        )}

                      </div>

                      <div className="max-h-[620px] overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">

                        <article className="mx-auto max-w-[760px]">

                          <div className="whitespace-pre-wrap break-words text-[14px] leading-7 text-[#3F4C46]">
                            {renderEmailBody(
                              emailDetails.body ||
                                emailDetails.snippet ||
                                "This email does not contain readable text."
                            )}
                          </div>

                        </article>

                      </div>

                    </div>


                    {/* FOOTER ACTIONS */}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                      <div className="flex items-center gap-2 text-[10px] text-[#9AA59F]">

                        <Clock3 size={11} />

                        <span>
                          Received{" "}
                          {formatEmailDate(
                            emailDetails.received_at ||
                              emailDetails.date
                          )}
                        </span>

                      </div>

                      <div className="flex items-center gap-2">

                        {emailDetails.to && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyEmail(
                                emailDetails.to
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5E1] bg-white px-3 py-2 text-[9px] font-bold uppercase tracking-[0.1em] text-[#66736D] transition-all hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <Copy size={11} />
                            Copy recipient
                          </button>
                        )}

                        {emailDetails.gmail_url && (
                          <a
                            href={emailDetails.gmail_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5E1] bg-white px-3 py-2 text-[9px] font-bold uppercase tracking-[0.1em] text-[#66736D] transition-all hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <ExternalLink size={11} />
                            Open original
                          </a>
                        )}

                      </div>

                    </div>

                  </div>

                )}

              </div>

            </section>


            {/* ==================================================
                NOTES
            ================================================== */}

            <section className="overflow-hidden rounded-[26px] border border-[#DCE5E1] bg-white shadow-[0_12px_40px_rgba(23,35,31,0.06)]">

              {/* header */}

              <div className="border-b border-[#E8EEEB] px-6 py-5 sm:px-7">

                <div className="flex items-center justify-between gap-4">

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">

                      <StickyNote
                        size={17}
                        className="text-emerald-600"
                      />

                    </div>

                    <div>

                      <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#17201D]">
                        Notes &amp; Context
                      </h2>

                      <p className="mt-0.5 text-[11px] text-[#87938E]">
                        Keep important information about this opportunity.
                      </p>

                    </div>

                  </div>


                  <span className="hidden rounded-lg bg-[#F3F6F4] px-2.5 py-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-[#78857F] sm:inline-flex">
                    {notes.length}{" "}
                    {notes.length === 1 ? "Note" : "Notes"}
                  </span>

                </div>

              </div>


              {/* notes list */}

              <div className="px-6 py-6 sm:px-7">

                {notes.length === 0 ? (

                  <div className="rounded-2xl border border-dashed border-[#DCE5E1] bg-[#F8FAF9] px-6 py-9 text-center">

                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">

                      <StickyNote
                        size={19}
                        className="text-[#A0ABA6]"
                      />

                    </div>

                    <p className="mt-4 text-sm font-semibold text-[#34413B]">
                      No notes yet
                    </p>

                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-[#87938E]">
                      Add recruiter details, referral information,
                      follow-up reminders, salary discussions, or
                      anything else you want to remember.
                    </p>

                  </div>

                ) : (

                  <div className="space-y-3">

                    {notes.map((n, index) => (

                      <div
                        key={n.id}
                        className="group rounded-2xl border border-[#E1E8E4] bg-[#F8FAF9] p-4 transition-all hover:border-emerald-200 hover:bg-emerald-50/30"
                      >

                        <div className="flex gap-3">

                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[8px] font-bold text-[#008F76] shadow-sm">
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <p className="whitespace-pre-wrap text-sm leading-6 text-[#4F5D57]">
                            {n.content}
                          </p>

                        </div>

                      </div>

                    ))}

                  </div>

                )}


                {/* =================================================
                    ADD NOTE
                ================================================= */}

                <form
                  onSubmit={handleAddNote}
                  className="mt-7 border-t border-[#E8EEEB] pt-6"
                >

                  <div className="mb-3 flex items-center justify-between">

                    <label className="text-xs font-bold uppercase tracking-[0.12em] text-[#52615B]">
                      Add a note
                    </label>

                    <span className="text-[10px] text-[#9AA59F]">
                      Private to your workspace
                    </span>

                  </div>


                  <textarea
                    value={newNote}
                    onChange={(e) =>
                      setNewNote(e.target.value)
                    }
                    rows={4}
                    placeholder="Recruiter contact, referral info, follow-up reminders, salary discussed, etc."
                    className="w-full resize-none rounded-2xl border border-[#DCE5E1] bg-[#F8FAF9] px-4 py-3.5 text-sm leading-6 text-[#17201D] outline-none transition-all placeholder:text-[#A0AAA5] focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />


                  <div className="mt-3 flex justify-end">

                    <button
                      type="submit"
                      disabled={saving || !newNote.trim()}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#17231F] px-4 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition-all hover:bg-[#008F76] disabled:cursor-not-allowed disabled:opacity-40"
                    >

                      {saving ? (
                        <Loader2
                          size={13}
                          className="animate-spin"
                        />
                      ) : (
                        <Plus size={14} />
                      )}

                      {saving ? "Saving..." : "Add Note"}

                    </button>

                  </div>

                </form>

              </div>

            </section>

          </main>


          {/* ====================================================
              RIGHT COLUMN
          ==================================================== */}

          <aside className="flex flex-col gap-6">


            {/* ==================================================
                RESUME + ATS
            ================================================== */}

            <section className="rounded-[26px] border border-[#DCE5E1] bg-white p-6 shadow-[0_12px_40px_rgba(23,35,31,0.06)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50"><FileText size={17} className="text-blue-600" /></div>
                <div><h2 className="text-sm font-semibold text-[#17201D]">Resume & ATS</h2><p className="mt-0.5 text-[10px] text-[#87938E]">Select the resume used for this application and analyze it against the job description.</p></div>
              </div>
              <div className="mt-5 space-y-5">
                <div>
                  <label className="mb-2 block text-[9px] font-bold uppercase tracking-[0.13em] text-[#66736D]">JobTrack Resume</label>
                  <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} disabled={loadingResumes} className="h-11 w-full rounded-xl border border-[#DCE5E1] bg-[#F8FAF9] px-3.5 text-xs text-[#17201D] outline-none focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10">
                    <option value="">Select a saved resume</option>
                    {resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.title || `Resume #${resume.id}`}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-[9px] font-bold uppercase tracking-[0.13em] text-[#66736D]">Job Description</label>
                  <textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder="Paste the job description here..." rows={7} className="w-full resize-y rounded-xl border border-[#DCE5E1] bg-[#F8FAF9] px-3.5 py-3 text-xs leading-5 text-[#17201D] outline-none placeholder:text-[#A0AAA5] focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10" />
                </div>
                <div>
                  <label className="mb-2 block text-[9px] font-bold uppercase tracking-[0.13em] text-[#66736D]">Existing Resume Link <span className="font-normal normal-case tracking-normal">(optional)</span></label>
                  <div className="relative"><input type="url" value={resumeUrl} onChange={(e) => setResumeUrl(e.target.value)} placeholder="https://drive.google.com/..." className="h-11 w-full rounded-xl border border-[#DCE5E1] bg-[#F8FAF9] px-3.5 pr-10 text-xs text-[#17201D] outline-none placeholder:text-[#A0AAA5] focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10" /><Link2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9AA59F]" /></div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handleSaveResume} disabled={savingResume} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#DCE5E1] bg-white px-4 text-xs font-bold text-[#17201D] hover:bg-[#F8FAF9] disabled:opacity-50">{savingResume ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />} Save Application Resume</button>
                  <button type="button" onClick={handleAnalyzeForApplication} disabled={savingResume || !resumeId || jobDescription.trim().length < 80} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#168B7D] px-4 text-xs font-bold text-white hover:bg-[#117468] disabled:cursor-not-allowed disabled:opacity-50"><Sparkles size={14} /> Analyze & Tailor Resume</button>
                </div>
                {latestAts && <div className="rounded-xl border border-[#DCE5E1] bg-[#F8FBFA] px-4 py-3"><div className="flex items-center justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#66736D]">Latest ATS score</p><p className="mt-1 text-xs text-[#87938E]">Saved in ATS history</p></div><span className="text-2xl font-black text-[#168B7D]">{latestAts.score}%</span></div></div>}
                {resumeUrl && <a href={resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-700 hover:text-emerald-800">Open Resume Link <ExternalLink size={11} /></a>}
              </div>
            </section>


            {/* ==================================================
                ACTIONS
            ================================================== */}

            <section className="rounded-[26px] border border-[#DCE5E1] bg-white p-6 shadow-[0_12px_40px_rgba(23,35,31,0.06)]">

              <div className="flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">

                  <Sparkles
                    size={17}
                    className="text-emerald-600"
                  />

                </div>

                <div>

                  <h2 className="text-sm font-semibold text-[#17201D]">
                    Actions
                  </h2>

                  <p className="mt-0.5 text-[10px] text-[#87938E]">
                    Move this application forward
                  </p>

                </div>

              </div>


              <div className="mt-5 space-y-3">

                <button
                  type="button"
                  onClick={() => onPrep(app)}
                  className="group flex w-full items-center justify-between rounded-xl border border-[#DCE5E1] bg-[#F8FAF9] px-4 py-3.5 text-left transition-all hover:border-emerald-300 hover:bg-emerald-50"
                >

                  <div className="flex items-center gap-3">

                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm">

                      <Sparkles
                        size={14}
                        className="text-emerald-600"
                      />

                    </div>

                    <span className="text-xs font-semibold text-[#34413B] group-hover:text-emerald-800">
                      Interview Prep
                    </span>

                  </div>

                  <ArrowLeft
                    size={14}
                    className="rotate-180 text-[#A0AAA5] transition-transform group-hover:translate-x-1 group-hover:text-emerald-600"
                  />

                </button>


                <button
                  type="button"
                  onClick={() => onSchedule(app)}
                  className="group flex w-full items-center justify-between rounded-xl border border-[#DCE5E1] bg-[#F8FAF9] px-4 py-3.5 text-left transition-all hover:border-emerald-300 hover:bg-emerald-50"
                >

                  <div className="flex items-center gap-3">

                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm">

                      <Calendar
                        size={14}
                        className="text-emerald-600"
                      />

                    </div>

                    <span className="text-xs font-semibold text-[#34413B] group-hover:text-emerald-800">
                      Schedule Interview
                    </span>

                  </div>

                  <ArrowLeft
                    size={14}
                    className="rotate-180 text-[#A0AAA5] transition-transform group-hover:translate-x-1 group-hover:text-emerald-600"
                  />

                </button>

              </div>

            </section>


            {/* ==================================================
                APPLICATION STATUS
            ================================================== */}

            <section className="relative overflow-hidden rounded-[26px] bg-[#17231F] p-6 text-white shadow-[0_18px_50px_rgba(23,35,31,0.18)]">

              <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-400/10 blur-[60px]" />

              <div className="relative">

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">

                    <CheckCircle2
                      size={17}
                      className="text-emerald-300"
                    />

                  </div>

                  <div>

                    <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                      Current Status
                    </p>

                    <h2 className="mt-1 text-sm font-semibold">
                      {status.label}
                    </h2>

                  </div>

                </div>


                <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10">

                  <div
                    className={`h-full rounded-full transition-all ${
                      app.status === "interested"
                        ? "w-1/5 bg-violet-400"
                        : app.status === "applied"
                        ? "w-2/5 bg-blue-400"
                        : app.status ===
                          "interview_scheduled"
                        ? "w-3/5 bg-amber-400"
                        : app.status === "offer"
                        ? "w-full bg-emerald-400"
                        : "w-1/5 bg-rose-400"
                    }`}
                  />

                </div>


                <p className="mt-4 text-[10px] leading-5 text-white/50">
                  Keep your application status updated so your
                  career activity stays accurate.
                </p>

              </div>

            </section>


          </aside>

        </div>

      </div>

    </div>
  );
}

export default TrackerDetail;