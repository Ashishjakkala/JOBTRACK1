import { useEffect, useMemo, useState } from "react";
import {
  CreditCard,
  CheckCircle2,
  Clock3,
  XCircle,
  Search,
  RefreshCw,
  IndianRupee,
  WalletCards,
} from "lucide-react";

import "./AdminPayments.css";

const API_BASE = "http://127.0.0.1:8000";

function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const fetchPayments = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch(
        `${API_BASE}/api/admin/payments/`,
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
          data?.detail || "Failed to load payments."
        );
      }

      setPayments(data?.payments || []);
    } catch (err) {
      console.error("Payments error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  /* ==========================================================
     STATISTICS
     ========================================================== */

  const stats = useMemo(() => {
    const paid = payments.filter(
      (payment) => payment.status === "paid"
    );

    const created = payments.filter(
      (payment) => payment.status === "created"
    );

    const failed = payments.filter(
      (payment) => payment.status === "failed"
    );

    const revenue = paid.reduce(
      (total, payment) =>
        total + Number(payment.amount || 0),
      0
    );

    return {
      total: payments.length,
      paid: paid.length,
      created: created.length,
      failed: failed.length,
      revenue,
    };
  }, [payments]);

  /* ==========================================================
     SEARCH
     ========================================================== */

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return payments;
    }

    return payments.filter((payment) => {
      const user = payment.user;

      const username =
        typeof user === "object"
          ? user?.username || ""
          : String(user || "");

      const email =
        typeof user === "object"
          ? user?.email || ""
          : "";

      return (
        username.toLowerCase().includes(query) ||
        email.toLowerCase().includes(query) ||
        String(payment.id || "")
          .toLowerCase()
          .includes(query) ||
        String(payment.razorpay_order_id || "")
          .toLowerCase()
          .includes(query) ||
        String(payment.razorpay_payment_id || "")
          .toLowerCase()
          .includes(query) ||
        String(payment.status || "")
          .toLowerCase()
          .includes(query)
      );
    });
  }, [payments, search]);

  /* ==========================================================
     HELPERS
     ========================================================== */

  const getUserName = (user) => {
    if (!user) {
      return "Unknown user";
    }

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

  const formatAmount = (amount, currency = "INR") => {
    const numericAmount = Number(amount || 0);

    /*
      Razorpay commonly stores amount in paise.
      Example:
      49900 = ₹499
    */

    const rupees = numericAmount / 100;

    if (currency === "INR") {
      return `₹${rupees.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }

    return `${currency} ${rupees.toFixed(2)}`;
  };

  const formatDate = (date) => {
    if (!date) {
      return "—";
    }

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

  const formatDateTime = (date) => {
    if (!date) {
      return "—";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "paid":
        return "payment-status paid";

      case "created":
        return "payment-status created";

      case "failed":
        return "payment-status failed";

      default:
        return "payment-status";
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "paid":
        return "Paid";

      case "created":
        return "Created";

      case "failed":
        return "Failed";

      default:
        return status || "Unknown";
    }
  };

  /* ==========================================================
     LOADING
     ========================================================== */

  if (loading) {
    return (
      <main className="admin-payments-page">
        <div className="admin-payments-loading">
          <RefreshCw size={22} className="spin" />
          <span>Loading payments...</span>
        </div>
      </main>
    );
  }

  /* ==========================================================
     PAGE
     ========================================================== */

  return (
    <main className="admin-payments-page">

      {/* HEADER */}
      <section className="admin-payments-header">

        <div>
          <div className="admin-payments-eyebrow">
            <WalletCards size={17} />
            PAYMENT MANAGEMENT
          </div>

          <h1>Payments</h1>

          <p>
            Monitor JobTrack payment activity and
            transaction status.
          </p>
        </div>

        <button
          type="button"
          className="admin-payments-refresh"
          onClick={() => fetchPayments(true)}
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
        <div className="admin-payments-error">
          <XCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* STATS */}
      <section className="admin-payment-stats">

        {/* TOTAL */}
        <div className="admin-payment-stat-card">
          <div className="admin-payment-stat-icon total">
            <CreditCard size={21} />
          </div>

          <div>
            <span>Total Payments</span>
            <strong>{stats.total}</strong>
          </div>
        </div>

        {/* PAID */}
        <div className="admin-payment-stat-card">
          <div className="admin-payment-stat-icon paid">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <span>Successful</span>
            <strong>{stats.paid}</strong>
          </div>
        </div>

        {/* CREATED */}
        <div className="admin-payment-stat-card">
          <div className="admin-payment-stat-icon created">
            <Clock3 size={21} />
          </div>

          <div>
            <span>Pending</span>
            <strong>{stats.created}</strong>
          </div>
        </div>

        {/* FAILED */}
        <div className="admin-payment-stat-card">
          <div className="admin-payment-stat-icon failed">
            <XCircle size={21} />
          </div>

          <div>
            <span>Failed</span>
            <strong>{stats.failed}</strong>
          </div>
        </div>

      </section>

      {/* REVENUE */}
      <section className="admin-payment-revenue">

        <div className="admin-payment-revenue-icon">
          <IndianRupee size={22} />
        </div>

        <div>
          <span>Total Revenue</span>

          <strong>
            ₹
            {(
              stats.revenue / 100
            ).toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </strong>
        </div>

        <div className="admin-payment-revenue-note">
          Successful payments only
        </div>

      </section>

      {/* TABLE */}
      <section className="admin-payments-panel">

        <div className="admin-payments-panel-header">

          <div>
            <h2>All payments</h2>

            <p>
              {filteredPayments.length} payment
              {filteredPayments.length !== 1
                ? "s"
                : ""}{" "}
              found
            </p>
          </div>

          <div className="admin-payment-search">

            <Search size={18} />

            <input
              type="text"
              placeholder="Search payments..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

          </div>

        </div>

        {/* EMPTY */}
        {filteredPayments.length === 0 ? (
          <div className="admin-payments-empty">

            <div className="admin-payments-empty-icon">
              <CreditCard size={34} />
            </div>

            <h3>
              {search
                ? "No payments found"
                : "No payments yet"}
            </h3>

            <p>
              {search
                ? "Try a different search term."
                : "Payment transactions will appear here when users make payments."}
            </p>

          </div>
        ) : (

          <div className="admin-payments-table-wrapper">

            <table className="admin-payments-table">

              <thead>
                <tr>
                  <th>User</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Order ID</th>
                  <th>Payment ID</th>
                  <th>Currency</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>

                {filteredPayments.map(
                  (payment) => (
                    <tr key={payment.id}>

                      {/* USER */}
                      <td>
                        <div className="admin-payment-user">

                          <div className="admin-payment-avatar">
                            {getUserName(
                              payment.user
                            )
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <strong>
                              {getUserName(
                                payment.user
                              )}
                            </strong>

                            <span>
                              {getUserEmail(
                                payment.user
                              )}
                            </span>
                          </div>

                        </div>
                      </td>

                      {/* AMOUNT */}
                      <td>
                        <strong className="payment-amount">
                          {formatAmount(
                            payment.amount,
                            payment.currency
                          )}
                        </strong>
                      </td>

                      {/* STATUS */}
                      <td>
                        <span
                          className={getStatusClass(
                            payment.status
                          )}
                        >
                          <span className="payment-status-dot" />

                          {getStatusLabel(
                            payment.status
                          )}
                        </span>
                      </td>

                      {/* ORDER ID */}
                      <td>
                        <span className="payment-id">
                          {payment.razorpay_order_id ||
                            "—"}
                        </span>
                      </td>

                      {/* PAYMENT ID */}
                      <td>
                        <span className="payment-id">
                          {payment.razorpay_payment_id ||
                            "—"}
                        </span>
                      </td>

                      {/* CURRENCY */}
                      <td>
                        {payment.currency || "INR"}
                      </td>

                      {/* DATE */}
                      <td>
                        {formatDateTime(
                          payment.created_at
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

export default AdminPayments;