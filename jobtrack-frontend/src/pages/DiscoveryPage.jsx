import { useEffect, useRef, useState } from "react";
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

const POSTED_FILTERS = [
  { label: "Any time", value: "any" },
  { label: "Last 24 hours", value: "24h" },
  { label: "Last 48 hours", value: "48h" },
];

const EXPERIENCE_FILTERS = [
  { label: "All experience levels", value: "all" },
  { label: "Freshers", value: "freshers" },
  { label: "Experienced", value: "experienced" },
];

const ACCENTS = [
  "border-l-emerald-500",
  "border-l-violet-500",
  "border-l-blue-500",
  "border-l-amber-500",
];

function DiscoveryPage({ onTracked }) {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [trackedJobs, setTrackedJobs] = useState([]);
  const [trackingJobId, setTrackingJobId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [selectedMatchJob, setSelectedMatchJob] = useState(null);
  const [matchResumes, setMatchResumes] = useState([]);
  const [selectedMatchResumeId, setSelectedMatchResumeId] = useState("");
  const [matchResult, setMatchResult] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState("");

  // ============================================================
  // DISCOVERY FILTERS
  // ============================================================

  const [showFilters, setShowFilters] = useState(false);
  const [postedFilter, setPostedFilter] = useState("any");
  const [experienceFilter, setExperienceFilter] = useState("all");

  // ============================================================
  // INTEREST ONBOARDING
  // ============================================================

  const [showInterestPopup, setShowInterestPopup] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [interestLocations, setInterestLocations] = useState([""]);
  const [interestWorkType, setInterestWorkType] = useState("full-time");
  const [savingInterests, setSavingInterests] = useState(false);

  // Every discovery request gets a sequence number. If the user changes
  // filters quickly, an older response must never overwrite the newest one.
  const discoveryRequestIdRef = useRef(0);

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

  const normalizeLocations = (value) => {
    if (Array.isArray(value)) {
      return value
        .map((item) => String(item || "").trim())
        .filter(Boolean)
        .slice(0, 3);
    }

    if (typeof value === "string") {
      // New backend format uses || between locations.
      const split = value
        .split("||")
        .map((item) => item.trim())
        .filter(Boolean);

      if (split.length > 0) {
        return split.slice(0, 3);
      }

      return value.trim() ? [value.trim()] : [];
    }

    return [];
  };

  const setInterestLocationAt = (index, value) => {
    setInterestLocations((prev) => {
      const next = [...prev];
      next[index] = value;
      return next.slice(0, 3);
    });
  };

  const addInterestLocation = () => {
    setInterestLocations((prev) =>
      prev.length >= 3 ? prev : [...prev, ""]
    );
  };

  const removeInterestLocation = (index) => {
    setInterestLocations((prev) => {
      if (prev.length <= 1) {
        return prev;
      }

      const next = prev.filter((_, itemIndex) => itemIndex !== index);
      return next.length ? next : [""];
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

        const savedLocations = normalizeLocations(
          parsed.locations ?? parsed.location
        );

        setInterestLocations(
          savedLocations.length ? savedLocations : [""]
        );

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

        const savedLocations = normalizeLocations(
          parsed.locations ?? parsed.location
        );

        setInterestLocations(
          savedLocations.length ? savedLocations : [""]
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

    const cleanLocations = interestLocations
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 3);

    if (cleanLocations.length === 0) {
      setError("Please add at least one preferred location.");
      setSavingInterests(false);
      return;
    }

    const preferences = {
      interests: selectedInterests,
      locations: cleanLocations,
      // Keep the legacy field for compatibility with existing data.
      location: cleanLocations.join(" || "),
      work_type: interestWorkType,
    };

    try {
      await client.post("/jobs/preferences/", preferences);

      localStorage.setItem(
        INTEREST_STORAGE_KEY,
        JSON.stringify(preferences)
      );
      localStorage.setItem(
        ONBOARDING_COMPLETED_KEY,
        "true"
      );

      setShowInterestPopup(false);

      // Saved preferences are for recommendations only.
      // Keep the manual search form empty.
      setQuery("");
      setLocation("");
      setCurrentPage(1);

      await loadRecommendedJobs(1);
    } catch (err) {
      if (err?.response?.status === 404) {
        localStorage.setItem(
          INTEREST_STORAGE_KEY,
          JSON.stringify(preferences)
        );
        localStorage.setItem(
          ONBOARDING_COMPLETED_KEY,
          "true"
        );

        setShowInterestPopup(false);
        setQuery("");
        setLocation("");
        setCurrentPage(1);

        await loadRecommendedJobsFromLocalPreferences(
          preferences,
          1
        );
      } else {
        setError(
          err?.response?.data?.detail ||
            err?.response?.data?.error ||
            "Could not save your interests. Please try again."
        );
      }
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

  // ============================================================
  // JOB NORMALIZATION / DEDUPLICATION
  // ============================================================

  const normalizeJobText = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/https?:\/\/[^\s]+/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

  const getJobIdentityKeys = (job) => {
    const keys = [];

    const adzunaId = String(job?.adzuna_ref || "").trim();
    if (adzunaId) {
      keys.push(`adzuna:${adzunaId}`);
    }

    const normalizedUrl = String(job?.url || "")
      .trim()
      .toLowerCase()
      .replace(/[?#].*$/, "")
      .replace(/\/$/, "");

    if (normalizedUrl) {
      keys.push(`url:${normalizedUrl}`);
    }

    const title = normalizeJobText(job?.title);
    const company = normalizeJobText(job?.company);
    const location = normalizeJobText(job?.location);

    if (title && company) {
      keys.push(`job:${title}|${company}|${location}`);
    }

    return keys;
  };

  const dedupeJobs = (jobs) => {
    const seen = new Set();
    const unique = [];

    for (const job of Array.isArray(jobs) ? jobs : []) {
      const identityKeys = getJobIdentityKeys(job);

      // A duplicate is removed when ANY strong identity matches.
      // This catches the same posting even when Adzuna gives it
      // different IDs/URLs during different interest/location queries.
      if (
        identityKeys.length === 0 ||
        identityKeys.some((key) => seen.has(key))
      ) {
        continue;
      }

      identityKeys.forEach((key) => seen.add(key));
      unique.push(job);
    }

    return unique;
  };

  // ============================================================
  // EXPERIENCE / RECENCY CLASSIFICATION
  // ============================================================

  const getJobCreatedDate = (job) => {
    const raw =
      job?.created ||
      job?.created_at ||
      job?.date ||
      job?.posted_at ||
      job?.createdAt;

    if (!raw) {
      return null;
    }

    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const isWithinPostedWindow = (job, filter) => {
    if (filter === "any") {
      return true;
    }

    const created = getJobCreatedDate(job);

    // Some older/search API responses do not expose Adzuna's
    // created timestamp. Do not incorrectly hide those jobs.
    if (!created) {
      return true;
    }

    const hours = filter === "24h" ? 24 : 48;
    const ageMs = Date.now() - created.getTime();

    return ageMs >= 0 && ageMs <= hours * 60 * 60 * 1000;
  };

  const getExperienceLevel = (job) => {
    const text = normalizeJobText(
      [
        job?.title,
        job?.description,
        job?.category,
      ].join(" ")
    );

    const fresherPatterns = [
      /\bfresher\b/,
      /\bfreshers\b/,
      /entry level/,
      /entry level job/,
      /graduate role/,
      /recent graduate/,
      /new graduate/,
      /no experience/,
      /without experience/,
      /0 1 year/,
      /0 2 year/,
      /0 to 1 year/,
      /0 to 2 year/,
      /junior developer/,
      /junior engineer/,
      /trainee/,
      /internship/,
      /intern role/,
    ];

    const experiencedPatterns = [
      /\bsenior\b/,
      /\blead\b/,
      /\bprincipal\b/,
      /\bmanager\b/,
      /\barchitect\b/,
      /\bdirector\b/,
      /2 years? experience/,
      /3 years? experience/,
      /4 years? experience/,
      /5 years? experience/,
      /6 years? experience/,
      /7 years? experience/,
      /8 years? experience/,
      /9 years? experience/,
      /10 years? experience/,
      /2  years/,
      /3  years/,
      /4  years/,
      /5  years/,
      /2 plus years/,
      /3 plus years/,
      /4 plus years/,
      /5 plus years/,
    ];

    if (fresherPatterns.some((pattern) => pattern.test(text))) {
      return "freshers";
    }

    if (experiencedPatterns.some((pattern) => pattern.test(text))) {
      return "experienced";
    }

    return "unknown";
  };

  const matchesExperienceFilter = (job, filter) => {
    if (filter === "all") {
      return true;
    }

    const level = getExperienceLevel(job);

    if (filter === "freshers") {
      return level === "freshers";
    }

    if (filter === "experienced") {
      return level === "experienced";
    }

    return true;
  };

  // The backend performs the real Adzuna filtering. We also apply a
  // lightweight client-side safety check so stale/over-broad responses can
  // never make a selected filter appear to do nothing.
  const getFilteredResults = (jobs) => {
    let filtered = dedupeJobs(jobs);

    if (experienceFilter !== "all") {
      filtered = filtered.filter((job) =>
        matchesExperienceFilter(job, experienceFilter)
      );
    }

    if (postedFilter !== "any") {
      filtered = filtered.filter((job) =>
        isWithinPostedWindow(job, postedFilter)
      );
    }

    return filtered;
  };

  const loadRecommendedJobsFromLocalPreferences = async (
    preferences,
    page = 1,
    posted = postedFilter,
    experience = experienceFilter
  ) => {
    const interests = Array.isArray(preferences?.interests)
      ? preferences.interests.filter(Boolean)
      : [];

    const locations = normalizeLocations(
      preferences?.locations ?? preferences?.location
    );

    if (interests.length === 0 || locations.length === 0) {
      setSearched(false);
      setResults([]);
      setHasNextPage(false);
      setTotalAvailable(0);
      return;
    }

    setLoading(true);
    setSearched(true);
    setError("");

    const requestId = ++discoveryRequestIdRef.current;

    try {
      const response = await client.get("/jobs/recommended/", {
        params: {
          page,
          posted,
          experience,
        },
      });

      // Ignore a late response from an older filter/search request.
      if (requestId !== discoveryRequestIdRef.current) {
        return;
      }

      const data = response.data || {};

      setResults(
        dedupeJobs(
          Array.isArray(data.results)
            ? data.results
            : []
        )
      );
      setCurrentPage(
        Number(data.page || page)
      );
      setHasNextPage(
        Boolean(data.has_next)
      );
      setTotalAvailable(
        Number(data.total_available || data.count || 0)
      );
    } catch (err) {
      setResults([]);
      setHasNextPage(false);
      setTotalAvailable(0);
      setError(
        err?.response?.data?.error ||
          "Could not load recommended jobs. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadRecommendedJobs = async (
    page = 1,
    posted = postedFilter,
    experience = experienceFilter
  ) => {
    setLoading(true);
    setSearched(true);
    setError("");

    const requestId = ++discoveryRequestIdRef.current;

    try {
      const res = await client.get("/jobs/recommended/", {
        params: {
          page,
          posted,
          experience,
        },
      });

      // Ignore a late response from an older filter/search request.
      if (requestId !== discoveryRequestIdRef.current) {
        return;
      }

      const data = res.data || {};

      if (data.onboarding_required) {
        const saved =
          localStorage.getItem(INTEREST_STORAGE_KEY);

        if (saved) {
          try {
            const preferences = JSON.parse(saved);

            if (
              Array.isArray(preferences.interests) &&
              preferences.interests.length > 0
            ) {
              setSelectedInterests(preferences.interests);

              const savedLocations = normalizeLocations(
                preferences.locations ?? preferences.location
              );

              setInterestLocations(
                savedLocations.length
                  ? savedLocations
                  : [""]
              );

              setInterestWorkType(
                preferences.work_type || "full-time"
              );

              await loadRecommendedJobsFromLocalPreferences(
                preferences,
                page,
                postedFilter,
                experienceFilter
              );
              return;
            }
          } catch {
            // Invalid local preferences: show onboarding state.
          }
        }

        setSearched(false);
        setResults([]);
        setHasNextPage(false);
        setTotalAvailable(0);
        return;
      }

      if (Array.isArray(data.interests)) {
        setSelectedInterests(data.interests);
      }

      const savedLocations = normalizeLocations(
        data.locations ?? data.location
      );

      setInterestLocations(
        savedLocations.length ? savedLocations : [""]
      );

      setResults(
        dedupeJobs(
          Array.isArray(data.results)
            ? data.results
            : []
        )
      );

      setCurrentPage(
        Number(data.page || page)
      );
      setHasNextPage(
        Boolean(data.has_next)
      );
      setTotalAvailable(
        Number(data.total_available || data.count || 0)
      );

      // Never expose saved preferences in the manual search fields.
      setQuery("");
      setLocation("");
    } catch (err) {
      if (err?.response?.status === 404) {
        const saved =
          localStorage.getItem(INTEREST_STORAGE_KEY);

        if (saved) {
          try {
            const preferences = JSON.parse(saved);
            await loadRecommendedJobsFromLocalPreferences(
              preferences,
              page,
              postedFilter,
              experienceFilter
            );
            return;
          } catch {
            // Continue to normal error state.
          }
        }
      }

      setResults([]);
      setSearched(false);
      setHasNextPage(false);
      setTotalAvailable(0);
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.error ||
          "Could not load recommended jobs. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // INITIAL DISCOVERY / NEW USER ONBOARDING
  // ============================================================

  const loadInitialDiscovery = async () => {
    loadInterestOnboarding();

    // Check the real saved preferences first. Do not treat an empty
    // recommendation response as a searched state for a brand-new user.
    // A new user should see the onboarding Start exploring card instead.
    try {
      const response = await client.get("/jobs/preferences/");
      const preferences = response.data || {};
      const interests = Array.isArray(preferences.interests)
        ? preferences.interests.filter(Boolean)
        : [];
      const locations = normalizeLocations(
        preferences.locations ?? preferences.location
      );

      if (interests.length === 0 || locations.length === 0) {
        // The backend is the source of truth for the logged-in account.
        // Clear browser-only preferences here so a brand-new account on the
        // same browser cannot accidentally inherit another account's jobs.
        localStorage.removeItem(INTEREST_STORAGE_KEY);
        localStorage.removeItem(ONBOARDING_COMPLETED_KEY);

        setSearched(false);
        setResults([]);
        setHasNextPage(false);
        setTotalAvailable(0);
        setSelectedInterests([]);
        setInterestLocations([""]);
        setInterestWorkType("full-time");
        return;
      }

      // Keep localStorage synchronized with the authenticated user's
      // backend preferences for popup reopening and offline fallback.
      localStorage.setItem(
        INTEREST_STORAGE_KEY,
        JSON.stringify({
          interests,
          locations,
          location: locations.join(" || "),
          work_type: preferences.work_type || "full-time",
        })
      );
      localStorage.setItem(ONBOARDING_COMPLETED_KEY, "true");

      setSelectedInterests(interests);
      setInterestLocations(locations);
      setInterestWorkType(preferences.work_type || "full-time");

      await loadRecommendedJobs(1);
    } catch (err) {
      // If the preferences endpoint is unavailable, fall back to the
      // browser-saved preferences. If neither exists, show onboarding.
      const saved = localStorage.getItem(INTEREST_STORAGE_KEY);

      if (saved) {
        try {
          const preferences = JSON.parse(saved);
          const interests = Array.isArray(preferences.interests)
            ? preferences.interests.filter(Boolean)
            : [];
          const locations = normalizeLocations(
            preferences.locations ?? preferences.location
          );

          if (interests.length > 0 && locations.length > 0) {
            setSelectedInterests(interests);
            setInterestLocations(locations);
            setInterestWorkType(preferences.work_type || "full-time");
            await loadRecommendedJobsFromLocalPreferences(
              preferences,
              1
            );
            return;
          }
        } catch {
          // Invalid local preferences: continue to onboarding state.
        }
      }

      setSearched(false);
      setResults([]);
      setHasNextPage(false);
      setTotalAvailable(0);
    }
  };

  useEffect(() => {
    loadInitialDiscovery();
  }, []);

  const runSearch = (
    q = query,
    loc = location,
    workType = interestWorkType,
    page = 1,
    posted = postedFilter,
    experience = experienceFilter
  ) => {
    const cleanQuery = String(q || "").trim();

    if (!cleanQuery) {
      setError("Please enter a job title or keyword.");
      return;
    }

    setError("");
    setLoading(true);
    setSearched(true);
    setCurrentPage(page);

    const requestId = ++discoveryRequestIdRef.current;

    client
      .get("/jobs/search/", {
        params: {
          q: cleanQuery,
          location: String(loc || "").trim(),
          work_type: workType,
          page,
          posted,
          experience,
        },
      })
      .then((res) => {
        // If another search/filter request started after this one,
        // discard this response instead of replacing the newer results.
        if (requestId !== discoveryRequestIdRef.current) {
          return;
        }

        const data = res.data || {};

        const normalizedResults = (
          Array.isArray(data.results) ? data.results : []
        ).map((job) => ({
          ...job,
          description: String(job?.description || "").trim(),
        }));

        setResults(dedupeJobs(normalizedResults));

        setHasNextPage(
          Boolean(
            data.has_next ??
            data.hasNext ??
            false
          )
        );

        setTotalAvailable(
          Number(
            data.total_available ??
            data.count ??
            0
          )
        );
      })
      .catch((err) => {
        if (requestId !== discoveryRequestIdRef.current) {
          return;
        }

        setError(
          err?.response?.data?.error ||
            err?.response?.data?.detail ||
            "Could not fetch jobs. Please try again."
        );
        setResults([]);
        setHasNextPage(false);
        setTotalAvailable(0);
      })
      .finally(() => {
        if (requestId === discoveryRequestIdRef.current) {
          setLoading(false);
        }
      });
  };

  const handleNextPage = () => {
    if (!hasNextPage || loading) {
      return;
    }

    const nextPage = currentPage + 1;

    if (query.trim()) {
      runSearch(
        query.trim(),
        location.trim(),
        interestWorkType,
        nextPage,
        postedFilter,
        experienceFilter
      );
      return;
    }

    loadRecommendedJobs(
      nextPage,
      postedFilter,
      experienceFilter
    );
  };

  const handlePreviousPage = () => {
    if (currentPage <= 1 || loading) {
      return;
    }

    const previousPage = currentPage - 1;

    if (query.trim()) {
      runSearch(
        query.trim(),
        location.trim(),
        interestWorkType,
        previousPage,
        postedFilter,
        experienceFilter
      );
      return;
    }

    loadRecommendedJobs(
      previousPage,
      postedFilter,
      experienceFilter
    );
  };


  const handleSearch = (e) => {
    e.preventDefault();

    if (!query.trim()) {
      setError("Please enter a job title or keyword.");
      return;
    }

    setCurrentPage(1);
    runSearch(
      query.trim(),
      location.trim(),
      interestWorkType,
      1,
      postedFilter,
      experienceFilter
    );
  };

  const handleQuickFilter = (filter) => {
    setQuery(filter);
    setCurrentPage(1);
    runSearch(
      filter,
      location.trim(),
      interestWorkType,
      1
    );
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

  const openJobMatch = async (job) => {
    setSelectedMatchJob(job);
    setMatchResult(null);
    setMatchError("");
    setMatchLoading(false);

    try {
      const response = await client.get("/resumes/");
      const items = Array.isArray(response.data)
        ? response.data
        : response.data?.results || [];

      setMatchResumes(items);
      if (items.length) {
        setSelectedMatchResumeId(String(items[0].id));
      } else {
        setMatchError("Create or import a resume before using AI Job Match.");
      }
    } catch {
      setMatchResumes([]);
      setMatchError("Could not load your saved resumes.");
    }
  };

  const runJobMatch = async () => {
    if (!selectedMatchJob || !selectedMatchResumeId) return;

    if (String(selectedMatchJob.description || "").trim().length < 80) {
      setMatchError("This job does not contain enough description text to analyze.");
      return;
    }

    setMatchLoading(true);
    setMatchError("");

    try {
      const response = await client.post("/jobs/ai-match/", {
        resume_id: Number(selectedMatchResumeId),
        job_title: selectedMatchJob.title || "",
        company: selectedMatchJob.company || "",
        job_description: selectedMatchJob.description || "",
        job_url: selectedMatchJob.url || "",
        location: selectedMatchJob.location || "",
      });

      setMatchResult(response.data);
    } catch (err) {
      setMatchError(
        err?.response?.data?.detail ||
          "AI Job Match failed. Please try again."
      );
    } finally {
      setMatchLoading(false);
    }
  };

  const closeJobMatch = () => {
    if (matchLoading) return;
    setSelectedMatchJob(null);
    setMatchResult(null);
    setMatchError("");
  };

  const clearDiscoveryFilters = () => {
    const nextPosted = "any";
    const nextExperience = "all";

    setPostedFilter(nextPosted);
    setExperienceFilter(nextExperience);
    setCurrentPage(1);

    // Clearing filters must also fetch fresh unfiltered results.
    if (query.trim()) {
      runSearch(
        query.trim(),
        location.trim(),
        interestWorkType,
        1,
        nextPosted,
        nextExperience
      );
    } else {
      loadRecommendedJobs(
        1,
        nextPosted,
        nextExperience
      );
    }
  };

  const activeFilterCount =
    (postedFilter !== "any" ? 1 : 0) +
    (experienceFilter !== "all" ? 1 : 0);

  const visibleResults = getFilteredResults(results);

  return (
    <>
      {showInterestPopup && (
        <InterestPopup
          interests={INTEREST_OPTIONS}
          selectedInterests={selectedInterests}
          locations={interestLocations}
          workType={interestWorkType}
          saving={savingInterests}
          onToggleInterest={toggleInterest}
          onLocationChange={setInterestLocationAt}
          onAddLocation={addInterestLocation}
          onRemoveLocation={removeInterestLocation}
          onWorkTypeChange={setInterestWorkType}
          onSave={saveInterestPreferences}
          onSkip={skipInterestOnboarding}
        />
      )}

      {/* ============================================================
          AI JOB MATCH MODAL
      ============================================================ */}
      {selectedMatchJob && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[28px] border border-white/20 bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-5 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <Sparkles size={19} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">
                    JobTrack AI
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">
                    AI Job Match
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={closeJobMatch}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-slate-700"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="p-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-900">
                  {selectedMatchJob.title || "Untitled position"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedMatchJob.company || "Unknown company"}
                  {selectedMatchJob.location ? ` · ${selectedMatchJob.location}` : ""}
                </p>
              </div>

              {!matchResult && (
                <div className="mt-5">
                  <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    Resume to compare
                  </label>

                  <select
                    value={selectedMatchResumeId}
                    onChange={(e) => setSelectedMatchResumeId(e.target.value)}
                    className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-400"
                    disabled={matchLoading}
                  >
                    {matchResumes.length === 0 ? (
                      <option value="">No saved resumes</option>
                    ) : (
                      matchResumes.map((resume) => (
                        <option key={resume.id} value={resume.id}>
                          {resume.title || `Resume ${resume.id}`}
                        </option>
                      ))
                    )}
                  </select>

                  <button
                    type="button"
                    onClick={runJobMatch}
                    disabled={matchLoading || !selectedMatchResumeId || !selectedMatchJob.description}
                    className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#111827] text-sm font-bold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {matchLoading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Analyzing your fit...
                      </>
                    ) : (
                      <>
                        <Sparkles size={16} />
                        Analyze with JobTrack AI
                      </>
                    )}
                  </button>
                </div>
              )}

              {matchError && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  {matchError}
                </div>
              )}

              {matchResult && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                      Overall match
                    </p>
                    <div className="mt-2 text-5xl font-black tracking-tight text-slate-900">
                      {matchResult.overall_score}%
                    </div>
                    <p className="mt-2 text-sm font-bold text-emerald-700">
                      {matchResult.recommendation === "strongly_apply"
                        ? "Strongly consider applying"
                        : matchResult.recommendation === "apply"
                        ? "Consider applying"
                        : matchResult.recommendation === "consider"
                        ? "Review carefully before applying"
                        : "Low current match"}
                    </p>
                    <p className="mx-auto mt-2 max-w-2xl text-xs leading-5 text-slate-500">
                      {matchResult.recommendation_reason}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      Score breakdown
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {[
                        ["Skills", matchResult.skills_score],
                        ["Experience", matchResult.experience_score],
                        ["Projects", matchResult.projects_score],
                        ["Education", matchResult.education_score],
                        ["Keywords", matchResult.keyword_score],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                          <p className="text-[10px] font-semibold text-slate-400">{label}</p>
                          <p className="mt-1 text-xl font-black text-slate-900">{value}%</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      How JobTrack calculated it
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-600">
                      {matchResult.score_explanation}
                    </p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                        Matched skills
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(matchResult.matched_skills || []).map((skill, i) => (
                          <span key={i} className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-emerald-700 border border-emerald-100">
                            ✓ {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-700">
                        Missing / weaker
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(matchResult.missing_skills || []).map((skill, i) => (
                          <span key={i} className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-amber-700 border border-amber-100">
                            ⚠ {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {(matchResult.strengths || []).length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                        Why you match
                      </p>
                      <ul className="mt-3 space-y-2">
                        {matchResult.strengths.map((item, i) => (
                          <li key={i} className="text-xs leading-5 text-slate-600">✓ {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMatchResult(null);
                      setMatchError("");
                    }}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Analyze again
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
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
                    placeholder="Search a different role or skill..."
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

              <p className="mt-3 px-1 text-[10px] text-slate-400">
                Your saved interests power recommendations automatically.
                Type here only when you want to search for a different role.
              </p>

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
                      {query.trim()
                        ? "Job opportunities"
                        : "Recommended for you"}
                    </h2>

                    {!loading && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {activeFilterCount > 0
                          ? `${visibleResults.length} matching opportunities`
                          : totalAvailable > 0
                            ? `${totalAvailable} opportunities available`
                            : `${visibleResults.length} opportunities found`}
                      </p>
                    )}

                  </div>

                </div>

              </div>

              {!loading && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFilters((prev) => !prev)}
                    className={`relative h-9 px-3.5 rounded-lg border text-[10px] font-semibold transition-colors inline-flex items-center gap-1.5 ${
                      activeFilterCount > 0
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                    }`}
                  >
                    <SlidersHorizontal size={13} />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={openInterestPreferences}
                    className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-[10px] font-semibold hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors"
                  >
                    Change interests
                  </button>
                </div>
              )}

            </div>

          </section>
        )}

        {/* ============================================================
            DISCOVERY FILTER PANEL
        ============================================================ */}

        {showFilters && searched && (
          <section className="mt-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="grid flex-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      Posted
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {POSTED_FILTERS.map((filter) => (
                        <button
                          key={filter.value}
                          type="button"
                          onClick={() => {
                            setPostedFilter(filter.value);
                            if (query.trim()) {
                              runSearch(
                                query.trim(),
                                location.trim(),
                                interestWorkType,
                                1,
                                filter.value,
                                experienceFilter
                              );
                            } else {
                              loadRecommendedJobs(1, filter.value, experienceFilter);
                            }
                          }}
                          className={`h-9 rounded-lg border px-3.5 text-[10px] font-semibold transition-colors ${
                            postedFilter === filter.value
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50"
                          }`}
                        >
                          {filter.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      Experience
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {EXPERIENCE_FILTERS.map((filter) => (
                        <button
                          key={filter.value}
                          type="button"
                          onClick={() => {
                            setExperienceFilter(filter.value);
                            if (query.trim()) {
                              runSearch(
                                query.trim(),
                                location.trim(),
                                interestWorkType,
                                1,
                                postedFilter,
                                filter.value
                              );
                            } else {
                              loadRecommendedJobs(1, postedFilter, filter.value);
                            }
                          }}
                          className={`h-9 rounded-lg border px-3.5 text-[10px] font-semibold transition-colors ${
                            experienceFilter === filter.value
                              ? "border-violet-200 bg-violet-50 text-violet-700"
                              : "border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50"
                          }`}
                        >
                          {filter.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <p className="text-[10px] text-slate-400">
                    {visibleResults.length} matching jobs on this page
                  </p>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={clearDiscoveryFilters}
                      className="text-[10px] font-bold text-slate-500 hover:text-emerald-700"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>

              {postedFilter !== "any" && (
                <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-[10px] leading-5 text-slate-500">
                  Recent-post filters use the posting timestamp returned by the
                  job source. If a result does not include a posting timestamp,
                  JobTrack keeps it visible rather than guessing its age.
                </p>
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
                      Your recommended jobs will appear here based on your interests.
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
                  Tell us what you're looking for
                </h3>

                <p className="mt-2 max-w-md mx-auto text-[12px] leading-5 text-slate-400">
                  Set your interests once and JobTrack will automatically
                  find relevant opportunities for you.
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

        {!loading && searched && visibleResults.length === 0 && (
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

        {!loading && visibleResults.length > 0 && (
          <section className="mt-5">

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

              {visibleResults.map((job, index) => (
                <JobCard
                  key={job.adzuna_ref || job.id || index}
                  job={job}
                  index={index}
                  tracked={isTracked(job)}
                  tracking={trackingJobId === (job.adzuna_ref || job.id)}
                  onTrack={handleTrack}
                  onAnalyze={openJobMatch}
                />
              ))}

            </div>

            {visibleResults.length > 0 && (
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={currentPage <= 1 || loading}
                  onClick={handlePreviousPage}
                  className="h-10 px-5 rounded-xl border border-slate-200 bg-white text-slate-600 text-[11px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
                >
                  Previous
                </button>

                <div className="min-w-[110px] text-center">
                  <p className="text-[11px] font-semibold text-slate-700">
                    Page {currentPage}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {visibleResults.length} jobs shown
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!hasNextPage || loading}
                  onClick={handleNextPage}
                  className="h-10 px-5 rounded-xl bg-[#111827] text-white text-[11px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-emerald-600 transition-colors"
                >
                  Next jobs
                </button>
              </div>
            )}

          </section>
        )}

        {/* ============================================================
            FOOTER
        ============================================================ */}

        {visibleResults.length > 0 && !loading && (
          <div className="mt-7 flex items-center justify-between">

            <p className="text-[10px] text-slate-400">
              Showing {visibleResults.length} opportunities · Page {currentPage}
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
  onAnalyze,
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
              disabled={!job.description}
              onClick={() => onAnalyze(job)}
              title={
                job.description
                  ? "Compare this job with your resume"
                  : "This job has no description available"
              }
              className="h-9 px-3.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Sparkles size={13} />
              AI Match
            </button>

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