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
  ArrowLeft,
  ChevronRight,
  Mail,
} from "lucide-react";

import "./AdminApplications.css";

const API_BASE = "http://127.0.0.1:8000";

function AdminApplications() {
  const [applications, setApplications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  // Selected user whose applications are being viewed
  const [selectedUser, setSelectedUser] = useState(null);

  // ============================================================
  // GET ALL APPLICATIONS
  // ============================================================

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

      setError(
        err.message || "Something went wrong."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    getApplications();
  }, []);

  // ============================================================
  // REFRESH
  // ============================================================

  const handleRefresh = () => {
    setRefreshing(true);
    getApplications();
  };

  // ============================================================
  // USER NAME
  // ============================================================

  const getUserName = (user) => {
    if (!user) {
      return "Unknown User";
    }

    const fullName =
      `${user.first_name || ""} ${user.last_name || ""}`.trim();

    return (
      fullName ||
      user.username ||
      "Unknown User"
    );
  };

  // ============================================================
  // INITIALS
  // ============================================================

  const getInitials = (user) => {
    const name = getUserName(user);

    if (!name) {
      return "?";
    }

    const parts = name.split(" ");

    if (parts.length >= 2) {
      return (
        parts[0][0] +
        parts[parts.length - 1][0]
      ).toUpperCase();
    }

    return name
      .substring(0, 2)
      .toUpperCase();
  };

  // ============================================================
  // FORMAT DATE
  // ============================================================

  const formatDate = (date) => {
    if (!date) {
      return "—";
    }

    return new Date(date).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  // ============================================================
  // STATUS CLASS
  // ============================================================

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

  // ============================================================
  // GLOBAL APPLICATION STATS
  // ============================================================

  const stats = useMemo(() => {
    return {
      total: applications.length,

      applied: applications.filter(
        (app) =>
          app.status === "applied"
      ).length,

      interviews: applications.filter(
        (app) =>
          app.status ===
          "interview_scheduled"
      ).length,

      offers: applications.filter(
        (app) =>
          app.status === "offer"
      ).length,

      rejected: applications.filter(
        (app) =>
          app.status === "rejected"
      ).length,
    };
  }, [applications]);

  // ============================================================
  // GROUP APPLICATIONS BY USER
  // ============================================================

  const usersWithApplications = useMemo(() => {
    const userMap = new Map();

    applications.forEach((application) => {
      const user = application.user;

      if (!user) {
        return;
      }

      const userId = user.id;

      if (!userMap.has(userId)) {
        userMap.set(userId, {
          user: user,
          applications: [],
        });
      }

      userMap
        .get(userId)
        .applications
        .push(application);
    });

    return Array.from(
      userMap.values()
    );
  }, [applications]);

  // ============================================================
  // SEARCH USERS
  // ============================================================

  const filteredUsers = useMemo(() => {
    const value =
      search.trim().toLowerCase();

    if (!value) {
      return usersWithApplications;
    }

    return usersWithApplications.filter(
      ({ user }) => {
        const username =
          user?.username
            ?.toLowerCase() || "";

        const email =
          user?.email
            ?.toLowerCase() || "";

        const firstName =
          user?.first_name
            ?.toLowerCase() || "";

        const lastName =
          user?.last_name
            ?.toLowerCase() || "";

        const fullName =
          getUserName(user)
            .toLowerCase();

        return (
          username.includes(value) ||
          email.includes(value) ||
          firstName.includes(value) ||
          lastName.includes(value) ||
          fullName.includes(value)
        );
      }
    );
  }, [usersWithApplications, search]);

  // ============================================================
  // SELECT USER
  // ============================================================

  const handleUserClick = (userData) => {
    setSelectedUser(userData);
    setSearch("");
  };

  // ============================================================
  // BACK TO USERS
  // ============================================================

  const handleBack = () => {
    setSelectedUser(null);
    setSearch("");
  };

  // ============================================================
  // LOADING
  // ============================================================

  if (loading) {
    return (
      <div className="admin-applications-page">
        <div className="admin-loading">
          Loading applications...
        </div>
      </div>
    );
  }

  // ============================================================
  // PAGE
  // ============================================================

  return (
    <div className="admin-applications-page">

      {/* ========================================================
          HEADER
          ======================================================== */}

      <div className="admin-page-header">

        <div>

          <div className="admin-eyebrow">
            <BriefcaseBusiness size={17} />
            APPLICATION MANAGEMENT
          </div>

          <h1>
            Applications
          </h1>

          <p>
            View and monitor job applications
            across the JobTrack platform.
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

      {/* ========================================================
          ERROR
          ======================================================== */}

      {error && (
        <div className="admin-error">
          {error}
        </div>
      )}

      {/* ========================================================
          GLOBAL STATS
          ======================================================== */}

      <div className="application-stats">

        <div className="application-stat-card">

          <div className="stat-icon stat-icon-blue">
            <BriefcaseBusiness size={21} />
          </div>

          <div>
            <span>
              Total Applications
            </span>

            <strong>
              {stats.total}
            </strong>
          </div>

        </div>


        <div className="application-stat-card">

          <div className="stat-icon stat-icon-green">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <span>
              Applied
            </span>

            <strong>
              {stats.applied}
            </strong>
          </div>

        </div>


        <div className="application-stat-card">

          <div className="stat-icon stat-icon-purple">
            <CalendarDays size={21} />
          </div>

          <div>
            <span>
              Interviews
            </span>

            <strong>
              {stats.interviews}
            </strong>
          </div>

        </div>


        <div className="application-stat-card">

          <div className="stat-icon stat-icon-yellow">
            <Trophy size={21} />
          </div>

          <div>
            <span>
              Offers
            </span>

            <strong>
              {stats.offers}
            </strong>
          </div>

        </div>


        <div className="application-stat-card">

          <div className="stat-icon stat-icon-red">
            <XCircle size={21} />
          </div>

          <div>
            <span>
              Rejected
            </span>

            <strong>
              {stats.rejected}
            </strong>
          </div>

        </div>

      </div>

      {/* ========================================================
          USER LIST
          ======================================================== */}

      {!selectedUser && (

        <div className="applications-table-card">

          <div className="applications-table-header">

            <div>

              <h2>
                Users with applications
              </h2>

              <p>
                {filteredUsers.length}{" "}
                {filteredUsers.length === 1
                  ? "user"
                  : "users"}
              </p>

            </div>

            <div className="applications-search">

              <Search size={18} />

              <input
                type="text"
                placeholder="Search users..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />

            </div>

          </div>


          <div className="admin-user-list">

            {filteredUsers.length === 0 ? (

              <div className="empty-applications">

                <Search size={28} />

                <strong>
                  No users found
                </strong>

                <span>
                  Try changing your search.
                </span>

              </div>

            ) : (

              filteredUsers.map(
                ({ user, applications }) => (

                  <button
                    key={user.id}
                    className="admin-user-row"
                    onClick={() =>
                      handleUserClick({
                        user,
                        applications,
                      })
                    }
                  >

                    <div className="admin-user-main">

                      <div className="user-avatar">
                        {getInitials(user)}
                      </div>

                      <div className="user-details">

                        <strong>
                          {getUserName(user)}
                        </strong>

                        <span>
                          <Mail size={14} />
                          {user.email || "—"}
                        </span>

                      </div>

                    </div>


                    <div className="admin-user-application-count">

                      <div>

                        <strong>
                          {applications.length}
                        </strong>

                        <span>
                          {applications.length === 1
                            ? "application"
                            : "applications"}
                        </span>

                      </div>

                      <ChevronRight
                        size={21}
                      />

                    </div>

                  </button>

                )
              )

            )}

          </div>

        </div>

      )}

      {/* ========================================================
          SELECTED USER APPLICATIONS
          ======================================================== */}

      {selectedUser && (

        <div className="applications-table-card">

          {/* USER DETAIL HEADER */}

          <div className="selected-user-header">

            <button
              className="back-button"
              onClick={handleBack}
            >
              <ArrowLeft size={18} />
              Back to Users
            </button>

            <div className="selected-user-info">

              <div className="selected-user-avatar">
                {getInitials(
                  selectedUser.user
                )}
              </div>

              <div>

                <h2>
                  {getUserName(
                    selectedUser.user
                  )}
                </h2>

                <p>
                  {selectedUser.user?.email ||
                    "—"}
                </p>

              </div>

            </div>

            <div className="selected-user-count">

              <strong>
                {selectedUser.applications.length}
              </strong>

              <span>
                {selectedUser.applications.length ===
                1
                  ? "Application"
                  : "Applications"}
              </span>

            </div>

          </div>


          {/* APPLICATIONS HEADER */}

          <div className="user-applications-title">

            <div>

              <h2>
                Applications
              </h2>

              <p>
                Applications submitted by{" "}
                {getUserName(
                  selectedUser.user
                )}
              </p>

            </div>

          </div>


          {/* APPLICATION TABLE */}

          <div className="applications-table-wrapper">

            <table className="applications-table">

              <thead>

                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Source</th>
                  <th>Resume</th>
                  <th>Date</th>
                </tr>

              </thead>


              <tbody>

                {selectedUser.applications.map(
                  (application) => (

                    <tr
                      key={application.id}
                    >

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

                            <FileText
                              size={16}
                            />

                            View

                          </a>

                        ) : application.selected_resume ? (

                          <span className="resume-selected">

                            <FileText
                              size={16}
                            />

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
                )}

              </tbody>

            </table>

          </div>

        </div>

      )}

    </div>
  );
}

export default AdminApplications;