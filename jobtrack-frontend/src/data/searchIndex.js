import {
  LayoutDashboard,
  BriefcaseBusiness,
  Mail,
  Compass,
  Mic2,
  BarChart3,
  User,
  Settings,
  Palette,
  BellRing,
  Link2,
} from "lucide-react";


const SEARCH_INDEX = [
  /* =====================================================
     DASHBOARD
     ===================================================== */

  {
    id: "dashboard",
    title: "Dashboard",
    description: "View your career overview",
    path: "/dashboard",
    icon: LayoutDashboard,

    content: [
      "career overview",
      "career workspace",
      "career activity",
      "application activity",
      "job search",
      "career intelligence",
      "tracked applications",
      "open tracker",
    ],
  },


  /* =====================================================
     JOB TRACKER
     ===================================================== */

  {
    id: "tracker",
    title: "Job Tracker",
    description: "Manage your job applications",
    path: "/tracker",
    icon: BriefcaseBusiness,

    content: [
      "job tracker",
      "applications",
      "application tracker",
      "total applications",
      "in progress",
      "interviews",
      "offers",
      "interested",
      "applied",
      "rejected",
      "company",
      "role",
      "location",
      "application status",
      "application stage",
      "add application",
      "search company",
      "search role",
      "newest first",
      "job opportunity",
    ],
  },


  /* =====================================================
     GMAIL
     ===================================================== */

  {
    id: "gmail",
    title: "Gmail",
    description: "View your emails and application messages",
    path: "/gmail",
    icon: Mail,

    content: [
      "gmail",
      "email",
      "emails",
      "inbox",
      "messages",
      "email intelligence",
      "application confirmations",
      "interview invitations",
      "employer responses",
      "connect gmail",
      "sync gmail",
      "google account",
      "secure google oauth",
      "gmail connection",
      "email synchronization",
    ],
  },


  /* =====================================================
     JOB DISCOVERY
     ===================================================== */

  {
    id: "discovery",
    title: "Job Discovery",
    description: "Find new job opportunities",
    path: "/discovery",
    icon: Compass,

    content: [
      "job discovery",
      "find your next opportunity",
      "job search",
      "search jobs",
      "job opportunities",
      "developer",
      "location",
      "remote",
      "full-time",
      "frontend",
      "backend",
      "quick search",
      "new opportunities",
      "discover jobs",
    ],
  },


  /* =====================================================
     INTERVIEW PREP
     ===================================================== */

  {
    id: "prep",
    title: "Interview Prep",
    description: "Prepare for interviews and applications",
    path: "/prep",
    icon: Mic2,

    content: [
      "interview preparation",
      "interview prep",
      "prepare with confidence",
      "tracked applications",
      "preparation assistant",
      "role-focused",
      "interview ready",
      "save preparation time",
      "practice",
      "interview questions",
      "preparation materials",
      "prepare for interview",
    ],
  },


  /* =====================================================
     ANALYTICS
     ===================================================== */

  {
    id: "analytics",
    title: "Analytics",
    description: "View your career and application analytics",
    path: "/analytics",
    icon: BarChart3,

    content: [
      "career insights",
      "application analytics",
      "application activity",
      "interview progress",
      "offers",
      "platforms",
      "application trends",
      "statistics",
      "performance",
      "reports",
      "analytics",
    ],
  },


  /* =====================================================
     PROFILE
     ===================================================== */

  {
    id: "profile",
    title: "Profile",
    description: "Manage your personal information",
    path: "/profile",
    icon: User,

    content: [
      "account",
      "profile settings",
      "personal information",
      "personal details",
      "first name",
      "last name",
      "contact number",
      "email",
      "account status",
      "verified",
      "jobtrack member",
      "account overview",
    ],
  },


  /* =====================================================
     SETTINGS
     ===================================================== */

  {
    id: "settings",
    title: "Settings",
    description: "Manage your JobTrack preferences",
    path: "/settings",
    icon: Settings,

    content: [
      "settings",
      "preferences",
      "configuration",
      "options",
      "jobtrack preferences",
    ],
  },


  /* =====================================================
     APPEARANCE
     ===================================================== */

  {
    id: "appearance",
    title: "Appearance",
    description: "Change light or dark mode",
    path: "/settings",
    icon: Palette,

    content: [
      "appearance",
      "theme",
      "dark mode",
      "light mode",
      "dark",
      "light",
      "color theme",
      "display",
    ],
  },


  /* =====================================================
     NOTIFICATIONS
     ===================================================== */

  {
    id: "notifications",
    title: "Notifications",
    description: "Manage notification preferences",
    path: "/settings",
    icon: BellRing,

    content: [
      "notifications",
      "notification settings",
      "alerts",
      "email alerts",
      "job alerts",
      "application alerts",
      "interview reminders",
      "reminders",
      "new job match notifications",
    ],
  },


  /* =====================================================
     INTEGRATIONS
     ===================================================== */

  {
    id: "integrations",
    title: "Integrations",
    description: "Connect Gmail and external services",
    path: "/settings",
    icon: Link2,

    content: [
      "integrations",
      "integration",
      "connect",
      "connections",
      "connect gmail",
      "gmail connection",
      "gmail integration",
      "external services",
      "google oauth",
      "secure access",
    ],
  },
];


export default SEARCH_INDEX;