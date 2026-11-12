import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  Plus,
  MapPin,
  ExternalLink,
  Brain,
  CalendarClock,
  StickyNote,
  Trash2,
  ChevronDown,
  Inbox,
  ArrowUpRight,
  BriefcaseBusiness,
  Clock3,
  CalendarDays,
  Award,
  XCircle,
  Sparkles,
} from "lucide-react";

/* ============================================================
   STATUS CONFIG
============================================================ */

const STATUS_OPTIONS = [
  {
    value: "interested",
    label: "Interested",
    color: "text-slate-600",
    bg: "bg-slate-50",
    border: "border-slate-200",
    dot: "bg-slate-400",
  },
  {
    value: "applied",
    label: "Applied",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  {
    value: "interview_scheduled",
    label: "Interview Scheduled",
    color: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
    dot: "bg-violet-500",
  },
  {
    value: "offer",
    label: "Offer Extended",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  {
    value: "rejected",
    label: "Rejected",
    color: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
];

/* ============================================================
   FILTERS
============================================================ */

const FILTERS = [
  { value: "all", label: "All" },
  { value: "interested", label: "Interested" },
  { value: "applied", label: "Applied" },
  { value: "interview_scheduled", label: "Interview" },
  { value: "offer", label: "Offers" },
  { value: "rejected", label: "Rejected" },
];

/* ============================================================
   MAIN COMPONENT
============================================================ */

function TrackerPage({
  applications = [],
  error,
  onStatusChange,
  onDelete,
  onPrep,
  onSchedule,
  onNotes,
}) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");

  /* ==========================================================
     STATISTICS
  ========================================================== */

  const stats = useMemo(() => {
    return {
      total: applications.length,

      inProgress: applications.filter((app) =>
        ["interested", "applied"].includes(app.status)
      ).length,

      interviews: applications.filter(
        (app) => app.status === "interview_scheduled"
      ).length,

      offers: applications.filter(
        (app) => app.status === "offer"
      ).length,

      rejected: applications.filter(
        (app) => app.status === "rejected"
      ).length,
    };
  }, [applications]);

  /* ==========================================================
     FILTER + SEARCH + SORT
  ========================================================== */

  const filteredApplications = useMemo(() => {
    let result = [...applications];

    /* Status filter */

    if (filter !== "all") {
      result = result.filter(
        (app) => app.status === filter
      );
    }

    /* Search */

    if (search.trim()) {
      const query = search.toLowerCase().trim();

      result = result.filter((app) => {
        return (
          app.company?.toLowerCase().includes(query) ||
          app.role_title?.toLowerCase().includes(query) ||
          app.location?.toLowerCase().includes(query) ||
          app.source?.toLowerCase().includes(query)
        );
      });
    }

    /* Sort */

    result.sort((a, b) => {
      const aDate = new Date(
        a.application_date ||
          a.applied_at ||
          a.created_at ||
          a.date_applied ||
          0
      ).getTime();

      const bDate = new Date(
        b.application_date ||
          b.applied_at ||
          b.created_at ||
          b.date_applied ||
          0
      ).getTime();

      if (sort === "newest") {
        return bDate - aDate;
      }

      return aDate - bDate;
    });

    return result;
  }, [applications, filter, search, sort]);

  /* ==========================================================
     RENDER
  ========================================================== */

  return (
    <>
      {/* 
        Tracker-specific button override.
        Some global styles in the application can override Tailwind's
        text/background utilities on <a>/<button> elements. These rules are
        intentionally scoped to the tracker Add Application controls.
      */}
      <style>{`
        html[data-theme="dark"] .jobtrack-tracker-add-application-header,
        [data-theme="dark"] .jobtrack-tracker-add-application-header,
        .jobtrack-tracker-add-application-header {
          background: #ffffff !important;
          background-color: #ffffff !important;
          color: #0f172a !important;
          -webkit-text-fill-color: #0f172a !important;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22) !important;
        }

        html[data-theme="dark"] .jobtrack-tracker-add-application-header svg,
        [data-theme="dark"] .jobtrack-tracker-add-application-header svg,
        .jobtrack-tracker-add-application-header svg {
          color: #0f172a !important;
          stroke: #0f172a !important;
        }

        html[data-theme="dark"] .jobtrack-tracker-add-application-header:hover,
        [data-theme="dark"] .jobtrack-tracker-add-application-header:hover,
        .jobtrack-tracker-add-application-header:hover {
          background: #f1f5f9 !important;
          background-color: #f1f5f9 !important;
          color: #6d28d9 !important;
          -webkit-text-fill-color: #6d28d9 !important;
        }

        html[data-theme="dark"] .jobtrack-tracker-add-application-header:hover svg,
        [data-theme="dark"] .jobtrack-tracker-add-application-header:hover svg,
        .jobtrack-tracker-add-application-header:hover svg {
          color: #6d28d9 !important;
          stroke: #6d28d9 !important;
        }

        html[data-theme="dark"] .jobtrack-tracker-add-application-empty,
        html[data-theme="dark"] .jobtrack-tracker-add-application-floating,
        [data-theme="dark"] .jobtrack-tracker-add-application-empty,
        [data-theme="dark"] .jobtrack-tracker-add-application-floating {
          background: #0f9f8f !important;
          background-color: #0f9f8f !important;
          color: #ffffff !important;
          -webkit-text-fill-color: #ffffff !important;
          border: 1px solid rgba(255, 255, 255, 0.2) !important;
          box-shadow: 0 10px 25px rgba(15, 159, 143, 0.35) !important;
        }

        .jobtrack-tracker-add-application-empty,
        .jobtrack-tracker-add-application-floating {
          background: #111827 !important;
          color: #ffffff !important;
          -webkit-text-fill-color: #ffffff !important;
        }

        html[data-theme="dark"] .jobtrack-tracker-add-application-empty svg,
        html[data-theme="dark"] .jobtrack-tracker-add-application-floating svg,
        [data-theme="dark"] .jobtrack-tracker-add-application-empty svg,
        [data-theme="dark"] .jobtrack-tracker-add-application-floating svg {
          color: #ffffff !important;
          stroke: #ffffff !important;
        }

        .jobtrack-tracker-add-application-empty svg,
        .jobtrack-tracker-add-application-floating svg {
          color: #ffffff !important;
          stroke: #ffffff !important;
        }

        html[data-theme="dark"] .jobtrack-tracker-add-application-empty:hover,
        html[data-theme="dark"] .jobtrack-tracker-add-application-floating:hover,
        [data-theme="dark"] .jobtrack-tracker-add-application-empty:hover,
        [data-theme="dark"] .jobtrack-tracker-add-application-floating:hover {
          background: #0d8a7c !important;
          background-color: #0d8a7c !important;
          color: #ffffff !important;
          -webkit-text-fill-color: #ffffff !important;
        }

        .jobtrack-tracker-add-application-empty:hover,
        .jobtrack-tracker-add-application-floating:hover {
          background: #7c3aed !important;
          color: #ffffff !important;
          -webkit-text-fill-color: #ffffff !important;
        }

        .jobtrack-tracker-add-application-empty:hover svg,
        .jobtrack-tracker-add-application-floating:hover svg {
          color: #ffffff !important;
          stroke: #ffffff !important;
        }
      `}</style>

      <div className="min-h-screen bg-[#f7f8fc] text-[#111827]">

      <main className="w-full max-w-[1800px] mx-auto px-5 sm:px-7 lg:px-9 xl:px-12 py-7 lg:py-9">

        {/* =====================================================
            PAGE HEADER
        ===================================================== */}

        <section className="relative overflow-hidden rounded-[26px] bg-[#111827] px-6 py-7 sm:px-8 lg:px-10 lg:py-9 shadow-[0_20px_60px_rgba(15,23,42,0.12)]">

          {/* Background decoration */}

          <div className="absolute -right-20 -top-24 w-80 h-80 rounded-full bg-violet-500/20 blur-3xl" />

          <div className="absolute right-40 bottom-[-120px] w-72 h-72 rounded-full bg-blue-500/10 blur-3xl" />

          <div className="relative z-10">

            {/* Header content */}

            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">

              <div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-violet-200 text-[10px] uppercase tracking-[0.18em] font-semibold mb-4">

                  <Sparkles size={12} />

                  Career workspace

                </div>

                <h1 className="text-white text-[32px] sm:text-[40px] lg:text-[46px] font-semibold tracking-[-0.035em] leading-[1.05]">

                  Your applications.

                </h1>

                <p className="mt-3 max-w-[650px] text-[14px] leading-6 text-slate-300">

                  Track every opportunity, manage your progress,
                  and keep your entire job search organized in one place.

                </p>

              </div>

              <Link
                to="/"
                className="
                  jobtrack-tracker-add-application-header
                  inline-flex
                  items-center
                  justify-center
                  gap-2
                  h-11
                  px-5
                  rounded-xl
                  text-[12px]
                  font-semibold
                  shadow-lg
                  transition-all
                "
              >
                <Plus size={16} />

                Add application

                <ArrowUpRight size={14} />
              </Link>

            </div>

            {/* =================================================
                STATS
            ================================================= */}

            <div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3">

              <HeaderStat
                label="Total applications"
                value={stats.total}
                icon={<BriefcaseBusiness size={16} />}
              />

              <HeaderStat
                label="In progress"
                value={stats.inProgress}
                icon={<Clock3 size={16} />}
              />

              <HeaderStat
                label="Interviews"
                value={stats.interviews}
                icon={<CalendarDays size={16} />}
              />

              <HeaderStat
                label="Offers"
                value={stats.offers}
                icon={<Award size={16} />}
              />

            </div>

          </div>

        </section>

        {/* =====================================================
            ERROR
        ===================================================== */}

        {error && (
          <div className="mt-5 flex items-center gap-3 px-4 py-3 rounded-2xl border border-rose-200 bg-rose-50">

            <XCircle
              size={17}
              className="text-rose-600 shrink-0"
            />

            <p className="text-[13px] text-rose-700">
              {error}
            </p>

          </div>
        )}

        {/* =====================================================
            SEARCH + FILTER BAR
        ===================================================== */}

        <section className="mt-6 bg-white border border-slate-200 rounded-2xl p-3 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">

          <div className="flex flex-col xl:flex-row xl:items-center gap-3">

            {/* Search */}

            <div className="relative w-full xl:w-[350px] xl:shrink-0">

              <Search
                size={17}
                className="
                  absolute
                  left-3.5
                  top-1/2
                  -translate-y-1/2
                  text-slate-400
                "
              />

              <input
                type="text"
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search company, role, location..."
                className="
                  w-full
                  h-11
                  rounded-xl
                  bg-slate-50
                  border border-slate-200
                  focus:bg-white
                  focus:border-violet-300
                  focus:ring-4
                  focus:ring-violet-500/10
                  outline-none
                  pl-10
                  pr-4
                  text-[13px]
                  text-slate-700
                  placeholder:text-slate-400
                  transition-all
                "
              />

            </div>

            {/* Status filters */}

            <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0">

              <div className="flex items-center gap-2 mr-1 shrink-0 text-slate-400">

                <SlidersHorizontal size={15} />

                <span className="hidden md:block text-[10px] uppercase tracking-[0.14em] font-bold">
                  Status
                </span>

              </div>

              {FILTERS.map((item) => {

                const active = filter === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() =>
                      setFilter(item.value)
                    }
                    className={`
                      shrink-0
                      h-9
                      px-3.5
                      rounded-lg
                      border
                      text-[11px]
                      font-semibold
                      transition-all
                      ${
                        active
                          ? "bg-[#111827] border-[#111827] text-white shadow-sm"
                          : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      }
                    `}
                  >
                    {item.label}
                  </button>
                );
              })}

            </div>

            {/* Sort */}

            <div className="relative xl:ml-auto shrink-0">

              <select
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value)
                }
                className="
                  appearance-none
                  h-11
                  min-w-[145px]
                  rounded-xl
                  bg-white
                  border border-slate-200
                  pl-3.5
                  pr-9
                  text-[12px]
                  font-medium
                  text-slate-600
                  outline-none
                  cursor-pointer
                  hover:border-slate-300
                  focus:border-violet-300
                  focus:ring-4
                  focus:ring-violet-500/10
                "
              >

                <option value="newest">
                  Newest first
                </option>

                <option value="oldest">
                  Oldest first
                </option>

              </select>

              <ChevronDown
                size={14}
                className="
                  absolute
                  right-3.5
                  top-1/2
                  -translate-y-1/2
                  pointer-events-none
                  text-slate-400
                "
              />

            </div>

          </div>

        </section>

        {/* =====================================================
            TABLE HEADER
        ===================================================== */}

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mt-8 mb-4">

          <div>

            <div className="flex items-center gap-3">

              <h2 className="text-[24px] sm:text-[27px] font-semibold tracking-[-0.025em] text-slate-900">
                Application tracker
              </h2>

              <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-500 text-[10px] font-bold">
                {filteredApplications.length}
              </span>

            </div>

            <p className="mt-1.5 text-[12px] text-slate-400">
              A simple view of every application and its current stage.
            </p>

          </div>

          <div className="flex items-center gap-2 text-[10px] font-semibold text-emerald-600">

            <span className="relative flex h-2.5 w-2.5">

              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />

              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />

            </span>

            LIVE TRACKER

          </div>

        </div>

        {/* =====================================================
            APPLICATION TABLE
        ===================================================== */}

        {filteredApplications.length === 0 ? (

          <EmptyState
            hasApplications={applications.length > 0}
          />

        ) : (

          <ApplicationTable
            applications={filteredApplications}
            onStatusChange={onStatusChange}
            onDelete={onDelete}
            onPrep={onPrep}
            onSchedule={onSchedule}
            onNotes={onNotes}
          />

        )}

        {/* =====================================================
            FOOTER
        ===================================================== */}

        {applications.length > 0 && (

          <div className="mt-5 flex items-center justify-between">

            <p className="text-[10px] text-slate-400">
              Showing {filteredApplications.length} of{" "}
              {applications.length} applications
            </p>

            <p className="hidden sm:block text-[10px] uppercase tracking-[0.12em] text-slate-300 font-semibold">
              JobTrack Career OS
            </p>

          </div>

        )}

      </main>

      {/* =====================================================
          FLOATING ADD BUTTON
      ===================================================== */}

      <Link
        to="/"
        className="
          jobtrack-tracker-add-application-floating
          fixed
          bottom-6
          right-6
          z-40
          h-12
          px-5
          rounded-xl
          bg-[#111827]
          text-white
          shadow-[0_12px_30px_rgba(15,23,42,0.22)]
          flex
          items-center
          gap-2
          hover:bg-violet-600
          hover:-translate-y-1
          transition-all
        "
      >

        <Plus size={17} />

        <span className="hidden sm:block text-[11px] font-semibold">
          Add application
        </span>

      </Link>

      </div>
    </>
  );
}

