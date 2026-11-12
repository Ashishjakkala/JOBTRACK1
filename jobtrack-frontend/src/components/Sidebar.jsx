import { NavLink, Link } from "react-router-dom";
import {
  LayoutGrid,
  ListChecks,
  Mail,
  Search,
  Brain,
  FileText,
  BarChart3,
  User,
  LogOut,
  Crown,
  Shield,
  Users,
  CreditCard,
  Receipt,
  Settings,
} from "lucide-react";

import Logo from "./Logo";
import "./Sidebar.css";


/* ============================================================
   USER NAVIGATION
============================================================ */

const USER_NAV_ITEMS = [
  {
    to: "/",
    label: "Dashboard",
    icon: LayoutGrid,
    end: true,
  },
  {
    to: "/tracker",
    label: "Tracker",
    icon: ListChecks,
  },
  {
    to: "/gmail",
    label: "Gmail",
    icon: Mail,
  },
  {
    to: "/discovery",
    label: "Discovery",
    icon: Search,
  },
  {
    to: "/prep",
    label: "Prep",
    icon: Brain,
  },
  {
    to: "/resume-ats",
    label: "Resume & ATS",
    icon: FileText,
  },
  {
    to: "/analytics",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    to: "/profile",
    label: "Profile",
    icon: User,
  },
  {
    to: "/subscription",
    label: "Subscription",
    icon: Crown,
  },
];


/* ============================================================
   ADMIN NAVIGATION
============================================================ */

const ADMIN_NAV_ITEMS = [
  {
    to: "/admin",
    label: "Dashboard",
    icon: LayoutGrid,
    end: true,
  },
  {
    to: "/admin/users",
    label: "Users",
    icon: Users,
  },
  {
    to: "/admin/applications",
    label: "Applications",
    icon: ListChecks,
  },
  {
    to: "/admin/subscriptions",
    label: "Subscriptions",
    icon: CreditCard,
  },
  {
    to: "/admin/payments",
    label: "Payments",
    icon: Receipt,
  },
  {
    to: "/admin/analytics",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    to: "/admin/ai-analytics",
    label: "AI Analytics",
    icon: Brain,
  },
];


/* ============================================================
   USER SIDEBAR
============================================================ */

function UserSidebar({ onLogout }) {
  return (
    <aside className="sidebar">

      {/* BRAND */}

      <Link
        to="/landing"
        className="sidebar-brand"
        title="Go to JobTrack Landing Page"
        aria-label="Go to JobTrack Landing Page"
      >

        <Logo size={40} />

        <div className="sidebar-brand-text">
          <div className="sidebar-title">
            JobTrack
          </div>

          <div className="sidebar-subtitle">
            Career Assistant
          </div>
        </div>

      </Link>


      {/* NAVIGATION */}

      <nav className="sidebar-nav">

        <div className="sidebar-section-label">
          WORKSPACE
        </div>

        {USER_NAV_ITEMS.map(
          ({
            to,
            label,
            icon: Icon,
            end,
          }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `sidebar-link ${
                  isActive
                    ? "sidebar-link-active"
                    : ""
                }`
              }
            >
              <Icon
                size={18}
                strokeWidth={1.8}
              />

              <span>
                {label}
              </span>
            </NavLink>
          )
        )}

      </nav>


      {/* LOGOUT */}

      <div className="sidebar-bottom">

        <button
          type="button"
          className="sidebar-logout"
          onClick={onLogout}
        >
          <LogOut
            size={17}
            strokeWidth={1.8}
          />

          <span>
            Log Out
          </span>
        </button>

      </div>

    </aside>
  );
}


/* ============================================================
   ADMIN SIDEBAR
============================================================ */

function AdminSidebar({ onLogout }) {
  return (
    <aside className="sidebar admin-sidebar">

      {/* BRAND */}

      <Link
        to="/landing"
        className="sidebar-brand"
        title="Go to JobTrack Landing Page"
        aria-label="Go to JobTrack Landing Page"
      >

        <Logo size={40} />

        <div className="sidebar-brand-text">

          <div className="sidebar-title">
            JobTrack
          </div>

          <div className="sidebar-subtitle">
            Administration
          </div>

        </div>

      </Link>


      {/* ADMIN NAVIGATION */}

      <nav className="sidebar-nav">

        <div className="sidebar-section-label">
          ADMINISTRATION
        </div>

        {ADMIN_NAV_ITEMS.map(
          ({
            to,
            label,
            icon: Icon,
            end,
          }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `sidebar-link ${
                  isActive
                    ? "sidebar-link-active"
                    : ""
                }`
              }
            >

              <Icon
                size={18}
                strokeWidth={1.8}
              />

              <span>
                {label}
              </span>

            </NavLink>
          )
        )}

      </nav>


      {/* ADMIN LOGOUT */}

      <div className="sidebar-bottom">

        <button
          type="button"
          className="sidebar-logout"
          onClick={onLogout}
        >

          <LogOut
            size={17}
            strokeWidth={1.8}
          />

          <span>
            Log Out
          </span>

        </button>

      </div>

    </aside>
  );
}


/* ============================================================
   MAIN SIDEBAR
============================================================ */

function Sidebar({
  user,
  onLogout,
}) {

  /*
   * Admin is determined from the authenticated user's
   * Django role information.
   */

  const isAdmin =
    user?.is_staff === true ||
    user?.is_superuser === true;


  /* ----------------------------------------------------------
     ADMIN
  ---------------------------------------------------------- */

  if (isAdmin) {
    return (
      <AdminSidebar
        onLogout={onLogout}
      />
    );
  }


  /* ----------------------------------------------------------
     NORMAL USER
  ---------------------------------------------------------- */

  return (
    <UserSidebar
      onLogout={onLogout}
    />
  );
}


export default Sidebar;
