import { useState, useEffect } from "react";
import {
  Sun,
  Moon,
  Bell,
  Link2,
  CheckCircle2,
} from "lucide-react";
import client from "../api/client";

const TABS = [
  {
    key: "appearance",
    label: "Appearance",
  },
  {
    key: "notifications",
    label: "Notifications",
  },
  {
    key: "integrations",
    label: "Integrations",
  },
];

function Settings({ onConnectGmail }) {

  /* =========================================================
     GET TAB FROM URL
     ========================================================= */

  const getTabFromURL = () => {
    const params = new URLSearchParams(
      window.location.search
    );

    const urlTab = params.get("tab");

    const validTab = TABS.some(
      (tab) => tab.key === urlTab
    );

    return validTab
      ? urlTab
      : "appearance";
  };


  /* =========================================================
     STATE
     ========================================================= */

  const [tab, setTab] = useState(
    getTabFromURL()
  );


  const [theme, setTheme] = useState(
    () =>
      localStorage.getItem("theme") ||
      "light"
  );


  const [prefs, setPrefs] = useState(() => {
    try {
      return (
        JSON.parse(
          localStorage.getItem(
            "notificationPrefs"
          )
        ) || {
          emailAlerts: true,
          interviewPrep: true,
        }
      );
    } catch {
      return {
        emailAlerts: true,
        interviewPrep: true,
      };
    }
  });


  const [gmailConnected, setGmailConnected] =
    useState(false);

  const [gmailEmail, setGmailEmail] =
    useState("");


  /* =========================================================
     THEME
     ========================================================= */

  useEffect(() => {
    const currentAttr = document.documentElement.getAttribute("data-theme");
    if (currentAttr !== theme) {
      document.documentElement.setAttribute(
        "data-theme",
        theme
      );
    }

    if (localStorage.getItem("theme") !== theme) {
      localStorage.setItem(
        "theme",
        theme
      );
    }

    document.dispatchEvent(
      new CustomEvent("jobtrack-theme-change", {
        detail: theme,
      })
    );
  }, [theme]);


  useEffect(() => {
    const syncTheme = (val) => {
      const active =
        val ||
        document.documentElement.getAttribute("data-theme") ||
        localStorage.getItem("theme") ||
        "light";
      setTheme((prev) => (prev !== active ? active : prev));
    };

    const handleThemeChange = (event) => {
      if (event?.detail === "dark" || event?.detail === "light") {
        syncTheme(event.detail);
      }
    };

    const handleStorage = (event) => {
      if (
        event.key === "theme" &&
        (event.newValue === "dark" || event.newValue === "light")
      ) {
        syncTheme(event.newValue);
      }
    };

    document.addEventListener(
      "jobtrack-theme-change",
      handleThemeChange
    );
    window.addEventListener("storage", handleStorage);

    const observer = new MutationObserver(() => {
      const current = document.documentElement.getAttribute("data-theme");
      if (current === "dark" || current === "light") {
        syncTheme(current);
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      document.removeEventListener(
        "jobtrack-theme-change",
        handleThemeChange
      );
      window.removeEventListener("storage", handleStorage);
      observer.disconnect();
    };
  }, []);


  /* =========================================================
     NOTIFICATION PREFERENCES
     ========================================================= */

  useEffect(() => {
    localStorage.setItem(
      "notificationPrefs",
      JSON.stringify(prefs)
    );
  }, [prefs]);


  /* =========================================================
     GMAIL STATUS
     ========================================================= */

  useEffect(() => {
    client
      .get("/gmail/history/")
      .then((res) => {
        setGmailConnected(
          !!res.data.connected
        );

        setGmailEmail(
          res.data.email || ""
        );
      })
      .catch(() => {
        setGmailConnected(false);
        setGmailEmail("");
      });
  }, []);


  /* =========================================================
     HANDLE TAB CHANGE
     ========================================================= */

  const handleTabChange = (newTab) => {

    setTab(newTab);

    const url = new URL(
      window.location.href
    );

    url.searchParams.set(
      "tab",
      newTab
    );

    window.history.replaceState(
      {},
      "",
      url
    );
  };


  /* =========================================================
     HANDLE BROWSER BACK/FORWARD
     ========================================================= */

  useEffect(() => {

    const handlePopState = () => {
      setTab(getTabFromURL());
    };

    window.addEventListener(
      "popstate",
      handlePopState
    );

    return () => {
      window.removeEventListener(
        "popstate",
        handlePopState
      );
    };

  }, []);


  /* =========================================================
     TOGGLE NOTIFICATION
     ========================================================= */

  const togglePref = (key) => {
    setPrefs((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };


  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <div className="page">

      {/* =====================================================
          HEADER
          ===================================================== */}

      <div className="topbar">
        <h1>Settings</h1>
      </div>


      <div className="settings-layout">

        {/* ===================================================
            SETTINGS TABS
            =================================================== */}

        <div className="settings-tabs">

          {TABS.map((item) => (

            <button
              key={item.key}
              type="button"
              className={
                `settings-tab ${
                  tab === item.key
                    ? "settings-tab-active"
                    : ""
                }`
              }
              onClick={() =>
                handleTabChange(
                  item.key
                )
              }
            >
              {item.label}
            </button>

          ))}

        </div>


        {/* ===================================================
            SETTINGS CONTENT
            =================================================== */}

        <div className="settings-content">


          {/* =================================================
              APPEARANCE
              ================================================= */}

          {tab === "appearance" && (

            <div className="card mt-0">

              <h3>
                Appearance
              </h3>


              <div className="settings-row">

                <div>

                  <div className="settings-row-title">

                    {theme === "dark" ? (
                      <Moon size={15} />
                    ) : (
                      <Sun size={15} />
                    )}

                    Theme

                  </div>


                  <div className="settings-row-sub">

                    {theme === "dark"
                      ? "Dark mode is on"
                      : "Light mode is on"}

                  </div>

                </div>


                <label className="toggle">

                  <input
                    type="checkbox"
                    checked={
                      theme === "dark"
                    }
                    onChange={() =>
                      setTheme(
                        theme === "dark"
                          ? "light"
                          : "dark"
                      )
                    }
                  />

                  <span className="track" />

                </label>

              </div>

            </div>
          )}


          {/* =================================================
              NOTIFICATIONS
              ================================================= */}

          {tab === "notifications" && (

            <div className="card mt-0">

              <h3>
                <Bell size={15} />
                Notifications
              </h3>


              {/* EMAIL ALERTS */}

              <div className="settings-row">

                <div>

                  <div className="settings-row-title">
                    Email Alerts
                  </div>

                  <div className="settings-row-sub">
                    New job match notifications
                  </div>

                </div>


                <label className="toggle">

                  <input
                    type="checkbox"
                    checked={
                      prefs.emailAlerts
                    }
                    onChange={() =>
                      togglePref(
                        "emailAlerts"
                      )
                    }
                  />

                  <span className="track" />

                </label>

              </div>


              {/* INTERVIEW PREP */}

              <div className="settings-row">

                <div>

                  <div className="settings-row-title">
                    Interview Prep Reminders
                  </div>

                  <div className="settings-row-sub">
                    Alerts before scheduled
                    interviews
                  </div>

                </div>


                <label className="toggle">

                  <input
                    type="checkbox"
                    checked={
                      prefs.interviewPrep
                    }
                    onChange={() =>
                      togglePref(
                        "interviewPrep"
                      )
                    }
                  />

                  <span className="track" />

                </label>

              </div>


              <p className="settings-note">
                Saved on this device.
                Synced notification
                settings aren't available
                yet.
              </p>

            </div>
          )}


          {/* =================================================
              INTEGRATIONS
              ================================================= */}

          {tab === "integrations" && (

            <div className="card mt-0">

              <h3>
                <Link2 size={15} />
                Integrations
              </h3>


              <div className="settings-row">

                <div>

                  <div className="settings-row-title">
                    Gmail
                  </div>


                  <div className="settings-row-sub">

                    {gmailConnected
                      ? gmailEmail
                      : "Not connected"}

                  </div>

                </div>


                {gmailConnected ? (

                  <span className="badge badge-green">

                    <CheckCircle2
                      size={12}
                    />

                    Connected

                  </span>

                ) : (

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={
                      onConnectGmail
                    }
                  >
                    Connect
                  </button>

                )}

              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}

export default Settings;