/* ============================================================
   HEADER STAT
============================================================ */

function HeaderStat({ icon, label, value }) {
  return (
    <div className="
      rounded-xl
      border border-white/10
      bg-white/[0.06]
      backdrop-blur-md
      px-4
      py-3.5
    ">

      <div className="flex items-center justify-between">

        <span className="text-slate-400">
          {icon}
        </span>

        <span className="
          text-[9px]
          uppercase
          tracking-[0.14em]
          text-slate-400
          font-bold
          text-right
        ">
          {label}
        </span>

      </div>

      <div className="mt-2 text-[25px] font-semibold text-white">
        {value}
      </div>

    </div>
  );
}

/* ============================================================
   APPLICATION TABLE
============================================================ */

function ApplicationTable({
  applications,
  onStatusChange,
  onDelete,
  onPrep,
  onSchedule,
  onNotes,
}) {
  return (
    <div className="
      w-full
      overflow-hidden
      bg-white
      border border-slate-200
      rounded-2xl
      shadow-[0_8px_30px_rgba(15,23,42,0.05)]
    ">

      {/* Horizontal scroll on smaller screens */}

      <div className="overflow-x-auto">

        <table className="w-full min-w-[1100px] border-collapse">

          {/* ==================================================
              TABLE HEAD
          ================================================== */}

          <thead>

            <tr className="bg-slate-50/80 border-b border-slate-200">

              <TableHeader>
                Company
              </TableHeader>

              <TableHeader>
                Position
              </TableHeader>

              <TableHeader>
                Location
              </TableHeader>

              <TableHeader>
                Applied
              </TableHeader>

              <TableHeader>
                Source
              </TableHeader>

              <TableHeader>
                Status
              </TableHeader>

              <TableHeader align="right">
                Actions
              </TableHeader>

            </tr>

          </thead>

          {/* ==================================================
              TABLE BODY
          ================================================== */}

          <tbody>

            {applications.map((app) => (

              <ApplicationTableRow
                key={app.id}
                app={app}
                onStatusChange={onStatusChange}
                onDelete={onDelete}
                onPrep={onPrep}
                onSchedule={onSchedule}
                onNotes={onNotes}
              />

            ))}

          </tbody>

        </table>

      </div>

    </div>
  );
}

