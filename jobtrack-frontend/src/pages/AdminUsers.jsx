import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  ShieldOff,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import client from "../api/client";
import "./AdminUsers.css";


function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState(null);
  const [message, setMessage] = useState("");


  /* =========================================================
     LOAD USERS
  ========================================================= */

  const loadUsers = async (showRefresh = false) => {
    try {
      setError("");

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await client.get("/admin/users/");

      const data = response.data;

      setUsers(
        Array.isArray(data)
          ? data
          : Array.isArray(data?.users)
            ? data.users
            : []
      );
    } catch (err) {
      console.error("Failed to load admin users:", err);

      setError(
        err?.response?.data?.detail ||
        "Unable to load users."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };


  useEffect(() => {
    loadUsers();
  }, []);


  /* =========================================================
     FILTER
  ========================================================= */

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return users;
    }

    return users.filter((user) => {
      return [
        user.username,
        user.email,
        user.first_name,
        user.last_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [users, search]);


  /* =========================================================
     USER NAME
  ========================================================= */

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


  /* =========================================================
     ACTIVATE / DEACTIVATE
  ========================================================= */

  const changeStatus = async (user) => {
    const nextStatus = !user.is_active;

    const actionText = nextStatus
      ? "activate"
      : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} ${getDisplayName(user)}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setActionId(`${user.id}-status`);
      setMessage("");
      setError("");

      const response = await client.patch(
        `/admin/users/${user.id}/status/`,
        {
          is_active: nextStatus,
        }
      );

      const returnedUser = response.data?.user;

      setUsers((currentUsers) =>
        currentUsers.map((item) =>
          item.id === user.id
            ? {
                ...item,
                is_active:
                  returnedUser?.is_active ??
                  nextStatus,
              }
            : item
        )
      );

      setMessage(
        response.data?.detail ||
        `User ${nextStatus ? "activated" : "deactivated"} successfully.`
      );
    } catch (err) {
      console.error("Failed to change user status:", err);

      setError(
        err?.response?.data?.detail ||
        "Unable to change user status."
      );
    } finally {
      setActionId(null);
    }
  };


  /* =========================================================
     STAFF ROLE
  ========================================================= */

  const changeRole = async (user) => {
    /*
     * Django backend intentionally protects superusers.
     * We therefore don't even send the request for a superuser.
     */
    if (user.is_superuser) {
      setError(
        "Superuser roles cannot be changed here."
      );
      return;
    }

    const makeStaff = !user.is_staff;

    const actionText = makeStaff
      ? "promote"
      : "remove the staff role from";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} ${getDisplayName(user)}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setActionId(`${user.id}-role`);
      setMessage("");
      setError("");

      const response = await client.patch(
        `/admin/users/${user.id}/role/`,
        {
          is_staff: makeStaff,
        }
      );

      const returnedUser = response.data?.user;

      setUsers((currentUsers) =>
        currentUsers.map((item) =>
          item.id === user.id
            ? {
                ...item,
                is_staff:
                  returnedUser?.is_staff ??
                  makeStaff,
                is_superuser:
                  returnedUser?.is_superuser ??
                  item.is_superuser,
              }
            : item
        )
      );

      setMessage(
        response.data?.detail ||
        `User role updated successfully.`
      );
    } catch (err) {
      console.error("Failed to change user role:", err);

      setError(
        err?.response?.data?.detail ||
        "Unable to change user role."
      );
    } finally {
      setActionId(null);
    }
  };


  /* =========================================================
     COUNTS
  ========================================================= */

  const totalUsers = users.length;

  const activeUsers = users.filter(
    (user) => user.is_active
  ).length;

  const inactiveUsers =
    totalUsers - activeUsers;

  const staffUsers = users.filter(
    (user) => user.is_staff
  ).length;


  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <main className="admin-users-page">

      {/* HEADER */}

      <section className="admin-page-header">

        <div>
          <div className="admin-eyebrow">
            <Users size={15} />
            USER MANAGEMENT
          </div>

          <h1>
            Users
          </h1>

          <p>
            View and manage JobTrack user accounts.
          </p>
        </div>

        <button
          type="button"
          className="admin-refresh-button"
          onClick={() => loadUsers(true)}
          disabled={loading || refreshing}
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


      {/* SUMMARY */}

      <section className="admin-user-stats">

        <div className="admin-user-stat-card">
          <div className="admin-stat-icon">
            <Users size={19} />
          </div>

          <div>
            <span>
              Total Users
            </span>

            <strong>
              {totalUsers}
            </strong>
          </div>
        </div>


        <div className="admin-user-stat-card">
          <div className="admin-stat-icon active">
            <UserCheck size={19} />
          </div>

          <div>
            <span>
              Active Users
            </span>

            <strong>
              {activeUsers}
            </strong>
          </div>
        </div>


        <div className="admin-user-stat-card">
          <div className="admin-stat-icon inactive">
            <UserX size={19} />
          </div>

          <div>
            <span>
              Inactive Users
            </span>

            <strong>
              {inactiveUsers}
            </strong>
          </div>
        </div>


        <div className="admin-user-stat-card">
          <div className="admin-stat-icon staff">
            <ShieldCheck size={19} />
          </div>

          <div>
            <span>
              Staff / Admins
            </span>

            <strong>
              {staffUsers}
            </strong>
          </div>
        </div>

      </section>


      {/* FEEDBACK */}

      {message && (
        <div className="admin-alert success">
          <CheckCircle2 size={17} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="admin-alert error">
          <XCircle size={17} />
          <span>{error}</span>
        </div>
      )}


      {/* USER TABLE */}

      <section className="admin-users-card">

        <div className="admin-users-toolbar">

          <div>
            <h2>
              All users
            </h2>

            <p>
              {filteredUsers.length}{" "}
              {filteredUsers.length === 1
                ? "account"
                : "accounts"}
            </p>
          </div>


          <div className="admin-user-search">

            <Search size={17} />

            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

          </div>

        </div>


        {loading ? (
          <div className="admin-users-loading">
            <Loader2
              size={26}
              className="admin-spin"
            />

            <span>
              Loading users...
            </span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="admin-users-empty">
            <Users size={30} />

            <h3>
              No users found
            </h3>

            <p>
              {search
                ? "Try a different search."
                : "There are no user accounts to display."}
            </p>
          </div>
        ) : (
          <div className="admin-users-table-wrap">

            <table className="admin-users-table">

              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Applications</th>
                  <th>Gmail</th>
                  <th>Status</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {filteredUsers.map((user) => {

                  const displayName =
                    getDisplayName(user);

                  const initials =
                    displayName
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

                  const statusLoading =
                    actionId ===
                    `${user.id}-status`;

                  const roleLoading =
                    actionId ===
                    `${user.id}-role`;

                  return (
                    <tr key={user.id}>

                      {/* USER */}

                      <td>

                        <div className="admin-user-cell">

                          <div className="admin-user-avatar">
                            {initials || "U"}
                          </div>

                          <div>
                            <strong>
                              {displayName}
                            </strong>

                            <span>
                              ID #{user.id}
                            </span>
                          </div>

                        </div>

                      </td>


                      {/* EMAIL */}

                      <td>
                        <span className="admin-email">
                          {user.email || "—"}
                        </span>
                      </td>


                      {/* APPLICATIONS */}

                      <td>
                        <span className="admin-number">
                          {user.application_count ?? 0}
                        </span>
                      </td>


                      {/* GMAIL */}

                      <td>

                        {user.gmail_connected ? (
                          <span className="admin-badge connected">
                            <CheckCircle2 size={14} />
                            Connected
                          </span>
                        ) : (
                          <span className="admin-badge disconnected">
                            <XCircle size={14} />
                            Not connected
                          </span>
                        )}

                      </td>


                      {/* STATUS */}

                      <td>

                        {user.is_active ? (
                          <span className="admin-status active">
                            <span className="status-dot" />
                            Active
                          </span>
                        ) : (
                          <span className="admin-status inactive">
                            <span className="status-dot" />
                            Inactive
                          </span>
                        )}

                      </td>


                      {/* ROLE */}

                      <td>

                        {user.is_superuser ? (
                          <span className="admin-role superuser">
                            <ShieldCheck size={14} />
                            Superuser
                          </span>
                        ) : user.is_staff ? (
                          <span className="admin-role staff">
                            <ShieldCheck size={14} />
                            Staff
                          </span>
                        ) : (
                          <span className="admin-role user">
                            User
                          </span>
                        )}

                      </td>


                      {/* ACTIONS */}

                      <td>

                        <div className="admin-action-buttons">

                          <button
                            type="button"
                            className={
                              user.is_active
                                ? "admin-action danger"
                                : "admin-action success"
                            }
                            onClick={() =>
                              changeStatus(user)
                            }
                            disabled={
                              statusLoading ||
                              roleLoading
                            }
                          >
                            {statusLoading ? (
                              <Loader2
                                size={15}
                                className="admin-spin"
                              />
                            ) : user.is_active ? (
                              <UserX size={15} />
                            ) : (
                              <UserCheck size={15} />
                            )}

                            {user.is_active
                              ? "Deactivate"
                              : "Activate"}
                          </button>


                          <button
                            type="button"
                            className="admin-action secondary"
                            onClick={() =>
                              changeRole(user)
                            }
                            disabled={
                              user.is_superuser ||
                              statusLoading ||
                              roleLoading
                            }
                            title={
                              user.is_superuser
                                ? "Superuser role cannot be changed here"
                                : ""
                            }
                          >
                            {roleLoading ? (
                              <Loader2
                                size={15}
                                className="admin-spin"
                              />
                            ) : user.is_staff ? (
                              <ShieldOff size={15} />
                            ) : (
                              <ShieldCheck size={15} />
                            )}

                            {user.is_staff
                              ? "Remove Staff"
                              : "Make Staff"}
                          </button>

                        </div>

                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

      </section>

    </main>
  );
}


export default AdminUsers;
