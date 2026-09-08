import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import client from "../api/client";
import {
  FileText,
  Sparkles,
  ScanSearch,
  Plus,
  ArrowRight,
  Upload,
  Target,
  TrendingUp,
  BriefcaseBusiness,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronRight,
  RefreshCw,
  Trash2,
} from "lucide-react";

const ANALYSIS_STORAGE_KEY = "jobtrack_ats_analysis";

const STOP_WORDS = new Set([
  "about", "above", "after", "again", "against", "all", "also", "and", "any",
  "are", "been", "before", "being", "below", "between", "both", "but", "can",
  "could", "did", "does", "doing", "down", "during", "each", "few", "for",
  "from", "further", "had", "has", "have", "having", "here", "hers", "him",
  "himself", "his", "how", "into", "its", "itself", "just", "more", "most",
  "myself", "nor", "not", "now", "off", "once", "only", "other", "our", "ours",
  "ourselves", "out", "over", "own", "same", "she", "should", "some", "such",
  "than", "that", "their", "theirs", "them", "themselves", "then", "there", "these",
  "they", "this", "those", "through", "too", "under", "until", "very", "was", "were",
  "what", "when", "where", "which", "while", "who", "whom", "why", "will", "with",
  "would", "you", "your", "yours", "yourself", "yourselves", "the", "a", "an", "to",
  "of", "in", "on", "at", "as", "by", "or", "is", "be", "we", "i", "me", "my",
  "do", "does", "did", "using", "use", "work", "working", "role", "team", "job",
  "looking", "required", "requirements", "responsibilities", "experience", "skills",
  "candidate", "company", "position", "years", "year", "including", "etc",
]);

const COMMON_SKILLS = [
  "python", "java", "javascript", "typescript", "react", "angular", "vue", "node.js",
  "node", "django", "flask", "fastapi", "spring", "sql", "mysql", "postgresql",
  "mongodb", "redis", "aws", "azure", "gcp", "docker", "kubernetes", "git", "github",
  "rest api", "rest apis", "graphql", "html", "css", "tailwind", "figma", "excel",
  "power bi", "tableau", "powerpoint", "word", "machine learning", "deep learning",
  "data analysis", "data analytics", "data visualization", "statistics", "pandas", "numpy",
  "scikit-learn", "tensorflow", "pytorch", "nlp", "artificial intelligence", "ai",
  "generative ai", "llm", "openai", "gemini", "communication", "leadership", "agile",
  "scrum", "project management", "product management", "sales", "marketing", "seo",
  "customer service", "recruiting", "recruitment", "financial analysis", "accounting",
];

