import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  TrendingUp,
  Sparkles,
  Target,
  ChevronRight,
  CircleDot,
  Trophy,
  BrainCircuit,
  BarChart3,
  AlertTriangle,
  ArrowDownToLine,
  Trash2,
  X,
  Eye,
  Maximize2,
} from "lucide-react";
import client from "../api/client";

const STATUS_CONFIG = {
  interested: {
    label: "Interested",
    dot: "bg-violet-500",
    badge: "bg-violet-50 text-violet-700 border-violet-100",
  },
  applied: {
    label: "Applied",
    dot: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700 border-blue-100",
  },
  interview_scheduled: {
    label: "Interview",
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 border-amber-100",
  },
  offer: {
    label: "Offer",
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  rejected: {
    label: "Rejected",
    dot: "bg-red-500",
    badge: "bg-red-50 text-red-600 border-red-100",
  },
};

function DashboardPage() {
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copilotGoal, setCopilotGoal] = useState(null);
  const [copilotPlan, setCopilotPlan] = useState(null);
  const [copilotRole, setCopilotRole] = useState("");
  const [copilotDays, setCopilotDays] = useState(90);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotClearLoading, setCopilotClearLoading] = useState(false);
  const [copilotError, setCopilotError] = useState("");
  const [showClearPlanConfirm, setShowClearPlanConfirm] = useState(false);
  const [showCopilotPlan, setShowCopilotPlan] = useState(false);

  const [careerInsights, setCareerInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [insightsError, setInsightsError] = useState("");
  const [selectedAnalysisId, setSelectedAnalysisId] = useState(null);
  const [deletingAnalysisId, setDeletingAnalysisId] = useState(null);

  const loadApplications = () => {
    setLoading(true);

    client
      .get("/applications/")
      .then((res) => {
        const data = Array.isArray(res.data)
          ? res.data
          : res.data?.results || [];

        setApplications(data);
      })
      .catch((err) => {
        console.error("Could not load applications:", err);
        setApplications([]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const loadCopilot = async () => {
    try {
      const response = await client.get("/career/copilot/");
      const data = response.data || {};
      setCopilotGoal(data.goal || null);
      setCopilotPlan(data.plan || null);
      if (data.goal?.target_role) {
        setCopilotRole(data.goal.target_role);
      }
    } catch (err) {
      console.error("Could not load Career Copilot:", err);
    }
  };

  const loadCareerInsights = async () => {
    try {
      setInsightsLoading(true);
      setInsightsError("");

      const response = await client.get("/jobs/ai-insights/");
      setCareerInsights(response.data || null);
    } catch (err) {
      console.error("Could not load AI Career Insights:", err);
      setCareerInsights(null);
      setInsightsError(
        err?.response?.data?.detail ||
          "Could not load your AI Career Insights."
      );
    } finally {
      setInsightsLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
    loadCopilot();
    loadCareerInsights();
  }, []);

  useEffect(() => {
    const matches = careerInsights?.recent_matches || [];

    if (!matches.length) {
      setSelectedAnalysisId(null);
      return;
    }

    const selectedStillExists = matches.some(
      (match) => String(match.id) === String(selectedAnalysisId)
    );

    if (!selectedStillExists) {
      setSelectedAnalysisId(matches[0].id);
    }
  }, [careerInsights, selectedAnalysisId]);

  const selectedJobAnalysis = useMemo(() => {
    const matches = careerInsights?.recent_matches || [];
    return (
      matches.find(
        (match) => String(match.id) === String(selectedAnalysisId)
      ) || matches[0] || null
    );
  }, [careerInsights, selectedAnalysisId]);

  const deleteJobAnalysis = async (analysisId) => {
    if (!analysisId || deletingAnalysisId) return;

    const confirmed = window.confirm(
      "Delete this job analysis? This cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeletingAnalysisId(analysisId);

      await client.delete("/jobs/ai-insights/", {
        data: { analysis_id: analysisId },
      });

      setCareerInsights((current) => {
        if (!current) return current;

        const remaining = (current.recent_matches || []).filter(
          (match) => String(match.id) !== String(analysisId)
        );

        return {
          ...current,
          total_analyses: Math.max(
            Number(current.total_analyses || 0) - 1,
            0
          ),
          recent_matches: remaining,
        };
      });

      if (String(selectedAnalysisId) === String(analysisId)) {
        setSelectedAnalysisId(null);
      }
    } catch (err) {
      console.error("Could not delete job analysis:", err);
      window.alert(
        err?.response?.data?.detail ||
          "Could not delete this job analysis. Please try again."
      );
    } finally {
      setDeletingAnalysisId(null);
    }
  };

  const stats = useMemo(() => {
    const total = applications.length;

    const interviews = applications.filter(
      (app) => app.status === "interview_scheduled"
    ).length;

    const offers = applications.filter(
      (app) => app.status === "offer"
    ).length;

    const responses = applications.filter(
      (app) =>
        app.status === "interview_scheduled" ||
        app.status === "offer"
    ).length;

    const responseRate =
      total > 0 ? Math.round((responses / total) * 100) : 0;

    return {
      total,
      interviews,
      offers,
      responses,
      responseRate,
    };
  }, [applications]);

  const recentApplications = useMemo(() => {
    return [...applications]
      .sort((a, b) => {
        const dateA = new Date(
          a.created_at || a.updated_at || 0
        ).getTime();

        const dateB = new Date(
          b.created_at || b.updated_at || 0
        ).getTime();

        return dateB - dateA;
      })
      .slice(0, 5);
  }, [applications]);

  const interviewApplications = useMemo(() => {
    return applications
      .filter((app) => app.status === "interview_scheduled")
      .slice(0, 3);
  }, [applications]);

  const getInitials = (company = "") => {
    const words = company.trim().split(" ");

    if (words.length === 1) {
      return company.slice(0, 2).toUpperCase();
    }

    return words
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  };

  const generateCopilot = async (e) => {
    e.preventDefault();

    if (!copilotRole.trim()) {
      setCopilotError("Enter a target role first.");
      return;
    }

    setCopilotLoading(true);
    setCopilotError("");

    try {
      const response = await client.post("/career/copilot/", {
        target_role: copilotRole.trim(),
        days: Number(copilotDays),
      });

      setCopilotGoal(response.data?.goal || null);
      setCopilotPlan(response.data?.plan || null);
    } catch (err) {
      setCopilotError(
        err?.response?.data?.detail ||
          "Could not generate your Career Copilot plan."
      );
    } finally {
      setCopilotLoading(false);
    }
  };

  const downloadCopilotPlan = () => {
    if (!copilotPlan) return;

    const previousTitle = document.title;
    document.title = `JobTrack Career Plan - ${
      copilotGoal?.target_role || "Career Plan"
    }`;

    window.print();

    window.setTimeout(() => {
      document.title = previousTitle;
    }, 500);
  };

  const clearCopilotPlan = async () => {
    if (copilotClearLoading) return;

    setCopilotClearLoading(true);
    setCopilotError("");

    try {
      await client.delete("/career/copilot/");

      // Clear the UI only after Django confirms the saved plan was deleted.
      setCopilotPlan(null);
      setCopilotGoal(null);
      setShowCopilotPlan(false);
      setCopilotRole("");
      setShowClearPlanConfirm(false);
    } catch (err) {
      console.error("Could not clear Career Copilot plan:", err);

      setCopilotError(
        err?.response?.data?.detail ||
          err?.response?.data?.error ||
          "Could not clear your Career Copilot plan. Please try again."
      );
    } finally {
      setCopilotClearLoading(false);
    }
  };

  const getStatus = (status) => {
    return (
      STATUS_CONFIG[status] || {
        label: status?.replaceAll("_", " ") || "Unknown",
        dot: "bg-slate-400",
        badge: "bg-slate-50 text-slate-600 border-slate-100",
      }
    );
  };

  const formatDate = (date) => {
    if (!date) return "Recently added";

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) {
      return "Recently added";
    }

    return value.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <>
      <style>{`
        .jobtrack-plan-print-document {
          display: none;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 14mm;
          }

          html,
          body {
            background: white !important;
          }

          body * {
            visibility: hidden !important;
          }

          .jobtrack-plan-print-document,
          .jobtrack-plan-print-document * {
            visibility: visible !important;
          }

          .jobtrack-plan-print-document {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            color: #111827 !important;
            font-family: Arial, Helvetica, sans-serif !important;
          }

          .jobtrack-plan-print-page {
            width: 100% !important;
            max-width: 182mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: white !important;
          }

          .jobtrack-plan-print-page h1,
          .jobtrack-plan-print-page h2,
          .jobtrack-plan-print-page h3,
          .jobtrack-plan-print-page p,
          .jobtrack-plan-print-page ul {
            margin-top: 0 !important;
          }

          .jobtrack-plan-print-page .print-avoid-break {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .jobtrack-plan-print-page .print-section {
            margin-top: 18px !important;
          }

          .jobtrack-plan-print-page .print-week {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      <div className="min-h-full bg-[#f2f8f5] text-[#07152d]">
      {/* =========================================================
          PAGE BACKGROUND
      ========================================================== */}

      <div className="relative overflow-hidden">
        {/* Soft background glow */}
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-emerald-200/30 blur-3xl" />

        <div className="pointer-events-none absolute left-1/3 top-[500px] h-[400px] w-[400px] rounded-full bg-teal-100/30 blur-3xl" />

        <div className="relative mx-auto max-w-[1500px] px-6 py-7 lg:px-10">
          {/* =====================================================
              HERO
          ====================================================== */}

          <section className="relative overflow-hidden rounded-[34px] border border-white/80 bg-gradient-to-br from-white via-[#f6fffb] to-[#dff8eb] px-7 py-9 shadow-[0_20px_70px_rgba(16,65,48,0.08)] sm:px-10 sm:py-12 lg:px-14 lg:py-14 dark:border-[#27352f] dark:from-[#151c19] dark:via-[#17221f] dark:to-[#17372f]">
            {/* Decorative circles */}
            <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border border-emerald-200/40" />

            <div className="pointer-events-none absolute right-8 top-12 h-44 w-44 rounded-full border border-teal-200/30" />

            <div className="pointer-events-none absolute bottom-[-80px] right-[28%] h-52 w-52 rounded-full bg-emerald-100/40 blur-2xl" />

            <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1fr_330px]">
              <div>
                {/* Label */}
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-300/70 bg-white/80 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-700 shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]" />
                  Career overview
                </div>

                {/* Main heading */}
                <h1 className="max-w-4xl text-5xl font-semibold leading-[0.98] tracking-[-0.055em] text-[#07152d] sm:text-6xl lg:text-[76px]">
                  Your career.
                  <br />
                  <span className="text-emerald-600">
                    Always moving.
                  </span>
                </h1>

                <p className="mt-7 max-w-2xl text-base leading-7 text-slate-500 sm:text-lg">
                  Keep every application, interview and career milestone
                  organized in one intelligent workspace.
                </p>

                {/* Small status row */}
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-4 py-2 text-sm font-medium text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Career workspace active
                  </div>

                  <button
                    onClick={() => navigate("/tracker")}
                    className="group inline-flex items-center gap-2 rounded-full bg-[#07152d] px-5 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#10223e]"
                  >
                    Open tracker
                    <ArrowUpRight
                      size={15}
                      className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </button>
                </div>
              </div>

              {/* Hero intelligence card */}
              <div className="relative">
                <div className="rounded-[26px] border border-white bg-white/85 p-5 shadow-[0_20px_50px_rgba(12,54,39,0.10)] backdrop-blur">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                      <Sparkles size={20} />
                    </div>

                    <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Active
                    </div>
                  </div>

                  <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    JobTrack intelligence
                  </p>

                  <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#07152d]">
                    Stay consistent.
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Your application activity is organized and ready for the
                    next move.
                  </p>

                  <div className="mt-6 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                      style={{
                        width: `${Math.min(
                          stats.total * 5 + 10,
                          100
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between text-xs text-slate-400">
                    <span>Career activity</span>
                    <span className="font-semibold text-emerald-600">
                      {stats.total} tracked
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* =====================================================
              CAREER INTELLIGENCE
          ====================================================== */}

          <section className="mt-7 rounded-[30px] border border-emerald-100 bg-white/90 p-6 shadow-[0_18px_60px_rgba(16,65,48,0.06)] sm:p-8 lg:p-9">
            <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <TrendingUp size={21} />
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-600">
                    Career intelligence
                  </p>

                  <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#07152d] sm:text-3xl">
                    Your job search at a glance.
                  </h2>
                </div>
              </div>

              <button
                onClick={() => navigate("/analytics")}
                className="group inline-flex items-center gap-2 self-start text-sm font-bold uppercase tracking-[0.18em] text-emerald-600 transition hover:text-emerald-700"
              >
                View analytics
                <ArrowRight
                  size={16}
                  className="transition group-hover:translate-x-1"
                />
              </button>
            </div>

            <div className="mt-8 border-t border-slate-100 pt-7">
              <p className="text-sm leading-7 text-slate-500 sm:text-base">
                You've tracked{" "}
                <strong className="font-semibold text-[#07152d]">
                  {stats.total}
                </strong>{" "}
                applications, have{" "}
                <strong className="font-semibold text-[#07152d]">
                  {stats.interviews}
                </strong>{" "}
                interviews and a{" "}
                <strong className="font-semibold text-emerald-600">
                  {stats.responseRate}%
                </strong>{" "}
                response rate.
              </p>
            </div>
          </section>

          {/* ===================================================
              AI CAREER INSIGHTS
          ====================================================== */}

          <section className="dashboard-ai-insights mt-7 overflow-hidden rounded-[30px] border border-emerald-100 bg-white shadow-[0_18px_60px_rgba(16,65,48,0.06)] dark:border-[#27352f] dark:bg-[#161d1a]">
            <div className="dashboard-ai-insights-header border-b border-emerald-100 bg-gradient-to-br from-[#f4fffa] via-white to-[#e8fbf2] p-6 sm:p-8 lg:p-9 dark:border-[#27352f] dark:from-[#151c19] dark:via-[#17221f] dark:to-[#182723]">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <BrainCircuit size={22} />
                  </div>

                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700 shadow-sm dark:border-[#2f3d36] dark:bg-[#1f2824] dark:text-emerald-300">
                      <Sparkles size={12} />
                      AI Career Insights
                    </div>

                    <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[#07152d] sm:text-4xl dark:text-[#f1f3f1]">
                      Understand your job-market fit.
                    </h2>

                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                      JobTrack analyzes your AI Job Match history to show where
                      you fit best, what you already do well and which skills
                      keep appearing as gaps.
                    </p>
                  </div>
                </div>

                {careerInsights && (
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="rounded-2xl border border-emerald-100 bg-white px-5 py-4 text-center shadow-sm dark:border-[#27352f] dark:bg-[#1f2824]">
                      <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-400">
                        Average match
                      </p>
                      <p className="mt-1 text-3xl font-black text-emerald-600 dark:text-emerald-400">
                        {careerInsights.average_score ?? 0}%
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 text-center shadow-sm dark:border-[#27352f] dark:bg-[#1f2824]">
                      <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-400">
                        Jobs analyzed
                      </p>
                      <p className="mt-1 text-3xl font-black text-[#07152d] dark:text-[#f1f3f1]">
                        {careerInsights.total_analyses ?? 0}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {insightsLoading ? (
              <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4 sm:p-8 lg:p-9">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-28 animate-pulse rounded-2xl bg-slate-50"
                  />
                ))}
              </div>
            ) : insightsError ? (
              <div className="p-6 sm:p-8 lg:p-9">
                <div className="flex items-start gap-4 rounded-2xl border border-rose-100 bg-rose-50 p-5">
                  <AlertTriangle className="mt-0.5 shrink-0 text-rose-500" size={20} />
                  <div>
                    <p className="text-sm font-semibold text-rose-800">
                      Insights are unavailable right now
                    </p>
                    <p className="mt-1 text-xs leading-5 text-rose-600">
                      {insightsError}
                    </p>
                    <button
                      type="button"
                      onClick={loadCareerInsights}
                      className="mt-4 rounded-full bg-[#07152d] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#10223e]"
                    >
                      Try again
                    </button>
                  </div>
                </div>
              </div>
            ) : !careerInsights || careerInsights.total_analyses === 0 ? (
              <div className="p-6 sm:p-8 lg:p-9">
                <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 px-6 py-10 text-center dark:border-[#2f3d36] dark:bg-[#141b18]">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm dark:bg-[#1f2824] dark:text-emerald-400">
                    <BarChart3 size={21} />
                  </div>

                  <h3 className="mt-4 text-lg font-semibold text-[#07152d] dark:text-[#f1f3f1]">
                    Your career pattern will appear here
                  </h3>

                  <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Analyze a few jobs with AI Job Match and JobTrack will turn
                    those results into personalized career insights.
                  </p>

                  <button
                    type="button"
                    onClick={() => navigate("/discovery")}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#07152d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#10223e] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Analyze jobs
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 sm:p-8 lg:p-9">
                {/* Top-level insight cards */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <InsightMetric
                    label="Best match"
                    value={`${careerInsights.best_score ?? 0}%`}
                    description="Your strongest analyzed opportunity"
                    icon={<Trophy size={18} />}
                    iconClass="bg-amber-50 text-amber-600"
                  />

                  <InsightMetric
                    label="Strong matches"
                    value={careerInsights.score_distribution?.strong ?? 0}
                    description="80%+ match score"
                    icon={<CheckCircle2 size={18} />}
                    iconClass="bg-emerald-50 text-emerald-600"
                  />

                  <InsightMetric
                    label="Consider"
                    value={careerInsights.score_distribution?.consider ?? 0}
                    description="50–64% match score"
                    icon={<Target size={18} />}
                    iconClass="bg-violet-50 text-violet-600"
                  />

                  <InsightMetric
                    label="Low matches"
                    value={careerInsights.score_distribution?.low ?? 0}
                    description="Below 50% match score"
                    icon={<AlertTriangle size={18} />}
                    iconClass="bg-rose-50 text-rose-500"
                  />
                </div>

                {/* Role + job-specific intelligence */}
                <div className="mt-7 grid min-w-0 items-start gap-6 xl:grid-cols-[0.78fr_1.22fr]">
                  {/* Best-fit roles */}
                  <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">
                          Best-fit roles
                        </p>
                        <h3 className="mt-1 text-xl font-semibold tracking-tight text-[#07152d]">
                          Where you fit best
                        </h3>
                      </div>
                      <BarChart3 size={18} className="text-slate-300" />
                    </div>

                    <div className="mt-5 space-y-3 pr-1">
                      {(careerInsights.best_fit_roles || []).map((role, index) => (
                        <div
                          key={`${role.role}-${index}`}
                          className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#07152d]">
                                {role.role || "Role"}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-400">
                                {role.analyses || 0} analysis
                                {(role.analyses || 0) === 1 ? "" : "es"}
                                {role.companies?.length
                                  ? ` • ${role.companies.slice(0, 2).join(", ")}`
                                  : ""}
                              </p>
                            </div>

                            <div className="shrink-0 text-right">
                              <p className="text-lg font-black text-emerald-600">
                                {role.average_score ?? 0}%
                              </p>
                              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                                avg match
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                              style={{
                                width: `${Math.min(
                                  Math.max(Number(role.average_score || 0), 0),
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}

                      {(careerInsights.best_fit_roles || []).length === 0 && (
                        <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                          Analyze more jobs to identify your strongest role patterns.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Job analysis selector + job-specific skills */}
                  <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                    {/* Scrollable analyzed jobs */}
                    <div className="min-w-0 self-start rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">
                            Recent job analyses
                          </p>
                          <h3 className="mt-1 text-xl font-semibold tracking-tight text-[#07152d]">
                            Your analyzed jobs
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate("/discovery")}
                          className="hidden items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-600 sm:flex"
                        >
                          Analyze
                          <ArrowRight size={13} />
                        </button>
                      </div>

                      <div className="mt-4 max-h-[360px] min-w-0 space-y-2.5 overflow-x-hidden overflow-y-auto pr-1">
                        {(careerInsights.recent_matches || []).map((match) => {
                          const selected =
                            String(match.id) === String(selectedAnalysisId);

                          return (
                            <div
                              key={match.id}
                              className={`group flex items-center gap-2 rounded-xl border p-3 transition ${
                                selected
                                  ? "border-emerald-300 bg-emerald-50/60 shadow-sm"
                                  : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-slate-50"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedAnalysisId(match.id)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-[#07152d]">
                                      {match.job_title || "Job match"}
                                    </p>
                                    <p className="mt-1 truncate text-[10px] text-slate-400">
                                      {match.company || "Unknown company"}
                                      {match.location ? ` • ${match.location}` : ""}
                                    </p>
                                  </div>

                                  <div className="shrink-0 text-right">
                                    <p className="text-base font-black text-emerald-600">
                                      {match.score ?? 0}%
                                    </p>
                                    <p className="text-[8px] font-bold uppercase tracking-[0.1em] text-slate-400">
                                      {String(match.recommendation || "")
                                        .replaceAll("_", " ")}
                                    </p>
                                  </div>
                                </div>

                                <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-emerald-400"
                                    style={{
                                      width: `${Math.min(
                                        Math.max(Number(match.score || 0), 0),
                                        100
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </button>

                              <button
                                type="button"
                                title="Delete analysis"
                                aria-label={`Delete ${match.job_title || "job analysis"}`}
                                disabled={deletingAnalysisId === match.id}
                                onClick={() => deleteJobAnalysis(match.id)}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-rose-50 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Selected job skills + gaps */}
                    <div className="min-w-0 space-y-5">
                      <div className="min-w-0 self-start rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                              Selected job
                            </p>
                            <h3 className="mt-1 min-w-0 truncate text-xl font-semibold tracking-tight text-[#07152d]">
                              {selectedJobAnalysis?.job_title || "No job selected"}
                            </h3>
                            <p className="mt-1 truncate text-[11px] text-slate-400">
                              {selectedJobAnalysis?.company || "Unknown company"}
                              {selectedJobAnalysis?.location
                                ? ` • ${selectedJobAnalysis.location}`
                                : ""}
                            </p>
                          </div>

                          {selectedJobAnalysis?.job_url && (
                            <a
                              href={selectedJobAnalysis.job_url}
                              target="_blank"
                              rel="noreferrer"
                              title="Open original job"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm transition hover:bg-emerald-100"
                            >
                              <ArrowUpRight size={15} />
                            </a>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between rounded-xl border border-emerald-100 bg-white p-4">
                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
                              Overall match
                            </p>
                            <p className="mt-1 text-3xl font-black text-emerald-600">
                              {selectedJobAnalysis?.score ?? 0}%
                            </p>
                          </div>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 ml-5">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                              style={{
                                width: `${Math.min(
                                  Math.max(Number(selectedJobAnalysis?.score || 0), 0),
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-emerald-100 bg-white p-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                          Strongest skills
                        </p>
                        <h4 className="mt-1 text-lg font-semibold tracking-tight text-[#07152d]">
                          Skills for this job
                        </h4>

                        <div className="mt-4 flex max-h-[115px] min-w-0 flex-wrap gap-2 overflow-x-hidden overflow-y-auto pr-1">
                          {(selectedJobAnalysis?.matched_skills || []).map(
                            (skill, index) => (
                              <span
                                key={`${skill}-${index}`}
                                className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-700"
                              >
                                {skill}
                              </span>
                            )
                          )}

                          {(selectedJobAnalysis?.matched_skills || []).length === 0 && (
                            <span className="text-xs text-slate-400">
                              No matched skills were recorded for this analysis.
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">
                          Skill gaps
                        </p>
                        <h4 className="mt-1 text-lg font-semibold tracking-tight text-[#07152d]">
                          Skills to strengthen for this job
                        </h4>

                        <div className="mt-4 flex max-h-[115px] min-w-0 flex-wrap gap-2 overflow-x-hidden overflow-y-auto pr-1">
                          {(selectedJobAnalysis?.missing_skills || []).map(
                            (skill, index) => (
                              <span
                                key={`${skill}-${index}`}
                                className="rounded-full border border-amber-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-amber-700"
                              >
                                {skill}
                              </span>
                            )
                          )}

                          {(selectedJobAnalysis?.missing_skills || []).length === 0 && (
                            <span className="text-xs text-slate-500">
                              No specific skill gaps were recorded for this analysis.
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Selected job score breakdown */}
                <div className="mt-7 rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                        Match breakdown
                      </p>
                      <h3 className="mt-1 text-xl font-semibold tracking-tight text-[#07152d]">
                        What drives your score
                      </h3>
                    </div>

                    <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500 shadow-sm">
                      {selectedJobAnalysis?.job_title || "Selected job"}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {[
                      ["Skills", selectedJobAnalysis?.skills_score],
                      ["Experience", selectedJobAnalysis?.experience_score],
                      ["Projects", selectedJobAnalysis?.projects_score],
                      ["Education", selectedJobAnalysis?.education_score],
                      ["Keywords", selectedJobAnalysis?.keyword_score],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-xl border border-white bg-white p-4"
                      >
                        <div className="flex items-end justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-600">
                            {label}
                          </p>
                          <p className="text-lg font-black text-[#07152d]">
                            {value ?? 0}%
                          </p>
                        </div>
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                            style={{
                              width: `${Math.min(
                                Math.max(Number(value || 0), 0),
                                100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Selected job recommendation */}
                {selectedJobAnalysis && (
                  <div className="mt-7 rounded-2xl border border-[#dce8ff] bg-[#f6f9ff] p-5 sm:p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#315ea8] shadow-sm">
                        <Sparkles size={18} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#315ea8]">
                          JobTrack recommendation
                        </p>

                        <p className="mt-1 text-base font-bold text-[#07152d]">
                          {String(
                            selectedJobAnalysis.recommendation || "consider"
                          ).replaceAll("_", " ")}
                        </p>

                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {selectedJobAnalysis.recommendation_reason ||
                            "No job-specific recommendation reason was recorded."}
                        </p>

                        {selectedJobAnalysis.score_explanation && (
                          <p className="mt-3 rounded-xl bg-white/80 px-4 py-3 text-xs leading-5 text-slate-500">
                            {selectedJobAnalysis.score_explanation}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Important requirements for selected job */}
                {selectedJobAnalysis?.important_requirements?.length > 0 && (
                  <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                      Job requirements
                    </p>
                    <h3 className="mt-1 text-xl font-semibold tracking-tight text-[#07152d]">
                      Important requirements for this job
                    </h3>

                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      {selectedJobAnalysis.important_requirements.map(
                        (item, index) => (
                          <div
                            key={`${item.requirement || "requirement"}-${index}`}
                            className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-sm font-semibold text-[#07152d]">
                                {item.requirement || "Requirement"}
                              </p>
                              <span
                                className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold uppercase ${
                                  item.matched
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {item.matched ? "Matched" : "Gap"}
                              </span>
                            </div>

                            {item.evidence && (
                              <p className="mt-2 text-xs leading-5 text-slate-500">
                                {item.evidence}
                              </p>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {(careerInsights.recent_matches || []).length > 0 && (
                  <div className="mt-6 flex justify-end sm:hidden">
                    <button
                      type="button"
                      onClick={() => navigate("/discovery")}
                      className="inline-flex items-center gap-2 rounded-full bg-[#07152d] px-4 py-2.5 text-xs font-bold text-white"
                    >
                      Analyze more jobs
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* ===================================================
              AI CAREER COPILOT
          ====================================================== */}

          <section className="jobtrack-print-plan mt-7 overflow-hidden rounded-[30px] border border-violet-100 bg-white shadow-[0_18px_60px_rgba(49,46,129,0.06)]">
            <div className="bg-gradient-to-br from-[#111827] via-[#18233b] to-[#24304b] p-6 text-white sm:p-8 lg:p-9">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-200">
                    <Sparkles size={12} />
                    AI Career Copilot
                  </div>
                  <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                    Know what to do next.
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
                    Set a target role and JobTrack will use your resume,
                    applications, interests and AI Job Match history to build
                    a practical career strategy.
                  </p>
                </div>

                {copilotPlan && (
                  <div className="shrink-0 rounded-2xl border border-white/10 bg-white/10 px-5 py-4 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      Current readiness
                    </p>
                    <p className="mt-1 text-4xl font-black text-emerald-300">
                      {copilotPlan.readiness_score}%
                    </p>
                  </div>
                )}
              </div>

              <form onSubmit={generateCopilot} className="mt-7 grid gap-3 md:grid-cols-[minmax(0,1fr)_150px_auto_auto]">
                <input
                  value={copilotRole}
                  onChange={(e) => setCopilotRole(e.target.value)}
                  placeholder="e.g. Backend Developer"
                  className="h-11 min-w-0 rounded-xl border border-white/10 bg-white px-4 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
                <select
                  value={copilotDays}
                  onChange={(e) => setCopilotDays(e.target.value)}
                  className="h-11 rounded-xl border border-white/10 bg-white px-4 text-sm text-slate-900 outline-none"
                >
                  <option value={30}>30 days</option>
                  <option value={60}>60 days</option>
                  <option value={90}>90 days</option>
                  <option value={180}>180 days</option>
                  <option value={365}>1 year</option>
                </select>
                <button
                  type="submit"
                  disabled={copilotLoading}
                  className="h-11 rounded-xl bg-emerald-500 px-5 text-xs font-bold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copilotLoading ? "Building plan..." : "Build my plan"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCopilotPlan(true)}
                  disabled={!copilotPlan || copilotLoading}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 text-xs font-bold text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
                  title={copilotPlan ? "Open the full Career Copilot plan" : "Build a plan first"}
                >
                  <Eye size={15} />
                  Show plan
                </button>
              </form>

              {copilotError && (
                <div className="mt-3 rounded-xl border border-rose-300/20 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                  {copilotError}
                </div>
              )}
            </div>

            {copilotPlan && (
              <div className="p-6 sm:p-8 lg:p-9">
                <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/40 p-5 sm:p-6 dark:border-[#27352f] dark:from-[#151c19] dark:via-[#17221f] dark:to-[#182723]">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
                        Plan ready
                      </p>
                      <h3 className="mt-1 text-2xl font-semibold tracking-tight text-[#07152d] dark:text-[#f1f3f1]">
                        {copilotGoal?.target_role || "Career goal"}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                        Your complete Career Copilot roadmap is ready. Open the full plan
                        to see every week and all recommended actions.
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCopilotPlan(true)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#07152d] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#10223e]"
                      >
                        <Maximize2 size={14} />
                        Show full plan
                      </button>

                      <button
                        type="button"
                        onClick={downloadCopilotPlan}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <ArrowDownToLine size={14} />
                        Download
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowClearPlanConfirm(true)}
                        className="inline-flex items-center gap-2 rounded-xl border border-rose-100 bg-white px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-rose-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>


          {/* =====================================================
              STAT CARDS
          ====================================================== */}

          <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {/* Applications */}
            <StatCard
              icon={<BriefcaseBusiness size={20} />}
              label="Applications"
              value={stats.total}
              description="Tracked opportunities"
              iconClass="bg-blue-50 text-blue-600"
            />

            {/* Interviews */}
            <StatCard
              icon={<CalendarDays size={20} />}
              label="Interviews"
              value={stats.interviews}
              description="Upcoming conversations"
              iconClass="bg-amber-50 text-amber-600"
            />

            {/* Response rate */}
            <StatCard
              icon={<TrendingUp size={20} />}
              label="Response rate"
              value={`${stats.responseRate}%`}
              description={`${stats.responses} positive responses`}
              iconClass="bg-emerald-50 text-emerald-600"
              highlight
            />

            {/* Offers */}
            <StatCard
              icon={<Trophy size={20} />}
              label="Offers"
              value={stats.offers}
              description="Career wins"
              iconClass="bg-violet-50 text-violet-600"
            />
          </section>

          {/* =====================================================
              MAIN CONTENT
          ====================================================== */}

          <section className="mt-7 grid gap-7 xl:grid-cols-[1fr_380px]">
            {/* ===================================================
                RECENT APPLICATIONS
            ==================================================== */}

            <div className="overflow-hidden rounded-[30px] border border-white bg-white/95 shadow-[0_18px_60px_rgba(16,65,48,0.06)]">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-6 sm:px-8">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
                    Activity
                  </p>

                  <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#07152d]">
                    Recent applications
                  </h2>
                </div>

                <button
                  onClick={() => navigate("/tracker")}
                  className="group hidden items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 sm:flex"
                >
                  View all
                  <ArrowRight
                    size={15}
                    className="transition group-hover:translate-x-1"
                  />
                </button>
              </div>

              {loading ? (
                <div className="space-y-3 p-6">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-20 animate-pulse rounded-2xl bg-slate-50"
                    />
                  ))}
                </div>
              ) : recentApplications.length === 0 ? (
                <div className="px-8 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <BriefcaseBusiness size={22} />
                  </div>

                  <h3 className="mt-5 text-lg font-semibold text-[#07152d]">
                    No applications yet
                  </h3>

                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                    Your tracked applications will appear here once you start
                    building your career pipeline.
                  </p>

                  <button
                    onClick={() => navigate("/tracker")}
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#07152d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#10223e]"
                  >
                    Go to Tracker
                    <ArrowRight size={15} />
                  </button>
                </div>
              ) : (
                <div>
                  {/* Table heading */}
                  <div className="hidden grid-cols-[1.4fr_0.8fr_0.8fr_40px] gap-4 border-b border-slate-100 bg-slate-50/50 px-6 py-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400 sm:grid sm:px-8">
                    <span>Company & role</span>
                    <span>Status</span>
                    <span>Activity</span>
                    <span />
                  </div>

                  {recentApplications.map((app) => {
                    const status = getStatus(app.status);

                    return (
                      <button
                        key={app.id}
                        onClick={() =>
                          navigate(`/tracker/${app.id}`)
                        }
                        className="group grid w-full grid-cols-[1fr_40px] gap-4 border-b border-slate-100 px-6 py-5 text-left transition last:border-b-0 hover:bg-emerald-50/40 sm:grid-cols-[1.4fr_0.8fr_0.8fr_40px] sm:px-8"
                      >
                        {/* Company */}
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                            {getInitials(app.company)}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#07152d] group-hover:text-emerald-700">
                              {app.company || "Unknown company"}
                            </p>

                            <p className="mt-1 truncate text-xs text-slate-400">
                              {app.role_title || "Unknown role"}
                            </p>
                          </div>
                        </div>

                        {/* Status */}
                        <div className="hidden items-center sm:flex">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] ${status.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                            />
                            {status.label}
                          </span>
                        </div>

                        {/* Activity */}
                        <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
                          <Clock3 size={13} />
                          {formatDate(
                            app.created_at || app.updated_at
                          )}
                        </div>

                        {/* Arrow */}
                        <div className="flex items-center justify-end">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition group-hover:border-emerald-200 group-hover:bg-emerald-50 group-hover:text-emerald-600">
                            <ChevronRight size={16} />
                          </div>
                        </div>

                        {/* Mobile status */}
                        <div className="col-span-2 flex items-center sm:hidden">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] ${status.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                            />
                            {status.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-slate-100 p-5 sm:hidden">
                <button
                  onClick={() => navigate("/tracker")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600"
                >
                  View all applications
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>

            {/* ===================================================
                RIGHT COLUMN
            ==================================================== */}

            <div className="space-y-7">
              {/* Interviews */}
              <div className="overflow-hidden rounded-[30px] border border-white bg-white/95 shadow-[0_18px_60px_rgba(16,65,48,0.06)]">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-6">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-600">
                      Scheduled
                    </p>

                    <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#07152d]">
                      Interviews
                    </h2>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <CalendarDays size={18} />
                  </div>
                </div>

                {interviewApplications.length === 0 ? (
                  <div className="px-6 py-9">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                        <CalendarDays size={17} />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[#07152d]">
                          No interviews scheduled
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          Scheduled interviews will appear here.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    {interviewApplications.map((app) => (
                      <button
                        key={app.id}
                        onClick={() =>
                          navigate(`/tracker/${app.id}`)
                        }
                        className="group flex w-full items-center gap-4 border-b border-slate-100 px-6 py-5 text-left last:border-b-0 hover:bg-emerald-50/40"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#07152d] text-xs font-bold text-white">
                          {getInitials(app.company)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#07152d]">
                            {app.company}
                          </p>

                          <p className="mt-1 truncate text-xs text-slate-400">
                            {app.role_title || "Interview"}
                          </p>
                        </div>

                        <ChevronRight
                          size={16}
                          className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-500"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div className="bg-emerald-50/50 px-6 py-4">
                  <button
                    onClick={() => navigate("/tracker")}
                    className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700"
                  >
                    Manage interviews →
                  </button>
                </div>
              </div>

              {/* Response rate */}
              <div className="relative overflow-hidden rounded-[30px] bg-[#07152d] p-7 text-white shadow-[0_20px_60px_rgba(7,21,45,0.16)]">
                <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-emerald-500/20 blur-2xl" />

                <div className="relative">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-emerald-300">
                      <Target size={20} />
                    </div>

                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                      Performance
                    </span>
                  </div>

                  <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
                    Response rate
                  </p>

                  <div className="mt-1 flex items-end gap-2">
                    <span className="text-5xl font-semibold tracking-[-0.05em]">
                      {stats.responseRate}%
                    </span>

                    <span className="mb-2 text-xs text-slate-400">
                      of applications
                    </span>
                  </div>

                  <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                      style={{
                        width: `${Math.min(
                          stats.responseRate,
                          100
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      {stats.responses} responses
                    </span>

                    <button
                      onClick={() => navigate("/analytics")}
                      className="flex items-center gap-1 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300"
                    >
                      Analytics
                      <ArrowUpRight size={14} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Career tip */}
              <div className="rounded-[30px] border border-emerald-100 bg-gradient-to-br from-[#e7fbf2] to-white p-7 shadow-[0_18px_60px_rgba(16,65,48,0.05)] dark:border-[#27352f] dark:from-[#151c19] dark:to-[#17221f]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm dark:bg-[#1f2824] dark:text-emerald-400">
                    <Sparkles size={17} />
                  </div>

                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
                    Career tip
                  </p>
                </div>

                <h3 className="mt-5 text-xl font-semibold tracking-tight text-[#07152d] dark:text-[#f1f3f1]">
                  Consistency creates opportunities.
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Keep your applications updated, follow up on interviews and
                  use your tracker to stay focused.
                </p>

                <button
                  onClick={() => navigate("/tracker")}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#07152d] transition hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                  Continue tracking
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </section>

          {/* =====================================================
              BOTTOM CAREER PROGRESS
          ====================================================== */}

          <section className="mt-7 overflow-hidden rounded-[30px] border border-emerald-100 bg-gradient-to-r from-white via-[#f6fffb] to-[#e0f8ed] p-7 shadow-[0_18px_60px_rgba(16,65,48,0.05)] sm:p-9 dark:border-[#27352f] dark:from-[#151c19] dark:via-[#17221f] dark:to-[#182723]">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm dark:bg-[#1f2824] dark:text-emerald-400">
                  <CheckCircle2 size={21} />
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-400">
                    Keep moving
                  </p>

                  <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#07152d] dark:text-[#f1f3f1]">
                    Your next opportunity starts with your next action.
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Review your pipeline, prepare for interviews and keep
                    every opportunity moving forward.
                  </p>
                </div>
              </div>

              <button
                onClick={() => navigate("/tracker")}
                className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#07152d] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#10223e]"
              >
                Open Job Tracker
                <ArrowUpRight
                  size={16}
                  className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </button>
            </div>
          </section>

          {showClearPlanConfirm && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-[#07152d]/50 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="clear-plan-title"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                  setShowClearPlanConfirm(false);
                }
              }}
            >
              <div className="w-full max-w-md rounded-[26px] border border-white bg-white p-6 shadow-[0_30px_90px_rgba(7,21,45,0.22)]">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                    <AlertTriangle size={20} />
                  </div>

                  <div>
                    <h3
                      id="clear-plan-title"
                      className="text-lg font-semibold text-[#07152d]"
                    >
                      Clear this Career Copilot plan?
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      This hides the current plan from the Dashboard so you can
                      build a fresh one. Your saved Copilot data is not
                      permanently deleted by this button.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowClearPlanConfirm(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Keep my plan
                  </button>

                  <button
                    type="button"
                    onClick={clearCopilotPlan}
                    disabled={copilotClearLoading}
                    className="rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {copilotClearLoading ? "Clearing..." : "Yes, clear plan"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>

        {showCopilotPlan && copilotPlan && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label="AI Career Copilot full plan"
          >
            <div className="flex max-h-[94vh] w-full max-w-[1280px] flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_30px_100px_rgba(15,23,42,0.35)]">
              <div className="shrink-0 border-b border-slate-200 bg-gradient-to-br from-[#111827] via-[#18233b] to-[#24304b] px-5 py-5 text-white sm:px-7">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-200">
                      <Sparkles size={12} />
                      AI Career Copilot
                    </div>
                    <h2 className="mt-3 truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                      {copilotGoal?.target_role || "Career Action Plan"}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      Complete roadmap • {copilotPlan.weekly_plan?.length || 0} weeks generated
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="hidden rounded-2xl border border-white/10 bg-white/10 px-4 py-2 text-center sm:block">
                      <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        Readiness
                      </p>
                      <p className="mt-0.5 text-2xl font-black text-emerald-300">
                        {copilotPlan.readiness_score ?? 0}%
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCopilotPlan(false)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-slate-200 transition hover:bg-white/15 hover:text-white"
                      aria-label="Close plan"
                    >
                      <X size={19} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="min-h-0 overflow-y-auto bg-[#f8fafc] p-4 sm:p-6 lg:p-8">
                <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
                  <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-600">
                      Your strategy
                    </p>
                    <h3 className="mt-1 text-2xl font-semibold tracking-tight text-[#07152d]">
                      {copilotGoal?.target_role || "Career goal"}
                    </h3>
                    <p className="mt-4 text-sm leading-7 text-slate-600">
                      {copilotPlan.summary}
                    </p>

                    {(copilotPlan.skill_gaps || []).length > 0 && (
                      <div className="mt-7">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                          Top skill gaps
                        </p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          {(copilotPlan.skill_gaps || []).map((gap, index) => (
                            <div key={`modal-gap-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-bold text-slate-800">{gap.skill || gap}</p>
                                {gap.priority && (
                                  <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-violet-600">
                                    {gap.priority}
                                  </span>
                                )}
                              </div>
                              {gap.why && (
                                <p className="mt-1.5 text-[10px] leading-5 text-slate-500">{gap.why}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5 sm:p-6">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                      Recommended roles
                    </p>
                    <div className="mt-3 space-y-3">
                      {(copilotPlan.recommended_roles || []).map((role, index) => (
                        <div key={`modal-role-${index}`} className="rounded-xl border border-white bg-white p-4">
                          <p className="text-xs font-bold text-slate-800">{role.role || role}</p>
                          {role.reason && (
                            <p className="mt-1.5 text-[10px] leading-5 text-slate-500">{role.reason}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                        Roadmap
                      </p>
                      <h3 className="mt-1 text-2xl font-semibold tracking-tight text-[#07152d]">
                        Your complete week-by-week plan
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400">
                      Every generated week is shown below.
                    </p>
                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {(copilotPlan.weekly_plan || []).map((week, index) => (
                      <div key={`modal-week-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-black text-[#07152d]">
                              Week {week.week || index + 1}
                            </p>
                            <p className="mt-1 text-xs font-bold text-emerald-600">
                              {week.focus || "Career progress"}
                            </p>
                          </div>
                          <span className="rounded-full bg-white px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                            {week.actions?.length || 0} actions
                          </span>
                        </div>

                        {(week.actions || []).length > 0 && (
                          <ul className="mt-4 space-y-2">
                            {week.actions.map((action, actionIndex) => (
                              <li key={`modal-action-${index}-${actionIndex}`} className="flex gap-2 text-[11px] leading-5 text-slate-600">
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                                <span>{action}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>

                  {(copilotPlan.weekly_plan || []).length === 0 && (
                    <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                      No weekly roadmap was returned by the AI plan.
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={downloadCopilotPlan}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <ArrowDownToLine size={14} />
                    Download plan
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCopilotPlan(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#07152d] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#10223e]"
                  >
                    Close plan
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {copilotPlan && (
          <div className="jobtrack-plan-print-document" aria-hidden="true">
            <div className="jobtrack-plan-print-page">
              <div style={{ borderBottom: "2px solid #0f766e", paddingBottom: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "20px" }}>
                  <div>
                    <p style={{ margin: 0, fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: "#0f766e" }}>
                      JOBTRACK • AI CAREER COPILOT
                    </p>
                    <h1 style={{ margin: "8px 0 4px", fontFamily: "Georgia, serif", fontSize: "28px", lineHeight: 1.15, color: "#0f172a" }}>
                      Career Action Plan
                    </h1>
                    <p style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#334155" }}>
                      {copilotGoal?.target_role || "Career goal"}
                    </p>
                  </div>

                  <div style={{ minWidth: "105px", textAlign: "center", border: "1px solid #cbd5e1", borderRadius: "10px", padding: "10px 12px" }}>
                    <p style={{ margin: 0, fontSize: "8px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase", color: "#64748b" }}>
                      Readiness
                    </p>
                    <p style={{ margin: "4px 0 0", fontSize: "25px", fontWeight: 800, color: "#059669" }}>
                      {copilotPlan.readiness_score ?? 0}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="print-section print-avoid-break">
                <p style={{ margin: 0, fontSize: "9px", fontWeight: 700, letterSpacing: "1.6px", textTransform: "uppercase", color: "#64748b" }}>
                  Your strategy
                </p>
                <p style={{ margin: "7px 0 0", fontSize: "12px", lineHeight: 1.65, color: "#475569" }}>
                  {copilotPlan.summary}
                </p>
              </div>

              {(copilotPlan.skill_gaps || []).length > 0 && (
                <div className="print-section">
                  <h2 style={{ margin: 0, fontSize: "14px", color: "#0f172a" }}>
                    Priority skill gaps
                  </h2>

                  <div style={{ marginTop: "9px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "7px" }}>
                    {(copilotPlan.skill_gaps || []).slice(0, 8).map((gap, index) => (
                      <div
                        key={`print-gap-${index}`}
                        className="print-avoid-break"
                        style={{ border: "1px solid #e2e8f0", borderRadius: "7px", padding: "9px 10px" }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                          <p style={{ margin: 0, fontSize: "10px", fontWeight: 700, color: "#1e293b" }}>
                            {gap.skill || gap}
                          </p>
                          {gap.priority && (
                            <span style={{ fontSize: "7px", fontWeight: 700, textTransform: "uppercase", color: "#7c3aed" }}>
                              {gap.priority}
                            </span>
                          )}
                        </div>
                        {gap.why && (
                          <p style={{ margin: "4px 0 0", fontSize: "8.5px", lineHeight: 1.45, color: "#64748b" }}>
                            {gap.why}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(copilotPlan.recommended_roles || []).length > 0 && (
                <div className="print-section print-avoid-break">
                  <h2 style={{ margin: 0, fontSize: "14px", color: "#0f172a" }}>
                    Recommended roles
                  </h2>

                  <div style={{ marginTop: "9px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "7px" }}>
                    {(copilotPlan.recommended_roles || []).slice(0, 6).map((role, index) => (
                      <div
                        key={`print-role-${index}`}
                        style={{ borderLeft: "3px solid #10b981", padding: "7px 9px", background: "#f8fafc" }}
                      >
                        <p style={{ margin: 0, fontSize: "10px", fontWeight: 700, color: "#1e293b" }}>
                          {role.role || role}
                        </p>
                        {role.reason && (
                          <p style={{ margin: "4px 0 0", fontSize: "8.5px", lineHeight: 1.45, color: "#64748b" }}>
                            {role.reason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(copilotPlan.weekly_plan || []).length > 0 && (
                <div className="print-section">
                  <h2 style={{ margin: 0, fontSize: "14px", color: "#0f172a" }}>
                    Roadmap
                  </h2>

                  <div style={{ marginTop: "9px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    {(copilotPlan.weekly_plan || []).map((week, index) => (
                      <div
                        key={`print-week-${index}`}
                        className="print-week"
                        style={{ border: "1px solid #e2e8f0", borderRadius: "7px", padding: "9px 10px" }}
                      >
                        <p style={{ margin: 0, fontSize: "10px", fontWeight: 700, color: "#0f172a" }}>
                          Week {week.week || index + 1}
                        </p>

                        <p style={{ margin: "4px 0 0", fontSize: "9px", fontWeight: 700, color: "#059669" }}>
                          {week.focus || "Career progress"}
                        </p>

                        {(week.actions || []).length > 0 && (
                          <ul style={{ margin: "5px 0 0", paddingLeft: "14px" }}>
                            {(week.actions || []).map((action, actionIndex) => (
                              <li
                                key={`print-action-${index}-${actionIndex}`}
                                style={{ marginBottom: "2px", fontSize: "8.5px", lineHeight: 1.4, color: "#64748b" }}
                              >
                                {action}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ marginTop: "18px", paddingTop: "8px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", fontSize: "7.5px", color: "#94a3b8" }}>
                <span>Generated by JobTrack AI Career Copilot</span>
                <span>{new Date().toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        )}

    </>
  );
}

/* =============================================================
   AI INSIGHTS METRIC
============================================================= */

function InsightMetric({
  label,
  value,
  description,
  icon,
  iconClass,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}
        >
          {icon}
        </div>
        <BarChart3 size={14} className="text-slate-200" />
      </div>

      <p className="mt-5 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-[#07152d]">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-slate-400">
        {description}
      </p>
    </div>
  );
}

/* =============================================================
   STAT CARD
============================================================= */

function StatCard({
  icon,
  label,
  value,
  description,
  iconClass,
  highlight = false,
}) {
  return (
    <div
      className={`group rounded-[26px] border bg-white p-6 shadow-[0_15px_45px_rgba(16,65,48,0.05)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_55px_rgba(16,65,48,0.09)] ${
        highlight
          ? "border-emerald-100"
          : "border-white"
      }`}
    >
      <div className="flex items-start justify-between">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${iconClass}`}
        >
          {icon}
        </div>

        <CircleDot
          size={15}
          className="text-slate-200 transition group-hover:text-emerald-300"
        />
      </div>

      <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
        {label}
      </p>

      <div className="mt-1 flex items-end gap-2">
        <span className="text-3xl font-semibold tracking-[-0.04em] text-[#07152d]">
          {value}
        </span>
      </div>

      <p className="mt-2 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}

export default DashboardPage;