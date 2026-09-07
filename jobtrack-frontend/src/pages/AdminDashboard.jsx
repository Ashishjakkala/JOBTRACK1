import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  Briefcase,
  CheckCircle2,
  CalendarDays,
  Trophy,
  XCircle,
  Mail,
  ArrowUpRight,
  RefreshCw,
  Loader2,
  UserRound,
  CreditCard,
  BarChart3,
  Settings,
  FileText,
  ChevronRight,
  BrainCircuit,
} from "lucide-react";

import client from "../api/client";
import "./AdminDashboard.css";


function AdminDashboard() {

  const navigate = useNavigate();


  // ============================================================
  // STATE
  // ============================================================

  const [dashboard, setDashboard] = useState(null);

  const [recentUsers, setRecentUsers] = useState([]);

  const [applications, setApplications] = useState([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState("");


  // ============================================================
  // LOAD DASHBOARD
  // ============================================================

  const loadDashboard = async (
    showRefresh = false
  ) => {

    try {

      setError("");

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }


      const [
        dashboardResponse,
        usersResponse,
        applicationsResponse,
      ] = await Promise.all([

        client.get("/admin/dashboard/"),

        client.get("/admin/users/"),

        client.get("/admin/applications/"),

      ]);


      // --------------------------------------------------------
      // DASHBOARD
      // --------------------------------------------------------

      setDashboard(
        dashboardResponse.data
      );


      // --------------------------------------------------------
      // USERS
      // --------------------------------------------------------

      const usersData =
        usersResponse.data;

      const userList =
        Array.isArray(usersData)
          ? usersData
          : Array.isArray(
              usersData?.users
            )
            ? usersData.users
            : [];


      setRecentUsers(
        userList.slice(0, 5)
      );


      // --------------------------------------------------------
      // APPLICATIONS
      // --------------------------------------------------------

      const applicationsData =
        applicationsResponse.data;

      const applicationList =
        Array.isArray(applicationsData)
          ? applicationsData
          : Array.isArray(
              applicationsData?.applications
            )
            ? applicationsData.applications
            : Array.isArray(
                applicationsData?.items
              )
              ? applicationsData.items
              : [];


      setApplications(
        applicationList
      );

    } catch (err) {

      console.error(
        "Failed to load admin dashboard:",
        err
      );

      setError(
        err?.response?.data?.detail ||
        "Unable to load dashboard data."
      );

    } finally {

      setLoading(false);

      setRefreshing(false);

    }

  };


  // ============================================================
  // INITIAL LOAD
  // ============================================================

  useEffect(() => {

    loadDashboard();

  }, []);


  // ============================================================
  // DASHBOARD VALUES
  // ============================================================

  const users =
    dashboard?.users || {};

  const applicationStats =
    dashboard?.applications || {};

  const gmail =
    dashboard?.gmail || {};


  const totalUsers =
    users.total ?? 0;

  const activeUsers =
    users.active ?? 0;

  const inactiveUsers =
    users.inactive ?? 0;


  const totalApplications =
    applicationStats.total ?? 0;

  const interested =
    applicationStats.interested ?? 0;

  const applied =
    applicationStats.applied ?? 0;

  const interviews =
    applicationStats.interview_scheduled ?? 0;

  const offers =
    applicationStats.offers ?? 0;

  const rejected =
    applicationStats.rejected ?? 0;


  const connectedGmail =
    gmail.connected_accounts ?? 0;


  // ============================================================
  // DISPLAY NAME
  // ============================================================

  const getDisplayName = (user) => {

    const fullName = [
      user?.first_name,
      user?.last_name,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();


    return (
      fullName ||
      user?.username ||
      user?.email ||
      "Unknown user"
    );

  };


  // ============================================================
  // INITIALS
  // ============================================================

  const getInitials = (user) => {

    const name =
      getDisplayName(user);


    return name
      .split(" ")
      .filter(Boolean)
      .map(
        (part) =>
          part
            .charAt(0)
            .toUpperCase()
      )
      .join("")
      .slice(0, 2);

  };


  // ============================================================
  // DATE
  // ============================================================

  const formatDate = (value) => {

    if (!value) {
      return "—";
    }


    try {

      return new Date(
        value
      ).toLocaleDateString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }
      );

    } catch {

      return "—";

    }

  };


  // ============================================================
  // APPLICATION TREND
  // ============================================================

  const trendData = useMemo(() => {

    const today =
      new Date();


    const days = [];


    for (
      let i = 6;
      i >= 0;
      i--
    ) {

      const date =
        new Date(today);


      date.setDate(
        today.getDate() - i
      );


      const key =
        date
          .toISOString()
          .slice(0, 10);


      const label =
        date.toLocaleDateString(
          "en-IN",
          {
            day: "2-digit",
            month: "short",
          }
        );


      days.push({
        key,
        label,
        count: 0,
      });

    }


    applications.forEach(
      (application) => {

        if (
          !application?.created_at
        ) {
          return;
        }


        const date =
          new Date(
            application.created_at
          );


        const key =
          date
            .toISOString()
            .slice(0, 10);


        const item =
          days.find(
            (day) =>
              day.key === key
          );


        if (item) {
          item.count += 1;
        }

      }
    );


    return days;

  }, [applications]);


  const maxTrend =
    Math.max(
      ...trendData.map(
        (item) => item.count
      ),
      5
    );


  // ============================================================
  // NAVIGATION
  // ============================================================

  const goTo = (path) => {

    navigate(path);

  };


  // ============================================================
  // LOADING
  // ============================================================

  if (loading) {

    return (

      <main className="admin-dashboard-page">

        <div className="admin-dashboard-loading">

          <Loader2
            size={32}
            className="admin-spin"
          />

          <p>
            Loading dashboard...
          </p>

        </div>

      </main>

    );

  }


  // ============================================================
  // RENDER
  // ============================================================

  return (

    <main className="admin-dashboard-page">


      {/* ========================================================
          PAGE HEADER
      ======================================================== */}

      <section className="admin-dashboard-header">

        <div>

          <div className="admin-dashboard-eyebrow">

            <BarChart3 size={16} />

            PLATFORM OVERVIEW

          </div>


          <h1>
            Admin Dashboard
          </h1>


          <p>
            Monitor and manage the JobTrack platform in real-time.
          </p>

        </div>


        <button
          type="button"
          className="admin-dashboard-refresh"
          onClick={() =>
            loadDashboard(true)
          }
          disabled={refreshing}
        >

          {refreshing ? (

            <Loader2
              size={17}
              className="admin-spin"
            />

          ) : (

            <RefreshCw size={17} />

          )}

          Refresh

        </button>

      </section>


      {/* ========================================================
          ERROR
      ======================================================== */}

      {error && (

        <div className="admin-dashboard-error">

          <XCircle size={18} />

          {error}

        </div>

      )}


      {/* ========================================================
          USER STATISTICS
      ======================================================== */}

      <section className="admin-dashboard-section">

        <div className="admin-dashboard-section-heading">

          <h2>
            Users
          </h2>

        </div>


        <div className="admin-dashboard-user-stats">


          {/* TOTAL */}

          <div className="admin-dashboard-stat-card">

            <div className="admin-dashboard-stat-icon blue">

              <Users size={22} />

            </div>

            <div>

              <span>
                Total Users
              </span>

              <strong>
                {totalUsers}
              </strong>

              <small>
                All registered accounts
              </small>

            </div>

          </div>


          {/* ACTIVE */}

          <div className="admin-dashboard-stat-card">

            <div className="admin-dashboard-stat-icon green">

              <UserCheck size={22} />

            </div>

            <div>

              <span>
                Active Users
              </span>

              <strong>
                {activeUsers}
              </strong>

              <small>
                Currently active
              </small>

            </div>

          </div>


          {/* INACTIVE */}

          <div className="admin-dashboard-stat-card">

            <div className="admin-dashboard-stat-icon red">

              <UserX size={22} />

            </div>

            <div>

              <span>
                Inactive Users
              </span>

              <strong>
                {inactiveUsers}
              </strong>

              <small>
                Disabled accounts
              </small>

            </div>

          </div>


          {/* STAFF */}

          <div className="admin-dashboard-stat-card">

            <div className="admin-dashboard-stat-icon purple">

              <ShieldCheck size={22} />

            </div>

            <div>

              <span>
                Staff / Admins
              </span>

              <strong>
                {
                  recentUsers.filter(
                    (user) =>
                      user.is_staff
                  ).length
                }
              </strong>

              <small>
                Staff accounts
              </small>

            </div>

          </div>


        </div>

      </section>


      {/* ========================================================
          APPLICATIONS
      ======================================================== */}

      <section className="admin-dashboard-section">

        <div className="admin-dashboard-section-heading">

          <div>

            <h2>
              Applications
            </h2>

            <p>
              Platform-wide application activity
            </p>

          </div>

        </div>


        <div className="admin-dashboard-application-layout">


          {/* APPLICATION OVERVIEW */}

          <div className="admin-dashboard-panel">

            <div className="admin-dashboard-panel-header">

              <div>

                <h3>
                  Applications Overview
                </h3>

                <p>
                  Current application pipeline
                </p>

              </div>

              <Briefcase size={22} />

            </div>


            <div className="admin-dashboard-application-grid">


              <div className="application-mini-card blue">

                <FileText size={20} />

                <span>
                  Total
                </span>

                <strong>
                  {totalApplications}
                </strong>

              </div>


              <div className="application-mini-card green">

                <CheckCircle2 size={20} />

                <span>
                  Applied
                </span>

                <strong>
                  {applied}
                </strong>

              </div>


              <div className="application-mini-card purple">

                <CalendarDays size={20} />

                <span>
                  Interviews
                </span>

                <strong>
                  {interviews}
                </strong>

              </div>


              <div className="application-mini-card orange">

                <Trophy size={20} />

                <span>
                  Offers
                </span>

                <strong>
                  {offers}
                </strong>

              </div>


              <div className="application-mini-card red">

                <XCircle size={20} />

                <span>
                  Rejected
                </span>

                <strong>
                  {rejected}
                </strong>

              </div>


              <div className="application-mini-card gray">

                <Briefcase size={20} />

                <span>
                  Interested
                </span>

                <strong>
                  {interested}
                </strong>

              </div>

            </div>


            <button
              type="button"
              className="admin-dashboard-panel-link"
              onClick={() =>
                goTo(
                  "/admin/applications"
                )
              }
            >

              View all applications

              <ArrowUpRight size={16} />

            </button>

          </div>


          {/* TREND */}

          <div className="admin-dashboard-panel">

            <div className="admin-dashboard-panel-header">

              <div>

                <h3>
                  Applications Trend
                </h3>

                <p>
                  Last 7 days
                </p>

              </div>

              <BarChart3 size={22} />

            </div>


            <div className="admin-dashboard-chart">

              <div className="admin-chart-y">

                <span>
                  {maxTrend}
                </span>

                <span>
                  {Math.round(
                    maxTrend / 2
                  )}
                </span>

                <span>
                  0
                </span>

              </div>


              <div className="admin-chart-area">

                <div className="admin-chart-bars">

                  {trendData.map(
                    (item) => {

                      const height =
                        item.count === 0
                          ? 3
                          : Math.max(
                              8,
                              (
                                item.count /
                                maxTrend
                              ) * 100
                            );


                      return (

                        <div
                          className="admin-chart-column"
                          key={item.key}
                        >

                          <div className="admin-chart-value">

                            {item.count}

                          </div>


                          <div
                            className="admin-chart-bar"
                            style={{
                              height: `${height}%`,
                            }}
                          />


                          <span>
                            {item.label}
                          </span>

                        </div>

                      );

                    }
                  )}

                </div>

              </div>

            </div>

          </div>


        </div>

      </section>


      {/* ========================================================
          LOWER CARDS
      ======================================================== */}

      <section className="admin-dashboard-lower-grid">


        {/* ======================================================
            GMAIL
        ====================================================== */}

        <div className="admin-dashboard-card">

          <div className="admin-dashboard-card-heading">

            <div>

              <h3>
                Gmail Integration
              </h3>

              <p>
                Connected Gmail accounts.
              </p>

            </div>

            <Mail size={24} />

          </div>


          <div className="admin-dashboard-gmail-box">

            <div className="admin-dashboard-gmail-icon">

              <Mail size={28} />

            </div>


            <div>

              <span>
                Connected Accounts
              </span>

              <strong>
                {connectedGmail}
              </strong>

              <small>
                Users connected to Gmail
              </small>

            </div>

          </div>


          <button
            type="button"
            className="admin-dashboard-outline-button"
            onClick={() =>
              goTo("/admin/users")
            }
          >

            View Details

            <ArrowUpRight size={17} />

          </button>

        </div>


        {/* ======================================================
            RECENT USERS
        ====================================================== */}

        <div className="admin-dashboard-card">

          <div className="admin-dashboard-card-heading">

            <div>

              <h3>
                Recent Users
              </h3>

              <p>
                Latest platform accounts.
              </p>

            </div>


            <button
              type="button"
              className="admin-dashboard-view-all"
              onClick={() =>
                goTo("/admin/users")
              }
            >

              View All

            </button>

          </div>


          <div className="admin-dashboard-recent-users">

            {recentUsers
              .slice(0, 3)
              .map((user) => (

                <button
                  type="button"
                  className="admin-dashboard-user-row"
                  key={user.id}
                  onClick={() =>
                    goTo(
                      `/admin/users?user=${user.id}`
                    )
                  }
                >

                  <div className="admin-dashboard-user-avatar">

                    {getInitials(user)}

                  </div>


                  <div className="admin-dashboard-user-info">

                    <strong>
                      {getDisplayName(user)}
                    </strong>

                    <span>
                      {user.email ||
                        "No email"}
                    </span>

                  </div>


                  <span
                    className={
                      user.is_active
                        ? "admin-dashboard-active-pill"
                        : "admin-dashboard-inactive-pill"
                    }
                  >

                    {user.is_active
                      ? "Active"
                      : "Inactive"}

                  </span>

                </button>

              ))}


            {recentUsers.length === 0 && (

              <div className="admin-dashboard-empty">

                <Users size={22} />

                <span>
                  No users found.
                </span>

              </div>

            )}

          </div>

        </div>


        {/* ======================================================
            QUICK ACTIONS
        ====================================================== */}

        <div className="admin-dashboard-card">

          <div className="admin-dashboard-card-heading">

            <div>

              <h3>
                Quick Actions
              </h3>

              <p>
                Manage your platform.
              </p>

            </div>

            <Settings size={24} />

          </div>


          <div className="admin-dashboard-actions-grid">


            {/* USERS */}

            <button
              type="button"
              className="admin-dashboard-action blue"
              onClick={() =>
                goTo("/admin/users")
              }
            >

              <Users size={23} />

              <span>
                Manage Users
              </span>

            </button>


            {/* APPLICATIONS */}

            <button
              type="button"
              className="admin-dashboard-action green"
              onClick={() =>
                goTo(
                  "/admin/applications"
                )
              }
            >

              <FileText size={23} />

              <span>
                Applications
              </span>

            </button>


            {/* SUBSCRIPTIONS */}

            <button
              type="button"
              className="admin-dashboard-action purple"
              onClick={() =>
                goTo(
                  "/admin/subscriptions"
                )
              }
            >

              <CreditCard size={23} />

              <span>
                Subscriptions
              </span>

            </button>


            {/* PAYMENTS */}

            <button
              type="button"
              className="admin-dashboard-action orange"
              onClick={() =>
                goTo(
                  "/admin/payments"
                )
              }
            >

              <CreditCard size={23} />

              <span>
                Payments
              </span>

            </button>


            {/* ANALYTICS */}

            <button
              type="button"
              className="admin-dashboard-action red"
              onClick={() =>
                goTo(
                  "/admin/analytics"
                )
              }
            >

              <BarChart3 size={23} />

              <span>
                Analytics
              </span>

            </button>


            {/* AI ANALYTICS */}

            <button
              type="button"
              className="admin-dashboard-action purple"
              onClick={() =>
                goTo("/admin/ai-analytics")
              }
            >

              <BrainCircuit size={23} />

              <span>
                AI Analytics
              </span>

            </button>


            {/* SETTINGS */}

            <button
              type="button"
              className="admin-dashboard-action gray"
              onClick={() =>
                goTo("/admin/settings")
              }
            >

              <Settings size={23} />

              <span>
                Settings
              </span>

            </button>


          </div>

        </div>


      </section>


      {/* ========================================================
          FOOTER
      ======================================================== */}

      <footer className="admin-dashboard-footer">

        © 2026 JobTrack. All rights reserved.

      </footer>


    </main>

  );

}


export default AdminDashboard;