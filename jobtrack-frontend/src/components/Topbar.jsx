import { useEffect, useRef, useState } from "react";
import client from "../api/client";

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
   TOPBAR
   ========================================================= */

function Topbar({ onLogout }) {
  const [profileOpen, setProfileOpen] = useState(false);

  const [notificationsOpen, setNotificationsOpen] =
    useState(false);

  const [searchText, setSearchText] = useState("");

  const [searchFocused, setSearchFocused] =
    useState(false);

  const [searchHistory, setSearchHistory] = useState([]);

  const [notifications, setNotifications] = useState([]);

  const [unreadNotificationCount, setUnreadNotificationCount] =
    useState(0);

  const [notificationsLoading, setNotificationsLoading] =
    useState(false);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "light";
  });

  const [profilePhoto, setProfilePhoto] = useState(() => {
    return localStorage.getItem("jobtrack_profile_photo") || "";
  });

  /* =========================================================
     REFS
     ========================================================= */

  const profileRef = useRef(null);

  const notificationRef = useRef(null);

  const searchRef = useRef(null);

  /* =========================================================
     LOGGED-IN USER
     ========================================================= */

  let user = {};

  try {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      user = JSON.parse(storedUser);
    }
  } catch (error) {
    console.error(
      "Failed to read logged-in user:",
      error
    );

    user = {};
  }

  const userName =
    user?.username ||
    user?.name ||
    user?.first_name ||
    (user?.email
      ? user.email.split("@")[0]
      : "") ||
    "User";

  const isAdmin =
    user?.is_superuser === true ||
    user?.is_staff === true ||
    window.location.pathname.startsWith("/admin");

  const searchHistoryKey =
    `${SEARCH_HISTORY_KEY}:${isAdmin ? "admin" : "user"}:${
      user?.id || user?.username || user?.email || "anonymous"
    }`;

  const profileRole = isAdmin
    ? "Administrator"
    : "Career Pro";

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0))
    .join("")
    .substring(0, 2)
    .toUpperCase();

  /* =========================================================
     SEARCH QUERY
     ========================================================= */

  const searchQuery = normalize(searchText);

  /* =========================================================
     SEARCH SUGGESTIONS
     ========================================================= */

  const availableSearchItems = isAdmin
    ? ADMIN_SEARCH_ITEMS
    : SEARCH_ITEMS;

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
     SAVE SEARCH HISTORY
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
        SEARCH_HISTORY_KEY,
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
     RESOLVE SEARCH PATH
     ========================================================= */

  const resolveSearchPath = (item) => {
    if (
      isAdmin &&
      (item.id === "admin-settings" || item.id === "settings")
    ) {
      return "/admin/settings";
    }

    return item.path;
  };

  /* =========================================================
     NAVIGATE TO SEARCH RESULT
     ========================================================= */

  const navigateToSearchResult = (item) => {
    const query = searchText.trim();

    const targetPath =
      resolveSearchPath(item);

    saveSearchHistory(
      query,
      targetPath
    );

    setSearchText("");

    setSearchFocused(false);

    setProfileOpen(false);

    setNotificationsOpen(false);

    window.location.href =
      targetPath;
  };

  /* =========================================================
     NAVIGATE TO HISTORY
     ========================================================= */

  const navigateToHistory = (item) => {
    let targetPath = item.path;

    /*
     * If an admin previously searched Settings,
     * make sure the history item still goes to
     * admin settings.
     */

    if (
      isAdmin &&
      targetPath === "/settings"
    ) {
      targetPath = "/admin/settings";
    }

    saveSearchHistory(
      item.query,
      targetPath
    );

    setSearchText("");

    setSearchFocused(false);

    setProfileOpen(false);

    setNotificationsOpen(false);

    window.location.href =
      targetPath;
  };

  /* =========================================================
     UNKNOWN SEARCH
     ========================================================= */

  const handleUnknownSearch = () => {
    const query = searchText.trim();

    if (!query) {
      return;
    }

    const path = isAdmin
      ? `/admin?search=${encodeURIComponent(query)}`
      : `/tracker?search=${encodeURIComponent(query)}`;

    saveSearchHistory(
      query,
      path
    );

    setSearchText("");

    setSearchFocused(false);

    window.location.href =
      path;
  };

  /* =========================================================
     SEARCH SUBMIT
     ========================================================= */

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    if (!searchQuery) {
      return;
    }

    if (
      searchSuggestions.length > 0
    ) {
      navigateToSearchResult(
        searchSuggestions[0]
      );

      return;
    }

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
     LOAD ROLE-AWARE SEARCH HISTORY
     ========================================================= */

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
     NOTIFICATION API
     ========================================================= */

  const getAccessToken = () => {
    return localStorage.getItem(
      "access"
    );
  };

  const fetchNotifications = async () => {
    const token =
      getAccessToken();

    if (!token) {
      setNotifications([]);

      setUnreadNotificationCount(0);

      return;
    }

    setNotificationsLoading(true);

    try {
      const response =
        await client.get(
          "/notifications/"
        );

      const data =
        response?.data || {};

      const items =
        Array.isArray(data)
          ? data
          : Array.isArray(
              data.notifications
            )
            ? data.notifications
            : Array.isArray(
                data.results
              )
              ? data.results
              : [];

      const unread =
        typeof data.unread_count ===
        "number"
          ? data.unread_count
          : items.filter(
              (item) =>
                !item.is_read
            ).length;

      setNotifications(items);

      setUnreadNotificationCount(
        unread
      );
    } catch (error) {
      console.error(
        "Failed to load notifications:",
        error
      );

      if (
        error?.response?.status === 401
      ) {
        setNotifications([]);

        setUnreadNotificationCount(0);
      }
    } finally {
      setNotificationsLoading(false);
    }
  };

  /* =========================================================
     MARK NOTIFICATION READ
     ========================================================= */

  const markNotificationRead = async (
    event,
    notificationId
  ) => {
    event?.stopPropagation();

    if (
      !notificationId ||
      !getAccessToken()
    ) {
      return;
    }

    try {
      await client.patch(
        `/notifications/${notificationId}/read/`
      );

      setNotifications(
        (previous) =>
          previous.map((item) =>
            item.id ===
            notificationId
              ? {
                  ...item,
                  is_read: true,
                }
              : item
          )
      );

      setUnreadNotificationCount(
        (previous) =>
          Math.max(
            0,
            previous - 1
          )
      );
    } catch (error) {
      console.error(
        "Failed to mark notification as read:",
        error
      );
    }
  };

  /* =========================================================
     MARK ALL NOTIFICATIONS READ
     ========================================================= */

  const markAllNotificationsRead = async (
    event
  ) => {
    event?.stopPropagation();

    if (!getAccessToken()) {
      return;
    }

    try {
      await client.patch(
        "/notifications/read-all/"
      );

      setNotifications(
        (previous) =>
          previous.map(
            (item) => ({
              ...item,
              is_read: true,
            })
          )
      );

      setUnreadNotificationCount(
        0
      );
    } catch (error) {
      console.error(
        "Failed to mark all notifications as read:",
        error
      );
    }
  };

  /* =========================================================
     DELETE NOTIFICATION
     ========================================================= */

  const deleteNotification = async (
    event,
    notificationId
  ) => {
    event?.stopPropagation();

    if (
      !notificationId ||
      !getAccessToken()
    ) {
      return;
    }

    const notification =
      notifications.find(
        (item) =>
          item.id ===
          notificationId
      );

    try {
      await client.delete(
        `/notifications/${notificationId}/`
      );

      setNotifications(
        (previous) =>
          previous.filter(
            (item) =>
              item.id !==
              notificationId
          )
      );

      if (
        notification &&
        !notification.is_read
      ) {
        setUnreadNotificationCount(
          (previous) =>
            Math.max(
              0,
              previous - 1
            )
        );
      }
    } catch (error) {
      console.error(
        "Failed to delete notification:",
        error
      );
    }
  };

  /* =========================================================
     NAVIGATE FROM NOTIFICATION
     ========================================================= */

  const navigateFromNotification =
    async (
      event,
      notification
    ) => {
      event?.stopPropagation();

      if (
        !notification?.is_read
      ) {
        await markNotificationRead(
          null,
          notification.id
        );
      }

      setNotificationsOpen(false);

      if (
        notification?.application_id
      ) {
        window.location.href =
          `/tracker?application=${notification.application_id}`;

        return;
      }

      switch (
        notification?.type
      ) {
        case "interview":
          window.location.href =
            "/prep";
          break;

        case "job":
          window.location.href =
            "/discovery";
          break;

        case "email":
          window.location.href =
            "/gmail";
          break;

        case "application":
          window.location.href =
            "/tracker";
          break;

        case "ai":
          window.location.href =
            "/prep";
          break;

        default:
          break;
      }
    };

  /* =========================================================
     NOTIFICATION POLLING
     ========================================================= */

  useEffect(() => {
    fetchNotifications();

    const interval =
      setInterval(
        fetchNotifications,
        60000
      );

    return () =>
      clearInterval(interval);
  }, []);

  /* =========================================================
     PROFILE
     ========================================================= */

  const handleProfileClick = (
    event
  ) => {
    event.stopPropagation();

    setProfileOpen(
      (previous) =>
        !previous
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

    const willOpen =
      !notificationsOpen;

    setNotificationsOpen(
      willOpen
    );

    setProfileOpen(false);

    setSearchFocused(false);

    if (willOpen) {
      fetchNotifications();
    }
  };

  /* =========================================================
     ADMIN SETTINGS
     ========================================================= */

  const handleSettingsClick = () => {
    setProfileOpen(false);

    setNotificationsOpen(false);

    setSearchFocused(false);

    if (isAdmin) {
      window.location.href =
        "/admin/settings";
    } else {
      window.location.href =
        "/settings";
    }
  };

  /* =========================================================
     PROFILE PHOTO
     ========================================================= */

  useEffect(() => {
    const updateProfilePhoto = (
      event
    ) => {
      const photo =
        typeof event?.detail ===
        "string"
          ? event.detail
          : localStorage.getItem(
              "jobtrack_profile_photo"
            ) || "";

      setProfilePhoto(photo);
    };

    window.addEventListener(
      "jobtrack-profile-photo-change",
      updateProfilePhoto
    );

    return () => {
      window.removeEventListener(
        "jobtrack-profile-photo-change",
        updateProfilePhoto
      );
    };
  }, []);

  /* =========================================================
     THEME
     ========================================================= */

  useEffect(() => {
    const savedTheme =
      localStorage.getItem(
        "theme"
      ) || "light";

    setTheme(savedTheme);

    document.documentElement.setAttribute(
      "data-theme",
      savedTheme
    );
  }, []);

  const handleThemeToggle = () => {
    const newTheme =
      theme === "dark"
        ? "light"
        : "dark";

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
        new CustomEvent(
          "jobtrack-theme-change",
          {
            detail: newTheme,
          }
        )
      );

      setTheme(newTheme);
    };

    if (
      typeof document.startViewTransition ===
      "function"
    ) {
      document.startViewTransition(
        applyTheme
      );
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

    localStorage.removeItem(
      "access"
    );

    localStorage.removeItem(
      "refresh"
    );

    localStorage.removeItem(
      "user"
    );

    window.location.href =
      "/login";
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
                setSearchFocused(
                  true
                )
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

              {/* RECENT SEARCH HISTORY */}

              {!searchQuery && (
                <>
                  {searchHistory.length >
                  0 ? (
                    <>
                      <div className="topbar-search-history-header">
                        <span>
                          Recent searches
                        </span>

                        <button
                          type="button"
                          className="topbar-search-history-clear"
                          onMouseDown={(
                            event
                          ) => {
                            event.preventDefault();

                            clearAllHistory(
                              event
                            );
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
                            onMouseDown={(
                              event
                            ) => {
                              event.preventDefault();

                              navigateToHistory(
                                item
                              );
                            }}
                          >
                            <div className="topbar-search-history-icon">
                              <History
                                size={18}
                                strokeWidth={
                                  1.8
                                }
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
                              onMouseDown={(
                                event
                              ) => {
                                deleteHistoryItem(
                                  event,
                                  item.id
                                );
                              }}
                            >
                              <X
                                size={15}
                              />
                            </button>
                          </div>
                        )
                      )}
                    </>
                  ) : (
                    <div className="topbar-search-history-empty">
                      <History
                        size={18}
                      />

                      <span>
                        No recent searches
                      </span>
                    </div>
                  )}
                </>
              )}

              {/* SEARCH RESULTS */}

              {searchQuery && (
                <>
                  {searchSuggestions.length >
                  0 ? (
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
                                strokeWidth={
                                  1.8
                                }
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
                      onMouseDown={(
                        event
                      ) => {
                        event.preventDefault();

                        handleUnknownSearch();
                      }}
                    >
                      <Search
                        size={17}
                      />

                      <div>
                        <strong>
                          Search for "
                          {searchText}"
                        </strong>

                        <span>
                          Search inside your
                          job applications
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
          aria-pressed={
            theme === "dark"
          }
          onClick={
            handleThemeToggle
          }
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

            {unreadNotificationCount >
              0 && (
              <span className="topbar-notification-dot">
                {unreadNotificationCount >
                99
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

                {unreadNotificationCount >
                  0 && (
                  <span className="topbar-notification-count">
                    {
                      unreadNotificationCount
                    }
                  </span>
                )}
              </div>

              {notificationsLoading ? (
                <div className="topbar-notification-empty">
                  Loading notifications...
                </div>
              ) : notifications.length ===
                0 ? (
                <div className="topbar-notification-empty">
                  No notifications
                </div>
              ) : (
                <>
                  <div className="topbar-notification-list">
                    {notifications
                      .slice(0, 8)
                      .map(
                        (
                          notification
                        ) => (
                          <div
                            key={
                              notification.id
                            }
                            className={
                              notification.is_read
                                ? "topbar-notification-item"
                                : "topbar-notification-item topbar-notification-unread"
                            }
                            role="button"
                            tabIndex={0}
                            onClick={(
                              event
                            ) =>
                              navigateFromNotification(
                                event,
                                notification
                              )
                            }
                            onKeyDown={(
                              event
                            ) => {
                              if (
                                event.key ===
                                  "Enter" ||
                                event.key ===
                                  " "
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
                                {
                                  notification.title
                                }
                              </strong>

                              <span>
                                {
                                  notification.message
                                }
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
                                  onClick={(
                                    event
                                  ) =>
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
                                onClick={(
                                  event
                                ) =>
                                  deleteNotification(
                                    event,
                                    notification.id
                                  )
                                }
                                aria-label="Delete notification"
                              >
                                <X
                                  size={13}
                                />
                              </button>

                            </div>
                          </div>
                        )
                      )}
                  </div>

                  <div className="topbar-notification-footer">

                    {unreadNotificationCount >
                      0 && (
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
                        setNotificationsOpen(
                          false
                        );

                        window.location.href =
                          isAdmin
                            ? "/admin/settings"
                            : "/settings?tab=notifications";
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
            ADMIN SETTINGS
            =================================================== */}

        {isAdmin && (
          <button
            type="button"
            className="topbar-icon-button topbar-settings-button"
            aria-label="Admin Settings"
            title="Admin Settings"
            onClick={
              handleSettingsClick
            }
          >
            <Settings
              size={19}
              strokeWidth={1.7}
            />
          </button>
        )}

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
                  style={{
                    borderRadius:
                      "50%",
                  }}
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
                {profileRole}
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
                      style={{
                        borderRadius:
                          "50%",
                      }}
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
                    {user.email ||
                      profileRole}
                  </span>
                </div>

              </div>

              <div className="topbar-dropdown-divider" />

              {/* MY PROFILE */}

              <button
                type="button"
                className="topbar-dropdown-item"
                onClick={() => {
                  setProfileOpen(
                    false
                  );

                  window.location.href =
                    "/profile";
                }}
              >
                <User size={17} />

                <span>
                  My Profile
                </span>
              </button>

              {/* SETTINGS */}

              <button
                type="button"
                className="topbar-dropdown-item"
                onClick={() => {
                  setProfileOpen(
                    false
                  );

                  window.location.href =
                    isAdmin
                      ? "/admin/settings"
                      : "/settings";
                }}
              >
                <Settings
                  size={17}
                />

                <span>
                  Settings
                </span>
              </button>

              <div className="topbar-dropdown-divider" />

              {/* LOGOUT */}

              <button
                type="button"
                className="topbar-dropdown-item topbar-logout-item"
                onClick={
                  handleLogout
                }
              >
                <LogOut
                  size={17}
                />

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