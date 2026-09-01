import { useEffect, useState } from "react";
import client from "../api/client";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    client
      .get("/admin/dashboard/")
      .then((response) => {
        console.log("ADMIN DASHBOARD:", response.data);
        setData(response.data);
        setError("");
      })
      .catch((err) => {
        console.error("ADMIN DASHBOARD ERROR:", err);

        if (err.response?.status === 403) {
          setError(
            "You do not have permission to access the Admin Dashboard."
          );
        } else {
          setError("Could not load Admin Dashboard.");
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div>Loading Admin Dashboard...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }

  const users = data?.users || {};
  const applications = data?.applications || {};
  const gmail = data?.gmail || {};

  return (
  <div className="admin-dashboard">

    {/* HEADER */}

    <div className="admin-header">
      <h1>Admin Dashboard</h1>
      <p>Monitor and manage the JobTrack platform.</p>
    </div>


    {/* USERS */}

    <div className="admin-section">
      <h2>Users</h2>

      <div className="admin-card-grid">

        <div className="admin-stat-card">
          <div className="label">Total Users</div>
          <div className="value">
            {users.total}
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="label">Active Users</div>
          <div className="value">
            {users.active}
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="label">Inactive Users</div>
          <div className="value">
            {users.inactive}
          </div>
        </div>

      </div>
    </div>


    {/* APPLICATIONS */}

    <div className="admin-section">
      <h2>Applications</h2>

      <div className="application-grid">

        <div className="application-card">
          <div className="label">Total</div>
          <div className="value">
            {applications.total}
          </div>
        </div>

        <div className="application-card">
          <div className="label">Applied</div>
          <div className="value">
            {applications.applied}
          </div>
        </div>

        <div className="application-card">
          <div className="label">Interviews</div>
          <div className="value">
            {applications.interview_scheduled}
          </div>
        </div>

        <div className="application-card">
          <div className="label">Offers</div>
          <div className="value">
            {applications.offers}
          </div>
        </div>

        <div className="application-card">
          <div className="label">Rejected</div>
          <div className="value">
            {applications.rejected}
          </div>
        </div>

      </div>
    </div>


    {/* GMAIL */}

    <div className="admin-section">
      <h2>Gmail</h2>

      <div className="gmail-card">
        <div className="label">
          Connected Accounts
        </div>

        <div className="value">
          {gmail.connected_accounts}
        </div>
      </div>
    </div>

  </div>
);
}
export default AdminDashboard;