import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import client from "../api/client";
import "./JobTrackAIPopup.css";

import {
  Search,
  Bell,
  ChevronDown,
  User,
  Settings,
  Users,
  CreditCard,
  ShieldCheck,
  LogOut,
  X,
  History,
  LayoutDashboard,
  BriefcaseBusiness,
  Mail,
  Compass,
  Mic2,
  BarChart3,
  Palette,
  BellRing,
  Link2,
  Sun,
  Moon,
  RefreshCw,
  Target,
  Clock3,
  MapPin,
  CheckCircle2,
} from "lucide-react";

/* =========================================================
   SEARCH ITEMS
   ========================================================= */

const SEARCH_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    description: "View your career overview",
    path: "/dashboard",
    icon: LayoutDashboard,
    keywords: [
      "dashboard",
      "home",
      "overview",
      "career",
      "career overview",
      "career workspace",
      "career activity",
      "career intelligence",
      "application activity",
      "tracked applications",
      "job search",
      "milestones",
    ],
  },

  {
    id: "tracker",
    label: "Job Tracker",
    description: "Manage your job applications",
    path: "/tracker",
    icon: BriefcaseBusiness,
    keywords: [
      "tracker",
      "job tracker",
      "application",
      "applications",
      "application tracker",
      "applied jobs",
      "job applications",
      "application status",
      "status",
      "company",
      "company name",
      "role",
      "job role",
      "location",
      "job location",
      "interview stage",
      "interviews",
      "offers",
      "rejected",
      "interested",
      "applied",
      "in progress",
      "add application",
      "search company",
      "search role",
      "newest first",
    ],
  },

  {
    id: "gmail",
    label: "Gmail",
    description: "View your emails and application messages",
    path: "/gmail",
    icon: Mail,
    keywords: [
      "gmail",
      "email",
      "emails",
      "mail",
      "inbox",
      "messages",
      "employer email",
      "recruiter email",
      "email sync",
      "sync gmail",
      "email intelligence",
      "application confirmation",
      "application confirmations",
      "interview invitation",
      "interview invitations",
      "employer response",
      "employer responses",
      "google account",
      "connect gmail",
    ],
  },

  {
    id: "discovery",
    label: "Job Discovery",
    description: "Find new job opportunities",
    path: "/discovery",
    icon: Compass,
    keywords: [
      "discovery",
      "discover",
      "jobs",
      "job",
      "job search",
      "find jobs",
      "find job",
      "opportunities",
      "job opportunities",
      "search jobs",
      "new jobs",
      "new opportunities",
      "remote",
      "remote jobs",
      "full time",
      "full-time",
      "frontend",
      "frontend jobs",
      "backend",
      "backend jobs",
      "developer",
      "location",
      "quick search",
    ],
  },

  {
    id: "prep",
    label: "Interview Prep",
    description: "Prepare for interviews and applications",
    path: "/prep",
    icon: Mic2,
    keywords: [
      "prep",
      "preparation",
      "interview",
      "interviews",
      "interview prep",
      "interview preparation",
      "interview questions",
      "questions",
      "practice",
      "mock interview",
      "technical interview",
      "hr interview",
      "role focused",
      "interview ready",
      "preparation materials",
      "prepare",
      "confidence",
    ],
  },

  {
    id: "analytics",
    label: "Analytics",
    description: "View your career and application analytics",
    path: "/analytics",
    icon: BarChart3,
    keywords: [
      "analytics",
      "analysis",
      "statistics",
      "stats",
      "insights",
      "career insights",
      "reports",
      "career analytics",
      "application analytics",
      "application trends",
      "performance",
      "interview progress",
      "offers",
      "activity",
      "data",
    ],
  },

  {
    id: "profile",
    label: "Profile",
    description: "Manage your personal profile",
    path: "/profile",
    icon: User,
    keywords: [
      "profile",
      "account",
      "my profile",
      "personal information",
      "user profile",
      "personal details",
      "first name",
      "last name",
      "name",
      "email",
      "phone",
      "contact",
      "contact number",
      "account information",
      "account overview",
      "account status",
      "verified",
    ],
  },

  {
    id: "settings",
    label: "Settings",
    description: "Manage your JobTrack preferences",
    path: "/settings",
    icon: Settings,
    keywords: [
      "settings",
      "setting",
      "preferences",
      "configuration",
      "config",
      "options",
      "jobtrack settings",
      "preferences settings",
    ],
  },

  {
    id: "appearance",
    label: "Appearance",
    description: "Change light or dark mode",
    path: "/settings?tab=appearance",
    icon: Palette,
    keywords: [
      "appearance",
      "theme",
      "dark mode",
      "light mode",
      "dark",
      "light",
      "color theme",
      "display",
      "switch theme",
      "change theme",
    ],
  },

  {
    id: "notifications",
    label: "Notifications",
    description: "Manage notification preferences",
    path: "/settings?tab=notifications",
    icon: BellRing,
    keywords: [
      "notifications",
      "notification",
      "alerts",
      "notification settings",
      "email alerts",
      "job alerts",
      "application alerts",
      "interview reminders",
      "reminders",
      "new job match",
      "job match notifications",
    ],
  },

  {
    id: "integrations",
    label: "Integrations",
    description: "Connect Gmail and other services",
    path: "/settings?tab=integrations",
    icon: Link2,
    keywords: [
      "integrations",
      "integration",
      "connect",
      "connections",
      "connected services",
      "gmail connection",
      "gmail integration",
      "connect gmail",
      "external services",
      "oauth",
      "google oauth",
    ],
  },
];


/* =========================================================
   ADMIN SEARCH ITEMS

   Admin and user search are intentionally separate.
   An admin should only search/navigate to admin pages, while
   a normal user should only search/navigate to user pages.
   ========================================================= */

const ADMIN_SEARCH_ITEMS = [
  {
    id: "admin-dashboard",
    label: "Admin Dashboard",
    description: "View the JobTrack administration overview",
    path: "/admin",
    icon: ShieldCheck,
    keywords: [
      "admin",
      "admin dashboard",
      "dashboard",
      "overview",
      "administration",
      "management",
    ],
  },
  {
    id: "admin-users",
    label: "Users",
    description: "Manage JobTrack user accounts",
    path: "/admin/users",
    icon: Users,
    keywords: [
      "users",
      "user",
      "accounts",
      "account management",
      "manage users",
      "user management",
      "customers",
    ],
  },
  {
    id: "admin-applications",
    label: "Applications",
    description: "Review applications across JobTrack",
    path: "/admin/applications",
    icon: BriefcaseBusiness,
    keywords: [
      "applications",
      "application",
      "job applications",
      "review applications",
      "all applications",
      "admin applications",
    ],
  },
  {
    id: "admin-subscriptions",
    label: "Subscriptions",
    description: "Manage platform subscription plans and status",
    path: "/admin/subscriptions",
    icon: CreditCard,
    keywords: [
      "subscriptions",
      "subscription",
      "plans",
      "subscription plans",
      "premium",
      "free plan",
      "user subscriptions",
    ],
  },
  {
    id: "admin-payments",
    label: "Payments",
    description: "Review platform payments and revenue",
    path: "/admin/payments",
    icon: CreditCard,
    keywords: [
      "payments",
      "payment",
      "revenue",
      "transactions",
      "orders",
      "razorpay",
      "payment history",
    ],
  },
  {
    id: "admin-analytics",
    label: "Admin Analytics",
    description: "View platform analytics and metrics",
    path: "/admin/analytics",
    icon: BarChart3,
    keywords: [
      "admin analytics",
      "platform analytics",
      "analytics",
      "metrics",
      "statistics",
      "stats",
      "reports",
    ],
  },
  {
    id: "admin-settings",
    label: "Admin Settings",
    description: "Manage JobTrack platform settings",
    path: "/admin/settings",
    icon: Settings,
    keywords: [
      "admin settings",
      "settings",
      "platform settings",
      "configuration",
      "maintenance mode",
      "registration settings",
      "gmail settings",
      "notification settings",
      "security settings",
    ],
  },
];