const normalize = (value = "") =>
  value
    .toLowerCase()
    .replace(/[•·]/g, " ")
    .replace(/[^a-z0-9+#.\-/ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const resumeToText = (resume) => {
  if (!resume) return "";

  const data = resume.data || resume;
  const personal = data.personal || {};
  const arrays = [
    ...(data.education || []),
    ...(data.experience || []),
    ...(data.projects || []),
  ];

  return normalize(
    [
      data.resumeTitle,
      personal.fullName,
      personal.jobTitle,
      personal.email,
      personal.location,
      personal.linkedin,
      personal.portfolio,
      personal.github,
      data.summary,
      data.skills,
      data.certifications,
      data.achievements,
      ...arrays.flatMap((item) => Object.values(item || {})),
    ]
      .filter(Boolean)
      .join(" ")
  );
};

const extractKeywords = (text) => {
  const normalized = normalize(text);
  const found = new Set();

  COMMON_SKILLS.forEach((skill) => {
    if (normalized.includes(normalize(skill))) found.add(skill);
  });

  const words = normalized
    .split(" ")
    .map((word) => word.replace(/^[./#+-]+|[./#+-]+$/g, ""))
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word))
    .filter((word) => !/^\d+$/.test(word));

  const frequencies = new Map();
  words.forEach((word) => {
    frequencies.set(word, (frequencies.get(word) || 0) + 1);
  });

  [...frequencies.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 35)
    .forEach(([word]) => found.add(word));

  return [...found].slice(0, 60);
};

const getScoreTone = (score) => {
  if (score >= 80) return { label: "Strong match", className: "text-[#168B7D]", bg: "bg-[#EAF5F2]" };
  if (score >= 60) return { label: "Good start", className: "text-[#B8925A]", bg: "bg-[#F1E6D2]" };
  return { label: "Needs improvement", className: "text-[#B94A48]", bg: "bg-[#FCEDEC]" };
};

function ResumeATS() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const applicationId = searchParams.get("application");
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [tailoring, setTailoring] = useState(false);
  const [savingTailored, setSavingTailored] = useState(false);
  const [tailoredResume, setTailoredResume] = useState(null);
  const [error, setError] = useState("");
  const [applicationContext, setApplicationContext] = useState(null);
  const [atsHistory, setAtsHistory] = useState([]);
  const [loadingApplication, setLoadingApplication] = useState(false);
  const [isImportingResume, setIsImportingResume] = useState(false);
  const [importResumeError, setImportResumeError] = useState("");

  const importResumeInputRef = useRef(null);

  const selectedResume = useMemo(
    () => resumes.find((resume) => String(resume.id) === String(selectedResumeId)) || null,
    [resumes, selectedResumeId]
  );

  const handleCreateResume = () => navigate("/resume-ats/create");

  const handleResumeSelection = (resumeId) => {
    const nextResumeId = String(resumeId);

    // A score belongs to the resume + Job Description that produced it.
    // Changing resumes must never keep showing the previous result.
    if (nextResumeId !== String(selectedResumeId)) {
      setSelectedResumeId(nextResumeId);
      setAnalysis(null);
      setJobDescription("");
      setTailoredResume(null);
      localStorage.removeItem(ANALYSIS_STORAGE_KEY);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadApplication = async () => {
      if (!applicationId) return;
      setLoadingApplication(true);
      try {
        const response = await client.get(`/applications/${applicationId}/`);
        if (!cancelled) {
          const application = response.data;
          setApplicationContext(application);
          if (application.selected_resume) setSelectedResumeId(String(application.selected_resume));

          try {
            const atsResponse = await client.get(`/ats-analyses/?application=${applicationId}`);
            const history = Array.isArray(atsResponse.data) ? atsResponse.data : atsResponse.data?.results || [];
            if (!cancelled) {
              setAtsHistory(history);
              if (history[0]) {
                setAnalysis(history[0]);
                setJobDescription(history[0].job_description || "");
              }
            }
          } catch {
            // No prior ATS scan is normal.
          }
        }
      } catch {
        if (!cancelled) setError("Could not load the selected application.");
      } finally {
        if (!cancelled) setLoadingApplication(false);
      }
    };

    const loadResumes = async () => {
      setLoadingResumes(true);
      setError("");

      try {
        const response = await client.get("/resumes/");
        const items = Array.isArray(response.data)
          ? response.data
          : response.data?.results || [];

        if (!cancelled) {
          setResumes(items);
          if (items.length && !applicationId) setSelectedResumeId(String(items[0].id));
        }
      } catch (requestError) {
        if (!cancelled) {
          setError("Could not load your saved resumes. Please make sure you are logged in.");
        }
      } finally {
        if (!cancelled) setLoadingResumes(false);
      }
    };

    loadResumes();
    loadApplication();

    // ATS results are intentionally page/session state.
    // A fresh visit or browser refresh starts with no previous score.
    localStorage.removeItem(ANALYSIS_STORAGE_KEY);

    return () => {
      cancelled = true;
    };
  }, []);

  const analyzeResume = async () => {
    if (!selectedResume) {
      setError("Create or select a resume before running the ATS scan.");
      return;
    }

    if (jobDescription.trim().length < 80) {
      setError("Paste a complete Job Description before running the AI ATS scan.");
      return;
    }

    setAnalyzing(true);
    setError("");

    try {
      const response = await client.post("/resumes/ai-ats/", {
        resume_id: selectedResume.id,
        job_description: jobDescription.trim(),
        ...(applicationId ? { application_id: Number(applicationId) } : {}),
      });

      const result = response.data;

      setAnalysis(result);
      setAtsHistory((current) => [result, ...current]);

      if (applicationId) {
        const score = Number(result?.overall_score ?? result?.score ?? 0);
        setApplicationContext((current) => ({
          ...(current || {}),
          selected_resume: selectedResume.id,
          selected_resume_title: selectedResume.title,
          latest_ats_score: score,
        }));
      }

      // Do not persist ATS results. They are specific to this testing session.
      localStorage.removeItem(ANALYSIS_STORAGE_KEY);
    } catch (requestError) {
      const message =
        requestError.response?.data?.detail ||
        "AI ATS analysis failed. Make sure the Django server and Gemini API are configured.";

      setError(message);
    } finally {
      setAnalyzing(false);
    }
  };

  const clearAnalysis = () => {
    setAnalysis(null);
    setJobDescription("");
    localStorage.removeItem(ANALYSIS_STORAGE_KEY);
  };

  const tailorResume = async () => {
    if (!selectedResume) {
      setError("Create or select a resume before tailoring it.");
      return;
    }

    if (jobDescription.trim().length < 80) {
      setError("Paste a complete Job Description before tailoring your resume.");
      return;
    }

    setTailoring(true);
    setError("");

    try {
      const response = await client.post("/resumes/ai-tailor/", {
        resume_id: selectedResume.id,
        job_description: jobDescription.trim(),
      });

      setTailoredResume(response.data?.tailored_resume || null);
    } catch (requestError) {
      const message =
        requestError.response?.data?.detail ||
        "AI resume tailoring failed. Please try again.";
      setError(message);
    } finally {
      setTailoring(false);
    }
  };

  const saveTailoredResume = async () => {
    if (!tailoredResume) return;

    setSavingTailored(true);
    setError("");

    try {
      const title = tailoredResume.resumeTitle || `${selectedResume?.title || "Resume"} - Tailored`;
      const response = await client.post("/resumes/", {
        title,
        data: tailoredResume,
      });

      const saved = response.data;
      setResumes((current) => [saved, ...current]);
      setSelectedResumeId(String(saved.id));
      setTailoredResume(null);

      // Open the newly saved tailored version directly in the Resume Builder
      // so the user can manually review/edit every section before downloading.
      navigate(`/resume-ats/create?resume=${saved.id}`);
    } catch (requestError) {
      const message =
        requestError.response?.data?.detail ||
        "Could not save the tailored resume.";
      setError(message);
    } finally {
      setSavingTailored(false);
    }
  };

  const scoreTone = getScoreTone(analysis?.score || 0);

  const refreshResumes = async () => {
    setLoadingResumes(true);
    setError("");
    try {
      const response = await client.get("/resumes/");
      const items = Array.isArray(response.data) ? response.data : response.data?.results || [];
      setResumes(items);

      if (items.length) {
        const currentResumeStillExists = items.some(
          (item) => String(item.id) === String(selectedResumeId)
        );

        if (!currentResumeStillExists) {
          setSelectedResumeId(String(items[0].id));
        }
      } else {
        setSelectedResumeId("");
      }

      // Explicit refresh starts a clean ATS testing state.
      setAnalysis(null);
      setJobDescription("");
      setTailoredResume(null);
      localStorage.removeItem(ANALYSIS_STORAGE_KEY);
    } catch {
      setError("Could not refresh your resumes.");
    } finally {
      setLoadingResumes(false);
    }
  };


  const importResumeForATS = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setIsImportingResume(true);
    setImportResumeError("");
    setError("");

    try {
      const extension = file.name.toLowerCase().split(".").pop();

      if (!["pdf", "docx"].includes(extension)) {
        throw new Error("Please choose a PDF or DOCX resume.");
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error("Resume file must be 10 MB or smaller.");
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("save_to_library", "true");

      const response = await client.post(
        "/resumes/import/",
        formData
      );

      const savedResume = response.data?.resume;

      if (!savedResume?.id) {
        throw new Error(
          "The resume was imported but could not be added to your resume library."
        );
      }

      setResumes((current) => [
        savedResume,
        ...current.filter(
          (item) => String(item.id) !== String(savedResume.id)
        ),
      ]);

      setSelectedResumeId(String(savedResume.id));
      setAnalysis(null);
      setJobDescription("");
    } catch (requestError) {
      const message =
        requestError?.response?.data?.detail ||
        requestError?.message ||
        "Could not import this resume. Please try again.";

      setImportResumeError(message);
    } finally {
      setIsImportingResume(false);

      if (importResumeInputRef.current) {
        importResumeInputRef.current.value = "";
      }
    }
  };

  return (
    <main className="min-h-[calc(100vh-72px)] bg-white px-6 py-7 lg:px-8">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B2A4A] text-white">
                <FileText size={18} strokeWidth={1.8} />
              </div>
              <span className="text-sm font-semibold uppercase tracking-[0.16em] text-[#B8925A]">
                Resume & ATS
              </span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#1B2A4A] sm:text-4xl">
              Build a resume that gets noticed.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#7A7266] sm:text-base">
              Create ATS-friendly resumes, analyze job descriptions, and tailor your resume for every opportunity with AI.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate("/resume-ats/my-resumes")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D9D0C3] bg-white px-5 text-sm font-semibold text-[#1B2A4A] shadow-sm transition hover:bg-[#F8F8F8]"
            >
              <FileText size={17} /> My Resumes
            </button>

            <button
              type="button"
              onClick={handleCreateResume}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1B2A4A] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14213A]"
            >
              <Plus size={18} /> Create Resume
            </button>
          </div>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#E3DACB] bg-white p-5 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
            <p className="text-sm font-medium text-[#7A7266]">My Resumes</p>
            <p className="mt-2 text-3xl font-semibold text-[#1B2A4A]">{resumes.length}</p>
            <p className="mt-4 text-xs text-[#9A9185]">Saved to your JobTrack account</p>
          </div>
          <div className="rounded-2xl border border-[#E3DACB] bg-white p-5 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
            <p className="text-sm font-medium text-[#7A7266]">Current ATS Score</p>
            <p className="mt-2 text-3xl font-semibold text-[#1B2A4A]">{analysis ? `${analysis.score}%` : "—"}</p>
            <p className="mt-4 text-xs text-[#9A9185]">Based on the selected Job Description</p>
          </div>
          <div className="rounded-2xl border border-[#E3DACB] bg-white p-5 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
            <p className="text-sm font-medium text-[#7A7266]">Keywords Matched</p>
            <p className="mt-2 text-3xl font-semibold text-[#1B2A4A]">{analysis ? `${analysis.matched_keywords?.length || 0}/${(analysis.matched_keywords?.length || 0) + (analysis.missing_keywords?.length || 0)}` : "—"}</p>
            <p className="mt-4 text-xs text-[#9A9185]">Job-specific keyword coverage</p>
          </div>
          <div className="rounded-2xl border border-[#E3DACB] bg-white p-5 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
            <p className="text-sm font-medium text-[#7A7266]">Missing Keywords</p>
            <p className="mt-2 text-3xl font-semibold text-[#1B2A4A]">{analysis ? (analysis.missing_keywords?.length || 0) : "—"}</p>
            <p className="mt-4 text-xs text-[#9A9185]">Potential improvements to review</p>
          </div>
        </div>

        <section className="relative mb-8 overflow-hidden rounded-3xl border border-[#E3DACB] bg-white p-6 shadow-[0_15px_45px_rgba(27,42,74,0.08)] sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-[#F0E8DC]" />
          <div className="pointer-events-none absolute -bottom-32 right-20 h-72 w-72 rounded-full border border-[#F0E8DC]" />
          <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E3DACB] bg-[#FCFBF8] px-3 py-1.5 text-xs font-semibold text-[#B8925A]">
                <Sparkles size={14} /> ATS Analysis is now live
              </div>
              <h2 className="max-w-2xl text-2xl font-semibold leading-tight text-[#1B2A4A] sm:text-3xl">
                Compare your resume against the exact job you want.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-[#6F685E] sm:text-base">
                Select a saved resume, paste the employer's Job Description, and get a transparent score based on keyword coverage, resume sections, and content completeness.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button type="button" onClick={handleCreateResume} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#1B2A4A] transition hover:bg-[#F1E6D2]">
                  <Sparkles size={17} /> Build or edit resume <ArrowRight size={16} />
                </button>
                <button type="button" onClick={() => document.getElementById("ats-analyzer")?.scrollIntoView({ behavior: "smooth" })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D9D0C3] bg-white px-5 text-sm font-semibold text-[#1B2A4A] transition hover:bg-[#F8F4ED]">
                  <ScanSearch size={17} /> Check ATS Score
                </button>
              </div>
            </div>
            <div className="rounded-2xl border border-[#E3DACB] bg-[#FCFBF8] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B8925A]">How it works</p>
              <div className="mt-5 space-y-4">
                {["Select your saved resume", "Paste the Job Description", "Get score, matches and gaps"].map((step, index) => (
                  <div key={step} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1E6D2] text-[#1B2A4A]">
                      {index === 0 ? <FileText size={15} /> : index === 1 ? <Target size={15} /> : <TrendingUp size={15} />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1B2A4A]">{step}</p>
                      <p className="mt-1 text-xs leading-5 text-[#9A9185]">
                        {index === 0 ? "Use any resume already saved in JobTrack." : index === 1 ? "Copy the requirements directly from the job posting." : "See exactly what is matched and what needs attention."}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="ats-analyzer" className="mb-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-2xl border border-[#E3DACB] bg-white p-6 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B8925A]">Step 1</p>
                <h2 className="mt-1 text-xl font-semibold text-[#1B2A4A]">Choose a resume</h2>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={importResumeInputRef}
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={importResumeForATS}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => importResumeInputRef.current?.click()}
                  disabled={isImportingResume}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D9D0C3] px-3 text-xs font-semibold text-[#1B2A4A] hover:bg-[#F8F8F8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Upload size={14} className={isImportingResume ? "animate-pulse" : ""} />
                  {isImportingResume ? "Importing..." : "Import"}
                </button>

                <button
                  type="button"
                  onClick={refreshResumes}
                  disabled={loadingResumes || isImportingResume}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D9D0C3] px-3 text-xs font-semibold text-[#1B2A4A] hover:bg-[#F8F8F8] disabled:opacity-50"
                >
                  <RefreshCw size={14} className={loadingResumes ? "animate-spin" : ""} /> Refresh
                </button>
              </div>
            </div>

            {loadingResumes ? (
              <div className="mt-6 rounded-xl bg-[#F8F8F8] p-5 text-sm text-[#7A7266]">Loading your saved resumes...</div>
            ) : resumes.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[#D8CDBD] bg-[#FCFBF8] p-6 text-center">
                <FileText className="mx-auto text-[#B8925A]" size={28} />
                <p className="mt-3 text-sm font-semibold text-[#1B2A4A]">No saved resumes yet</p>
                <p className="mt-1 text-xs leading-5 text-[#7A7266]">Create a resume, or import an existing PDF/DOCX using Import above. It will appear here automatically.</p>
                <button type="button" onClick={handleCreateResume} className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#1B2A4A] px-4 text-xs font-semibold text-white hover:bg-[#14213A]">
                  <Plus size={15} /> Create Resume
                </button>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {resumes.map((resume) => {
                  const active = String(resume.id) === String(selectedResumeId);
                  return (
                    <button key={resume.id} type="button" onClick={() => handleResumeSelection(resume.id)} className={`w-full rounded-xl border p-4 text-left transition ${active ? "border-[#1B2A4A] bg-[#EEF1F8]" : "border-[#E3DACB] bg-white hover:border-[#B8925A]"}`}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1B2A4A]">{resume.title || "My Resume"}</p>
                          <p className="mt-1 text-xs text-[#7A7266]">Updated {new Date(resume.updated_at).toLocaleDateString()}</p>
                        </div>
                        <ChevronRight size={17} className={active ? "text-[#1B2A4A]" : "text-[#B0A79A]"} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E3DACB] bg-white p-6 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B8925A]">Step 2</p>
            <h2 className="mt-1 text-xl font-semibold text-[#1B2A4A]">Paste the Job Description</h2>
            <p className="mt-2 text-sm leading-6 text-[#7A7266]">Copy the full posting from LinkedIn, Naukri, Indeed, a company careers page, or any other job board.</p>
            <textarea value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} placeholder="Paste the complete Job Description here..." className="mt-5 min-h-[270px] w-full resize-y rounded-xl border border-[#D9D0C3] bg-[#FCFBF8] p-4 text-sm leading-6 text-[#1B2A4A] outline-none transition focus:border-[#1B2A4A] focus:ring-2 focus:ring-[#1B2A4A]/10" />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#9A9185]">{jobDescription.trim() ? `${jobDescription.trim().split(/\s+/).length} words pasted` : "No Job Description yet"}</p>
              <div className="flex gap-2">
                {jobDescription && <button type="button" onClick={clearAnalysis} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D9D0C3] px-4 text-xs font-semibold text-[#7A7266] hover:bg-[#F8F8F8]"><Trash2 size={14} /> Clear</button>}
                <button type="button" onClick={analyzeResume} disabled={analyzing || !selectedResume || !jobDescription.trim()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1B2A4A] px-5 text-xs font-semibold text-white hover:bg-[#14213A] disabled:cursor-not-allowed disabled:opacity-50">
                  {analyzing ? <RefreshCw size={15} className="animate-spin" /> : <ScanSearch size={15} />}
                  {analyzing ? "Analyzing..." : "Analyze ATS"}
                </button>
                <button type="button" onClick={tailorResume} disabled={tailoring || !selectedResume || !jobDescription.trim()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#B8925A] bg-white px-5 text-xs font-semibold text-[#1B2A4A] hover:bg-[#F8F4ED] disabled:cursor-not-allowed disabled:opacity-50">
                  {tailoring ? <RefreshCw size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  {tailoring ? "Tailoring..." : "Tailor Resume"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {(error || importResumeError) && (
          <div className="mb-8 flex items-start gap-3 rounded-xl border border-[#F1C7C5] bg-[#FCEDEC] p-4 text-sm text-[#8C3634]">
            <AlertTriangle className="mt-0.5 shrink-0" size={18} />
            <span>{importResumeError || error}</span>
          </div>
        )}

        {analysis && (
          <section className="mb-8">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#168B7D]">Step 3</p>
                <h2 className="mt-1 text-xl font-semibold text-[#1B2A4A]">Your AI ATS Analysis</h2>
                <p className="mt-1 text-sm text-[#7A7266]">
                  Gemini compared your saved resume with this specific Job Description. Suggestions are based only on information already present in your resume.
                </p>
              </div>
              <div className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${scoreTone.bg} ${scoreTone.className}`}>
                <CheckCircle2 size={14} /> {scoreTone.label}
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[0.75fr_1.25fr]">
              <div className="rounded-2xl border border-[#E3DACB] bg-white p-6 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <div className={`flex h-32 w-32 shrink-0 items-center justify-center rounded-full border-[10px] border-[#EEF1F8] ${scoreTone.className}`}>
                    <div className="text-center">
                      <p className="text-3xl font-bold">{analysis.score}</p>
                      <p className="text-xs font-semibold">/ 100</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-[#1B2A4A]">ATS compatibility</p>
                    <p className="mt-2 text-sm leading-6 text-[#7A7266]">{analysis.summary || "The AI completed the comparison. Review the matches and recommendations below."}</p>
                  </div>
                </div>

                <div className="mt-7 space-y-4">
                  {[
                    ["Keyword match", analysis.keyword_score],
                    ["Experience match", analysis.experience_score],
                    ["Skills match", analysis.skills_score],
                    ["Education match", analysis.education_score],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <div className="mb-1.5 flex justify-between text-xs font-semibold text-[#7A7266]"><span>{label}</span><span>{value}%</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#EEF1F8]"><div className="h-full rounded-full bg-[#1B2A4A] transition-all" style={{ width: `${value}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-[#D6EAE6] bg-[#F8FCFB] p-6">
                  <div className="flex items-center gap-2 text-[#168B7D]"><CheckCircle2 size={18} /><h3 className="font-semibold">Matched keywords</h3></div>
                  <p className="mt-2 text-xs text-[#7A7266]">Important terms the AI found in both the Job Description and your resume.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {analysis.matched_keywords?.length ? analysis.matched_keywords.map((keyword) => <span key={keyword} className="rounded-full border border-[#CDE2DD] bg-white px-2.5 py-1 text-xs font-medium text-[#168B7D]">{keyword}</span>) : <span className="text-xs text-[#9A9185]">No strong matches found yet.</span>}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#F1D6D4] bg-[#FFF9F8] p-6">
                  <div className="flex items-center gap-2 text-[#B94A48]"><XCircle size={18} /><h3 className="font-semibold">Missing keywords</h3></div>
                  <p className="mt-2 text-xs text-[#7A7266]">Review these terms before adding anything. Only add skills you genuinely have.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {analysis.missing_keywords?.length ? analysis.missing_keywords.map((keyword) => <span key={keyword} className="rounded-full border border-[#F1D6D4] bg-white px-2.5 py-1 text-xs font-medium text-[#B94A48]">{keyword}</span>) : <span className="text-xs text-[#168B7D]">No important missing keywords were identified.</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#E3DACB] bg-white p-6 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
                <div className="flex items-center gap-2"><Target className="text-[#B8925A]" size={18} /><h3 className="font-semibold text-[#1B2A4A]">Important requirements</h3></div>
                <div className="mt-4 space-y-3">
                  {analysis.important_requirements?.length ? analysis.important_requirements.map((item, index) => (
                    <div key={`${item.requirement}-${index}`} className="rounded-xl border border-[#EEE7DC] bg-[#FCFBF8] p-3">
                      <div className="flex items-start gap-2">
                        {item.matched ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#168B7D]" /> : <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#B94A48]" />}
                        <div>
                          <p className="text-sm font-semibold text-[#1B2A4A]">{item.requirement}</p>
                          {item.evidence && <p className="mt-1 text-xs leading-5 text-[#7A7266]">{item.evidence}</p>}
                        </div>
                      </div>
                    </div>
                  )) : <p className="text-sm text-[#9A9185]">No specific requirements were returned.</p>}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E3DACB] bg-white p-6 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
                <div className="flex items-center gap-2"><Sparkles className="text-[#B8925A]" size={18} /><h3 className="font-semibold text-[#1B2A4A]">Strengths</h3></div>
                <ul className="mt-4 space-y-2 text-sm leading-6 text-[#7A7266]">
                  {analysis.strengths?.length ? analysis.strengths.map((item, index) => <li key={`${item}-${index}`} className="flex gap-2"><CheckCircle2 size={16} className="mt-1 shrink-0 text-[#168B7D]" /><span>{item}</span></li>) : <li>No strengths were returned.</li>}
                </ul>
              </div>
            </div>

            {applicationId && atsHistory.length > 0 && (
              <div className="mt-5 rounded-2xl border border-[#E3DACB] bg-white p-6 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-[#1B2A4A]">ATS scan history</h3>
                    <p className="mt-1 text-xs text-[#7A7266]">Previous scans for this application and resume.</p>
                  </div>
                  <TrendingUp size={18} className="text-[#B8925A]" />
                </div>
                <div className="mt-4 space-y-2">
                  {atsHistory.slice(0, 6).map((item, index) => (
                    <div key={item.id || `${item.created_at || "scan"}-${index}`} className="flex items-center justify-between rounded-xl border border-[#EEE7DC] bg-[#FCFBF8] px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold text-[#1B2A4A]">Scan {atsHistory.length - index}</p>
                        <p className="mt-0.5 text-[11px] text-[#8A8175]">{item.created_at ? new Date(item.created_at).toLocaleString() : "Latest scan"}</p>
                      </div>
                      <span className={`text-lg font-black ${Number(item.score) >= 80 ? "text-[#168B7D]" : Number(item.score) >= 60 ? "text-[#B8925A]" : "text-[#B94A48]"}`}>{item.score}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 rounded-2xl border border-[#E3DACB] bg-white p-6 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
              <div className="flex items-center gap-2"><Sparkles className="text-[#B8925A]" size={19} /><h3 className="font-semibold text-[#1B2A4A]">AI improvement plan</h3></div>
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {analysis.improvements?.length ? analysis.improvements.map((item, index) => <li key={`${item}-${index}`} className="rounded-xl bg-[#FCFBF8] p-3 text-sm leading-6 text-[#6F685E]">{item}</li>) : <li className="text-sm text-[#9A9185]">No additional improvements were returned.</li>}
              </ul>
            </div>

            {analysis.bullet_suggestions?.length > 0 && (
              <div className="mt-5 rounded-2xl border border-[#D9E4F2] bg-[#F8FAFD] p-6">
                <div className="flex items-center gap-2"><Sparkles className="text-[#1B2A4A]" size={19} /><h3 className="font-semibold text-[#1B2A4A]">Suggested wording improvements</h3></div>
                <p className="mt-2 text-xs leading-5 text-[#7A7266]">These suggestions improve relevance without inventing new experience. Review before applying them.</p>
                <div className="mt-4 space-y-4">
                  {analysis.bullet_suggestions.map((item, index) => (
                    <div key={`${item.section}-${index}`} className="rounded-xl border border-[#E0E7F0] bg-white p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B8925A]">{item.section || "Resume"}</p>
                      {item.current && <p className="mt-2 text-xs leading-5 text-[#9A9185]"><span className="font-semibold text-[#7A7266]">Current:</span> {item.current}</p>}
                      <p className="mt-2 text-sm font-medium leading-6 text-[#1B2A4A]"><span className="text-[#168B7D]">Suggested:</span> {item.suggestion}</p>
                      {item.reason && <p className="mt-2 text-xs leading-5 text-[#7A7266]">{item.reason}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {tailoredResume && (
          <section className="mb-8 rounded-2xl border border-[#E3DACB] bg-white p-6 shadow-[0_8px_30px_rgba(27,42,74,0.04)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B8925A]">AI Tailored Version</p>
                <h2 className="mt-1 text-xl font-semibold text-[#1B2A4A]">Your job-specific resume is ready</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-[#7A7266]">
                  Review the AI changes before saving. The AI was instructed to preserve your real experience and never invent qualifications.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTailoredResume(null)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Discard
                </button>
                <button type="button" onClick={saveTailoredResume} disabled={savingTailored} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1B2A4A] px-4 text-xs font-semibold text-white hover:bg-[#14213A] disabled:opacity-50">
                  <FileText size={15} /> {savingTailored ? "Saving..." : "Save & Edit Resume"}
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-[#E3DACB] bg-[#FCFBF8] p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B8925A]">Tailored Summary</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#4F4A43]">{tailoredResume.summary || "No summary returned."}</p>
              </div>
              <div className="rounded-xl border border-[#E3DACB] bg-[#FCFBF8] p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B8925A]">Prioritized Skills</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#4F4A43]">{tailoredResume.skills || "No skills returned."}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#E3DACB] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B8925A]">Experience Changes</p>
              <div className="mt-4 space-y-4">
                {(tailoredResume.experience || []).map((item, index) => (
                  <div key={`${item.id || item.company || "experience"}-${index}`} className="rounded-xl border border-[#EEE8DE] bg-[#FCFBF8] p-4">
                    <p className="text-sm font-semibold text-[#1B2A4A]">{item.jobTitle || item.position || "Experience"}{item.company ? ` · ${item.company}` : ""}</p>
                    {item.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#5E584F]">{item.description}</p>}
                  </div>
                ))}
                {!tailoredResume.experience?.length && (
                  <p className="text-sm text-[#7A7266]">No experience entries were returned.</p>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="mb-8">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-[#1B2A4A]">Resume & ATS Tools</h2>
            <p className="mt-1 text-sm text-[#7A7266]">Your resume workflow now starts with the saved resume and ATS analysis.</p>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <button type="button" onClick={handleCreateResume} className="group rounded-2xl border border-[#E3DACB] bg-white p-6 text-left shadow-[0_8px_30px_rgba(27,42,74,0.04)] transition hover:-translate-y-0.5 hover:border-[#B8925A] hover:shadow-[0_12px_35px_rgba(27,42,74,0.08)]">
              <FileText className="text-[#1B2A4A]" size={22} />
              <h3 className="mt-5 text-lg font-semibold text-[#1B2A4A]">AI Resume Builder</h3>
              <p className="mt-2 text-sm leading-6 text-[#7A7266]">Create a professional resume and save multiple versions for different roles.</p>
              <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#B8925A]"><Sparkles size={14} /> Build and tailor</div>
            </button>

            <button type="button" onClick={() => document.getElementById("ats-analyzer")?.scrollIntoView({ behavior: "smooth" })} className="group rounded-2xl border border-[#E3DACB] bg-white p-6 text-left shadow-[0_8px_30px_rgba(27,42,74,0.04)] transition hover:-translate-y-0.5 hover:border-[#168B7D] hover:shadow-[0_12px_35px_rgba(27,42,74,0.08)]">
              <ScanSearch className="text-[#168B7D]" size={22} />
              <h3 className="mt-5 text-lg font-semibold text-[#1B2A4A]">ATS Scanner</h3>
              <p className="mt-2 text-sm leading-6 text-[#7A7266]">Compare a saved resume against a real Job Description and see the score.</p>
              <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#168B7D]"><CheckCircle2 size={14} /> Score and recommendations</div>
            </button>

            <button type="button" onClick={() => document.getElementById("ats-analyzer")?.scrollIntoView({ behavior: "smooth" })} className="group rounded-2xl border border-[#E3DACB] bg-white p-6 text-left shadow-[0_8px_30px_rgba(27,42,74,0.04)] transition hover:-translate-y-0.5 hover:border-[#B8925A] hover:shadow-[0_12px_35px_rgba(27,42,74,0.08)]">
              <Target className="text-[#B8925A]" size={22} />
              <h3 className="mt-5 text-lg font-semibold text-[#1B2A4A]">Job Description Analyzer</h3>
              <p className="mt-2 text-sm leading-6 text-[#7A7266]">Extract important terms from the posting and compare them with your resume.</p>
              <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#B8925A]"><Sparkles size={14} /> Keyword insights</div>
            </button>
          </div>
        </section>

        {resumes.length === 0 && !loadingResumes && (
          <section className="rounded-2xl border border-dashed border-[#D8CDBD] bg-white p-8 text-center sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1E6D2] text-[#B8925A]"><FileText size={25} /></div>
            <h2 className="mt-5 text-xl font-semibold text-[#1B2A4A]">Create your first resume</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#7A7266]">Once you save a resume, it will appear on this page and can be scanned against any Job Description.</p>
            <button type="button" onClick={handleCreateResume} className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1B2A4A] px-5 text-sm font-semibold text-white transition hover:bg-[#14213A]"><Plus size={16} /> Create Resume</button>
          </section>
        )}
      </div>
    </main>
  );
}

export default ResumeATS;
