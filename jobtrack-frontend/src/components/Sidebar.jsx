import { NavLink } from "react-router-dom";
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
} from "lucide-react";
import Logo from "./Logo";

const NAV_ITEMS = [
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

function Sidebar({ onLogout }) {
  return (
    <aside className="sidebar">
      {/* BRAND */}
      <div className="sidebar-brand">
        <Logo size={40} />

        <div>
          <div className="sidebar-title">JobTrack</div>

          <div className="sidebar-subtitle">
            Career Assistant
          </div>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(
          ({ to, label, icon: Icon, end }) => (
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

              <span>{label}</span>
            </NavLink>
          )
        )}
      </nav>

      {/* BOTTOM */}
      <div>
        <button
          type="button"
          className="sidebar-logout"
          onClick={onLogout}
        >
          <LogOut
            size={17}
            strokeWidth={1.8}
          />

          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;