import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";

const AVATAR_STYLES = [
  {
    bg: "bg-slate-100",
    text: "text-slate-700",
  },
  {
    bg: "bg-blue-50",
    text: "text-blue-700",
  },
  {
    bg: "bg-violet-50",
    text: "text-violet-700",
  },
  {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
  },
  {
    bg: "bg-amber-50",
    text: "text-amber-700",
  },
];

function PrepPage({ applications = [], onPrep }) {
  // ============================================================
  // OPEN DISCOVERY
  // ============================================================

  const handleTrackNewRole = () => {
    window.location.href = "/discovery";
  };

  // ============================================================
  // EXISTING AI PREPARATION INTEGRATION
  //
  // DO NOT REMOVE:
  // onPrep(app)
  //
  // App.jsx passes:
  // onPrep={setPrepApp}
  // ============================================================

  const handlePreparation = (app) => {
    if (onPrep) {
      onPrep(app);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <main className="w-full max-w-[1500px] mx-auto px-5 sm:px-7 lg:px-10 xl:px-12 py-8 lg:py-10">

        {/* ============================================================
            PAGE HEADER
        ============================================================ */}

        <section className="bg-white border border-slate-200 rounded-2xl shadow-[0_4px_20px_rgba(15,23,42,0.04)]">

          <div className="px-6 sm:px-8 lg:px-10 py-8 lg:py-10">

            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">

              {/* LEFT */}

              <div className="max-w-3xl">

                <div className="flex items-center gap-2 mb-4">

                  <div className="w-8 h-8 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center">
                    <Sparkles
                      size={16}
                      className="text-violet-600"
                    />
                  </div>

                  <span className="text-[11px] font-semibold text-violet-600 uppercase tracking-[0.12em]">
                    Interview Preparation
                  </span>

                </div>

                <h1 className="text-[34px] sm:text-[40px] lg:text-[46px] font-semibold tracking-[-0.035em] leading-[1.08] text-slate-950">
                  Prepare with confidence.
                </h1>

                <p className="mt-4 text-[14px] sm:text-[15px] leading-7 text-slate-500 max-w-2xl">
                  Select an application and create focused preparation
                  materials based on the company, role, and your application.
                </p>

              </div>

              {/* RIGHT SUMMARY */}

              <div className="flex items-center gap-3 shrink-0">

                <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center">
                  <BriefcaseBusiness
                    size={19}
                    className="text-slate-600"
                  />
                </div>

                <div>
                  <p className="text-[22px] font-semibold text-slate-900 leading-none">
                    {applications.length}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    Tracked applications
                  </p>
                </div>

              </div>

            </div>

          </div>

          {/* HEADER BOTTOM BAR */}

          <div className="border-t border-slate-100 px-6 sm:px-8 lg:px-10 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/60 rounded-b-2xl">

            <div className="flex items-center gap-2 text-[11px] text-slate-500">

              <span className="w-2 h-2 rounded-full bg-emerald-500" />

              <span className="font-medium">
                Preparation assistant is ready
              </span>

            </div>

            <button
              type="button"
              onClick={handleTrackNewRole}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 hover:text-violet-600 transition-colors"
            >
              Find another opportunity
              <ArrowRight size={13} />
            </button>

          </div>

        </section>

        {/* ============================================================
            PREPARATION OVERVIEW
        ============================================================ */}

        <section className="mt-7">

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

            <InfoCard
              icon={<Target size={18} />}
              title="Role-focused"
              description="Preparation is tailored around the position you're applying for."
              iconStyle="bg-blue-50 text-blue-600 border-blue-100"
            />

            <InfoCard
              icon={<CheckCircle2 size={18} />}
              title="Interview ready"
              description="Practice important questions before you walk into the interview."
              iconStyle="bg-emerald-50 text-emerald-600 border-emerald-100"
            />

            <InfoCard
              icon={<Clock3 size={18} />}
              title="Save preparation time"
              description="Get a focused starting point instead of preparing from scratch."
              iconStyle="bg-violet-50 text-violet-600 border-violet-100"
            />

          </div>

        </section>

        {/* ============================================================
            APPLICATION SECTION
        ============================================================ */}

        <section className="mt-10">

          {/* SECTION HEADER */}

          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-5">

            <div>

              <div className="flex items-center gap-2.5">

                <h2 className="text-[22px] sm:text-[25px] font-semibold tracking-[-0.02em] text-slate-950">
                  Your applications
                </h2>

                <span className="min-w-[25px] h-6 px-2 rounded-md bg-slate-100 text-slate-500 flex items-center justify-center text-[10px] font-bold">
                  {applications.length}
                </span>

              </div>

              <p className="mt-1.5 text-[12px] text-slate-400">
                Choose an application to start preparing.
              </p>

            </div>

            <button
              type="button"
              onClick={handleTrackNewRole}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-violet-600 transition-all duration-200"
            >
              <Plus size={15} />
              Track application
            </button>

          </div>

          {/* ============================================================
              APPLICATION GRID
          ============================================================ */}

          {applications.length > 0 ? (

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

              {applications.map((app, idx) => {

                const avatarStyle =
                  AVATAR_STYLES[idx % AVATAR_STYLES.length];

                const initials =
                  app.company
                    ?.split(" ")
                    .slice(0, 2)
                    .map((word) => word[0])
                    .join("")
                    .toUpperCase() || "?";

                return (
                  <ApplicationPrepCard
                    key={app.id || idx}
                    app={app}
                    initials={initials}
                    avatarStyle={avatarStyle}
                    onPreparation={handlePreparation}
                  />
                );
              })}

              {/* ADD APPLICATION */}

              <button
                type="button"
                onClick={handleTrackNewRole}
                className="
                  group
                  min-h-[245px]
                  rounded-2xl
                  border
                  border-dashed
                  border-slate-300
                  bg-white/60
                  flex
                  flex-col
                  items-center
                  justify-center
                  px-6
                  text-center
                  hover:bg-white
                  hover:border-violet-300
                  hover:shadow-[0_10px_30px_rgba(15,23,42,0.06)]
                  transition-all
                  duration-200
                "
              >

                <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-violet-50 group-hover:border-violet-100 group-hover:text-violet-600 transition-all">

                  <Plus
                    size={19}
                    className="group-hover:scale-110 transition-transform"
                  />

                </div>

                <h3 className="mt-4 text-[15px] font-semibold text-slate-800">
                  Add another application
                </h3>

                <p className="mt-1.5 text-[11px] leading-5 text-slate-400 max-w-[230px]">
                  Find a new opportunity and add it to your preparation list.
                </p>

                <span className="mt-4 inline-flex items-center gap-1 text-[10px] font-semibold text-violet-600">
                  Explore jobs
                  <ArrowRight size={12} />
                </span>

              </button>

            </div>

          ) : (

            <EmptyState onTrack={handleTrackNewRole} />

          )}

        </section>

        {/* ============================================================
            HOW PREPARATION WORKS
        ============================================================ */}

        <section className="mt-12">

          <div className="mb-5">

            <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-slate-950">
              How preparation works
            </h2>

            <p className="mt-1 text-[12px] text-slate-400">
              A simple three-step process to get interview ready.
            </p>

          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(15,23,42,0.03)]">

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">

              <ProcessStep
                number="01"
                title="Select a role"
                description="Choose the application you want to prepare for."
              />

              <ProcessStep
                number="02"
                title="Generate preparation"
                description="JobTrack creates focused material around your role."
              />

              <ProcessStep
                number="03"
                title="Practice"
                description="Review the material and prepare for your interview."
              />

            </div>

          </div>

        </section>

      </main>
    </div>
  );
}

