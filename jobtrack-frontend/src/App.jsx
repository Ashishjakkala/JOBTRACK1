import { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import client from "./api/client";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import OAuthCallback from "./pages/OAuthCallback";

import DashboardPage from "./pages/DashboardPage";
import TrackerPage from "./pages/TrackerPage";
import TrackerDetail from "./pages/TrackerDetail";
import GmailPage from "./pages/GmailPage";
import DiscoveryPage from "./pages/DiscoveryPage";
import PrepPage from "./pages/PrepPage";
import Analytics from "./pages/Analytics";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import InterviewPrep from "./pages/InterviewPrep";
import ScheduleInterview from "./pages/ScheduleInterview";
import ApplicationNotes from "./pages/ApplicationNotes";
import SavedJobs from "./pages/SavedJobs";
import ResponseTracking from "./pages/ResponseTracking";
import Subscription from "./pages/Subscription";
import MaintenancePage from "./pages/MaintenancePage";

import ResumeATS from "./pages/ResumeATS";
import ResumeBuilder from "./pages/ResumeBuilder";
import MyResumes from "./pages/MyResumes";

import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminApplications from "./pages/AdminApplications";
import AdminSubscriptions from "./pages/AdminSubscriptions";
import AdminPayments from "./pages/AdminPayments";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminSettings from "./pages/AdminSettings";
import AdminAIAnalytics from "./pages/AdminAIAnalytics";

import "./App.css";
import "./pages/AdminDarkTheme.css";


/* =========================================================
   HELPER
   ========================================================= */

function getStoredUser() {
  const savedUser = localStorage.getItem("user");

  if (!savedUser) {
    return null;
  }

  try {
    return JSON.parse(savedUser);
  } catch (error) {
    console.error("Could not parse stored user:", error);

    localStorage.removeItem("user");

    return null;
  }
}


/* =========================================================
   ADMIN ROUTE
   ========================================================= */

function AdminRoute({ user, page = "dashboard" }) {
  // ------------------------------------------------------------
  // 1. User must be logged in
  // ------------------------------------------------------------

  if (!user) {
    return <Navigate to="/" replace />;
  }

  // ------------------------------------------------------------
  // 2. Only staff / superuser can access admin pages
  // ------------------------------------------------------------

  const isAdmin =
    user.is_staff === true ||
    user.is_superuser === true;

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  // ------------------------------------------------------------
  // 3. Admin page routing
  // ------------------------------------------------------------

  if (page === "users") {
    return <AdminUsers />;
  }

  if (page === "applications") {
    return <AdminApplications />;
  }

  if (page === "subscriptions") {
    return <AdminSubscriptions />;
  }

  if (page === "payments") {
    return <AdminPayments />;
  }

  if (page === "analytics") {
    return <AdminAnalytics />;
  }

  if (page === "settings") {
    return <AdminSettings />;
  }

  if (page === "ai-analytics") {
    return <AdminAIAnalytics />;
  }

  // ------------------------------------------------------------
  // 4. Default admin page
  // ------------------------------------------------------------

  return <AdminDashboard />;
}


/* =========================================================
   AUTHENTICATED APP
   ========================================================= */

function AuthenticatedApp({
  user,
  onLogout,
}) {
  const [applications, setApplications] =
    useState([]);

  const [error, setError] =
    useState("");

  const [prepApp, setPrepApp] =
    useState(null);

  const [scheduleApp, setScheduleApp] =
    useState(null);

  const [notesApp, setNotesApp] =
    useState(null);

  const [maintenanceMode, setMaintenanceMode] =
    useState(false);

  const isAdmin =
    user?.is_staff === true ||
    user?.is_superuser === true;


  /* ---------------------------------------------------------
     LOAD APPLICATIONS
     --------------------------------------------------------- */

  const loadApplications = () => {
    client
      .get("/applications/")
      .then((res) => {
        setApplications(res.data);
        setError("");
        setMaintenanceMode(false);
      })
      .catch((err) => {
        console.log(err);

        const status = err?.response?.status;

        const detail =
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "";

        // The backend returns 403 while maintenance mode is enabled.
        // For a normal user, switch to the dedicated maintenance page.
        if (status === 403 && !isAdmin) {
          setMaintenanceMode(true);
          setError("");
          return;
        }

        console.log("Application loading error:", detail);

        setError("Could not load applications.");
      });
  };


  /* ---------------------------------------------------------
     LOAD APPLICATIONS ON LOGIN
     --------------------------------------------------------- */

  useEffect(() => {
    loadApplications();
  }, []);


  /* ---------------------------------------------------------
     CHANGE APPLICATION STATUS
     --------------------------------------------------------- */

  const handleStatusChange = (
    id,
    newStatus
  ) => {
    client
      .patch(`/applications/${id}/`, {
        status: newStatus,
      })
      .then(() => {
        loadApplications();
      })
      .catch((err) => {
        console.log(err);
      });
  };


  /* ---------------------------------------------------------
     DELETE APPLICATION
     --------------------------------------------------------- */

  const handleDelete = (id) => {
    if (
      !window.confirm(
        "Delete this application?"
      )
    ) {
      return;
    }

    client
      .delete(`/applications/${id}/`)
      .then(() => {
        loadApplications();
      })
      .catch((err) => {
        console.log(err);
      });
  };


  /* ---------------------------------------------------------
     CONNECT GMAIL
     --------------------------------------------------------- */

  const handleConnectGmail = () => {
    client
      .get("/auth/google/connect/")
      .then((res) => {
        window.location.href =
          res.data.auth_url;
      })
      .catch((err) => {
        console.log(err);
      });
  };


  /* ---------------------------------------------------------
     SYNC GMAIL
     --------------------------------------------------------- */

  const handleSyncGmail = () => {
    client
      .post("/gmail/sync/")
      .then(() => {
        setTimeout(
          loadApplications,
          3000
        );
      })
      .catch((err) => {
        console.log(err);
      });
  };


  /* =========================================================
     MAINTENANCE MODE
     ========================================================= */

  if (maintenanceMode && !isAdmin) {
    return (
      <MaintenancePage
        onLogout={onLogout}
      />
    );
  }


  /* =========================================================
     AUTHENTICATED LAYOUT
     ========================================================= */

  return (
    <div className="app-shell">

      {/* =====================================================
          SIDEBAR
          ===================================================== */}

      <Sidebar
        user={user}
        onLogout={onLogout}
      />


      {/* =====================================================
          MAIN CONTENT
          ===================================================== */}

      <div className="main-content">

        {/* ===================================================
            TOPBAR
            =================================================== */}

        <Topbar
          user={user}
          onLogout={onLogout}
        />


        {/* ===================================================
            AUTHENTICATED ROUTES
            =================================================== */}

        <Routes>

          {/* =================================================
              USER DASHBOARD
              ================================================= */}

          <Route
            path="/"
            element={
              <DashboardPage
                applications={
                  applications
                }
                onTracked={
                  loadApplications
                }
                onAdded={
                  loadApplications
                }
              />
            }
          />


          {/* =================================================
              TRACKER
              ================================================= */}

          <Route
            path="/tracker"
            element={
              <TrackerPage
                applications={
                  applications
                }
                error={error}
                onStatusChange={
                  handleStatusChange
                }
                onDelete={
                  handleDelete
                }
                onPrep={
                  setPrepApp
                }
                onSchedule={
                  setScheduleApp
                }
                onNotes={
                  setNotesApp
                }
              />
            }
          />


          {/* =================================================
              TRACKER DETAIL
              ================================================= */}

          <Route
            path="/tracker/:id"
            element={
              <TrackerDetail
                onPrep={
                  setPrepApp
                }
                onSchedule={
                  setScheduleApp
                }
              />
            }
          />


          {/* =================================================
              GMAIL
              ================================================= */}

          <Route
            path="/gmail"
            element={
              <GmailPage
                onConnectGmail={
                  handleConnectGmail
                }
                onSyncGmail={
                  handleSyncGmail
                }
              />
            }
          />


          {/* =================================================
              DISCOVERY
              ================================================= */}

          <Route
            path="/discovery"
            element={
              <DiscoveryPage
                onTracked={
                  loadApplications
                }
              />
            }
          />


          {/* =================================================
              SAVED JOBS
              ================================================= */}

          <Route
            path="/saved-jobs"
            element={
              <SavedJobs />
            }
          />


          {/* =================================================
              RESPONSE TRACKING
              ================================================= */}

          <Route
            path="/tracker/:id/responses"
            element={
              <ResponseTracking />
            }
          />


          {/* =================================================
              PREP
              ================================================= */}

          <Route
            path="/prep"
            element={
              <PrepPage
                applications={
                  applications
                }
                onPrep={
                  setPrepApp
                }
              />
            }
          />


          {/* =================================================
              RESUME & ATS
              ================================================= */}

          <Route
            path="/resume-ats"
            element={
              <ResumeATS />
            }
          />


          {/* =================================================
              RESUME BUILDER
              ================================================= */}

          <Route
            path="/resume-ats/create"
            element={
              <ResumeBuilder />
            }
          />

          <Route
            path="/resume-ats/my-resumes"
            element={
              <MyResumes />
            }
          />


          {/* =================================================
              ANALYTICS
              ================================================= */}

          <Route
            path="/analytics"
            element={
              <Analytics
                applications={
                  applications
                }
              />
            }
          />


          {/* =================================================
              PROFILE
              ================================================= */}

          <Route
            path="/profile"
            element={
              <Profile />
            }
          />


          {/* =================================================
              SETTINGS
              ================================================= */}

          <Route
            path="/settings"
            element={
              <Settings
                onConnectGmail={
                  handleConnectGmail
                }
              />
            }
          />


          {/* =================================================
              SUBSCRIPTION
              ================================================= */}

          <Route
            path="/subscription"
            element={
              <Subscription />
            }
          />


          {/* =================================================
              ADMIN DASHBOARD
              ================================================= */}

          <Route
            path="/admin"
            element={
              <AdminRoute
                user={user}
              />
            }
          />

          <Route
            path="/admin/users"
            element={
              <AdminRoute
                user={user}
                page="users"
              />
            }
          />

          <Route
            path="/admin/applications"
            element={
              <AdminRoute
                user={user}
                page="applications"
              />
            }
          />

          <Route
            path="/admin/subscriptions"
            element={
              <AdminRoute
                user={user}
                page="subscriptions"
              />
            }
          />

          <Route
            path="/admin/payments"
            element={
              <AdminRoute
                user={user}
                page="payments"
              />
            }
          />

          <Route
            path="/admin/analytics"
            element={
              <AdminRoute
                user={user}
                page="analytics"
              />
            }
          />

          <Route
            path="/admin/settings"
            element={
              <AdminRoute
                user={user}
                page="settings"
              />
            }
          />

          <Route
            path="/admin/ai-analytics"
            element={
              <AdminRoute
                user={user}
                page="ai-analytics"
              />
            }
          />

        </Routes>


        {/* =====================================================
            INTERVIEW PREP MODAL
            ===================================================== */}

        {prepApp && (
          <InterviewPrep
            application={
              prepApp
            }
            onClose={() =>
              setPrepApp(null)
            }
          />
        )}


        {/* =====================================================
            SCHEDULE INTERVIEW MODAL
            ===================================================== */}

        {scheduleApp && (
          <ScheduleInterview
            application={
              scheduleApp
            }
            onClose={() =>
              setScheduleApp(null)
            }
            onScheduled={
              loadApplications
            }
          />
        )}


        {/* =====================================================
            APPLICATION NOTES MODAL
            ===================================================== */}

        {notesApp && (
          <ApplicationNotes
            application={
              notesApp
            }
            onClose={() =>
              setNotesApp(null)
            }
          />
        )}

      </div>

    </div>
  );
}


/* =========================================================
   MAIN APP
   ========================================================= */

function App() {

  /* ---------------------------------------------------------
     CURRENT USER
     --------------------------------------------------------- */

  const [
    user,
    setUser,
  ] = useState(() => {
    return getStoredUser();
  });


  /* ---------------------------------------------------------
     LOGIN STATE
     --------------------------------------------------------- */

  const [
    isLoggedIn,
    setIsLoggedIn,
  ] = useState(() => {
    return !!localStorage.getItem(
      "access"
    );
  });


  /* ---------------------------------------------------------
     AUTH VIEW
     --------------------------------------------------------- */

  const [
    authView,
    setAuthView,
  ] = useState(
    "landing"
  );

  const location = useLocation();
  const navigate = useNavigate();

  const isUserAdmin =
    user?.is_staff === true ||
    user?.is_superuser === true;

  /* =========================================================
     EXPLICIT LANDING PAGE ROUTE (/landing)
     Accessible anytime, logged in or logged out
     ========================================================= */

  if (location.pathname === "/landing") {
    return (
      <LandingPage
        user={user}
        onLogin={() => {
          if (isLoggedIn) {
            navigate(isUserAdmin ? "/admin" : "/");
          } else {
            setAuthView("login");
            navigate("/");
          }
        }}
        onGetStarted={() => {
          if (isLoggedIn) {
            navigate(isUserAdmin ? "/admin" : "/");
          } else {
            setAuthView("register");
            navigate("/");
          }
        }}
        onDashboard={() => {
          navigate(isUserAdmin ? "/admin" : "/");
        }}
      />
    );
  }


  /* =========================================================
     LOGOUT
     ========================================================= */

  const handleLogout = () => {

    /* -----------------------------------------
       REMOVE AUTHENTICATION DATA
       ----------------------------------------- */

    localStorage.removeItem(
      "token"
    );

    localStorage.removeItem(
      "access"
    );

    localStorage.removeItem(
      "refresh"
    );

    localStorage.removeItem(
      "user"
    );


    /* -----------------------------------------
       CLEAR REACT STATE
       ----------------------------------------- */

    setUser(null);

    setIsLoggedIn(false);

    setAuthView(
      "landing"
    );
  };


  /* =========================================================
     LOGGED OUT
     ========================================================= */

  if (!isLoggedIn) {

    /* -----------------------------------------
       LANDING PAGE
       ----------------------------------------- */

    if (
      authView ===
      "landing"
    ) {
      return (
        <LandingPage
          onLogin={() =>
            setAuthView(
              "login"
            )
          }

          onGetStarted={() =>
            setAuthView(
              "register"
            )
          }
        />
      );
    }


    /* -----------------------------------------
       LOGIN
       ----------------------------------------- */

    if (
      authView ===
      "login"
    ) {
      return (
        <Login
          onLoginSuccess={() => {

            const loggedInUser =
              getStoredUser();

            setUser(
              loggedInUser
            );

            setIsLoggedIn(
              true
            );
          }}

          onForgotPassword={() =>
            setAuthView(
              "forgot"
            )
          }

          onRegister={() =>
            setAuthView(
              "register"
            )
          }

          onLanding={() =>
            setAuthView(
              "landing"
            )
          }
        />
      );
    }


    /* -----------------------------------------
       REGISTER
       ----------------------------------------- */

    if (
      authView ===
      "register"
    ) {
      return (
        <Register
          onRegistered={() =>
            setAuthView(
              "login"
            )
          }

          onBackToLogin={() =>
            setAuthView(
              "login"
            )
          }

          onLanding={() =>
            setAuthView(
              "landing"
            )
          }
        />
      );
    }


    /* -----------------------------------------
       FORGOT PASSWORD
       ----------------------------------------- */

    if (
      authView ===
      "forgot"
    ) {
      return (
        <ForgotPassword
          onBackToLogin={() =>
            setAuthView(
              "login"
            )
          }

          onLanding={() =>
            setAuthView(
              "landing"
            )
          }
        />
      );
    }

  }


  /* =========================================================
     LOGGED IN
     ========================================================= */

  return (
    <AuthenticatedApp
      user={user}
      onLogout={
        handleLogout
      }
    />
  );
}


/* =========================================================
   ROOT ROUTER
   ========================================================= */

function AppWithRouter() {

  return (
    <BrowserRouter>

      <Routes>

        {/* =================================================
            PASSWORD RESET
            ================================================= */}

        <Route
          path="/reset-password/:uid/:token"
          element={
            <ResetPassword />
          }
        />


        {/* =================================================
            OAUTH CALLBACK
            ================================================= */}

        <Route
          path="/oauth/callback"
          element={
            <OAuthCallback />
          }
        />


        {/* =================================================
            EMAIL VERIFICATION
            ================================================= */}

        <Route
          path="/verify-email"
          element={
            <VerifyEmail />
          }
        />


        {/* =================================================
            EVERYTHING ELSE
            ================================================= */}

        <Route
          path="*"
          element={
            <App />
          }
        />

      </Routes>

    </BrowserRouter>
  );
}


export default AppWithRouter;