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
  X,
  Mail,
  CreditCard,
  Briefcase,
  ArrowLeft,
  Calendar,
} from "lucide-react";

import client from "../api/client";
import "./AdminUsers.css";


function AdminUsers() {
  // ============================================================
  // USERS
  // ============================================================

  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");

  const [actionId, setActionId] = useState(null);


  // ============================================================
  // USER DETAILS
  // ============================================================

  const [selectedUser, setSelectedUser] = useState(null);

  const [userDetails, setUserDetails] = useState(null);

  const [userDetailsLoading, setUserDetailsLoading] =
    useState(false);

  const [userDetailsError, setUserDetailsError] =
    useState("");


  // ============================================================
  // LOAD ALL USERS
  // ============================================================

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

      const userList = Array.isArray(data)
        ? data
        : Array.isArray(data?.users)
          ? data.users
          : [];

      setUsers(userList);
    } catch (err) {
      console.error(
        "Failed to load admin users:",
        err
      );

      setError(
        err?.response?.data?.detail ||
        "Unable to load users."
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
    loadUsers();
  }, []);


  // ============================================================
  // FILTER USERS
  // ============================================================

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
    const displayName = getDisplayName(user);

    return displayName
      .split(" ")
      .filter(Boolean)
      .map((part) =>
        part.charAt(0).toUpperCase()
      )
      .join("")
      .slice(0, 2);
  };


  // ============================================================
  // FORMAT DATE
  // ============================================================

  const formatDate = (value) => {
    if (!value) {
      return "—";
    }

    try {
      return new Date(value).toLocaleDateString(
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
  // FORMAT DATE + TIME
  // ============================================================

  const formatDateTime = (value) => {
    if (!value) {
      return "—";
    }

    try {
      return new Date(value).toLocaleString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      );
    } catch {
      return "—";
    }
  };


  // ============================================================
  // FORMAT SUBSCRIPTION PLAN
  // ============================================================

  const formatPlan = (plan) => {
    if (!plan) {
      return "No plan";
    }

    const plans = {
      free: "Free",
      premium_3: "Premium - 3 Months",
      premium_6: "Premium - 6 Months",
    };

    return (
      plans[plan] ||
      plan
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) =>
          char.toUpperCase()
        )
    );
  };


  // ============================================================
  // FORMAT STATUS
  // ============================================================

  const formatStatus = (status) => {
    if (!status) {
      return "Unknown";
    }

    return status
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) =>
        char.toUpperCase()
      );
  };


  // ============================================================
  // OPEN USER DETAILS
  //
  // IMPORTANT:
  // We now use ONLY:
  //
  // GET /admin/users/<user_id>/
  //
  // That endpoint already returns:
  // user
  // gmail
  // subscription
  // applications
  // payments
  // ============================================================

  const openUserDetails = async (user) => {
    try {
      setSelectedUser(user);

      setUserDetails(null);

      setUserDetailsLoading(true);

      setUserDetailsError("");

      setError("");

      const response = await client.get(
        `/admin/users/${user.id}/`
      );

      const data = response.data;

      console.log(
        "Admin user details:",
        data
      );

      /*
       Expected backend response:

       {
         user: {...},
         gmail: {...},
         subscription: {...},
         applications: {
           stats: {...},
           items: [...]
         },
         payments: {
           count: ...,
           items: [...]
         }
       }
      */

      setUserDetails(data);

      // Keep the selected user synchronized
      if (data?.user) {
        setSelectedUser(data.user);
      }

    } catch (err) {
      console.error(
        "Failed to load user details:",
        err
      );

      setUserDetailsError(
        err?.response?.data?.detail ||
        "Unable to load complete user details."
      );

    } finally {
      setUserDetailsLoading(false);
    }
  };


  // ============================================================
  // CLOSE USER DETAILS
  // ============================================================

  const closeUserDetails = () => {
    setSelectedUser(null);

    setUserDetails(null);

    setUserDetailsError("");

    setUserDetailsLoading(false);
  };


  // ============================================================
  // ACTIVATE / DEACTIVATE USER
  // ============================================================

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

      const returnedUser =
        response.data?.user;

      // Update users table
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

      // Update selected user
      setSelectedUser((currentUser) =>
        currentUser?.id === user.id
          ? {
              ...currentUser,
              is_active:
                returnedUser?.is_active ??
                nextStatus,
            }
          : currentUser
      );

      // Update complete details object
      setUserDetails((currentDetails) => {
        if (!currentDetails) {
          return currentDetails;
        }

        return {
          ...currentDetails,
          user: {
            ...currentDetails.user,
            is_active:
              returnedUser?.is_active ??
              nextStatus,
          },
        };
      });

      setMessage(
        response.data?.detail ||
        `User ${
          nextStatus
            ? "activated"
            : "deactivated"
        } successfully.`
      );

    } catch (err) {
      console.error(
        "Failed to change user status:",
        err
      );

      setError(
        err?.response?.data?.detail ||
        "Unable to change user status."
      );

    } finally {
      setActionId(null);
    }
  };


  // ============================================================
  // CHANGE STAFF ROLE
  // ============================================================

  const changeRole = async (user) => {
    /*
      Superusers are protected by the backend.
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

      const returnedUser =
        response.data?.user;

      // Update users table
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

      // Update selected user
      setSelectedUser((currentUser) =>
        currentUser?.id === user.id
          ? {
              ...currentUser,

              is_staff:
                returnedUser?.is_staff ??
                makeStaff,

              is_superuser:
                returnedUser?.is_superuser ??
                currentUser.is_superuser,
            }
          : currentUser
      );

      // Update complete details
      setUserDetails((currentDetails) => {
        if (!currentDetails) {
          return currentDetails;
        }

        return {
          ...currentDetails,

          user: {
            ...currentDetails.user,

            is_staff:
              returnedUser?.is_staff ??
              makeStaff,

            is_superuser:
              returnedUser?.is_superuser ??
              currentDetails.user.is_superuser,
          },
        };
      });

      setMessage(
        response.data?.detail ||
        "User role updated successfully."
      );

    } catch (err) {
      console.error(
        "Failed to change user role:",
        err
      );

      setError(
        err?.response?.data?.detail ||
        "Unable to change user role."
      );

    } finally {
      setActionId(null);
    }
  };


  // ============================================================
  // SUMMARY COUNTS
  // ============================================================

  const totalUsers = users.length;

  const activeUsers = users.filter(
    (user) => user.is_active
  ).length;

  const inactiveUsers =
    totalUsers - activeUsers;

  const staffUsers = users.filter(
    (user) => user.is_staff
  ).length;


  // ============================================================
  // DETAILS DATA
  // ============================================================

  const detailUser =
    userDetails?.user || selectedUser;

  const gmailDetails =
    userDetails?.gmail || null;

  const subscriptionDetails =
    userDetails?.subscription || null;

  const applicationDetails =
    userDetails?.applications || {};

  const paymentDetails =
    userDetails?.payments || {};

  const userApplications =
    Array.isArray(applicationDetails?.items)
      ? applicationDetails.items
      : [];

  const userPayments =
    Array.isArray(paymentDetails?.items)
      ? paymentDetails.items
      : [];


  // ============================================================
  // APPLICATION STATS
  // ============================================================

  const applicationStats =
    applicationDetails?.stats || {
      total: userApplications.length,

      interested:
        userApplications.filter(
          (item) =>
            item.status === "interested"
        ).length,

      applied:
        userApplications.filter(
          (item) =>
            item.status === "applied"
        ).length,

      interviews:
        userApplications.filter(
          (item) =>
            item.status ===
            "interview_scheduled"
        ).length,

      offers:
        userApplications.filter(
          (item) =>
            item.status === "offer"
        ).length,

      rejected:
        userApplications.filter(
          (item) =>
            item.status === "rejected"
        ).length,
    };


  // ============================================================
  // RENDER
  // ============================================================

  return (
    <main className="admin-users-page">

      {/* ========================================================
          HEADER
      ======================================================== */}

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
          disabled={
            loading ||
            refreshing
          }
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
          SUMMARY
      ======================================================== */}

      <section className="admin-user-stats">

        {/* TOTAL */}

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


        {/* ACTIVE */}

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


        {/* INACTIVE */}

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


        {/* STAFF */}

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


      {/* ========================================================
          FEEDBACK
      ======================================================== */}

      {message && (
        <div className="admin-alert success">

          <CheckCircle2 size={17} />

          <span>
            {message}
          </span>

        </div>
      )}


      {error && (
        <div className="admin-alert error">

          <XCircle size={17} />

          <span>
            {error}
          </span>

        </div>
      )}


      {/* ========================================================
          USER TABLE
      ======================================================== */}

      <section className="admin-users-card">

        {/* TOOLBAR */}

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
                setSearch(
                  event.target.value
                )
              }
            />

          </div>

        </div>


        {/* LOADING */}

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

          /* EMPTY */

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

          /* TABLE */

          <div className="admin-users-table-wrap">

            <table className="admin-users-table">

              <thead>

                <tr>

                  <th>
                    User
                  </th>

                  <th>
                    Email
                  </th>

                  <th>
                    Applications
                  </th>

                  <th>
                    Gmail
                  </th>

                  <th>
                    Status
                  </th>

                  <th>
                    Role
                  </th>

                  <th>
                    Actions
                  </th>

                </tr>

              </thead>


              <tbody>

                {filteredUsers.map((user) => {

                  const displayName =
                    getDisplayName(user);

                  const initials =
                    getInitials(user);

                  const statusLoading =
                    actionId ===
                    `${user.id}-status`;

                  const roleLoading =
                    actionId ===
                    `${user.id}-role`;

                  return (

                    <tr
                      key={user.id}
                    >

                      {/* USER */}

                      <td>

                        <button
                          type="button"
                          className="admin-clickable-user"
                          onClick={() =>
                            openUserDetails(user)
                          }
                          title="View complete user details"
                        >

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

                        </button>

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

                          {/* STATUS */}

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


                          {/* STAFF */}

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


      {/* ========================================================
          USER DETAILS MODAL
      ======================================================== */}

      {selectedUser && (

        <div
          className="admin-user-modal-overlay"
          onClick={closeUserDetails}
        >

          <div
            className="admin-user-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            {/* ==================================================
                MODAL HEADER
            ================================================== */}

            <div className="admin-user-modal-header">

              <button
                type="button"
                className="admin-modal-back"
                onClick={closeUserDetails}
              >

                <ArrowLeft size={17} />

                Back to Users

              </button>


              <button
                type="button"
                className="admin-modal-close"
                onClick={closeUserDetails}
                aria-label="Close"
              >

                <X size={20} />

              </button>

            </div>


            {/* ==================================================
                USER PROFILE HERO
            ================================================== */}

            <div className="admin-user-detail-hero">

              <div className="admin-user-detail-avatar">

                {getInitials(
                  detailUser
                )}

              </div>


              <div>

                <h2>
                  {getDisplayName(
                    detailUser
                  )}
                </h2>

                <p>
                  {detailUser?.email ||
                    "No email"}
                </p>


                <div className="admin-user-detail-badges">

                  {detailUser?.is_active ? (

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


                  {detailUser?.is_superuser ? (

                    <span className="admin-role superuser">

                      <ShieldCheck size={14} />

                      Superuser

                    </span>

                  ) : detailUser?.is_staff ? (

                    <span className="admin-role staff">

                      <ShieldCheck size={14} />

                      Staff

                    </span>

                  ) : (

                    <span className="admin-role user">
                      User
                    </span>

                  )}

                </div>

              </div>

            </div>


            {/* ==================================================
                DETAILS LOADING
            ================================================== */}

            {userDetailsLoading ? (

              <div className="admin-user-details-loading">

                <Loader2
                  size={30}
                  className="admin-spin"
                />

                <p>
                  Loading complete user information...
                </p>

              </div>


            ) : userDetailsError ? (

              <div className="admin-user-details-loading">

                <XCircle size={30} />

                <p>
                  {userDetailsError}
                </p>

                <button
                  type="button"
                  className="admin-refresh-button"
                  onClick={() =>
                    openUserDetails(
                      selectedUser
                    )
                  }
                >
                  Try Again
                </button>

              </div>


            ) : (

              <div className="admin-user-details-content">


                {/* =================================================
                    PROFILE INFORMATION
                ================================================= */}

                <section className="admin-detail-section">

                  <div className="admin-detail-section-title">

                    <UserCheck size={18} />

                    <div>

                      <h3>
                        Profile Information
                      </h3>

                      <p>
                        Account and personal details
                      </p>

                    </div>

                  </div>


                  <div className="admin-detail-grid">

                    <div className="admin-detail-item">

                      <span>
                        User ID
                      </span>

                      <strong>
                        #{detailUser?.id || "—"}
                      </strong>

                    </div>


                    <div className="admin-detail-item">

                      <span>
                        Username
                      </span>

                      <strong>
                        {detailUser?.username ||
                          "—"}
                      </strong>

                    </div>


                    <div className="admin-detail-item">

                      <span>
                        First Name
                      </span>

                      <strong>
                        {detailUser?.first_name ||
                          "—"}
                      </strong>

                    </div>


                    <div className="admin-detail-item">

                      <span>
                        Last Name
                      </span>

                      <strong>
                        {detailUser?.last_name ||
                          "—"}
                      </strong>

                    </div>


                    <div className="admin-detail-item">

                      <span>
                        Email
                      </span>

                      <strong>
                        {detailUser?.email ||
                          "—"}
                      </strong>

                    </div>


                    <div className="admin-detail-item">

                      <span>
                        Joined
                      </span>

                      <strong>
                        {formatDate(
                          detailUser?.date_joined
                        )}
                      </strong>

                    </div>


                    <div className="admin-detail-item">

                      <span>
                        Last Login
                      </span>

                      <strong>
                        {formatDateTime(
                          detailUser?.last_login
                        )}
                      </strong>

                    </div>


                    <div className="admin-detail-item">

                      <span>
                        Account Status
                      </span>

                      <strong>
                        {detailUser?.is_active
                          ? "Active"
                          : "Inactive"}
                      </strong>

                    </div>

                  </div>

                </section>


                {/* =================================================
                    GMAIL
                ================================================= */}

                <section className="admin-detail-section">

                  <div className="admin-detail-section-title">

                    <Mail size={18} />

                    <div>

                      <h3>
                        Gmail Integration
                      </h3>

                      <p>
                        Google account connection
                      </p>

                    </div>

                  </div>


                  <div className="admin-detail-highlight">

                    {gmailDetails?.connected ||
                    detailUser?.gmail_connected ? (

                      <>

                        <CheckCircle2 size={22} />

                        <div>

                          <strong>
                            Gmail Connected
                          </strong>

                          <span>
                            This user has connected a Gmail account.
                          </span>

                        </div>

                      </>

                    ) : (

                      <>

                        <XCircle size={22} />

                        <div>

                          <strong>
                            Gmail Not Connected
                          </strong>

                          <span>
                            This user has not connected Gmail.
                          </span>

                        </div>

                      </>

                    )}

                  </div>

                </section>


                {/* =================================================
                    SUBSCRIPTION
                ================================================= */}

                <section className="admin-detail-section">

                  <div className="admin-detail-section-title">

                    <CreditCard size={18} />

                    <div>

                      <h3>
                        Subscription
                      </h3>

                      <p>
                        Current subscription information
                      </p>

                    </div>

                  </div>


                  {subscriptionDetails ? (

                    <div className="admin-detail-grid">

                      <div className="admin-detail-item">

                        <span>
                          Plan
                        </span>

                        <strong>
                          {formatPlan(
                            subscriptionDetails.plan
                          )}
                        </strong>

                      </div>


                      <div className="admin-detail-item">

                        <span>
                          Status
                        </span>

                        <strong>
                          {formatStatus(
                            subscriptionDetails.status
                          )}
                        </strong>

                      </div>


                      <div className="admin-detail-item">

                        <span>
                          Period Start
                        </span>

                        <strong>
                          {formatDate(
                            subscriptionDetails.current_period_start
                          )}
                        </strong>

                      </div>


                      <div className="admin-detail-item">

                        <span>
                          Period End
                        </span>

                        <strong>
                          {formatDate(
                            subscriptionDetails.current_period_end
                          )}
                        </strong>

                      </div>


                      <div className="admin-detail-item">

                        <span>
                          Created
                        </span>

                        <strong>
                          {formatDate(
                            subscriptionDetails.created_at
                          )}
                        </strong>

                      </div>


                      <div className="admin-detail-item">

                        <span>
                          Updated
                        </span>

                        <strong>
                          {formatDate(
                            subscriptionDetails.updated_at
                          )}
                        </strong>

                      </div>


                      <div className="admin-detail-item">

                        <span>
                          Razorpay Customer
                        </span>

                        <strong>
                          {subscriptionDetails.razorpay_customer_id ||
                            "—"}
                        </strong>

                      </div>


                      <div className="admin-detail-item">

                        <span>
                          Razorpay Subscription
                        </span>

                        <strong>
                          {subscriptionDetails.razorpay_subscription_id ||
                            "—"}
                        </strong>

                      </div>

                    </div>

                  ) : (

                    <div className="admin-detail-empty">

                      <CreditCard size={22} />

                      <span>
                        No subscription information found.
                      </span>

                    </div>

                  )}

                </section>


                {/* =================================================
                    APPLICATION SUMMARY
                ================================================= */}

                <section className="admin-detail-section">

                  <div className="admin-detail-section-title">

                    <Briefcase size={18} />

                    <div>

                      <h3>
                        Applications
                      </h3>

                      <p>
                        User's job application activity
                      </p>

                    </div>

                  </div>


                  <div className="admin-detail-application-stats">

                    <div>

                      <span>
                        Total
                      </span>

                      <strong>
                        {applicationStats.total ??
                          userApplications.length}
                      </strong>

                    </div>


                    <div>

                      <span>
                        Interested
                      </span>

                      <strong>
                        {applicationStats.interested ??
                          0}
                      </strong>

                    </div>


                    <div>

                      <span>
                        Applied
                      </span>

                      <strong>
                        {applicationStats.applied ??
                          0}
                      </strong>

                    </div>


                    <div>

                      <span>
                        Interviews
                      </span>

                      <strong>
                        {applicationStats.interviews ??
                          applicationStats.interview_scheduled ??
                          0}
                      </strong>

                    </div>


                    <div>

                      <span>
                        Offers
                      </span>

                      <strong>
                        {applicationStats.offers ??
                          0}
                      </strong>

                    </div>


                    <div>

                      <span>
                        Rejected
                      </span>

                      <strong>
                        {applicationStats.rejected ??
                          0}
                      </strong>

                    </div>

                  </div>

                </section>


                {/* =================================================
                    APPLICATION LIST
                ================================================= */}

                <section className="admin-detail-section">

                  <div className="admin-detail-section-title">

                    <Briefcase size={18} />

                    <div>

                      <h3>
                        Applications
                      </h3>

                      <p>
                        All applications belonging to this user
                      </p>

                    </div>

                  </div>


                  {userApplications.length === 0 ? (

                    <div className="admin-detail-empty">

                      <Briefcase size={22} />

                      <span>
                        This user has no applications.
                      </span>

                    </div>

                  ) : (

                    <div className="admin-detail-application-list">

                      {userApplications.map(
                        (application) => (

                          <div
                            className="admin-detail-application-row"
                            key={application.id}
                          >

                            <div>

                              <strong>
                                {application.company ||
                                  "Unknown Company"}
                              </strong>

                              <span>
                                {application.role_title ||
                                  "Unknown Role"}
                              </span>

                              {application.source && (

                                <small>
                                  Source:{" "}
                                  {application.source}
                                </small>

                              )}

                            </div>


                            <div>

                              <span
                                className={`admin-application-status ${
                                  application.status ||
                                  ""
                                }`}
                              >

                                {formatStatus(
                                  application.status
                                )}

                              </span>

                              <small>
                                {formatDate(
                                  application.created_at
                                )}
                              </small>

                            </div>

                          </div>

                        )
                      )}

                    </div>

                  )}

                </section>


                {/* =================================================
                    PAYMENTS
                ================================================= */}

                <section className="admin-detail-section">

                  <div className="admin-detail-section-title">

                    <CreditCard size={18} />

                    <div>

                      <h3>
                        Payments
                      </h3>

                      <p>
                        Payment history for this account
                      </p>

                    </div>

                  </div>


                  {userPayments.length === 0 ? (

                    <div className="admin-detail-empty">

                      <CreditCard size={22} />

                      <span>
                        No payment records found.
                      </span>

                    </div>

                  ) : (

                    <div className="admin-payment-list">

                      {userPayments.map(
                        (payment) => (

                          <div
                            className="admin-payment-row"
                            key={
                              payment.id ||
                              payment.razorpay_order_id
                            }
                          >

                            <div>

                              <strong>
                                {payment.amount
                                  ? `₹${payment.amount}`
                                  : "Amount unavailable"}
                              </strong>

                              <span>
                                {payment.razorpay_order_id ||
                                  "No order ID"}
                              </span>

                              {payment.razorpay_payment_id && (

                                <small>
                                  Payment ID:{" "}
                                  {payment.razorpay_payment_id}
                                </small>

                              )}

                            </div>


                            <div>

                              <span>
                                {formatStatus(
                                  payment.status
                                )}
                              </span>

                              <small>
                                {formatDateTime(
                                  payment.created_at
                                )}
                              </small>

                            </div>

                          </div>

                        )
                      )}

                    </div>

                  )}

                </section>


                {/* =================================================
                    ACCOUNT MANAGEMENT
                ================================================= */}

                <section className="admin-detail-section">

                  <div className="admin-detail-section-title">

                    <ShieldCheck size={18} />

                    <div>

                      <h3>
                        Account Management
                      </h3>

                      <p>
                        Administrator controls for this account
                      </p>

                    </div>

                  </div>


                  <div className="admin-detail-management">

                    <button
                      type="button"
                      className={
                        detailUser?.is_active
                          ? "admin-action danger"
                          : "admin-action success"
                      }
                      onClick={() =>
                        changeStatus(
                          detailUser
                        )
                      }
                      disabled={
                        actionId ===
                        `${detailUser?.id}-status`
                      }
                    >

                      {actionId ===
                      `${detailUser?.id}-status` ? (

                        <Loader2
                          size={15}
                          className="admin-spin"
                        />

                      ) : detailUser?.is_active ? (

                        <UserX size={15} />

                      ) : (

                        <UserCheck size={15} />

                      )}

                      {detailUser?.is_active
                        ? "Deactivate Account"
                        : "Activate Account"}

                    </button>


                    <button
                      type="button"
                      className="admin-action secondary"
                      onClick={() =>
                        changeRole(
                          detailUser
                        )
                      }
                      disabled={
                        detailUser?.is_superuser ||
                        actionId ===
                        `${detailUser?.id}-role`
                      }
                    >

                      {actionId ===
                      `${detailUser?.id}-role` ? (

                        <Loader2
                          size={15}
                          className="admin-spin"
                        />

                      ) : detailUser?.is_staff ? (

                        <ShieldOff size={15} />

                      ) : (

                        <ShieldCheck size={15} />

                      )}

                      {detailUser?.is_staff
                        ? "Remove Staff Role"
                        : "Make Staff"}

                    </button>

                  </div>

                </section>


              </div>

            )}

          </div>

        </div>

      )}

    </main>
  );
}


export default AdminUsers;