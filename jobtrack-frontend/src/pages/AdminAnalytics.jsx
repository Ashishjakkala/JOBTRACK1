import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Users,
  BriefcaseBusiness,
  CreditCard,
  IndianRupee,
  Mail,
  RefreshCw,
  TrendingUp,
} from "lucide-react";

import "./AdminAnalytics.css";

const API_BASE = "http://127.0.0.1:8000";

function AdminAnalytics() {
  const [dashboard, setDashboard] = useState(null);
  const [subscriptionStats, setSubscriptionStats] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = async (isRefresh = false) => {
    try {
      setError("");

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const access = localStorage.getItem("access");

      const headers = {
        Authorization: `Bearer ${access}`,
        "Content-Type": "application/json",
      };

      const [dashboardResponse, subscriptionResponse] =
        await Promise.all([
          fetch(`${API_BASE}/api/admin/dashboard/`, {
            method: "GET",
            headers,
          }),

          fetch(`${API_BASE}/api/admin/subscription-stats/`, {
            method: "GET",
            headers,
          }),
        ]);

      const dashboardData =
        await dashboardResponse.json();

      const subscriptionData =
        await subscriptionResponse.json();

      if (!dashboardResponse.ok) {
        throw new Error(
          dashboardData?.detail ||
            "Failed to load dashboard analytics."
        );
      }

      if (!subscriptionResponse.ok) {
        throw new Error(
          subscriptionData?.detail ||
            "Failed to load subscription analytics."
        );
      }

      setDashboard(dashboardData);
      setSubscriptionStats(subscriptionData);
    } catch (err) {
      console.error("Admin analytics error:", err);

      setError(
        err?.message ||
          "Could not load analytics."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const applications = dashboard?.applications || {};
  const users = dashboard?.users || {};
  const gmail = dashboard?.gmail || {};

  const subscriptions =
    subscriptionStats?.subscriptions || {};

  const plans =
    subscriptionStats?.plans || {};

  const payments =
    subscriptionStats?.payments || {};

  const revenue =
    subscriptionStats?.revenue || {};

  const applicationTotal =
    Number(applications.total || 0);

  const getPercentage = (value, total) => {
    if (!total) {
      return 0;
    }

    return Math.round(
      (Number(value || 0) / total) * 100
    );
  };

  const applicationStatuses = useMemo(
    () => [
      {
        label: "Interested",
        value: applications.interested || 0,
        className: "interested",
      },
      {
        label: "Applied",
        value: applications.applied || 0,
        className: "applied",
      },
      {
        label: "Interviews",
        value:
          applications.interview_scheduled || 0,
        className: "interview",
      },
      {
        label: "Offers",
        value: applications.offers || 0,
        className: "offer",
      },
      {
        label: "Rejected",
        value: applications.rejected || 0,
        className: "rejected",
      },
    ],
    [applications]
  );

  const planData = [
    {
      label: "Free",
      value: plans.free || 0,
      className: "free",
    },
    {
      label: "Premium 3 Months",
      value: plans.premium_3 || 0,
      className: "premium",
    },
    {
      label: "Premium 6 Months",
      value: plans.premium_6 || 0,
      className: "premium",
    },
  ];

  const formatRevenue = (value) => {
    const amount = Number(value || 0) / 100;

    return `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (loading) {
    return (
      <main className="admin-analytics-page">
        <div className="admin-analytics-loading">
          <RefreshCw
            size={22}
            className="analytics-spin"
          />

          <span>
            Loading analytics...
          </span>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-analytics-page">

      {/* HEADER */}

      <section className="admin-analytics-header">

        <div>
          <div className="admin-analytics-eyebrow">
            <BarChart3 size={17} />

            PLATFORM ANALYTICS
          </div>

          <h1>Analytics</h1>

          <p>
            Understand JobTrack platform activity,
            users, applications and subscriptions.
          </p>
        </div>

        <button
          className="admin-analytics-refresh"
          type="button"
          onClick={() =>
            fetchAnalytics(true)
          }
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={
              refreshing
                ? "analytics-spin"
                : ""
            }
          />

          {refreshing
            ? "Refreshing..."
            : "Refresh"}
        </button>

      </section>

      {/* ERROR */}

      {error && (
        <div className="admin-analytics-error">
          {error}
        </div>
      )}

      {/* TOP METRICS */}

      <section className="analytics-metrics">

        <div className="analytics-metric-card">

          <div className="analytics-metric-icon users">
            <Users size={21} />
          </div>

          <div>
            <span>Total Users</span>

            <strong>
              {users.total || 0}
            </strong>

            <small>
              {users.active || 0} active
            </small>
          </div>

        </div>

        <div className="analytics-metric-card">

          <div className="analytics-metric-icon applications">
            <BriefcaseBusiness size={21} />
          </div>

          <div>
            <span>Total Applications</span>

            <strong>
              {applicationTotal}
            </strong>

            <small>
              Across all users
            </small>
          </div>

        </div>

        <div className="analytics-metric-card">

          <div className="analytics-metric-icon subscriptions">
            <CreditCard size={21} />
          </div>

          <div>
            <span>Active Subscriptions</span>

            <strong>
              {subscriptions.active || 0}
            </strong>

            <small>
              {subscriptions.total || 0} total
            </small>
          </div>

        </div>

        <div className="analytics-metric-card">

          <div className="analytics-metric-icon revenue">
            <IndianRupee size={21} />
          </div>

          <div>
            <span>Total Revenue</span>

            <strong>
              {formatRevenue(
                revenue.paid_total || 0
              )}
            </strong>

            <small>
              Successful payments
            </small>
          </div>

        </div>

      </section>

      {/* MAIN GRID */}

      <section className="analytics-grid">

        {/* APPLICATION STATUS */}

        <div className="analytics-panel">

          <div className="analytics-panel-header">

            <div>
              <h2>
                Application pipeline
              </h2>

              <p>
                Platform-wide application status
              </p>
            </div>

            <TrendingUp
              size={20}
              className="analytics-header-icon"
            />

          </div>

          <div className="application-chart">

            {applicationStatuses.map(
              (item) => {
                const percentage =
                  getPercentage(
                    item.value,
                    applicationTotal
                  );

                return (
                  <div
                    className="application-row"
                    key={item.label}
                  >

                    <div className="application-row-top">

                      <span>
                        {item.label}
                      </span>

                      <strong>
                        {item.value}
                      </strong>

                    </div>

                    <div className="application-bar">

                      <div
                        className={`application-bar-fill ${item.className}`}
                        style={{
                          width: `${percentage}%`,
                        }}
                      />

                    </div>

                    <small>
                      {percentage}% of applications
                    </small>

                  </div>
                );
              }
            )}

          </div>

        </div>

        {/* USERS */}

        <div className="analytics-panel">

          <div className="analytics-panel-header">

            <div>
              <h2>
                User activity
              </h2>

              <p>
                Current platform accounts
              </p>
            </div>

            <Users
              size={20}
              className="analytics-header-icon"
            />

          </div>

          <div className="user-activity">

            <div className="user-total">
              <span>Total users</span>

              <strong>
                {users.total || 0}
              </strong>
            </div>

            <div className="user-progress">

              <div className="user-progress-track">

                <div
                  className="user-progress-active"
                  style={{
                    width: `${getPercentage(
                      users.active,
                      users.total
                    )}%`,
                  }}
                />

              </div>

            </div>

            <div className="user-breakdown">

              <div>
                <span className="active-dot" />

                <span>
                  Active
                </span>

                <strong>
                  {users.active || 0}
                </strong>
              </div>

              <div>
                <span className="inactive-dot" />

                <span>
                  Inactive
                </span>

                <strong>
                  {users.inactive || 0}
                </strong>
              </div>

            </div>

          </div>

        </div>

      </section>

      {/* SUBSCRIPTIONS */}

      <section className="analytics-panel subscription-panel">

        <div className="analytics-panel-header">

          <div>
            <h2>
              Subscription overview
            </h2>

            <p>
              Platform subscription distribution
            </p>
          </div>

          <CreditCard
            size={20}
            className="analytics-header-icon"
          />

        </div>

        <div className="subscription-content">

          <div className="subscription-summary">

            <div className="subscription-total">
              <span>
                Total subscriptions
              </span>

              <strong>
                {subscriptions.total || 0}
              </strong>
            </div>

            <div className="subscription-active">

              <span>
                Active
              </span>

              <strong>
                {subscriptions.active || 0}
              </strong>

            </div>

            <div className="subscription-expired">

              <span>
                Expired
              </span>

              <strong>
                {subscriptions.expired || 0}
              </strong>

            </div>

            <div className="subscription-cancelled">

              <span>
                Cancelled
              </span>

              <strong>
                {subscriptions.cancelled || 0}
              </strong>

            </div>

          </div>

          <div className="plan-list">

            {planData.map((plan) => {

              const percentage =
                getPercentage(
                  plan.value,
                  subscriptions.total
                );

              return (
                <div
                  className="plan-row"
                  key={plan.label}
                >

                  <div className="plan-row-header">

                    <span>
                      {plan.label}
                    </span>

                    <strong>
                      {plan.value}
                    </strong>

                  </div>

                  <div className="plan-bar">

                    <div
                      className={`plan-bar-fill ${plan.className}`}
                      style={{
                        width: `${percentage}%`,
                      }}
                    />

                  </div>

                </div>
              );
            })}

          </div>

        </div>

      </section>

      {/* PAYMENT + GMAIL */}

      <section className="analytics-grid">

        {/* PAYMENTS */}

        <div className="analytics-panel">

          <div className="analytics-panel-header">

            <div>
              <h2>
                Payment activity
              </h2>

              <p>
                Payment transaction overview
              </p>
            </div>

            <CreditCard
              size={20}
              className="analytics-header-icon"
            />

          </div>

          <div className="payment-summary">

            <div className="payment-summary-card">

              <span>
                Total
              </span>

              <strong>
                {payments.total || 0}
              </strong>

            </div>

            <div className="payment-summary-card success">

              <span>
                Paid
              </span>

              <strong>
                {payments.paid || 0}
              </strong>

            </div>

            <div className="payment-summary-card pending">

              <span>
                Pending
              </span>

              <strong>
                {payments.created || 0}
              </strong>

            </div>

            <div className="payment-summary-card failed">

              <span>
                Failed
              </span>

              <strong>
                {payments.failed || 0}
              </strong>

            </div>

          </div>

        </div>

        {/* GMAIL */}

        <div className="analytics-panel">

          <div className="analytics-panel-header">

            <div>
              <h2>
                Gmail integration
              </h2>

              <p>
                Connected Google accounts
              </p>
            </div>

            <Mail
              size={20}
              className="analytics-header-icon"
            />

          </div>

          <div className="gmail-analytics">

            <div className="gmail-icon">
              <Mail size={25} />
            </div>

            <div>

              <span>
                Connected accounts
              </span>

              <strong>
                {gmail.connected_accounts || 0}
              </strong>

              <small>
                Users currently connected
              </small>

            </div>

          </div>

        </div>

      </section>

    </main>
  );
}

export default AdminAnalytics;