/* =========================================================
   CONSTANTS
   ========================================================= */

const SEARCH_HISTORY_KEY = "jobtrackSearchHistory";
const MAX_HISTORY = 15;


/* =========================================================
   NORMALIZE SEARCH
   ========================================================= */

const normalize = (value = "") => {
  return value
    .toLowerCase()
    .replace(/[-_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};


/* =========================================================
   LOAD SEARCH HISTORY
   ========================================================= */

const getSearchHistory = () => {
  try {
    const saved = localStorage.getItem(SEARCH_HISTORY_KEY);

    if (!saved) {
      return [];
    }

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};


/* =========================================================
   JOBTRACK AI ICON
   ========================================================= */

function JobTrackAIIcon({ size = 24, className = "" }) {
  return (
    <img
      src="/jobtrack-ai-icon.png"
      alt=""
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size, objectFit: "contain", display: "block" }}
    />
  );
}


/* =========================================================
   TOPBAR
   ========================================================= */

function Topbar({ user: userProp, onLogout }) {
  const [profileOpen, setProfileOpen] = useState(false);

  const [notificationsOpen, setNotificationsOpen] =
    useState(false);

  const [searchText, setSearchText] = useState("");

  const [searchFocused, setSearchFocused] =
    useState(false);

  const [searchHistory, setSearchHistory] =
    useState([]);

  const [notifications, setNotifications] = useState([]);
  const [unreadNotificationCount, setUnreadNotificationCount] =
    useState(0);
  const [notificationsLoading, setNotificationsLoading] =
    useState(false);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "light";
  });

  const [profilePhoto, setProfilePhoto] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");

  /* =========================================================
     AI AGENT
     ========================================================= */

  const [aiAgentOpen, setAiAgentOpen] = useState(false);
  const [aiAgent, setAiAgent] = useState(null);
  const [aiApplications, setAiApplications] = useState([]);
  const [aiResumes, setAiResumes] = useState([]);
  const [aiResumeSaving, setAiResumeSaving] = useState(false);
  const [aiAgentLoading, setAiAgentLoading] = useState(false);
  const [aiAgentRunning, setAiAgentRunning] = useState(false);
  const [aiAgentError, setAiAgentError] = useState("");


  /* =========================================================
     REFS
     ========================================================= */

  const profileRef = useRef(null);

  const notificationRef = useRef(null);

  const searchRef = useRef(null);


  /* =========================================================
     USER
     ========================================================= */

  let storedUser = {};

  try {
    storedUser = JSON.parse(
      localStorage.getItem("user") || "{}"
    );
  } catch {
    storedUser = {};
  }

  // Prefer the user supplied by App.jsx, then fall back to localStorage.
  const user = userProp || storedUser;
  const isAdmin =
    user?.is_staff === true ||
    user?.is_superuser === true;

  // The backend exposes the administrator's platform-level Auto-Apply switch
  // through /agent/. Default to enabled until the real value is loaded.
  const platformAutoApplyEnabled =
    aiAgent?.platform_auto_apply_enabled !== false;

  // Each account and role gets its own search history.
  // This prevents an admin's searches from appearing in a normal user's
  // search dropdown and vice versa.
  const searchHistoryKey =
    `${SEARCH_HISTORY_KEY}:${isAdmin ? "admin" : "user"}:${
      user?.id || user?.username || user?.email || "anonymous"
    }`;


  // The profile API is the source of truth for the display name.
  // Fall back to the auth/localStorage user only while the profile request
  // is loading or if the request cannot be completed.
  const fallbackUserName =
    user?.name ||
    user?.first_name ||
    user?.username ||
    "User";

  const userName = profileName || fallbackUserName;
  const userEmail = profileEmail || user?.email || "";


  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0))
    .join("")
    .substring(0, 2)
    .toUpperCase();


  useEffect(() => {
    try {
      const saved = localStorage.getItem(searchHistoryKey);
      if (!saved) {
        setSearchHistory([]);
        return;
      }

      const parsed = JSON.parse(saved);
      setSearchHistory(Array.isArray(parsed) ? parsed : []);
    } catch {
      setSearchHistory([]);
    }
  }, [searchHistoryKey]);


  /* =========================================================
     ROLE-AWARE SEARCH ITEMS
     ========================================================= */

  const availableSearchItems = isAdmin
    ? ADMIN_SEARCH_ITEMS
    : SEARCH_ITEMS;


  /* =========================================================
     SEARCH QUERY
     ========================================================= */

  const searchQuery = normalize(searchText);


  /* =========================================================
     SEARCH SUGGESTIONS
     ========================================================= */

  const searchSuggestions =
    searchQuery.length === 0
      ? []
      : availableSearchItems
          .map((item) => {
            const label = normalize(item.label);

            const description =
              normalize(item.description);

            let score = 0;


            /* Exact page name */

            if (label === searchQuery) {
              score += 150;
            }


            /* Page starts with search */

            if (label.startsWith(searchQuery)) {
              score += 110;
            }


            /* Page contains search */

            if (label.includes(searchQuery)) {
              score += 80;
            }


            /* Description */

            if (
              description.includes(searchQuery)
            ) {
              score += 50;
            }


            /* Keywords */

            item.keywords.forEach((keyword) => {
              const normalizedKeyword =
                normalize(keyword);


              /* Exact keyword */

              if (
                normalizedKeyword === searchQuery
              ) {
                score += 120;
              }


              /* Keyword starts */

              else if (
                normalizedKeyword.startsWith(
                  searchQuery
                )
              ) {
                score += 90;
              }


              /* Keyword contains */

              else if (
                normalizedKeyword.includes(
                  searchQuery
                )
              ) {
                score += 60;
              }


              /* Multiple words */

              else {
                const queryWords =
                  searchQuery.split(" ");

                const keywordWords =
                  normalizedKeyword.split(" ");

                const matchedWords =
                  queryWords.filter((word) =>
                    keywordWords.some(
                      (keywordWord) =>
                        keywordWord.includes(word)
                    )
                  );

                if (
                  queryWords.length > 1 &&
                  matchedWords.length ===
                    queryWords.length
                ) {
                  score += 100;
                }
              }
            });


            return {
              ...item,
              score,
            };
          })

          .filter(
            (item) => item.score > 0
          )

          .sort((a, b) => {
            if (b.score !== a.score) {
              return b.score - a.score;
            }

            return a.label.localeCompare(
              b.label
            );
          })

          .slice(0, 7);


  /* =========================================================
     FILTER HISTORY
     ========================================================= */

  const filteredHistory =
    searchQuery.length === 0
      ? searchHistory
      : searchHistory.filter((item) =>
          normalize(item.query).includes(
            searchQuery
          )
        );


  /* =========================================================
     SAVE HISTORY
     ========================================================= */

  const saveSearchHistory = (query, path) => {
    const cleanQuery = query.trim();

    if (!cleanQuery) {
      return;
    }

    setSearchHistory((previous) => {
      const normalizedQuery =
        normalize(cleanQuery);

      const withoutDuplicate =
        previous.filter(
          (item) =>
            normalize(item.query) !==
            normalizedQuery
        );

      const newHistoryItem = {
        id: `${Date.now()}-${Math.random()}`,
        query: cleanQuery,
        path,
        createdAt: Date.now(),
      };

      const updatedHistory = [
        newHistoryItem,
        ...withoutDuplicate,
      ].slice(0, MAX_HISTORY);

      localStorage.setItem(
        searchHistoryKey,
        JSON.stringify(updatedHistory)
      );

      return updatedHistory;
    });
  };


  /* =========================================================
     DELETE ONE HISTORY ITEM
     ========================================================= */

  const deleteHistoryItem = (
    event,
    historyId
  ) => {
    event.stopPropagation();

    setSearchHistory((previous) => {
      const updated = previous.filter(
        (item) => item.id !== historyId
      );

      localStorage.setItem(
        searchHistoryKey,
        JSON.stringify(updated)
      );

      return updated;
    });
  };


  /* =========================================================
     CLEAR ALL HISTORY
     ========================================================= */

  const clearAllHistory = (event) => {
    event.stopPropagation();

    localStorage.removeItem(
      searchHistoryKey
    );

    setSearchHistory([]);
  };


  /* =========================================================
     NAVIGATE TO RESULT
     ========================================================= */

  const navigateToSearchResult = (item) => {
    const query = searchText.trim();

    saveSearchHistory(
      query,
      item.path
    );

    setSearchText("");

    setSearchFocused(false);

    setProfileOpen(false);

    setNotificationsOpen(false);

    window.location.href = item.path;
  };


  /* =========================================================
     NAVIGATE TO HISTORY
     ========================================================= */

  const navigateToHistory = (item) => {
    saveSearchHistory(
      item.query,
      item.path
    );

    setSearchText("");

    setSearchFocused(false);

    setProfileOpen(false);

    setNotificationsOpen(false);

    window.location.href = item.path;
  };


  /* =========================================================
     UNKNOWN SEARCH
     ========================================================= */

  const handleUnknownSearch = () => {
    const query = searchText.trim();

    if (!query) {
      return;
    }

    // Unknown searches stay inside the current role's workspace.
    // Normal users can search their tracker; admins stay in admin.
    const path = isAdmin
      ? `/admin?search=${encodeURIComponent(query)}`
      : `/tracker?search=${encodeURIComponent(query)}`;

    saveSearchHistory(query, path);

    setSearchText("");

    setSearchFocused(false);

    window.location.href = path;
  };


  /* =========================================================
     SEARCH SUBMIT
     ========================================================= */

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    if (!searchQuery) {
      return;
    }


    /* Matching page */

    if (searchSuggestions.length > 0) {
      navigateToSearchResult(
        searchSuggestions[0]
      );

      return;
    }


    /* No page match */

    handleUnknownSearch();
  };


  /* =========================================================
     SEARCH CHANGE
     ========================================================= */

  const handleSearchChange = (event) => {
    setSearchText(
      event.target.value
    );

    setSearchFocused(true);

    setProfileOpen(false);

    setNotificationsOpen(false);
  };


  /* =========================================================
     CLEAR SEARCH TEXT
     ========================================================= */

  const clearSearch = () => {
    setSearchText("");

    setSearchFocused(true);
  };


  /* =========================================================
     CLICK OUTSIDE
     ========================================================= */

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(
          event.target
        )
      ) {
        setProfileOpen(false);
      }


      if (
        notificationRef.current &&
        !notificationRef.current.contains(
          event.target
        )
      ) {
        setNotificationsOpen(false);
      }


      if (
        searchRef.current &&
        !searchRef.current.contains(
          event.target
        )
      ) {
        setSearchFocused(false);
      }
    };


    document.addEventListener(
      "mousedown",
      handleClickOutside
    );


    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);


  /* =========================================================
     ESCAPE KEY
     ========================================================= */

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSearchFocused(false);

        setProfileOpen(false);

        setNotificationsOpen(false);

        setAiAgentOpen(false);
      }
    };


    document.addEventListener(
      "keydown",
      handleKeyDown
    );


    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, []);


  /* =========================================================
     JOBTRACK AI AUTO-APPLY
     ========================================================= */

  const fetchAIAgent = async () => {
    const token = localStorage.getItem("access");

    if (!token) {
      setAiAgent(null);
      setAiApplications([]);
      return;
    }

    setAiAgentLoading(true);
    setAiAgentError("");

    try {
      const [agentResponse, applicationsResponse, resumesResponse] =
        await Promise.all([
          client.get("/agent/"),
          client.get("/agent/applications/"),
          client.get("/agent/resumes/"),
        ]);

      const agentData =
        agentResponse?.data?.agent ||
        agentResponse?.data ||
        {};

      const resumeData = resumesResponse?.data || {};
      const resumeList = Array.isArray(resumeData)
        ? resumeData
        : Array.isArray(resumeData.resumes)
          ? resumeData.resumes
          : [];

      const selectedResumeId = Number(resumeData.selected_resume_id || 0);
      const selectedResume =
        resumeList.find((resume) => Number(resume?.id) === selectedResumeId) ||
        null;

      if (!agentData.selected_resume && selectedResume) {
        agentData.selected_resume = {
          id: selectedResume.id,
          title: selectedResume.title,
          updated_at: selectedResume.updated_at,
        };
      }

      setAiAgent(agentData);

      const data = applicationsResponse?.data || {};
      const applications = Array.isArray(data)
        ? data
        : Array.isArray(data.applications)
          ? data.applications
          : Array.isArray(data.results)
            ? data.results
            : Array.isArray(data.jobs)
              ? data.jobs
              : [];

      setAiApplications(applications);

      setAiResumes(resumeList);
    } catch (error) {
      console.error("Failed to load JobTrack AI:", error);

      setAiAgentError(
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Unable to load the AI Agent."
      );
    } finally {
      setAiAgentLoading(false);
    }
  };

  const runAIAgent = async () => {
    if (aiAgentRunning) {
      return;
    }

    if (!platformAutoApplyEnabled) {
      setAiAgentError(
        "Auto-Apply is disabled by the JobTrack administrator."
      );
      return;
    }

    setAiAgentRunning(true);
    setAiAgentError("");

    try {
      // Opening the AI icon is the single entry point for autonomous mode.
      await client.patch("/agent/update/", {
        enabled: true,
        auto_apply_enabled: true,
      });

      const response = await client.post("/agent/run/");

      // /agent/run/ performs discovery + AI matching.
      const data = response?.data || {};

      if (data.agent) {
        setAiAgent(data.agent);
      }

      if (Array.isArray(data.jobs)) {
        setAiApplications(data.jobs);
      } else {
        await fetchAIAgent();
      }

      // Auto-Apply is a second explicit stage: only qualifying
      // jobs (match >= threshold) are handed to the browser executor.
      // The executor marks a job as `applied` only after it detects
      // a real submission confirmation.
      try {
        const executionResponse = await client.post("/agent/auto-apply/");
        const executionData = executionResponse?.data || {};
        if (Array.isArray(executionData.results)) {
          await fetchAIAgent();
        }
      } catch (executionError) {
        console.error("Auto-Apply execution failed:", executionError);
        setAiAgentError(
          executionError?.response?.data?.detail ||
          executionError?.response?.data?.message ||
          "Auto-Apply could not execute the qualifying applications."
        );
      }
    } catch (error) {
      console.error("JobTrack AI run failed:", error);

      setAiAgentError(
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "JobTrack AI could not complete the automatic run."
      );

      // Still load whatever was already completed.
      await fetchAIAgent().catch(() => {});
    } finally {
      setAiAgentRunning(false);
    }
  };

  const handleAIAgentClick = (event) => {
    event.preventDefault();
    event.stopPropagation();

    setProfileOpen(false);
    setNotificationsOpen(false);
    setSearchFocused(false);

    setAiAgentOpen((previous) => !previous);
  };

  // Load the existing state whenever the single popup opens.
  useEffect(() => {
    if (!aiAgentOpen) {
      return;
    }

    fetchAIAgent();
  }, [aiAgentOpen]);


  const handleAIResumeChange = async (event) => {
    const nextResumeId = Number(event?.target?.value || 0);
    if (!nextResumeId || aiResumeSaving) {
      return;
    }

    setAiResumeSaving(true);
    setAiAgentError("");

    try {
      const response = await client.patch("/agent/update/", {
        selected_resume_id: nextResumeId,
      });

      const updatedAgent =
        response?.data?.agent ||
        response?.data ||
        aiAgent ||
        {};

      setAiAgent(updatedAgent);

      // Resume changes invalidate the previous recommendation set. If
      // Auto-Apply is ON, immediately start a completely fresh pipeline:
      // selected resume -> fresh Adzuna discovery -> AI matching -> Auto-Apply.
      // This prevents the old resume's jobs/scores from remaining on screen.
      if (
        platformAutoApplyEnabled &&
        (aiAutoApplyEnabled || updatedAgent?.auto_apply_enabled)
      ) {
        // Never leave recommendations from the previous resume visible while
        // the new resume is being evaluated.
        setAiApplications([]);
        setAiAgentRunning(true);
        try {
          const runResponse = await client.post("/agent/run/");
          const runData = runResponse?.data || {};

          if (runData.agent) {
            setAiAgent(runData.agent);
          }
          if (Array.isArray(runData.jobs)) {
            setAiApplications(runData.jobs);
          }

          // Only submit jobs that passed the 75%+ recommendation gate.
          await client.post("/agent/auto-apply/");
        } catch (runError) {
          console.error("Fresh resume-driven AI run failed:", runError);
          setAiAgentError(
            runError?.response?.data?.detail ||
            runError?.response?.data?.message ||
            "The new resume was saved, but JobTrack AI could not complete the fresh job search."
          );
        } finally {
          await fetchAIAgent().catch(() => {});
          setAiAgentRunning(false);
        }
      } else {
        await fetchAIAgent();
      }
    } catch (error) {
      console.error("Could not change AI Agent resume:", error);
      setAiAgentError(
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Could not change the resume used by JobTrack AI."
      );
    } finally {
      setAiResumeSaving(false);
    }
  };


  const toggleAIAutoApply = async () => {
    if (aiAgentRunning) {
      return;
    }

    if (!platformAutoApplyEnabled) {
      setAiAgentError(
        "Auto-Apply is disabled by the JobTrack administrator."
      );
      return;
    }

    const nextValue = !aiAutoApplyEnabled;
    setAiAgentError("");

    try {
      const response = await client.patch("/agent/update/", {
        // Keep the Agent itself enabled so it can discover jobs even when
        // Auto-Apply is OFF. Auto-Apply controls submission only.
        enabled: true,
        auto_apply_enabled: nextValue,
      });

      const updatedAgent =
        response?.data?.agent ||
        response?.data ||
        {
          ...(aiAgent || {}),
          enabled: true,
          auto_apply_enabled: nextValue,
        };

      setAiAgent(updatedAgent);

      if (nextValue) {
        // ON is explicit consent to start the autonomous pipeline.
        await runAIAgent();
      }
    } catch (error) {
      console.error("Could not update Auto-Apply:", error);
      setAiAgentError(
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Could not update Auto-Apply."
      );
    }
  };

  const aiMinimumScore =
    aiAgent?.minimum_match_score ?? 75;

  const aiDailyLimit =
    aiAgent?.daily_application_limit ?? 5;

  const aiEnabled =
    aiAgent?.enabled === true;

  const aiAutoApplyEnabled =
    platformAutoApplyEnabled &&
    aiAgent?.auto_apply_enabled === true;

  const aiTargetRoles =
    Array.isArray(aiAgent?.target_roles)
      ? aiAgent.target_roles
      : [];

  const aiLocations =
    Array.isArray(aiAgent?.locations)
      ? aiAgent.locations
      : [];

  const aiSelectedResumeId =
    Number(aiAgent?.selected_resume?.id || 0);

  const aiSelectedResume =
    aiResumes.find((resume) => Number(resume?.id) === aiSelectedResumeId) ||
    aiResumes.find((resume) => resume?.selected) ||
    null;

  const isAiAnalyzed = (item) => {
    const status = String(item?.status || "").toLowerCase();
    const reason = String(item?.skip_reason || "").toLowerCase();
    const hasAnalysis = Boolean(item?.match_analysis);

    return (
      hasAnalysis ||
      ["recommended", "approved", "preparing", "ready_to_apply", "applied"].includes(status) ||
      (status === "skipped" && reason.startsWith("ai match score"))
    );
  };

  const isAiPending = (item) => {
    const status = String(item?.status || "discovered").toLowerCase();
    const reason = String(item?.skip_reason || "").toLowerCase();

    return (
      status === "discovered" ||
      reason.startsWith("deferred from ai analysis") ||
      reason.startsWith("deferred:")
    );
  };

  const analyzedApplications =
    aiApplications.filter(isAiAnalyzed);

  const pendingApplications =
    aiApplications.filter(isAiPending);

  const aiStrongMatches =
    analyzedApplications.filter(
      (item) =>
        Number(item?.match_score || 0) >=
        Number(aiMinimumScore)
    ).length;

  const aiAppliedCount =
    aiApplications.filter(
      (item) => String(item?.status || "").toLowerCase() === "applied"
    ).length;

  const aiReadyCount =
    aiApplications.filter((item) => {
      const status = String(item?.status || "").toLowerCase();
      return (
        Number(item?.match_score || 0) >= Number(aiMinimumScore) &&
        ["recommended", "approved", "preparing", "ready_to_apply"].includes(status)
      );
    }).length;

  const aiSkippedCount =
    analyzedApplications.filter(
      (item) => String(item?.status || "").toLowerCase() === "skipped"
    ).length;

  const aiAnalyzedCount = analyzedApplications.length;
  const aiPendingCount = pendingApplications.length;

  const aiQueueApplications = [...aiApplications].sort((a, b) => {
    const aPending = isAiPending(a);
    const bPending = isAiPending(b);
    if (aPending !== bPending) return aPending ? 1 : -1;

    const aScore = Number(a?.match_score || 0);
    const bScore = Number(b?.match_score || 0);
    if (aScore !== bScore) return bScore - aScore;

    return Number(b?.id || 0) - Number(a?.id || 0);
  });

  /* =========================================================
     NOTIFICATION API
     ========================================================= */

  const getAccessToken = () => {
    return localStorage.getItem("access");
  };

  const fetchNotifications = async () => {
    const token = localStorage.getItem("access");

    if (!token) {
      setNotifications([]);
      setUnreadNotificationCount(0);
      return;
    }

    setNotificationsLoading(true);

    try {
      const response = await client.get("/notifications/");

      const data = response?.data || {};

      const items = Array.isArray(data)
        ? data
        : Array.isArray(data.notifications)
          ? data.notifications
          : Array.isArray(data.results)
            ? data.results
            : [];

      const unread =
        typeof data.unread_count === "number"
          ? data.unread_count
          : items.filter((item) => !item.is_read).length;

      setNotifications(items);
      setUnreadNotificationCount(unread);
    } catch (error) {
      console.error("Failed to load notifications:", error);

      if (error?.response?.status === 401) {
        setNotifications([]);
        setUnreadNotificationCount(0);
      }
    } finally {
      setNotificationsLoading(false);
    }
  };

  const markNotificationRead = async (
    event,
    notificationId
  ) => {
    event?.stopPropagation();

    if (!notificationId || !localStorage.getItem("access")) {
      return;
    }

    try {
      await client.patch(
        `/notifications/${notificationId}/read/`
      );

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? { ...item, is_read: true }
            : item
        )
      );

      setUnreadNotificationCount((previous) =>
        Math.max(0, previous - 1)
      );
    } catch (error) {
      console.error(
        "Failed to mark notification as read:",
        error
      );
    }
  };

  const markAllNotificationsRead = async (
    event
  ) => {
    event?.stopPropagation();

    if (!localStorage.getItem("access")) {
      return;
    }

    try {
      await client.patch("/notifications/read-all/");

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setUnreadNotificationCount(0);
    } catch (error) {
      console.error(
        "Failed to mark all notifications as read:",
        error
      );
    }
  };

  const deleteNotification = async (
    event,
    notificationId
  ) => {
    event?.stopPropagation();

    if (!notificationId || !localStorage.getItem("access")) {
      return;
    }

    const notification = notifications.find(
      (item) => item.id === notificationId
    );

    try {
      await client.delete(
        `/notifications/${notificationId}/`
      );

      setNotifications((previous) =>
        previous.filter(
          (item) => item.id !== notificationId
        )
      );

      if (notification && !notification.is_read) {
        setUnreadNotificationCount((previous) =>
          Math.max(0, previous - 1)
        );
      }
    } catch (error) {
      console.error(
        "Failed to delete notification:",
        error
      );
    }
  };

  const navigateFromNotification = async (
    event,
    notification
  ) => {
    event?.stopPropagation();

    if (!notification?.is_read) {
      await markNotificationRead(
        null,
        notification.id
      );
    }

    setNotificationsOpen(false);

    if (notification?.application_id) {
      window.location.href =
        `/tracker?application=${notification.application_id}`;

      return;
    }

    switch (notification?.type) {
      case "interview":
        window.location.href = "/prep";
        break;

      case "job":
        window.location.href = "/discovery";
        break;

      case "email":
        window.location.href = "/gmail";
        break;

      case "application":
        window.location.href = "/tracker";
        break;

      case "ai":
        window.location.href = "/prep";
        break;

      default:
        break;
    }
  };

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(
      fetchNotifications,
      60000
    );

    return () => clearInterval(interval);
  }, []);

  /* =========================================================
     PROFILE
     ========================================================= */

  const handleProfileClick = (event) => {
    event.stopPropagation();

    setProfileOpen(
      (previous) => !previous
    );

    setNotificationsOpen(false);

    setSearchFocused(false);
  };


  /* =========================================================
     NOTIFICATIONS
     ========================================================= */

  const handleNotificationClick = (
    event
  ) => {
    event.stopPropagation();

    const willOpen = !notificationsOpen;

    setNotificationsOpen(willOpen);
    setProfileOpen(false);
    setSearchFocused(false);

    if (willOpen) {
      fetchNotifications();
    }
  };


  /* =========================================================
     PROFILE PHOTO
     ========================================================= */

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const response = await client.get("/profile/");
        const data = response.data || {};

        if (!cancelled) {
          const firstName = String(data.first_name || "").trim();
          const lastName = String(data.last_name || "").trim();
          const fullName = [firstName, lastName]
            .filter(Boolean)
            .join(" ")
            .trim();

          setProfileName(fullName);
          setProfileEmail(String(data.email || "").trim());
          setProfilePhoto(data.profile_photo || "");
        }
      } catch (error) {
        if (!cancelled) {
          setProfileName("");
          setProfileEmail("");
          setProfilePhoto("");
        }

        console.error("Could not load profile:", error);
      }
    };

    loadProfile();

    const updateProfilePhoto = (event) => {
      const photo =
        typeof event?.detail === "string"
          ? event.detail
          : "";

      setProfilePhoto(photo);
    };

    window.addEventListener(
      "jobtrack-profile-photo-change",
      updateProfilePhoto
    );

    // Remove the legacy browser-global value. The authenticated API is
    // now the source of truth for profile photos.
    localStorage.removeItem("jobtrack_profile_photo");

    return () => {
      cancelled = true;
      window.removeEventListener(
        "jobtrack-profile-photo-change",
        updateProfilePhoto
      );
    };
  }, [
    user?.id,
    user?.username,
    user?.email,
  ]);


  /* =========================================================
     THEME
     ========================================================= */

  useEffect(() => {
    const getActiveTheme = () =>
      document.documentElement.getAttribute("data-theme") ||
      localStorage.getItem("theme") ||
      "light";

    const syncTheme = (nextVal) => {
      const active = nextVal || getActiveTheme();
      setTheme((prev) => (prev !== active ? active : prev));
    };

    syncTheme();

    const handleThemeChange = (event) => {
      if (event?.detail === "dark" || event?.detail === "light") {
        syncTheme(event.detail);
      } else {
        syncTheme();
      }
    };

    const handleStorage = (event) => {
      if (
        event.key === "theme" &&
        (event.newValue === "dark" || event.newValue === "light")
      ) {
        syncTheme(event.newValue);
      }
    };

    document.addEventListener("jobtrack-theme-change", handleThemeChange);
    window.addEventListener("storage", handleStorage);

    const observer = new MutationObserver(() => {
      const current = document.documentElement.getAttribute("data-theme");
      if (current === "dark" || current === "light") {
        syncTheme(current);
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      document.removeEventListener("jobtrack-theme-change", handleThemeChange);
      window.removeEventListener("storage", handleStorage);
      observer.disconnect();
    };
  }, []);

  const handleThemeToggle = () => {
    const currentTheme =
      document.documentElement.getAttribute("data-theme") ||
      localStorage.getItem("theme") ||
      theme ||
      "light";

    const newTheme = currentTheme === "dark" ? "light" : "dark";

    const applyTheme = () => {
      document.documentElement.setAttribute(
        "data-theme",
        newTheme
      );

      localStorage.setItem(
        "theme",
        newTheme
      );

      document.dispatchEvent(
        new CustomEvent("jobtrack-theme-change", {
          detail: newTheme,
        })
      );

      setTheme(newTheme);
    };

    if (
      typeof document.startViewTransition ===
      "function"
    ) {
      document.startViewTransition(applyTheme);
    } else {
      applyTheme();
    }
  };


  /* =========================================================
     LOGOUT
     ========================================================= */

  const handleLogout = () => {
    setProfileOpen(false);

    if (onLogout) {
      onLogout();
      return;
    }

    localStorage.removeItem("access");

    localStorage.removeItem("refresh");

    localStorage.removeItem("user");

    window.location.href = "/login";
  };


  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <header className="topbar">




      {/* =====================================================
          GLOBAL SEARCH
          ===================================================== */}

      <div
        className="topbar-left"
        ref={searchRef}
      >

        <div className="topbar-search-wrapper">

          <form
            className="topbar-search"
            onSubmit={
              handleSearchSubmit
            }
          >

            <Search
              size={18}
              strokeWidth={1.8}
            />


            <input
              type="text"
              value={searchText}
              onChange={
                handleSearchChange
              }
              onFocus={() =>
                setSearchFocused(true)
              }
              placeholder="Search JobTrack..."
              aria-label="Search JobTrack"
              autoComplete="off"
            />


            {searchText && (
              <button
                type="button"
                className="topbar-search-clear"
                onClick={clearSearch}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}

          </form>


          {/* =================================================
              SEARCH DROPDOWN
              ================================================= */}

          {searchFocused && (
            <div className="topbar-search-suggestions">

              {/* =================================================
                  RECENT SEARCH HISTORY
                  ================================================= */}

              {!searchQuery && (
                <>
                  {searchHistory.length > 0 ? (
                    <>
                      <div className="topbar-search-history-header">
                        <span>
                          Recent searches
                        </span>

                        <button
                          type="button"
                          className="topbar-search-history-clear"
                          onMouseDown={(event) => {
                            event.preventDefault();

                            clearAllHistory(event);
                          }}
                        >
                          Clear all
                        </button>
                      </div>


                      {filteredHistory.map(
                        (item) => (
                          <div
                            key={item.id}
                            className="topbar-search-history-row"
                            onMouseDown={(event) => {
                              event.preventDefault();

                              navigateToHistory(
                                item
                              );
                            }}
                          >

                            <div className="topbar-search-history-icon">
                              <History
                                size={18}
                                strokeWidth={1.8}
                              />
                            </div>


                            <div className="topbar-search-history-content">
                              <span>
                                {item.query}
                              </span>
                            </div>


                            <button
                              type="button"
                              className="topbar-search-history-delete"
                              aria-label={`Delete ${item.query}`}
                              onMouseDown={(event) => {
                                deleteHistoryItem(
                                  event,
                                  item.id
                                );
                              }}
                            >
                              <X size={15} />
                            </button>

                          </div>
                        )
                      )}
                    </>
                  ) : (
                    <div className="topbar-search-history-empty">
                      <History size={18} />

                      <span>
                        No recent searches
                      </span>
                    </div>
                  )}
                </>
              )}


              {/* =================================================
                  SEARCH RESULTS
                  ================================================= */}

              {searchQuery && (
                <>
                  {searchSuggestions.length > 0 ? (
                    searchSuggestions.map(
                      (item) => {
                        const Icon =
                          item.icon;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            className="topbar-search-suggestion"
                            onMouseDown={(
                              event
                            ) => {
                              event.preventDefault();

                              navigateToSearchResult(
                                item
                              );
                            }}
                          >

                            <div className="topbar-search-suggestion-icon">
                              <Icon
                                size={17}
                                strokeWidth={1.8}
                              />
                            </div>


                            <div className="topbar-search-suggestion-content">

                              <div className="topbar-search-suggestion-title">
                                {item.label}
                              </div>

                              <div className="topbar-search-suggestion-description">
                                {item.description}
                              </div>

                            </div>

                          </button>
                        );
                      }
                    )
                  ) : (
                    <button
                      type="button"
                      className="topbar-search-no-results-button"
                      onMouseDown={(event) => {
                        event.preventDefault();

                        handleUnknownSearch();
                      }}
                    >

                      <Search size={17} />

                      <div>
                        <strong>
                          Search for "{searchText}"
                        </strong>

                        <span>
                          Search inside your job applications
                        </span>
                      </div>

                    </button>
                  )}
                </>
              )}

            </div>
          )}

        </div>

      </div>


      {/* =====================================================
          RIGHT SIDE
          ===================================================== */}

      <div className="topbar-right">

        {/* ===================================================
            THEME
            =================================================== */}

        <button
          type="button"
          className="topbar-icon-button topbar-theme-button"
          aria-label={
            theme === "dark"
              ? "Switch to light mode"
              : "Switch to dark mode"
          }
          title={
            theme === "dark"
              ? "Switch to light mode"
              : "Switch to dark mode"
          }
          aria-pressed={theme === "dark"}
          onClick={handleThemeToggle}
        >
          {theme === "dark" ? (
            <Sun
              size={19}
              strokeWidth={1.7}
            />
          ) : (
            <Moon
              size={19}
              strokeWidth={1.7}
            />
          )}
        </button>


        {!isAdmin && (
          <>
            {/* ===================================================
                JOBTRACK AI ASSISTANT
                =================================================== */}

            <button
          type="button"
          data-testid="jobtrack-ai-button"
          className={
            aiAgentOpen
              ? "topbar-ai-button topbar-ai-button-active"
              : "topbar-ai-button"
          }
          aria-label="JobTrack AI Assistant"
          aria-expanded={aiAgentOpen}
          title="JobTrack AI Assistant"
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handleAIAgentClick(event);
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          style={{
            position: "relative",
            zIndex: 10000,
            pointerEvents: "auto",
            cursor: "pointer",
            touchAction: "manipulation",
          }}
        >
          <span style={{ pointerEvents: "none", display: "flex" }}>
            <JobTrackAIIcon size={27} />
          </span>
        </button>

        {aiAgentOpen && createPortal(
          <div
            className="jt-ai-overlay"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setAiAgentOpen(false);
              }
            }}
          >
            <section
              className="jt-ai-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="jt-ai-title"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="jt-ai-hero">
                <div className="jt-ai-hero-left">
                  <div className="jt-ai-hero-icon">
                    <JobTrackAIIcon size={38} />
                  </div>
                  <div>
                    <div className="jt-ai-eyebrow">JOBTRACK AI</div>
                    <h2 id="jt-ai-title">Auto-Apply Jobs</h2>
                    <p>
                      JobTrack finds the right opportunities, scores them against
                      your resume and handles the application workflow for you.
                    </p>
                  </div>
                </div>

                <div className="jt-ai-hero-actions">
                  <button
                    type="button"
                    className={
                      aiAutoApplyEnabled
                        ? "jt-ai-auto-toggle jt-ai-auto-toggle-on"
                        : "jt-ai-auto-toggle"
                    }
                    onClick={toggleAIAutoApply}
                    aria-pressed={aiAutoApplyEnabled}
                    disabled={aiAgentRunning || !platformAutoApplyEnabled}
                    title={
                      platformAutoApplyEnabled
                        ? "Toggle Auto-Apply"
                        : "Auto-Apply is disabled by the administrator"
                    }
                  >
                    <span className="jt-ai-toggle-track">
                      <span className="jt-ai-toggle-thumb" />
                    </span>
                    <span>
                      <strong>Auto-Apply</strong>
                      <small>
                        {!platformAutoApplyEnabled
                          ? "DISABLED"
                          : aiAutoApplyEnabled
                            ? "ON"
                            : "OFF"}
                      </small>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="jt-ai-close"
                    onClick={() => setAiAgentOpen(false)}
                    aria-label="Close JobTrack AI"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {aiAgentError && (
                <div className="jt-ai-error" role="alert">
                  {aiAgentError}
                </div>
              )}

              <div className="jt-ai-body">
                <div className="jt-ai-control-card">
                  <div className="jt-ai-control-copy">
                    <div className={aiEnabled ? "jt-ai-live-indicator active" : "jt-ai-live-indicator"}>
                      <span />
                      {aiAgentRunning
                        ? "AI Agent is working"
                        : aiEnabled
                          ? "Auto-Apply is active"
                          : "Auto-Apply is paused"}
                    </div>

                    <h3>
                      {aiAgentRunning
                        ? "Finding and preparing your best jobs…"
                        : aiAppliedCount > 0
                          ? `${aiAppliedCount} application${aiAppliedCount === 1 ? "" : "s"} handled`
                          : "Your job search is ready"}
                    </h3>

                    <p>
                      {aiAgentRunning
                        ? "Searching your saved roles and locations, comparing each job with your resume, and preparing qualifying applications."
                        : `Only jobs meeting your ${aiMinimumScore}% match threshold are eligible. Your daily application limit is ${aiDailyLimit}.`}
                    </p>
                  </div>

                  <div className="jt-ai-control-stats">
                    <div>
                      <strong>{aiMinimumScore}%</strong>
                      <span>minimum match</span>
                    </div>
                    <div>
                      <strong>{aiDailyLimit}</strong>
                      <span>daily applications</span>
                    </div>
                  </div>
                </div>

                <div className="jt-ai-summary-grid">
                  <div className="jt-ai-summary-card">
                    <span>Jobs analyzed</span>
                    <strong>{aiAnalyzedCount}</strong>
                  </div>
                  <div className="jt-ai-summary-card">
                    <span>AI pending</span>
                    <strong>{aiPendingCount}</strong>
                  </div>
                  <div className="jt-ai-summary-card jt-ai-summary-good">
                    <span>Strong matches</span>
                    <strong>{aiStrongMatches}</strong>
                  </div>
                  <div className="jt-ai-summary-card jt-ai-summary-ready">
                    <span>Ready / qualifying</span>
                    <strong>{aiReadyCount}</strong>
                  </div>
                  <div className="jt-ai-summary-card jt-ai-summary-applied">
                    <span>Applied</span>
                    <strong>{aiAppliedCount}</strong>
                  </div>
                </div>

                <div className="jt-ai-workspace">
                  <div className="jt-ai-workspace-header">
                    <div>
                      <div className="jt-ai-section-kicker">APPLICATION QUEUE</div>
                      <h3>Jobs JobTrack AI is handling</h3>
                    </div>
                    <span className="jt-ai-queue-count">
                      {aiApplications.length} discovered • {aiAnalyzedCount} analyzed • {aiPendingCount} pending
                    </span>
                  </div>

                  {aiAgentLoading && aiApplications.length === 0 ? (
                    <div className="jt-ai-empty-state">
                      <div className="jt-ai-spinner">
                        <JobTrackAIIcon size={30} />
                      </div>
                      <strong>Loading your AI application queue</strong>
                      <span>Getting your agent configuration and latest jobs…</span>
                    </div>
                  ) : aiApplications.length === 0 ? (
                    <div className="jt-ai-empty-state">
                      <div className="jt-ai-empty-icon">
                        <JobTrackAIIcon size={28} />
                      </div>
                      <strong>No jobs in the queue yet</strong>
                      <span>
                        JobTrack AI will populate this list as soon as discovery returns opportunities.
                      </span>
                    </div>
                  ) : (
                    <div className="jt-ai-job-list">
                      {aiQueueApplications.slice(0, 10).map((item) => {
                        const score = Number(item?.match_score || 0);
                        const title =
                          item?.job_title ||
                          item?.role_title ||
                          item?.snapshot_role_title ||
                          "Job opportunity";
                        const company =
                          item?.company ||
                          item?.snapshot_company ||
                          "Company";
                        const location =
                          item?.location ||
                          item?.snapshot_location ||
                          "Location";
                        const rawStatus = String(item?.status || "discovered").toLowerCase();
                        const pending = isAiPending(item);
                        const analyzed = isAiAnalyzed(item);
                        const statusLabel =
                          rawStatus === "applied"
                            ? "Applied"
                            : rawStatus === "ready_to_apply"
                              ? "Ready to apply"
                              : rawStatus === "preparing"
                                ? "Preparing"
                                : rawStatus === "recommended"
                                  ? "Qualified"
                                  : rawStatus === "skipped" && analyzed
                                    ? "Skipped"
                                    : rawStatus === "failed"
                                      ? "Failed"
                                      : pending
                                        ? "AI pending"
                                        : "Analyzing";

                        const strong =
                          analyzed && score >= Number(aiMinimumScore);
                        const applied = rawStatus === "applied";
                        const failed = rawStatus === "failed";
                        const skipped = rawStatus === "skipped" && analyzed;

                        return (
                          <article key={item.id} className="jt-ai-job-row">
                            <div className="jt-ai-job-company">
                              {String(company).charAt(0).toUpperCase()}
                            </div>

                            <div className="jt-ai-job-main">
                              <div className="jt-ai-job-title-line">
                                <strong title={title}>{title}</strong>
                                <span
                                  className={
                                    failed
                                      ? "jt-ai-match-badge error"
                                      : pending
                                        ? "jt-ai-match-badge pending"
                                        : strong
                                          ? "jt-ai-match-badge strong"
                                          : "jt-ai-match-badge"
                                  }
                                  title={
                                    failed
                                      ? item?.skip_reason || "AI analysis failed"
                                      : pending
                                        ? "This job was discovered but has not been analyzed by AI yet."
                                        : `${score}% match`
                                  }
                                >
                                  {failed
                                    ? "AI error"
                                    : pending
                                      ? "AI pending"
                                      : `${score}% match`}
                                </span>
                              </div>

                              <span className="jt-ai-company-name">{company}</span>

                              <small>
                                <MapPin size={12} />
                                {location}
                              </small>
                            </div>

                            <div className="jt-ai-job-action">
                              <span
                                className={
                                  applied
                                    ? "jt-ai-status applied"
                                    : failed
                                      ? "jt-ai-status failed"
                                      : skipped
                                        ? "jt-ai-status skipped"
                                        : strong
                                          ? "jt-ai-status active"
                                          : "jt-ai-status"
                                }
                              >
                                {applied ? "✓ " : ""}
                                {statusLabel}
                              </span>

                              {item?.application_url && !applied && !skipped && (
                                <a
                                  href={item.application_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="jt-ai-job-link"
                                >
                                  View
                                </a>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="jt-ai-resume-card">
                  <div className="jt-ai-card-heading">
                    <div className="jt-ai-resume-file-icon">📄</div>
                    <div>
                      <strong>Working resume</strong>
                      <span>Used for AI matching and Auto-Apply</span>
                    </div>
                  </div>

                  {aiResumes.length > 0 ? (
                    <div className="jt-ai-resume-selector-row">
                      <select
                        value={aiSelectedResumeId || ""}
                        onChange={handleAIResumeChange}
                        disabled={aiResumeSaving || aiAgentRunning}
                        aria-label="Resume used by JobTrack AI"
                      >
                        {!aiSelectedResumeId && (
                          <option value="">Select a resume</option>
                        )}
                        {aiResumes.map((resume) => (
                          <option key={resume.id} value={resume.id}>
                            {resume.title || "Untitled resume"}
                          </option>
                        ))}
                      </select>
                      <span className="jt-ai-resume-saving">
                        {aiResumeSaving ? "Saving…" : aiSelectedResume ? "Active" : "Choose one"}
                      </span>
                    </div>
                  ) : (
                    <div className="jt-ai-muted">
                      No saved resumes yet. Create a resume before using Auto-Apply.
                    </div>
                  )}

                  {aiSelectedResume && (
                    <div className="jt-ai-resume-meta">
                      {aiSelectedResume.original_file_name
                        ? aiSelectedResume.original_file_name
                        : "JobTrack Resume Builder"}
                      {aiSelectedResume.updated_at
                        ? ` • Updated ${new Date(aiSelectedResume.updated_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`
                        : ""}
                    </div>
                  )}
                </div>

                <div className="jt-ai-bottom-grid">
                  <div className="jt-ai-preference-card">
                    <div className="jt-ai-card-heading">
                      <JobTrackAIIcon size={17} />
                      <div>
                        <strong>Search profile</strong>
                        <span>Used automatically by the agent</span>
                      </div>
                    </div>

                    <div className="jt-ai-preference-columns">
                      <div>
                        <label>Target roles</label>
                        <div className="jt-ai-tags">
                          {aiTargetRoles.length > 0
                            ? aiTargetRoles.slice(0, 5).map((role, index) => (
                                <span key={`${role}-${index}`} className="jt-ai-tag">
                                  {role}
                                </span>
                              ))
                            : <span className="jt-ai-muted">Saved job preferences</span>}
                        </div>
                      </div>

                      <div>
                        <label>Locations</label>
                        <div className="jt-ai-tags">
                          {aiLocations.length > 0
                            ? aiLocations.slice(0, 5).map((location, index) => (
                                <span key={`${location}-${index}`} className="jt-ai-tag">
                                  <MapPin size={11} />
                                  {location}
                                </span>
                              ))
                            : <span className="jt-ai-muted">Saved job preferences</span>}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="jt-ai-safety-card">
                    <div className="jt-ai-card-heading">
                      <CheckCircle2 size={18} />
                      <div>
                        <strong>Application rules</strong>
                        <span>Applied before every decision</span>
                      </div>
                    </div>

                    <ul>
                      <li>Minimum match: <strong>{aiMinimumScore}%</strong></li>
                      <li>Daily limit: <strong>{aiDailyLimit}</strong></li>
                      <li>Duplicate applications: <strong>blocked</strong></li>
                      <li>Existing applications: <strong>skipped</strong></li>
                    </ul>
                  </div>
                </div>
              </div>

              {!platformAutoApplyEnabled && (
                <div
                  className="jt-ai-error"
                  role="status"
                  style={{ margin: "0 24px 16px" }}
                >
                  Auto-Apply is disabled by the JobTrack administrator. You can
                  still view your Agent settings, but automatic applications
                  cannot be submitted until an administrator enables the feature.
                </div>
              )}

              <footer className="jt-ai-footer">
                <div className="jt-ai-footer-left">
                  <div className="jt-ai-footer-icon">
                    <JobTrackAIIcon size={19} />
                  </div>
                  <div>
                    <strong>
                      {aiAgentRunning
                        ? "JobTrack AI is working for you"
                        : aiAutoApplyEnabled
                          ? "Auto-Apply is ON"
                          : "Auto-Apply is OFF"}
                    </strong>
                    <span>
                      {aiAgentRunning
                        ? "Discovery and AI matching are running in this popup."
                        : `${aiSkippedCount} skipped • ${aiStrongMatches} strong matches • ${aiAppliedCount} applied`}
                    </span>
                  </div>
                </div>

                <div className="jt-ai-footer-state">
                  <span className={aiAgentRunning ? "running" : ""} />
                  {aiAgentRunning ? "Working now" : "Ready"}
                </div>
              </footer>
            </section>
          </div>,
          document.body
        )}
          </>
        )}

        {/* ===================================================
            NOTIFICATIONS
            =================================================== */}

        <div
          className="topbar-notification-wrapper"
          ref={notificationRef}
        >

          <button
            type="button"
            className="topbar-icon-button"
            aria-label="Notifications"
            aria-expanded={
              notificationsOpen
            }
            onClick={
              handleNotificationClick
            }
          >

            <Bell
              size={19}
              strokeWidth={1.7}
            />

            {unreadNotificationCount > 0 && (
              <span className="topbar-notification-dot">
                {unreadNotificationCount > 99
                  ? "99+"
                  : unreadNotificationCount}
              </span>
            )}

          </button>


          {notificationsOpen && (
            <div className="topbar-notification-dropdown">

              <div className="topbar-dropdown-title">
                <span>
                  Notifications
                </span>

                {unreadNotificationCount > 0 && (
                  <span className="topbar-notification-count">
                    {unreadNotificationCount}
                  </span>
                )}
              </div>

              {notificationsLoading ? (
                <div className="topbar-notification-empty">
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="topbar-notification-empty">
                  No notifications
                </div>
              ) : (
                <>
                  <div className="topbar-notification-list">
                    {notifications.slice(0, 8).map(
                      (notification) => (
                        <div
                          key={notification.id}
                          className={
                            notification.is_read
                              ? "topbar-notification-item"
                              : "topbar-notification-item topbar-notification-unread"
                          }
                          role="button"
                          tabIndex={0}
                          onClick={(event) =>
                            navigateFromNotification(
                              event,
                              notification
                            )
                          }
                          onKeyDown={(event) => {
                            if (
                              event.key === "Enter" ||
                              event.key === " "
                            ) {
                              navigateFromNotification(
                                event,
                                notification
                              );
                            }
                          }}
                        >

                          <div className="topbar-notification-item-content">
                            <strong>
                              {notification.title}
                            </strong>

                            <span>
                              {notification.message}
                            </span>

                            {notification.created_at && (
                              <small>
                                {new Date(
                                  notification.created_at
                                ).toLocaleString()}
                              </small>
                            )}
                          </div>

                          <div className="topbar-notification-actions">
                            {!notification.is_read && (
                              <button
                                type="button"
                                className="topbar-notification-read"
                                onClick={(event) =>
                                  markNotificationRead(
                                    event,
                                    notification.id
                                  )
                                }
                                aria-label="Mark as read"
                              >
                                ✓
                              </button>
                            )}

                            <button
                              type="button"
                              className="topbar-notification-delete"
                              onClick={(event) =>
                                deleteNotification(
                                  event,
                                  notification.id
                                )
                              }
                              aria-label="Delete notification"
                            >
                              <X size={13} />
                            </button>
                          </div>

                        </div>
                      )
                    )}
                  </div>

                  <div className="topbar-notification-footer">

                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        className="topbar-notification-mark-all"
                        onClick={
                          markAllNotificationsRead
                        }
                      >
                        Mark all as read
                      </button>
                    )}

                    <button
                      type="button"
                      className="topbar-notification-view-all"
                      onClick={() => {
                        setNotificationsOpen(false);
                        window.location.href =
                          "/settings?tab=notifications";
                      }}
                    >
                      View all notifications
                    </button>

                  </div>
                </>
              )}

            </div>
          )}
          

        </div>


        {/* ===================================================
            PROFILE
            =================================================== */}

        <div
          className="topbar-profile-wrapper"
          ref={profileRef}
        >

          <button
            type="button"
            className="topbar-profile-button"
            onClick={
              handleProfileClick
            }
            aria-expanded={
              profileOpen
            }
          >

            <div className="topbar-avatar">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={`${userName} profile`}
                  className="topbar-avatar-image"
                  style={{ borderRadius: "50%" }}
                />
              ) : (
                initials
              )}
            </div>


            <div className="topbar-profile-info">

              <div className="topbar-profile-name">
                {userName}
              </div>

              <div className="topbar-profile-role">
                Career Pro
              </div>

            </div>


            <ChevronDown
              className={
                profileOpen
                  ? "topbar-chevron topbar-chevron-open"
                  : "topbar-chevron"
              }
              size={15}
              strokeWidth={1.7}
            />

          </button>


          {/* =================================================
              PROFILE DROPDOWN
              ================================================= */}

          {profileOpen && (
            <div className="topbar-profile-dropdown">

              <div className="topbar-dropdown-user">

                <div className="topbar-dropdown-avatar">
                  {profilePhoto ? (
                    <img
                      src={profilePhoto}
                      alt={`${userName} profile`}
                      className="topbar-dropdown-avatar-image"
                      style={{ borderRadius: "50%" }}
                    />
                  ) : (
                    initials
                  )}
                </div>


                <div className="topbar-dropdown-user-info">

                  <strong>
                    {userName}
                  </strong>

                  <span>
                    {userEmail ||
                      "Career Pro"}
                  </span>

                </div>

              </div>


              <div className="topbar-dropdown-divider" />


              <button
                type="button"
                className="topbar-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);

                  window.location.href =
                    "/profile";
                }}
              >

                <User size={17} />

                <span>
                  My Profile
                </span>

              </button>


              <button
                type="button"
                className="topbar-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);

                  window.location.href =
                    "/settings";
                }}
              >

                <Settings size={17} />

                <span>
                  Settings
                </span>

              </button>


              <div className="topbar-dropdown-divider" />


              <button
                type="button"
                className="topbar-dropdown-item topbar-logout-item"
                onClick={
                  handleLogout
                }
              >

                <LogOut size={17} />

                <span>
                  Logout
                </span>

              </button>

            </div>
          )}

        </div>

      </div>

    </header>
  );
}

export default Topbar;