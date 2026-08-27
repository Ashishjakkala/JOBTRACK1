import { useEffect, useState } from "react";
import {
  Search,
  MapPin,
  Compass,
  BriefcaseBusiness,
  ExternalLink,
  Plus,
  CheckCircle2,
  Sparkles,
  Building2,
  SlidersHorizontal,
  ArrowUpRight,
  Loader2,
  XCircle,
} from "lucide-react";
import client from "../api/client";
import InterestPopup from "../components/InterestPopup";

const QUICK_FILTERS = [
  { label: "Remote", value: "remote" },
  { label: "Full-time", value: "full-time" },
  { label: "Frontend", value: "frontend" },
  { label: "Backend", value: "backend" },
];

const ACCENTS = [
  "border-l-emerald-500",
  "border-l-violet-500",
  "border-l-blue-500",
  "border-l-amber-500",
];

function DiscoveryPage({ onTracked }) {
  const [query, setQuery] = useState("developer");
  const [location, setLocation] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [trackedJobs, setTrackedJobs] = useState([]);
  const [trackingJobId, setTrackingJobId] = useState(null);

  // ============================================================
  // INTEREST ONBOARDING
  // ============================================================

  const [showInterestPopup, setShowInterestPopup] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [interestLocation, setInterestLocation] = useState("");
  const [interestWorkType, setInterestWorkType] = useState("full-time");
  const [savingInterests, setSavingInterests] = useState(false);

  const INTEREST_STORAGE_KEY = "jobtrack_interests";
  const ONBOARDING_COMPLETED_KEY =
    "jobtrack_interest_onboarding_completed";

  const INTEREST_OPTIONS = [
    "Python",
    "Django",
    "React",
    "JavaScript",
    "Frontend",
    "Backend",
    "Full Stack",
    "Data Analyst",
    "Data Science",
    "Cyber Security",
    "Cloud / AWS",
    "DevOps",
    "AI / Machine Learning",
    "UI / UX",
  ];

  const toggleInterest = (interest) => {
    setSelectedInterests((prev) => {
      if (prev.includes(interest)) {
        return prev.filter((item) => item !== interest);
      }

      if (prev.length >= 5) {
        return prev;
      }

      return [...prev, interest];
    });
  };

  // Show the popup only for users who have NOT completed onboarding.
  // Existing users can reopen it using the "Change interests" button.
  const loadInterestOnboarding = () => {
    const completed =
      localStorage.getItem(ONBOARDING_COMPLETED_KEY);

    const saved =
      localStorage.getItem(INTEREST_STORAGE_KEY);

    if (saved) {
      try {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed.interests)) {
          setSelectedInterests(parsed.interests);
        }

        if (typeof parsed.location === "string") {
          setInterestLocation(parsed.location);
        }

        if (typeof parsed.work_type === "string") {
          setInterestWorkType(parsed.work_type);
        }
      } catch (storageError) {
        console.error(
          "Could not load saved interests:",
          storageError
        );

        localStorage.removeItem(INTEREST_STORAGE_KEY);
      }
    }

    // Do not open the popup automatically.
    // The user opens it by clicking "Start exploring".
  };

  // Allow an existing user to change preferences again.
  const openInterestPreferences = () => {
    const saved =
      localStorage.getItem(INTEREST_STORAGE_KEY);

    if (saved) {
      try {
        const parsed = JSON.parse(saved);

        setSelectedInterests(
          Array.isArray(parsed.interests)
            ? parsed.interests
            : []
        );

        setInterestLocation(
          typeof parsed.location === "string"
            ? parsed.location
            : ""
        );

        setInterestWorkType(
          typeof parsed.work_type === "string"
            ? parsed.work_type
            : "full-time"
        );
      } catch {
        setSelectedInterests([]);
        setInterestLocation("");
        setInterestWorkType("full-time");
      }
    }

    setShowInterestPopup(true);
  };

  const saveInterestPreferences = async () => {
    if (selectedInterests.length === 0) {
      setError("Please select at least one interest.");
      return;
    }

    setSavingInterests(true);
    setError("");

    const preferences = {
      interests: selectedInterests,
      location: interestLocation.trim(),
      work_type: interestWorkType,
    };

    try {
      // Save to backend if the preferences endpoint exists.
      // A 404 is allowed so the frontend still works with localStorage.
      try {
        await client.post(
          "/jobs/preferences/",
          preferences
        );
      } catch (preferenceError) {
        if (preferenceError?.response?.status !== 404) {
          throw preferenceError;
        }
      }

      localStorage.setItem(
        INTEREST_STORAGE_KEY,
        JSON.stringify(preferences)
      );

      // Mark onboarding complete only after Save.
      // This prevents the popup from appearing again automatically.
      localStorage.setItem(
        ONBOARDING_COMPLETED_KEY,
        "true"
      );

      setShowInterestPopup(false);

      // Search jobs based on the user's answers.
      const interestQuery =
        selectedInterests.join(" ");

      setQuery(interestQuery);
      setLocation(
        interestLocation.trim()
      );

      await runSearch(
        interestQuery,
        interestLocation.trim(),
        interestWorkType
      );
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.error ||
          "Could not save your interests. Please try again."
      );
    } finally {
      setSavingInterests(false);
    }
  };

  const skipInterestOnboarding = () => {
    // Skip only for the first onboarding popup.
    // The user can still change interests later.
    localStorage.setItem(
      ONBOARDING_COMPLETED_KEY,
      "true"
    );

    setShowInterestPopup(false);
  };

  useEffect(() => {
    // Load saved preferences only.
    // The InterestPopup is opened manually with "Start exploring".
    loadInterestOnboarding();
  }, []);

  const runSearch = (
    q = query,
    loc = location,
    workType = interestWorkType
  ) => {
    setError("");
    setLoading(true);
    setSearched(true);

    client
      .get("/jobs/search/", {
        params: {
          q,
          location: loc,
          work_type: workType,
        },
      })
      .then((res) => {
        setResults(res.data.results || []);
      })
      .catch(() => {
        setError("Could not fetch jobs. Please try again.");
        setResults([]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleSearch = (e) => {
    e.preventDefault();

    if (!query.trim()) {
      setError("Please enter a job title or keyword.");
      return;
    }

    runSearch(query, location, interestWorkType);
  };

  const handleQuickFilter = (filter) => {
    setQuery(filter);
    runSearch(filter, location, interestWorkType);
  };

  const handleTrack = async (job) => {
    const jobId = job.adzuna_ref || job.id;

    if (!jobId || trackedJobs.includes(jobId) || trackingJobId === jobId) {
      return;
    }

    setError("");
    setTrackingJobId(jobId);

    try {
      await client.post("/applications/", {
        company: job.company || "Unknown company",
        role_title: job.title || "Untitled position",
        status: "interested",
        source: "adzuna",
      });

      setTrackedJobs((prev) =>
        prev.includes(jobId) ? prev : [...prev, jobId]
      );

      if (typeof onTracked === "function") {
        onTracked();
      }
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.error ||
          "Could not track this job. Please try again."
      );
    } finally {
      setTrackingJobId(null);
    }
  };

  const isTracked = (job) => {
    const id = job.adzuna_ref || job.id;
    return trackedJobs.includes(id);
  };

  return (
    <>
      {showInterestPopup && (
        <InterestPopup
          interests={INTEREST_OPTIONS}
          selectedInterests={selectedInterests}
          location={interestLocation}
          workType={interestWorkType}
          saving={savingInterests}
          onToggleInterest={toggleInterest}
          onLocationChange={setInterestLocation}
          onWorkTypeChange={setInterestWorkType}
          onSave={saveInterestPreferences}
          onSkip={skipInterestOnboarding}
        />
      )}

      <div className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <main className="w-full max-w-[1600px] mx-auto px-5 sm:px-7 lg:px-10 py-7 lg:py-9">

        {/* ============================================================
            HERO HEADER
        ============================================================ */}

        <section className="relative overflow-hidden rounded-[28px] bg-[#111827] shadow-[0_20px_60px_rgba(15,23,42,0.12)]">

          {/* Decorative background */}

          <div className="absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-3xl" />

          <div className="absolute right-[18%] -bottom-40 h-[320px] w-[320px] rounded-full bg-violet-500/10 blur-3xl" />

          <div className="absolute inset-0 opacity-[0.035]">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
            />
          </div>

          <div className="relative z-10 px-7 py-8 sm:px-9 lg:px-12 lg:py-10">

            <div className="max-w-3xl">

              {/* Eyebrow */}

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.06] text-emerald-300 text-[10px] uppercase tracking-[0.18em] font-bold">

                <Sparkles size={12} />

                Job discovery

              </div>

              {/* Heading */}

              <h1 className="mt-5 text-white text-[34px] sm:text-[42px] lg:text-[52px] font-semibold tracking-[-0.04em] leading-[1.05]">

                Find your next
                <span className="block text-emerald-400">
                  opportunity.
                </span>

              </h1>

              <p className="mt-4 max-w-2xl text-[14px] sm:text-[15px] leading-6 text-slate-300">

                Search thousands of job opportunities, discover roles that
                match your goals, and add the best ones directly to your
                JobTrack pipeline.

              </p>

            </div>

            {/* ========================================================
                SEARCH PANEL
            ======================================================== */}

            <form
              onSubmit={handleSearch}
              className="relative mt-8 rounded-2xl border border-white/10 bg-white/[0.07] backdrop-blur-xl p-3"
            >

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px_auto] gap-2">

                {/* Job search */}

                <div className="relative">

                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Job title, skills or keywords..."
                    className="w-full h-12 rounded-xl bg-white text-slate-900 border border-white/10 pl-11 pr-4 text-[13px] outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-emerald-400/10"
                  />

                </div>

                {/* Location */}

                <div className="relative">

                  <MapPin
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Location"
                    className="w-full h-12 rounded-xl bg-white text-slate-900 border border-white/10 pl-11 pr-4 text-[13px] outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-emerald-400/10"
                  />

                </div>

                {/* Search button */}

                <button
                  type="submit"
                  disabled={loading}
                  className="h-12 px-7 rounded-xl bg-emerald-500 text-white text-[12px] font-bold flex items-center justify-center gap-2 hover:bg-emerald-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >

                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Searching
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      Search jobs
                    </>
                  )}

                </button>

              </div>

              {/* Quick filters */}

              <div className="mt-3 flex flex-wrap items-center gap-2 px-1">

                <div className="flex items-center gap-2 mr-1 text-slate-400">

                  <SlidersHorizontal size={13} />

                  <span className="text-[10px] uppercase tracking-[0.13em] font-bold">
                    Quick search
                  </span>

                </div>

                {QUICK_FILTERS.map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => handleQuickFilter(filter.value)}
                    className="h-8 px-3.5 rounded-lg border border-white/10 bg-white/[0.05] text-slate-300 text-[10px] font-semibold hover:bg-white/10 hover:text-white transition-colors"
                  >
                    {filter.label}
                  </button>
                ))}

              </div>

            </form>

          </div>
        </section>

        {/* ============================================================
            ERROR
        ============================================================ */}

        {error && (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">

            <XCircle
              size={17}
              className="text-rose-600 shrink-0"
            />

            <p className="text-[12px] text-rose-700">
              {error}
            </p>

          </div>
        )}

        {/* ============================================================
            RESULTS HEADER
        ============================================================ */}

        {searched && (
          <section className="mt-8">

            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">

              <div>

                <div className="flex items-center gap-3">

                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">

                    <BriefcaseBusiness
                      size={17}
                      className="text-emerald-600"
                    />

                  </div>

                  <div>

                    <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-slate-900">
                      Job opportunities
                    </h2>

                    {!loading && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {results.length} opportunities found
                      </p>
                    )}

                  </div>

                </div>

              </div>

              {!loading && (
                <button
                  type="button"
                  onClick={openInterestPreferences}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-[10px] font-semibold hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors"
                >
                  Change interests
                </button>
              )}

            </div>

          </section>
        )}

        {/* ============================================================
            INITIAL EMPTY STATE
        ============================================================ */}

        {!searched && !loading && (
          <section className="mt-8">

            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">

              <div className="px-6 py-5 border-b border-slate-100">

                <div className="flex items-center gap-3">

                  <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center">

                    <Compass
                      size={18}
                      className="text-violet-600"
                    />

                  </div>

                  <div>

                    <h2 className="text-[14px] font-bold text-slate-900">
                      Start exploring
                    </h2>

                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Search for a role to see available opportunities.
                    </p>

                  </div>

                </div>

              </div>

              <div className="px-6 py-14 text-center">

                <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center">

                  <Search
                    size={24}
                    className="text-slate-300"
                  />

                </div>

                <h3 className="mt-5 text-[18px] font-semibold text-slate-800">
                  What are you looking for?
                </h3>

                <p className="mt-2 max-w-md mx-auto text-[12px] leading-5 text-slate-400">
                  Tell us what you're interested in and we'll help you find
                  relevant opportunities.
                </p>

                <button
                  type="button"
                  onClick={openInterestPreferences}
                  className="mt-6 h-11 px-6 rounded-xl bg-emerald-500 text-white text-[12px] font-bold inline-flex items-center justify-center gap-2 hover:bg-emerald-400 transition-all shadow-sm"
                >
                  <Sparkles size={15} />
                  Start exploring
                </button>

              </div>

            </div>

          </section>
        )}

        {/* ============================================================
            LOADING
        ============================================================ */}

        {loading && (
          <section className="mt-5">

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-white border border-slate-200 rounded-2xl p-5 animate-pulse"
                >

                  <div className="flex gap-4">

                    <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />

                    <div className="flex-1">

                      <div className="h-4 w-2/3 bg-slate-100 rounded" />

                      <div className="h-3 w-1/3 bg-slate-100 rounded mt-3" />

                    </div>

                  </div>

                  <div className="h-3 w-1/2 bg-slate-100 rounded mt-6" />

                  <div className="h-10 w-full bg-slate-100 rounded-lg mt-6" />

                </div>
              ))}

            </div>

          </section>
        )}

        {/* ============================================================
            NO RESULTS
        ============================================================ */}

        {!loading && searched && results.length === 0 && (
          <section className="mt-5">

            <div className="bg-white border border-slate-200 rounded-2xl py-16 px-6 text-center">

              <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center">

                <Compass
                  size={24}
                  className="text-slate-300"
                />

              </div>

              <h3 className="mt-5 text-[18px] font-semibold text-slate-800">
                No opportunities found
              </h3>

              <p className="mt-2 text-[12px] text-slate-400">
                Try another job title, keyword, or location.
              </p>

            </div>

          </section>
        )}

        {/* ============================================================
            JOB RESULTS
        ============================================================ */}

        {!loading && results.length > 0 && (
          <section className="mt-5">

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

              {results.map((job, index) => (
                <JobCard
                  key={job.adzuna_ref || job.id || index}
                  job={job}
                  index={index}
                  tracked={isTracked(job)}
                  tracking={trackingJobId === (job.adzuna_ref || job.id)}
                  onTrack={handleTrack}
                />
              ))}

            </div>

          </section>
        )}

        {/* ============================================================
            FOOTER
        ============================================================ */}

        {results.length > 0 && !loading && (
          <div className="mt-7 flex items-center justify-between">

            <p className="text-[10px] text-slate-400">
              Showing {results.length} opportunities
            </p>

            <p className="text-[10px] uppercase tracking-[0.12em] font-semibold text-slate-300">
              JobTrack Career OS
            </p>

          </div>
        )}

      </main>
      </div>
    </>
  );
}