/* ============================================================
   TABLE HEADER
============================================================ */

function TableHeader({
  children,
  align = "left",
}) {
  return (
    <th
      className={`
        px-5
        py-3.5
        text-[10px]
        uppercase
        tracking-[0.12em]
        font-bold
        text-slate-400
        whitespace-nowrap
        ${
          align === "right"
            ? "text-right"
            : "text-left"
        }
      `}
    >
      {children}
    </th>
  );
}

/* ============================================================
   TABLE ROW
============================================================ */

function ApplicationTableRow({
  app,
  onStatusChange,
  onDelete,
  onPrep,
  onSchedule,
  onNotes,
}) {
  const initials =
    app.company
      ?.split(" ")
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "?";

  const applicationDate =
    app.application_date ||
    app.applied_at ||
    app.created_at ||
    app.date_applied;

  const formattedDate = applicationDate
    ? formatDate(applicationDate)
    : "—";

  const statusConfig =
    STATUS_OPTIONS.find(
      (status) => status.value === app.status
    ) || STATUS_OPTIONS[0];

  return (
    <tr className="
      group
      border-b
      border-slate-100
      last:border-b-0
      hover:bg-slate-50/70
      transition-colors
    ">

      {/* ==================================================
          COMPANY
      ================================================== */}

      <td className="px-5 py-4">

        <div className="flex items-center gap-3 min-w-[190px]">

          {/* Company initials */}

          <div className="
            w-10
            h-10
            shrink-0
            rounded-xl
            bg-slate-50
            border border-slate-200
            flex
            items-center
            justify-center
          ">

            <span className="text-[11px] font-bold text-slate-600">
              {initials}
            </span>

          </div>

          {/* Company name */}

          <div className="min-w-0">

            <Link
              to={`/tracker/${app.id}`}
              className="
                flex
                items-center
                gap-1
                text-[13px]
                font-bold
                text-slate-900
                hover:text-violet-600
                transition-colors
              "
            >

              <span className="truncate max-w-[170px]">
                {app.company || "Unknown company"}
              </span>

              <ArrowUpRight
                size={12}
                className="
                  shrink-0
                  opacity-0
                  group-hover:opacity-100
                  transition-opacity
                "
              />

            </Link>

            <p className="text-[10px] text-slate-400 mt-1">
              Application #{app.id}
            </p>

          </div>

        </div>

      </td>

      {/* ==================================================
          POSITION
      ================================================== */}

      <td className="px-5 py-4">

        <div className="min-w-[180px] max-w-[230px]">

          <p className="
            text-[12px]
            font-semibold
            text-slate-700
            truncate
          ">
            {app.role_title || "Untitled position"}
          </p>

          <p className="text-[10px] text-slate-400 mt-1">
            Job opportunity
          </p>

        </div>

      </td>

      {/* ==================================================
          LOCATION
      ================================================== */}

      <td className="px-5 py-4">

        {app.location ? (

          <div className="
            flex
            items-center
            gap-1.5
            text-[11px]
            text-slate-500
            min-w-[130px]
          ">

            <MapPin
              size={13}
              className="text-slate-400 shrink-0"
            />

            <span className="truncate max-w-[150px]">
              {app.location}
            </span>

          </div>

        ) : (

          <span className="text-[11px] text-slate-300">
            —
          </span>

        )}

      </td>

      {/* ==================================================
          APPLIED DATE
      ================================================== */}

      <td className="px-5 py-4">

        <div className="
          flex
          items-center
          gap-1.5
          text-[11px]
          text-slate-500
          whitespace-nowrap
        ">

          <CalendarDays
            size={13}
            className="text-slate-400"
          />

          {formattedDate}

        </div>

      </td>

      {/* ==================================================
          SOURCE
      ================================================== */}

      <td className="px-5 py-4">

        {app.source ? (

          <div className="
            flex
            items-center
            gap-1.5
            text-[11px]
            text-slate-500
          ">

            <ExternalLink
              size={13}
              className="text-slate-400"
            />

            <span className="capitalize">
              {app.source}
            </span>

          </div>

        ) : (

          <span className="text-[11px] text-slate-300">
            —
          </span>

        )}

      </td>

      {/* ==================================================
          STATUS
      ================================================== */}

      <td className="px-5 py-4">

        <div className="relative min-w-[175px]">

          <select
            value={app.status}
            onChange={(e) =>
              onStatusChange(
                app.id,
                e.target.value
              )
            }
            className={`
              appearance-none
              w-full
              h-9
              pl-3
              pr-8
              rounded-lg
              border
              text-[10px]
              font-bold
              uppercase
              tracking-[0.06em]
              outline-none
              cursor-pointer
              transition-all
              ${statusConfig.bg}
              ${statusConfig.border}
              ${statusConfig.color}
              focus:ring-4
              focus:ring-violet-500/10
            `}
          >

            {STATUS_OPTIONS.map((status) => (

              <option
                key={status.value}
                value={status.value}
              >
                {status.label}
              </option>

            ))}

          </select>

          <ChevronDown
            size={13}
            className="
              absolute
              right-3
              top-1/2
              -translate-y-1/2
              pointer-events-none
              text-current
              opacity-60
            "
          />

        </div>

      </td>

      {/* ==================================================
          CLASSIC ACTIONS
      ================================================== */}

      <td className="px-5 py-4">

        <div className="
          flex
          items-center
          justify-end
          gap-1.5
          min-w-[330px]
        ">

          {/* Interview Prep */}

          <ClassicActionButton
            icon={<Brain size={13} />}
            label="Interview Prep"
            onClick={() => onPrep(app)}
            variant="violet"
          />

          {/* Schedule */}

          <ClassicActionButton
            icon={<CalendarClock size={13} />}
            label="Schedule"
            onClick={() => onSchedule(app)}
            variant="blue"
          />

          {/* Notes */}

          <ClassicActionButton
            icon={<StickyNote size={13} />}
            label="Notes"
            onClick={() => onNotes(app)}
            variant="amber"
          />

          {/* Delete */}

          <ClassicActionButton
            icon={<Trash2 size={13} />}
            label="Delete"
            onClick={() => onDelete(app.id)}
            variant="danger"
          />

        </div>

      </td>

    </tr>
  );
}