/* ================================================================
   APPLICATION PREP CARD
================================================================ */

function ApplicationPrepCard({
  app,
  initials,
  avatarStyle,
  onPreparation,
}) {
  const status = app.status || "interested";

  const isInterview =
    status === "interview_scheduled";

  const isOffer =
    status === "offer";

  return (
    <article
      className="
        group
        bg-white
        border
        border-slate-200
        rounded-2xl
        overflow-hidden
        shadow-[0_3px_15px_rgba(15,23,42,0.035)]
        hover:-translate-y-0.5
        hover:border-slate-300
        hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)]
        transition-all
        duration-200
      "
    >

      {/* CARD CONTENT */}

      <div className="p-5">

        {/* COMPANY */}

        <div className="flex items-start justify-between gap-3">

          <div className="flex items-center gap-3 min-w-0">

            <div
              className={`
                w-11
                h-11
                shrink-0
                rounded-xl
                ${avatarStyle.bg}
                ${avatarStyle.text}
                border
                border-black/[0.04]
                flex
                items-center
                justify-center
                text-[11px]
                font-bold
              `}
            >
              {initials}
            </div>

            <div className="min-w-0">

              <h3 className="text-[14px] font-semibold text-slate-900 truncate">
                {app.company || "Unknown company"}
              </h3>

              <p className="mt-1 text-[11px] text-slate-500 truncate">
                {app.role_title || "Untitled position"}
              </p>

            </div>

          </div>

          <div className="w-7 h-7 shrink-0 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">

            <Sparkles size={13} />

          </div>

        </div>

        {/* STATUS */}

        <div className="mt-5 flex items-center justify-between">

          <div className="flex items-center gap-2 text-[10px] text-slate-400">

            <CalendarDays size={13} />

            <span>
              {isInterview
                ? "Interview scheduled"
                : isOffer
                ? "Offer stage"
                : "Application tracked"}
            </span>

          </div>

          <StatusBadge status={status} />

        </div>

      </div>

      {/* ACTION */}

      <div className="border-t border-slate-100 bg-slate-50/50 p-4">

        <button
          type="button"
          onClick={() => onPreparation(app)}
          className="
            w-full
            h-10
            rounded-lg
            bg-slate-900
            text-white
            flex
            items-center
            justify-center
            gap-2
            text-[11px]
            font-semibold
            hover:bg-violet-600
            active:scale-[0.99]
            transition-all
            duration-200
          "
        >

          <Sparkles size={14} />

          Generate preparation

          <ChevronRight
            size={14}
            className="group-hover:translate-x-0.5 transition-transform"
          />

        </button>

      </div>

    </article>
  );
}

