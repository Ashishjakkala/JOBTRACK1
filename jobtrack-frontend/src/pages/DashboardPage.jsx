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

  useEffect(() => {
    loadApplications();
  }, []);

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

          <section className="relative overflow-hidden rounded-[34px] border border-white/80 bg-gradient-to-br from-white via-[#f6fffb] to-[#dff8eb] px-7 py-9 shadow-[0_20px_70px_rgba(16,65,48,0.08)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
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
              <div className="rounded-[30px] border border-emerald-100 bg-gradient-to-br from-[#e7fbf2] to-white p-7 shadow-[0_18px_60px_rgba(16,65,48,0.05)]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                    <Sparkles size={17} />
                  </div>

                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                    Career tip
                  </p>
                </div>

                <h3 className="mt-5 text-xl font-semibold tracking-tight text-[#07152d]">
                  Consistency creates opportunities.
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Keep your applications updated, follow up on interviews and
                  use your tracker to stay focused.
                </p>

                <button
                  onClick={() => navigate("/tracker")}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#07152d] transition hover:text-emerald-700"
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

          <section className="mt-7 overflow-hidden rounded-[30px] border border-emerald-100 bg-gradient-to-r from-white via-[#f6fffb] to-[#e0f8ed] p-7 shadow-[0_18px_60px_rgba(16,65,48,0.05)] sm:p-9">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                  <CheckCircle2 size={21} />
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-600">
                    Keep moving
                  </p>

                  <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#07152d]">
                    Your next opportunity starts with your next action.
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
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
        </div>
      </div>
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