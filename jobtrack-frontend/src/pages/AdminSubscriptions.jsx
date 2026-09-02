import { useEffect, useMemo, useState } from "react";
import {
  CreditCard,
  Users,
  CheckCircle2,
  Clock3,
  XCircle,
  Search,
  RefreshCw,
  Crown,
} from "lucide-react";

import "./AdminSubscriptions.css";

const API_BASE = "http://127.0.0.1:8000";

function AdminSubscriptions() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const getSubscriptions = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch(
        `${API_BASE}/api/admin/subscriptions/`,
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
          data?.detail || "Failed to load subscriptions."
        );
      }

      setSubscriptions(data?.subscriptions || []);
    } catch (err) {
      console.error("Subscription error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    getSubscriptions();
  }, []);

  const stats = useMemo(() => {
    return {
      total: subscriptions.length,

      active: subscriptions.filter(
        (subscription) => subscription.status === "active"
      ).length,

      expired: subscriptions.filter(
        (subscription) => subscription.status === "expired"
      ).length,

      cancelled: subscriptions.filter(
        (subscription) => subscription.status === "cancelled"
      ).length,

      free: subscriptions.filter(
        (subscription) => subscription.plan === "free"
      ).length,

      premium3: subscriptions.filter(
        (subscription) => subscription.plan === "premium_3"
      ).length,

      premium6: subscriptions.filter(
        (subscription) => subscription.plan === "premium_6"
      ).length,
    };
  }, [subscriptions]);

  const filteredSubscriptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return subscriptions;
    }

    return subscriptions.filter((subscription) => {
      const user = subscription.user;

      const username =
        typeof user === "object"
          ? user?.username || ""
          : String(user || "");

      const email =
        typeof user === "object"
          ? user?.email || ""
          : "";

      const plan = subscription.plan || "";
      const status = subscription.status || "";

      return (
        username.toLowerCase().includes(query) ||
        email.toLowerCase().includes(query) ||
        plan.toLowerCase().includes(query) ||
        status.toLowerCase().includes(query)
      );
    });
  }, [subscriptions, search]);

  const getUserName = (user) => {
    if (!user) return "Unknown user";

    if (typeof user === "object") {
      return (
        user.username ||
        user.first_name ||
        user.email ||
        `User #${user.id || ""}`
      );
    }

    return String(user);
  };

  const getUserEmail = (user) => {
    if (!user || typeof user !== "object") {
      return "—";
    }

    return user.email || "—";
  };

  const getPlanLabel = (plan) => {
    switch (plan) {
      case "premium_3":
        return "Premium · 3 Months";

      case "premium_6":
        return "Premium · 6 Months";

      case "free":
        return "Free";

      default:
        return plan || "Unknown";
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "active":
        return "subscription-status active";

      case "expired":
        return "subscription-status expired";

      case "cancelled":
        return "subscription-status cancelled";

      default:
        return "subscription-status";
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "active":
        return "Active";

      case "expired":
        return "Expired";

      case "cancelled":
        return "Cancelled";

      default:
        return status || "Unknown";
    }
  };

  if (loading) {
    return (
      <main className="admin-subscriptions-page">
        <div className="admin-subscriptions-loading">
          <RefreshCw size={22} className="spin" />
          <span>Loading subscriptions...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-subscriptions-page">

      {/* HEADER */}
      <section className="admin-page-header">
        <div>
          <div className="admin-eyebrow">
            <CreditCard size={17} />
            SUBSCRIPTION MANAGEMENT
          </div>

          <h1>Subscriptions</h1>

          <p>
            Monitor and manage JobTrack user subscription
            activity.
          </p>
        </div>

        <button
          className="admin-refresh-button"
          onClick={() => getSubscriptions(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </section>

      {/* ERROR */}
      {error && (
        <div className="admin-error">
          <XCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* OVERVIEW CARDS */}
      <section className="subscription-stat-grid">

        <div className="subscription-stat-card">
          <div className="subscription-stat-icon total">
            <Users size={21} />
          </div>

          <div>
            <span>Total Subscriptions</span>
            <strong>{stats.total}</strong>
          </div>
        </div>

        <div className="subscription-stat-card">
          <div className="subscription-stat-icon active">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <span>Active</span>
            <strong>{stats.active}</strong>
          </div>
        </div>

        <div className="subscription-stat-card">
          <div className="subscription-stat-icon expired">
            <Clock3 size={21} />
          </div>

          <div>
            <span>Expired</span>
            <strong>{stats.expired}</strong>
          </div>
        </div>

        <div className="subscription-stat-card">
          <div className="subscription-stat-icon cancelled">
            <XCircle size={21} />
          </div>

          <div>
            <span>Cancelled</span>
            <strong>{stats.cancelled}</strong>
          </div>
        </div>

      </section>

      {/* PLAN SUMMARY */}
      <section className="plan-summary">

        <div className="plan-summary-heading">
          <Crown size={18} />
          <span>Plan Overview</span>
        </div>

        <div className="plan-summary-items">

          <div className="plan-summary-item">
            <span>Free</span>
            <strong>{stats.free}</strong>
          </div>

          <div className="plan-summary-divider" />

          <div className="plan-summary-item">
            <span>Premium · 3 Months</span>
            <strong>{stats.premium3}</strong>
          </div>

          <div className="plan-summary-divider" />

          <div className="plan-summary-item">
            <span>Premium · 6 Months</span>
            <strong>{stats.premium6}</strong>
          </div>

        </div>
      </section>

      {/* SUBSCRIPTIONS TABLE */}
      <section className="subscriptions-panel">

        <div className="subscriptions-panel-header">

          <div>
            <h2>All subscriptions</h2>

            <p>
              {filteredSubscriptions.length} subscription
              {filteredSubscriptions.length !== 1
                ? "s"
                : ""}{" "}
              found
            </p>
          </div>

          <div className="subscription-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search subscriptions..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

        </div>

        {filteredSubscriptions.length === 0 ? (
          <div className="subscriptions-empty">
            <CreditCard size={38} />

            <h3>No subscriptions found</h3>

            <p>
              There are no subscriptions matching your
              search.
            </p>
          </div>
        ) : (
          <div className="subscriptions-table-wrapper">

            <table className="subscriptions-table">

              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Period Start</th>
                  <th>Period End</th>
                  <th>Created</th>
                </tr>
              </thead>

              <tbody>
                {filteredSubscriptions.map(
                  (subscription) => (
                    <tr key={subscription.id}>

                      {/* USER */}
                      <td>
                        <div className="subscription-user">

                          <div className="subscription-avatar">
                            {getUserName(
                              subscription.user
                            )
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <strong>
                              {getUserName(
                                subscription.user
                              )}
                            </strong>

                            <span>
                              ID #{subscription.id}
                            </span>
                          </div>

                        </div>
                      </td>

                      {/* EMAIL */}
                      <td>
                        <span className="subscription-email">
                          {getUserEmail(
                            subscription.user
                          )}
                        </span>
                      </td>

                      {/* PLAN */}
                      <td>
                        <span
                          className={`plan-badge ${
                            subscription.plan === "free"
                              ? "free"
                              : "premium"
                          }`}
                        >
                          {getPlanLabel(
                            subscription.plan
                          )}
                        </span>
                      </td>

                      {/* STATUS */}
                      <td>
                        <span
                          className={getStatusClass(
                            subscription.status
                          )}
                        >
                          <span className="status-dot" />
                          {getStatusLabel(
                            subscription.status
                          )}
                        </span>
                      </td>

                      {/* START */}
                      <td>
                        {formatDate(
                          subscription.current_period_start
                        )}
                      </td>

                      {/* END */}
                      <td>
                        {formatDate(
                          subscription.current_period_end
                        )}
                      </td>

                      {/* CREATED */}
                      <td>
                        {formatDate(
                          subscription.created_at
                        )}
                      </td>

                    </tr>
                  )
                )}
              </tbody>

            </table>
          </div>
        )}

      </section>
    </main>
  );
}

export default AdminSubscriptions;