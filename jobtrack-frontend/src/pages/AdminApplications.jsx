import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  BriefcaseBusiness,
  CheckCircle2,
  CalendarDays,
  Trophy,
  XCircle,
  FileText,
  User,
} from "lucide-react";

import "./AdminApplications.css";

const API_BASE = "http://127.0.0.1:8000";

function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const getApplications = async () => {
    try {
      setError("");

      const response = await fetch(
        `${API_BASE}/api/admin/applications/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("access")}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.detail || "Failed to load applications."
        );
      }

      setApplications(data.applications || []);
    } catch (err) {
      console.error("Admin applications error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    getApplications();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    getApplications();
  };

  const stats = useMemo(() => {
    return {
      total: applications.length,

      applied: applications.filter(
        (app) => app.status === "applied"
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

  const filteredApplications = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) {
      return applications;
    }

    return applications.filter((app) => {
      const username =
        app.user?.username?.toLowerCase() || "";

      const email =
        app.user?.email?.toLowerCase() || "";

      const firstName =
        app.user?.first_name?.toLowerCase() || "";

      const lastName =
        app.user?.last_name?.toLowerCase() || "";

      const company =
        app.company?.toLowerCase() || "";

      const role =
        app.role_title?.toLowerCase() || "";

      const status =
        app.status_display?.toLowerCase() ||
        app.status?.toLowerCase() ||
        "";

      const source =
        app.source?.toLowerCase() || "";

      return (
        username.includes(value) ||
        email.includes(value) ||
        firstName.includes(value) ||
        lastName.includes(value) ||
        company.includes(value) ||
        role.includes(value) ||
        status.includes(value) ||
        source.includes(value)
      );
    });
  }, [applications, search]);

  const getUserName = (user) => {
    if (!user) return "Unknown User";

    const fullName =
      `${user.first_name || ""} ${user.last_name || ""}`.trim();

    return fullName || user.username || "Unknown User";
  };

  const getInitials = (user) => {
    if (!user) return "?";

    const name = getUserName(user);

    const parts = name.split(" ");

    if (parts.length >= 2) {
      return (
        parts[0][0] + parts[parts.length - 1][0]
      ).toUpperCase();
    }

    return name.substring(0, 2).toUpperCase();
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "applied":
        return "status-applied";

      case "interview_scheduled":
        return "status-interview";

      case "offer":
        return "status-offer";

      case "rejected":
        return "status-rejected";

      case "interested":
        return "status-interested";

      default:
        return "";
    }
  };

  if (loading) {
    return (
      <div className="admin-applications-page">
        <div className="admin-loading">
          Loading applications...
        </div>
      </div>
    );
  }

  return (
    <div className="admin-applications-page">

      {/* HEADER */}
      <div className="admin-page-header">
        <div>
          <div className="admin-eyebrow">
            <BriefcaseBusiness size={17} />
            APPLICATION MANAGEMENT
          </div>

          <h1>Applications</h1>

          <p>
            View and monitor job applications across
            the JobTrack platform.
          </p>
        </div>

        <button
          className="admin-refresh-button"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw
            size={18}
            className={
              refreshing
                ? "refresh-spinning"
                : ""
            }
          />

          {refreshing
            ? "Refreshing..."
            : "Refresh"}
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="admin-error">
          {error}
        </div>
      )}

      {/* STATS */}
      <div className="application-stats">

        <div className="application-stat-card">
          <div className="stat-icon stat-icon-blue">
            <BriefcaseBusiness size={21} />
          </div>

          <div>
            <span>Total Applications</span>
            <strong>{stats.total}</strong>
          </div>
        </div>

        <div className="application-stat-card">
          <div className="stat-icon stat-icon-green">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <span>Applied</span>
            <strong>{stats.applied}</strong>
          </div>
        </div>

        <div className="application-stat-card">
          <div className="stat-icon stat-icon-purple">
            <CalendarDays size={21} />
          </div>

          <div>
            <span>Interviews</span>
            <strong>{stats.interviews}</strong>
          </div>
        </div>

        <div className="application-stat-card">
          <div className="stat-icon stat-icon-yellow">
            <Trophy size={21} />
          </div>

          <div>
            <span>Offers</span>
            <strong>{stats.offers}</strong>
          </div>
        </div>

        <div className="application-stat-card">
          <div className="stat-icon stat-icon-red">
            <XCircle size={21} />
          </div>

          <div>
            <span>Rejected</span>
            <strong>{stats.rejected}</strong>
          </div>
        </div>

      </div>

      {/* TABLE CARD */}
      <div className="applications-table-card">

        {/* TABLE HEADER */}
        <div className="applications-table-header">

          <div>
            <h2>All applications</h2>

            <p>
              {filteredApplications.length}{" "}
              {filteredApplications.length === 1
                ? "application"
                : "applications"}
            </p>
          </div>

          <div className="applications-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search applications..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>

        </div>

        {/* TABLE */}
        <div className="applications-table-wrapper">

          <table className="applications-table">

            <thead>
              <tr>
                <th>User</th>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Source</th>
                <th>Resume</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>

              {filteredApplications.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="empty-applications"
                  >
                    <Search size={28} />

                    <strong>
                      No applications found
                    </strong>

                    <span>
                      Try changing your search.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredApplications.map(
                  (application) => (
                    <tr key={application.id}>

                      {/* USER */}
                      <td>
                        <div className="application-user">

                          <div className="user-avatar">
                            {getInitials(
                              application.user
                            )}
                          </div>

                          <div className="user-details">

                            <strong>
                              {getUserName(
                                application.user
                              )}
                            </strong>

                            <span>
                              {application.user
                                ?.email || "—"}
                            </span>

                          </div>

                        </div>
                      </td>

                      {/* COMPANY */}
                      <td>
                        <div className="company-name">
                          {application.company ||
                            "—"}
                        </div>
                      </td>

                      {/* ROLE */}
                      <td>
                        <div className="role-name">
                          {application.role_title ||
                            "—"}
                        </div>
                      </td>

                      {/* STATUS */}
                      <td>
                        <span
                          className={`application-status ${getStatusClass(
                            application.status
                          )}`}
                        >
                          <span className="status-dot" />

                          {application.status_display ||
                            application.status ||
                            "Unknown"}
                        </span>
                      </td>

                      {/* SOURCE */}
                      <td>
                        <span className="source-text">
                          {application.source ||
                            "—"}
                        </span>
                      </td>

                      {/* RESUME */}
                      <td>

                        {application.resume_url ? (
                          <a
                            href={
                              application.resume_url
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="resume-link"
                          >
                            <FileText size={16} />
                            View
                          </a>
                        ) : application.selected_resume ? (
                          <span className="resume-selected">
                            <FileText size={16} />
                            Selected
                          </span>
                        ) : (
                          <span className="no-resume">
                            —
                          </span>
                        )}

                      </td>

                      {/* DATE */}
                      <td>
                        <span className="application-date">
                          {formatDate(
                            application.created_at
                          )}
                        </span>
                      </td>

                    </tr>
                  )
                )
              )}

            </tbody>

          </table>

        </div>

      </div>

    </div>
  );
}

export default AdminApplications;