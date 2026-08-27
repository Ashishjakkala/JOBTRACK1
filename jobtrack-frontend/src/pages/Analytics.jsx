import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

import {
  BriefcaseBusiness,
  CalendarCheck,
  Trophy,
  TrendingUp,
  ArrowUpRight,
  BarChart3,
  Target,
  Layers3,
} from "lucide-react";

function Analytics({ applications = [] }) {
  // ============================================================
  // STATUS HELPERS
  // ============================================================

  const INTERVIEW_STATUSES = ["interview_scheduled"];
  const OFFER_STATUSES = ["offer"];

  // ============================================================
  // MAIN STATISTICS
  // ============================================================

  const stats = useMemo(() => {
    const total = applications.length;

    const interviews = applications.filter((app) =>
      INTERVIEW_STATUSES.includes(app.status)
    ).length;

    const offers = applications.filter((app) =>
      OFFER_STATUSES.includes(app.status)
    ).length;

    const rejected = applications.filter(
      (app) => app.status === "rejected"
    ).length;

    return {
      total,
      interviews,
      offers,
      rejected,
    };
  }, [applications]);

  // ============================================================
  // FUNNEL CALCULATIONS
  //
  // Applied → Interview → Offer
  //
  // Each percentage is calculated against TOTAL applications.
  // ============================================================

  const funnelData = useMemo(() => {
    const total = applications.length;

    const interviews = applications.filter(
      (app) => app.status === "interview_scheduled"
    ).length;

    const offers = applications.filter(
      (app) => app.status === "offer"
    ).length;

    return [
      {
        name: "Applications",
        count: total,
        percentage: total > 0 ? 100 : 0,
      },
      {
        name: "Interviews",
        count: interviews,
        percentage:
          total > 0 ? Math.round((interviews / total) * 100) : 0,
      },
      {
        name: "Offers",
        count: offers,
        percentage:
          total > 0 ? Math.round((offers / total) * 100) : 0,
      },
    ];
  }, [applications]);

  // ============================================================
  // SOURCE / PLATFORM DATA
  //
  // Percentage = source applications / TOTAL applications
  // ============================================================

  const sourceData = useMemo(() => {
    const total = applications.length;

    const counts = applications.reduce((acc, app) => {
      const source = app.source || "manual";

      acc[source] = (acc[source] || 0) + 1;

      return acc;
    }, {});

    return Object.entries(counts)
      .map(([source, count]) => ({
        source,
        count,
        percentage:
          total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [applications]);

  // ============================================================
  // MONTHLY APPLICATION TREND
  //
  // Uses the actual created_at date.
  // Sorted chronologically.
  // ============================================================

  const monthlyData = useMemo(() => {
    const validApplications = applications.filter(
      (app) => app.created_at
    );

    if (validApplications.length === 0) {
      return [];
    }

    const months = {};

    validApplications.forEach((app) => {
      const date = new Date(app.created_at);

      if (Number.isNaN(date.getTime())) {
        return;
      }

      const year = date.getFullYear();
      const month = date.getMonth();

      const key = `${year}-${String(month + 1).padStart(2, "0")}`;

      if (!months[key]) {
        months[key] = {
          key,
          month: date.toLocaleString("en-US", {
            month: "short",
          }),
          year,
          applications: 0,
          interviews: 0,
          offers: 0,
        };
      }

      months[key].applications += 1;

      if (app.status === "interview_scheduled") {
        months[key].interviews += 1;
      }

      if (app.status === "offer") {
        months[key].offers += 1;
      }
    });

    return Object.values(months)
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((item) => ({
        ...item,
        label: `${item.month} ${String(item.year).slice(-2)}`,
      }));
  }, [applications]);

  // ============================================================
  // EMPTY STATE
  // ============================================================

  if (applications.length === 0) {
    return (
      <div className="min-h-screen bg-[#f8faf9] text-[#17201f]">
        <main className="max-w-[1400px] mx-auto px-6 lg:px-10 py-10">
          {/* Header */}
          <section className="border-b border-[#dce5e3] pb-8">
            <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#64716f] mb-3">
              Career Insights
            </p>

            <h1 className="font-serif text-[42px] md:text-[50px] font-semibold tracking-[-0.03em]">
              Your application analytics
            </h1>

            <p className="mt-3 text-[15px] text-[#667371] max-w-2xl leading-7">
              Understand your application activity, interview progress,
              offers, and the platforms bringing you opportunities.
            </p>
          </section>

          {/* Empty */}
          <div className="mt-8 bg-white border border-[#dce5e3] rounded-2xl p-12 md:p-16 text-center">
            <div className="w-14 h-14 mx-auto rounded-xl bg-[#edf8f6] border border-[#cce9e5] flex items-center justify-center">
              <BarChart3
                size={24}
                className="text-[#0f766e]"
              />
            </div>

            <h2 className="font-serif text-[25px] font-semibold mt-5">
              No analytics yet
            </h2>

            <p className="text-[14px] text-[#71807d] mt-2 max-w-md mx-auto leading-6">
              Start tracking job applications to see your career
              analytics and application trends here.
            </p>
          </div>
        </main>
      </div>
    );
  }

  // ============================================================
  // MAIN PAGE
  // ============================================================

  return (
    <div className="min-h-screen bg-[#f8faf9] text-[#17201f]">
      <main className="max-w-[1400px] mx-auto px-6 lg:px-10 py-10">

        {/* ========================================================
            HEADER
        ======================================================== */}

        <section className="border-b border-[#dce5e3] pb-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#64716f] mb-3">
                Career Insights
              </p>

              <h1 className="font-serif text-[42px] md:text-[50px] leading-[1.05] font-semibold tracking-[-0.03em]">
                Your application analytics
              </h1>

              <p className="mt-3 text-[15px] text-[#667371] max-w-2xl leading-7">
                A clear view of your job search activity, interview
                progress, offers, and application sources.
              </p>
            </div>

            <div className="flex items-center gap-2 px-4 py-2.5 bg-white border border-[#dce5e3] rounded-lg shadow-sm">
              <TrendingUp
                size={14}
                className="text-[#0f766e]"
              />

              <span className="text-[10px] uppercase tracking-[0.15em] font-semibold text-[#147d72]">
                Live insights
              </span>
            </div>
          </div>
        </section>

        {/* ========================================================
            STAT CARDS
            NO RESPONSE RATE HERE
        ======================================================== */}

        <section className="mt-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <StatCard
            icon={BriefcaseBusiness}
            label="Total applications"
            value={stats.total}
            description="All tracked opportunities"
          />

          <StatCard
            icon={CalendarCheck}
            label="Interviews"
            value={stats.interviews}
            description="Interview-stage applications"
          />

          <StatCard
            icon={Trophy}
            label="Offers"
            value={stats.offers}
            description="Successful applications"
          />

          <StatCard
            icon={Target}
            label="Rejected"
            value={stats.rejected}
            description="Applications not progressing"
          />

        </section>

        {/* ========================================================
            FUNNEL + SOURCE
        ======================================================== */}

        <section className="mt-6 grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* ------------------------------------------------------
              APPLICATION FUNNEL
          ------------------------------------------------------ */}

          <div className="bg-white border border-[#dce5e3] rounded-2xl p-6 md:p-7">

            <div className="flex items-start justify-between mb-7">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[#72807e]">
                  Progress
                </p>

                <h2 className="font-serif text-[24px] font-semibold mt-1">
                  Application funnel
                </h2>

                <p className="text-[13px] text-[#7a8785] mt-1">
                  How applications move through your pipeline
                </p>
              </div>

              <div className="w-9 h-9 rounded-lg bg-[#edf8f6] flex items-center justify-center">
                <Layers3
                  size={17}
                  className="text-[#0f766e]"
                />
              </div>
            </div>

            <div className="space-y-5">

              {funnelData.map((item, index) => (
                <div key={item.name}>

                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">

                      <span className="text-[11px] font-semibold text-[#8a9694]">
                        0{index + 1}
                      </span>

                      <span className="text-[13px] font-semibold text-[#273331]">
                        {item.name}
                      </span>

                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold">
                        {item.count}
                      </span>

                      <span className="text-[11px] text-[#7a8785]">
                        ({item.percentage}%)
                      </span>
                    </div>
                  </div>

                  <div className="h-3 bg-[#eef2f1] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#14b8a6] to-[#0f766e] transition-all duration-500"
                      style={{
                        width: `${item.percentage}%`,
                      }}
                    />
                  </div>

                </div>
              ))}

            </div>

            {/* Conversion insight */}

            <div className="mt-7 pt-5 border-t border-[#e5ecea]">
              <div className="flex items-center justify-between">

                <span className="text-[12px] text-[#71807d]">
                  Interview conversion
                </span>

                <span className="text-[13px] font-semibold text-[#0f766e]">
                  {stats.total > 0
                    ? Math.round(
                        (stats.interviews / stats.total) * 100
                      )
                    : 0}
                  %
                </span>

              </div>
            </div>
          </div>

          {/* ------------------------------------------------------
              APPLICATION SOURCES
          ------------------------------------------------------ */}

          <div className="bg-white border border-[#dce5e3] rounded-2xl p-6 md:p-7">

            <div className="flex items-start justify-between mb-7">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[#72807e]">
                  Sources
                </p>

                <h2 className="font-serif text-[24px] font-semibold mt-1">
                  Where you apply
                </h2>

                <p className="text-[13px] text-[#7a8785] mt-1">
                  Distribution of your tracked applications
                </p>
              </div>

              <div className="w-9 h-9 rounded-lg bg-[#f3f0ff] flex items-center justify-center">
                <BarChart3
                  size={17}
                  className="text-[#6d28d9]"
                />
              </div>
            </div>

            <div className="space-y-5">

              {sourceData.map((source) => (
                <div key={source.source}>

                  <div className="flex items-center justify-between mb-2">

                    <span className="text-[13px] font-semibold capitalize text-[#273331]">
                      {source.source}
                    </span>

                    <div className="flex items-center gap-2">

                      <span className="text-[12px] text-[#7a8785]">
                        {source.count} applications
                      </span>

                      <span className="text-[11px] font-semibold text-[#0f766e]">
                        {source.percentage}%
                      </span>

                    </div>

                  </div>

                  <div className="h-2.5 bg-[#eef2f1] rounded-full overflow-hidden">

                    <div
                      className="h-full rounded-full bg-[#6d28d9] transition-all duration-500"
                      style={{
                        width: `${source.percentage}%`,
                      }}
                    />

                  </div>

                </div>
              ))}

            </div>

          </div>

        </section>

        {/* ========================================================
            APPLICATION TREND
        ======================================================== */}

        <section className="mt-6 bg-white border border-[#dce5e3] rounded-2xl p-6 md:p-7">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">

            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[#72807e]">
                Activity
              </p>

              <h2 className="font-serif text-[24px] font-semibold mt-1">
                Application activity
              </h2>

              <p className="text-[13px] text-[#7a8785] mt-1">
                Applications, interviews, and offers over time
              </p>
            </div>

            <div className="flex items-center gap-5">

              <Legend
                label="Applications"
                className="bg-[#17201f]"
              />

              <Legend
                label="Interviews"
                className="bg-[#14b8a6]"
              />

              <Legend
                label="Offers"
                className="bg-[#6d28d9]"
              />

            </div>

          </div>

          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>

              <LineChart
                data={monthlyData}
                margin={{
                  top: 10,
                  right: 10,
                  left: -10,
                  bottom: 5,
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#edf1f0"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  tick={{
                    fontSize: 11,
                    fill: "#71807d",
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{
                    fontSize: 11,
                    fill: "#71807d",
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #dce5e3",
                    borderRadius: "10px",
                    boxShadow:
                      "0 10px 30px rgba(0,0,0,0.08)",
                  }}
                  labelStyle={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#17201f",
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#17201f"
                  strokeWidth={3}
                  dot={{
                    r: 3,
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 5,
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="interviews"
                  name="Interviews"
                  stroke="#14b8a6"
                  strokeWidth={3}
                  dot={{
                    r: 3,
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 5,
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="offers"
                  name="Offers"
                  stroke="#6d28d9"
                  strokeWidth={3}
                  dot={{
                    r: 3,
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 5,
                  }}
                />

              </LineChart>

            </ResponsiveContainer>
          ) : (
            <div className="h-[320px] flex items-center justify-center border border-dashed border-[#dce5e3] rounded-xl bg-[#fafcfb]">
              <div className="text-center">

                <TrendingUp
                  size={25}
                  className="mx-auto text-[#9aa6a4]"
                />

                <p className="text-[14px] font-medium mt-3 text-[#53615f]">
                  No timeline data available
                </p>

                <p className="text-[12px] text-[#8a9694] mt-1">
                  Applications need a valid created date.
                </p>

              </div>
            </div>
          )}

        </section>

        {/* ========================================================
            SUMMARY
        ======================================================== */}

        <section className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">

          <InsightCard
            title="Interview conversion"
            value={
              stats.total > 0
                ? `${Math.round(
                    (stats.interviews / stats.total) * 100
                  )}%`
                : "0%"
            }
            description="Applications reaching the interview stage"
          />

          <InsightCard
            title="Offer conversion"
            value={
              stats.total > 0
                ? `${Math.round(
                    (stats.offers / stats.total) * 100
                  )}%`
                : "0%"
            }
            description="Applications resulting in offers"
          />

          <InsightCard
            title="Tracked pipeline"
            value={stats.total}
            description="Total opportunities currently recorded"
          />

        </section>

      </main>
    </div>
  );
}

// ================================================================
// STAT CARD
// ================================================================

function StatCard({
  icon: Icon,
  label,
  value,
  description,
}) {
  return (
    <div className="bg-white border border-[#dce5e3] rounded-2xl p-5 hover:border-[#b8dcd7] hover:shadow-sm transition-all">

      <div className="flex items-start justify-between">

        <div className="w-10 h-10 rounded-xl bg-[#edf8f6] border border-[#d4ebe7] flex items-center justify-center">
          <Icon
            size={18}
            className="text-[#0f766e]"
          />
        </div>

        <ArrowUpRight
          size={15}
          className="text-[#a0aba9]"
        />

      </div>

      <p className="text-[10px] uppercase tracking-[0.13em] font-semibold text-[#788582] mt-5">
        {label}
      </p>

      <p className="text-[30px] font-semibold tracking-[-0.02em] mt-1">
        {value}
      </p>

      <p className="text-[11px] text-[#899592] mt-1">
        {description}
      </p>

    </div>
  );
}

// ================================================================
// LEGEND
// ================================================================

function Legend({ label, className }) {
  return (
    <div className="flex items-center gap-2">

      <span
        className={`w-2.5 h-2.5 rounded-full ${className}`}
      />

      <span className="text-[11px] text-[#71807d]">
        {label}
      </span>

    </div>
  );
}

// ================================================================
// INSIGHT CARD
// ================================================================

function InsightCard({
  title,
  value,
  description,
}) {
  return (
    <div className="bg-white border border-[#dce5e3] rounded-2xl p-5">

      <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-[#788582]">
        {title}
      </p>

      <p className="font-serif text-[28px] font-semibold mt-2 text-[#17201f]">
        {value}
      </p>

      <p className="text-[12px] text-[#7a8785] mt-1 leading-5">
        {description}
      </p>

    </div>
  );
}

export default Analytics;