/* ================================================================
   STATUS BADGE
================================================================ */

function StatusBadge({ status }) {

  const config = {
    interested: {
      label: "Interested",
      style: "bg-slate-100 text-slate-600 border-slate-200",
    },

    applied: {
      label: "Applied",
      style: "bg-blue-50 text-blue-700 border-blue-100",
    },

    interview_scheduled: {
      label: "Interview",
      style: "bg-violet-50 text-violet-700 border-violet-100",
    },

    offer: {
      label: "Offer",
      style: "bg-emerald-50 text-emerald-700 border-emerald-100",
    },

    rejected: {
      label: "Rejected",
      style: "bg-rose-50 text-rose-700 border-rose-100",
    },
  };

  const current =
    config[status] || config.interested;

  return (
    <span
      className={`
        inline-flex
        items-center
        h-6
        px-2
        rounded-md
        border
        text-[9px]
        font-semibold
        ${current.style}
      `}
    >
      {current.label}
    </span>
  );
}

/* ================================================================
   INFO CARD
================================================================ */

function InfoCard({
  icon,
  title,
  description,
  iconStyle,
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3 shadow-[0_3px_15px_rgba(15,23,42,0.025)]">

      <div
        className={`
          w-9
          h-9
          shrink-0
          rounded-lg
          border
          flex
          items-center
          justify-center
          ${iconStyle}
        `}
      >
        {icon}
      </div>

      <div>

        <h3 className="text-[12px] font-semibold text-slate-800">
          {title}
        </h3>

        <p className="mt-1 text-[11px] leading-5 text-slate-400">
          {description}
        </p>

      </div>

    </div>
  );
}

/* ================================================================
   PROCESS STEP
================================================================ */

function ProcessStep({
  number,
  title,
  description,
}) {
  return (
    <div className="p-6 lg:p-7">

      <div className="flex items-center gap-3">

        <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center text-[10px] font-bold">
          {number}
        </span>

        <div className="h-px flex-1 bg-slate-100 md:hidden" />

      </div>

      <h3 className="mt-5 text-[14px] font-semibold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 text-[11px] leading-5 text-slate-400">
        {description}
      </p>

    </div>
  );
}

/* ================================================================
   EMPTY STATE
================================================================ */

function EmptyState({ onTrack }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl py-16 px-6 text-center shadow-[0_3px_15px_rgba(15,23,42,0.03)]">

      <div className="w-14 h-14 mx-auto rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center">
        <Target
          size={23}
          className="text-violet-600"
        />
      </div>

      <h3 className="mt-5 text-[20px] font-semibold text-slate-900">
        No applications to prepare for
      </h3>

      <p className="mt-2 max-w-md mx-auto text-[12px] leading-6 text-slate-400">
        Track a job opportunity first. Once it's added to JobTrack,
        you can generate personalized interview preparation.
      </p>

      <button
        type="button"
        onClick={onTrack}
        className="
          mt-6
          inline-flex
          items-center
          gap-2
          h-10
          px-5
          rounded-lg
          bg-slate-900
          text-white
          text-[11px]
          font-semibold
          hover:bg-violet-600
          transition-colors
        "
      >
        <Plus size={15} />
        Track an application
      </button>

    </div>
  );
}

export default PrepPage;