/* ============================================================
   CLASSIC ACTION BUTTON
============================================================ */

function ClassicActionButton({
  icon,
  label,
  onClick,
  variant,
}) {
  const variants = {
    violet: `
      text-slate-600
      border-slate-200
      hover:text-violet-700
      hover:bg-violet-50
      hover:border-violet-200
    `,

    blue: `
      text-slate-600
      border-slate-200
      hover:text-blue-700
      hover:bg-blue-50
      hover:border-blue-200
    `,

    amber: `
      text-slate-600
      border-slate-200
      hover:text-amber-700
      hover:bg-amber-50
      hover:border-amber-200
    `,

    danger: `
      text-slate-500
      border-slate-200
      hover:text-rose-600
      hover:bg-rose-50
      hover:border-rose-200
    `,
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        h-8
        px-2.5
        rounded-lg
        border
        bg-white
        flex
        items-center
        justify-center
        gap-1.5
        text-[10px]
        font-semibold
        whitespace-nowrap
        transition-all
        active:scale-[0.98]
        ${variants[variant]}
      `}
    >

      {icon}

      {label}

    </button>
  );
}

/* ============================================================
   EMPTY STATE
============================================================ */

function EmptyState({ hasApplications }) {
  return (
    <div className="
      bg-white
      border border-slate-200
      rounded-2xl
      py-20
      px-6
      text-center
      shadow-sm
    ">

      <div className="
        w-16
        h-16
        mx-auto
        rounded-2xl
        bg-violet-50
        border border-violet-100
        flex
        items-center
        justify-center
        mb-5
      ">

        <Inbox
          size={27}
          strokeWidth={1.5}
          className="text-violet-500"
        />

      </div>

      <h3 className="
        text-[24px]
        font-semibold
        text-slate-900
        tracking-tight
      ">
        {hasApplications
          ? "No matching applications."
          : "No applications yet."}
      </h3>

      <p className="
        mt-2
        max-w-md
        mx-auto
        text-[13px]
        leading-6
        text-slate-400
      ">
        {hasApplications
          ? "Try changing your search or status filter."
          : "Add your first opportunity to start building your job search pipeline."}
      </p>

      {!hasApplications && (

        <Link
          to="/"
          className="
            jobtrack-tracker-add-application-empty
            inline-flex
            items-center
            gap-2
            mt-6
            h-10
            px-4
            rounded-lg
            bg-[#111827]
            text-white
            text-[11px]
            font-semibold
            hover:bg-violet-600
            transition-colors
          "
        >

          <Plus size={15} />

          Add application

        </Link>

      )}

    </div>
  );
}

/* ============================================================
   DATE FORMATTER
============================================================ */

function formatDate(value) {
  try {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  } catch {
    return null;
  }
}

export default TrackerPage;