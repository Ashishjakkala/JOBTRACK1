import React, { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  FileText,
  Send,
  CalendarCheck,
  Star,
  XCircle,
  Mail,
  Settings,
  CreditCard,
  BarChart3,
  UserRound,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";

import "./AdminDashboard.css";

const API_BASE = "http://127.0.0.1:8000";

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("access");

      const response = await fetch(
        `${API_BASE}/api/admin/dashboard/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }

      const result = await response.json();

      setData(result);
    } catch (err) {
      console.error("Admin dashboard error:", err);
      setError("Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="admin-dashboard-page">
        <div className="admin-loading">
          <RefreshCw className="loading-icon" size={24} />
          <span>Loading dashboard...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-dashboard-page">
        <div className="admin-error">
          <h2>Something went wrong</h2>
          <p>{error}</p>

          <button
            className="admin-refresh-btn"
            onClick={getDashboardData}
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  /*
    Your backend currently returns:

    {
      users: {
        total,
        active,
        inactive
      },

      applications: {
        total,
        interested,
        applied,
        interview_scheduled,
        offers,
        rejected
      },

      gmail: {
        connected_accounts
      }
    }
  */

  const users = data?.users || {};
  const applications = data?.applications || {};
  const gmail = data?.gmail || {};

  const totalUsers = users.total || 0;
  const activeUsers = users.active || 0;
  const inactiveUsers = users.inactive || 0;

  /*
    Your dashboard endpoint doesn't currently return staff count,
    so we calculate/display it only if the backend sends it.
  */
  const staffAdmins =
    users.staff_admins ??
    users.staff ??
    users.admins ??
    0;

  const totalApplications = applications.total || 0;
  const applied = applications.applied || 0;
  const interviews = applications.interview_scheduled || 0;
  const offers = applications.offers || 0;
  const rejected = applications.rejected || 0;

  const connectedAccounts = gmail.connected_accounts || 0;

  return (
    <div className="admin-dashboard-page">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="admin-dashboard-header">

        <div>
          <div className="admin-eyebrow">
            <span className="admin-eyebrow-dot"></span>
            ADMINISTRATION
          </div>

          <h1>Admin Dashboard</h1>

          <p>
            Monitor and manage the JobTrack platform in real-time.
          </p>
        </div>

        <button
          className="admin-date-button"
          onClick={getDashboardData}
        >
          <RefreshCw size={17} />
          Refresh
        </button>

      </div>


      {/* =====================================================
          TOP USER STATISTICS
      ===================================================== */}

      <section className="admin-section">

        <div className="admin-section-title-row">
          <div>
            <h2>Platform Overview</h2>
            <p>Current JobTrack account activity.</p>
          </div>
        </div>


        <div className="admin-stat-grid">

          {/* TOTAL USERS */}

          <div className="admin-stat-card">

            <div className="admin-stat-icon blue">
              <Users size={23} />
            </div>

            <div className="admin-stat-content">

              <span>Total Users</span>

              <strong>{totalUsers}</strong>

              <small>
                <ArrowUpRight size={13} />
                All registered accounts
              </small>

            </div>

          </div>


          {/* ACTIVE USERS */}

          <div className="admin-stat-card">

            <div className="admin-stat-icon green">
              <UserCheck size={23} />
            </div>

            <div className="admin-stat-content">

              <span>Active Users</span>

              <strong>{activeUsers}</strong>

              <small>
                <ArrowUpRight size={13} />
                Currently active
              </small>

            </div>

          </div>


          {/* INACTIVE USERS */}

          <div className="admin-stat-card">

            <div className="admin-stat-icon red">
              <UserX size={23} />
            </div>

            <div className="admin-stat-content">

              <span>Inactive Users</span>

              <strong>{inactiveUsers}</strong>

              <small>
                Account access disabled
              </small>

            </div>

          </div>


          {/* STAFF */}

          <div className="admin-stat-card">

            <div className="admin-stat-icon purple">
              <ShieldCheck size={23} />
            </div>

            <div className="admin-stat-content">

              <span>Staff / Admins</span>

              <strong>{staffAdmins}</strong>

              <small>
                Platform administrators
              </small>

            </div>

          </div>

        </div>

      </section>


      {/* =====================================================
          APPLICATIONS + TREND
      ===================================================== */}

      <section className="admin-main-grid">

        {/* APPLICATION OVERVIEW */}

        <div className="admin-card applications-overview">

          <div className="admin-card-header">

            <div>
              <h2>Applications Overview</h2>
              <p>Current application pipeline.</p>
            </div>

            <div className="admin-card-header-icon">
              <FileText size={20} />
            </div>

          </div>


          <div className="application-stat-grid">

            <div className="application-mini-card blue-card">

              <div>
                <span>Total</span>
                <strong>{totalApplications}</strong>
              </div>

              <FileText size={23} />

            </div>


            <div className="application-mini-card green-card">

              <div>
                <span>Applied</span>
                <strong>{applied}</strong>
              </div>

              <Send size={23} />

            </div>


            <div className="application-mini-card orange-card">

              <div>
                <span>Interviews</span>
                <strong>{interviews}</strong>
              </div>

              <CalendarCheck size={23} />

            </div>


            <div className="application-mini-card purple-card">

              <div>
                <span>Offers</span>
                <strong>{offers}</strong>
              </div>

              <Star size={23} />

            </div>


            <div className="application-mini-card red-card">

              <div>
                <span>Rejected</span>
                <strong>{rejected}</strong>
              </div>

              <XCircle size={23} />

            </div>

          </div>

        </div>


        {/* APPLICATION TREND */}

        <div className="admin-card trend-card">

          <div className="admin-card-header">

            <div>
              <h2>Applications Trend</h2>
              <p>Application activity overview.</p>
            </div>

            <select className="trend-select">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
              <option>Last 90 Days</option>
            </select>

          </div>


          <div className="trend-chart">

            <div className="chart-y-axis">
              <span>20</span>
              <span>15</span>
              <span>10</span>
              <span>5</span>
              <span>0</span>
            </div>


            <div className="chart-area">

              <div className="chart-grid-line line-1"></div>
              <div className="chart-grid-line line-2"></div>
              <div className="chart-grid-line line-3"></div>
              <div className="chart-grid-line line-4"></div>
              <div className="chart-grid-line line-5"></div>


              <svg
                className="trend-svg"
                viewBox="0 0 700 240"
                preserveAspectRatio="none"
              >

                <defs>

                  <linearGradient
                    id="chartGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopOpacity="0.20"
                    />

                    <stop
                      offset="100%"
                      stopOpacity="0"
                    />
                  </linearGradient>

                </defs>


                <path
                  className="chart-fill"
                  d="
                    M 10 190
                    L 120 165
                    L 230 170
                    L 340 130
                    L 450 105
                    L 560 135
                    L 690 65
                    L 690 220
                    L 10 220
                    Z
                  "
                />


                <polyline
                  className="chart-line"
                  points="
                    10,190
                    120,165
                    230,170
                    340,130
                    450,105
                    560,135
                    690,65
                  "
                />


                <circle cx="10" cy="190" r="5" />
                <circle cx="120" cy="165" r="5" />
                <circle cx="230" cy="170" r="5" />
                <circle cx="340" cy="130" r="5" />
                <circle cx="450" cy="105" r="5" />
                <circle cx="560" cy="135" r="5" />
                <circle cx="690" cy="65" r="5" />

              </svg>


              <div className="chart-x-axis">

                <span>26 Aug</span>
                <span>27 Aug</span>
                <span>28 Aug</span>
                <span>29 Aug</span>
                <span>30 Aug</span>
                <span>31 Aug</span>
                <span>01 Sep</span>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* =====================================================
          BOTTOM SECTION
      ===================================================== */}

      <section className="admin-bottom-grid">


        {/* GMAIL */}

        <div className="admin-card gmail-card">

          <div className="admin-card-header">

            <div>
              <h2>Gmail Integration</h2>
              <p>Connected Gmail accounts.</p>
            </div>

            <Mail size={22} />

          </div>


          <div className="gmail-content">

            <div className="gmail-icon">
              <Mail size={35} />
            </div>

            <div>

              <span>Connected Accounts</span>

              <strong>{connectedAccounts}</strong>

              <small>
                Users connected to Gmail
              </small>

            </div>

          </div>


          <button className="secondary-action">
            View Details
            <ArrowUpRight size={16} />
          </button>

        </div>


        {/* RECENT USERS */}

        <div className="admin-card recent-users-card">

          <div className="admin-card-header">

            <div>
              <h2>Recent Users</h2>
              <p>Latest platform accounts.</p>
            </div>

            <button className="view-all-btn">
              View All
            </button>

          </div>


          <div className="recent-user">

            <div className="user-avatar">
              SS
            </div>

            <div className="user-info">

              <strong>
                Sai sidhartha Sriramoju
              </strong>

              <span>
                Recent account
              </span>

            </div>

            <span className="active-badge">
              Active
            </span>

          </div>


          <div className="recent-user">

            <div className="user-avatar">
              J
            </div>

            <div className="user-info">

              <strong>
                jobtrackadmin
              </strong>

              <span>
                Administrator
              </span>

            </div>

            <span className="active-badge">
              Active
            </span>

          </div>


          <div className="recent-user">

            <div className="user-avatar">
              S
            </div>

            <div className="user-info">

              <strong>
                Saimohith
              </strong>

              <span>
                JobTrack member
              </span>

            </div>

            <span className="active-badge">
              Active
            </span>

          </div>

        </div>


        {/* QUICK ACTIONS */}

        <div className="admin-card quick-actions-card">

          <div className="admin-card-header">

            <div>
              <h2>Quick Actions</h2>
              <p>Manage your platform.</p>
            </div>

            <Settings size={21} />

          </div>


          <div className="quick-actions-grid">

            <button className="quick-action blue-action">
              <Users size={22} />
              <span>Manage Users</span>
            </button>


            <button className="quick-action green-action">
              <FileText size={22} />
              <span>Applications</span>
            </button>


            <button className="quick-action purple-action">
              <CreditCard size={22} />
              <span>Subscriptions</span>
            </button>


            <button className="quick-action orange-action">
              <CreditCard size={22} />
              <span>Payments</span>
            </button>


            <button className="quick-action red-action">
              <BarChart3 size={22} />
              <span>Analytics</span>
            </button>


            <button className="quick-action gray-action">
              <Settings size={22} />
              <span>Settings</span>
            </button>

          </div>

        </div>

      </section>


      {/* =====================================================
          FOOTER
      ===================================================== */}

      <footer className="admin-footer">
        © 2026 JobTrack. All rights reserved.
      </footer>

    </div>
  );
}

export default AdminDashboard;