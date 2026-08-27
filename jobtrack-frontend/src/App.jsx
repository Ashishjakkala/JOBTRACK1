import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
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

import ResumeATS from "./pages/ResumeATS";
import ResumeBuilder from "./pages/ResumeBuilder";

import "./App.css";


/* =========================================================
   AUTHENTICATED APP
========================================================= */

function AuthenticatedApp({ onLogout }) {
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");

  const [prepApp, setPrepApp] = useState(null);
  const [scheduleApp, setScheduleApp] = useState(null);
  const [notesApp, setNotesApp] = useState(null);


  /* ---------------------------------------------------------
     LOAD APPLICATIONS
  --------------------------------------------------------- */

  const loadApplications = () => {
    client
      .get("/applications/")
      .then((res) => {
        setApplications(res.data);
        setError("");
      })
      .catch((err) => {
        console.log(err);
        setError("Could not load applications.");
      });
  };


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


  return (
    <div className="app-shell">

      {/* SIDEBAR */}

      <Sidebar
        onLogout={onLogout}
      />


      <div className="main-content">

        {/* TOPBAR */}

        <Topbar
          onLogout={onLogout}
        />


        {/* AUTHENTICATED ROUTES */}

        <Routes>

          {/* =================================================
              DASHBOARD
          ================================================== */}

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
          ================================================== */}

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
          ================================================== */}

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
          ================================================== */}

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
          ================================================== */}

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
          ================================================== */}

          <Route
            path="/saved-jobs"
            element={
              <SavedJobs />
            }
          />


          {/* =================================================
              RESPONSE TRACKING
          ================================================== */}

          <Route
            path="/tracker/:id/responses"
            element={
              <ResponseTracking />
            }
          />


          {/* =================================================
              PREP
          ================================================== */}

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
          ================================================== */}

          <Route
            path="/resume-ats"
            element={
              <ResumeATS />
            }
          />


          {/* =================================================
              RESUME BUILDER
          ================================================== */}

          <Route
            path="/resume-ats/create"
            element={
              <ResumeBuilder />
            }
          />


          {/* =================================================
              ANALYTICS
          ================================================== */}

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
          ================================================== */}

          <Route
            path="/profile"
            element={
              <Profile />
            }
          />


          {/* =================================================
              SETTINGS
          ================================================== */}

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
          ================================================== */}

          <Route
            path="/subscription"
            element={
              <Subscription />
            }
          />

        </Routes>

      </div>


      {/* =====================================================
          INTERVIEW PREP MODAL
      ===================================================== */}

      {prepApp && (
        <InterviewPrep
          application={prepApp}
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
          application={notesApp}
          onClose={() =>
            setNotesApp(null)
          }
        />
      )}

    </div>
  );
}


/* =========================================================
   APP
========================================================= */

function App() {

  const [
    isLoggedIn,
    setIsLoggedIn,
  ] = useState(
    !!localStorage.getItem(
      "access"
    )
  );

  const [
    authView,
    setAuthView,
  ] = useState(
    "landing"
  );


  /* ---------------------------------------------------------
     LOGOUT
  --------------------------------------------------------- */

  const handleLogout = () => {

    localStorage.removeItem(
      "token"
    );

    localStorage.removeItem(
      "access"
    );

    localStorage.removeItem(
      "refresh"
    );

    setIsLoggedIn(false);

    setAuthView(
      "landing"
    );
  };


  /* =========================================================
     LOGGED OUT
  ========================================================= */

  if (!isLoggedIn) {

    /* -----------------------------------------------
       LANDING PAGE
    ----------------------------------------------- */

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


    /* -----------------------------------------------
       LOGIN
    ----------------------------------------------- */

    if (
      authView ===
      "login"
    ) {
      return (
        <Login
          onLoginSuccess={() =>
            setIsLoggedIn(
              true
            )
          }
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
        />
      );
    }


    /* -----------------------------------------------
       REGISTER
    ----------------------------------------------- */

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
        />
      );
    }


    /* -----------------------------------------------
       FORGOT PASSWORD
    ----------------------------------------------- */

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
        />
      );
    }
  }


  /* =========================================================
     LOGGED IN
  ========================================================= */

  return (
    <AuthenticatedApp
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

        {/* PASSWORD RESET */}

        <Route
          path="/reset-password/:uid/:token"
          element={
            <ResetPassword />
          }
        />


        {/* OAUTH CALLBACK */}

        <Route
          path="/oauth/callback"
          element={
            <OAuthCallback />
          }
        />


        {/* EMAIL VERIFICATION */}

        <Route
          path="/verify-email"
          element={
            <VerifyEmail />
          }
        />


        {/* EVERYTHING ELSE */}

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