/* ================================================================
   JOB CARD
================================================================ */

function JobCard({
  job,
  index,
  tracked,
  tracking,
  onTrack,
}) {
  const initials =
    job.company
      ?.split(" ")
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "J";

  return (
    <article
      className={`
        group
        relative
        overflow-hidden
        bg-white
        border border-slate-200
        border-l-[3px]
        ${ACCENTS[index % ACCENTS.length]}
        rounded-2xl
        shadow-[0_3px_14px_rgba(15,23,42,0.04)]
        hover:-translate-y-0.5
        hover:shadow-[0_14px_35px_rgba(15,23,42,0.08)]
        transition-all
        duration-200
      `}
    >

      <div className="p-5">

        {/* =========================================================
            TOP
        ========================================================= */}

        <div className="flex items-start gap-4">

          {/* Company logo/avatar */}

          <div className="w-11 h-11 shrink-0 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">

            <span className="text-[11px] font-bold text-slate-600">
              {initials}
            </span>

          </div>

          {/* Job information */}

          <div className="min-w-0 flex-1">

            <div className="flex items-start justify-between gap-3">

              <div className="min-w-0">

                <h3 className="text-[15px] font-bold text-slate-900 leading-5 group-hover:text-emerald-700 transition-colors">

                  {job.title || "Untitled position"}

                </h3>

                <div className="flex items-center gap-1.5 mt-1.5">

                  <Building2
                    size={12}
                    className="text-slate-400 shrink-0"
                  />

                  <p className="text-[11px] font-medium text-slate-500 truncate">
                    {job.company || "Unknown company"}
                  </p>

                </div>

              </div>

              {job.url && (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  title="View original job"
                  className="w-8 h-8 shrink-0 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 hover:border-emerald-100 transition-colors"
                >
                  <ExternalLink size={14} />
                </a>
              )}

            </div>

          </div>

        </div>

        {/* =========================================================
            JOB META
        ========================================================= */}

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">

          {job.location && (
            <div className="flex items-center gap-1.5 text-slate-500">

              <MapPin
                size={13}
                className="text-slate-400"
              />

              <span className="text-[11px] truncate max-w-[230px]">
                {job.location}
              </span>

            </div>
          )}

          <div className="flex items-center gap-1.5 text-slate-400">

            <BriefcaseBusiness size={13} />

            <span className="text-[11px]">
              Job opportunity
            </span>

          </div>

        </div>

        {/* =========================================================
            DIVIDER
        ========================================================= */}

        <div className="my-5 border-t border-slate-100" />

        {/* =========================================================
            ACTION AREA
        ========================================================= */}

        <div className="flex items-center justify-between gap-3">

          <div>

            {tracked ? (
              <div className="flex items-center gap-2 text-emerald-600">

                <CheckCircle2 size={15} />

                <span className="text-[11px] font-semibold">
                  Added to tracker
                </span>

              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-400">

                <Sparkles size={13} />

                <span className="text-[10px]">
                  Save this opportunity
                </span>

              </div>
            )}

          </div>

          <div className="flex items-center gap-2">

            {job.url && (
              <a
                href={job.url}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-[10px] font-semibold flex items-center gap-1.5 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              >
                View job
                <ArrowUpRight size={13} />
              </a>
            )}

            <button
              type="button"
              disabled={tracked || tracking}
              onClick={() => onTrack(job)}
              className={`
                h-9 px-4 rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition-all
                ${
                  tracked
                    ? "bg-emerald-50 text-emerald-600 border border-emerald-100 cursor-default"
                    : "bg-[#111827] text-white hover:bg-emerald-600 shadow-sm"
                }
              `}
            >

              {tracked ? (
                <>
                  <CheckCircle2 size={14} />
                  Tracked
                </>
              ) : tracking ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Tracking
                </>
              ) : (
                <>
                  <Plus size={14} />
                  Track job
                </>
              )}

            </button>

          </div>

        </div>

      </div>

    </article>
  );
}

export default DiscoveryPage;