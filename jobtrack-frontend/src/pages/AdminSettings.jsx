import React, { useState } from "react";
import {
  Settings,
  Users,
  Crown,
  Mail,
  Bell,
  ShieldCheck,
  Info,
  Save,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import "./AdminSettings.css";

const SETTINGS_SECTIONS = [
  {
    id: "general",
    label: "General",
    icon: Settings,
  },
  {
    id: "users",
    label: "User Management",
    icon: Users,
  },
  {
    id: "subscriptions",
    label: "Subscriptions",
    icon: Crown,
  },
  {
    id: "gmail",
    label: "Gmail Integration",
    icon: Mail,
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: Bell,
  },
  {
    id: "security",
    label: "Security",
    icon: ShieldCheck,
  },
  {
    id: "system",
    label: "System Information",
    icon: Info,
  },
];

function AdminSettings() {
  const [activeSection, setActiveSection] = useState("general");

  const [settings, setSettings] = useState({
    platformName: "JobTrack",
    platformDescription:
      "Career Assistant and Job Application Management Platform",
    supportEmail: "",
    allowRegistration: true,
    defaultAccountActive: true,
    defaultPlan: "free",
    gmailEnabled: true,
    emailNotifications: true,
    applicationNotifications: true,
    interviewNotifications: true,
    systemNotifications: true,
    maintenanceMode: false,
    sessionTimeout: "8",
  });

  const [saved, setSaved] = useState(false);

  const updateSetting = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSaved(false);
  };

  const handleSave = () => {
    // Temporary frontend save.
    // We will connect this to Django later.
    localStorage.setItem(
      "jobtrack_admin_settings",
      JSON.stringify(settings)
    );

    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 2500);
  };

  const handleReset = () => {
    setSettings({
      platformName: "JobTrack",
      platformDescription:
        "Career Assistant and Job Application Management Platform",
      supportEmail: "",
      allowRegistration: true,
      defaultAccountActive: true,
      defaultPlan: "free",
      gmailEnabled: true,
      emailNotifications: true,
      applicationNotifications: true,
      interviewNotifications: true,
      systemNotifications: true,
      maintenanceMode: false,
      sessionTimeout: "8",
    });

    setSaved(false);
  };

  const renderGeneral = () => (
    <>
      <SettingHeader
        title="General Settings"
        description="Manage the basic information and identity of your JobTrack platform."
      />

      <div className="admin-settings-form">
        <div className="admin-form-group">
          <label>Platform Name</label>
          <input
            type="text"
            value={settings.platformName}
            onChange={(e) =>
              updateSetting("platformName", e.target.value)
            }
            placeholder="JobTrack"
          />
          <span>
            The name displayed throughout the platform.
          </span>
        </div>

        <div className="admin-form-group">
          <label>Platform Description</label>
          <textarea
            rows="4"
            value={settings.platformDescription}
            onChange={(e) =>
              updateSetting(
                "platformDescription",
                e.target.value
              )
            }
            placeholder="Enter platform description"
          />
        </div>

        <div className="admin-form-group">
          <label>Support Email</label>
          <input
            type="email"
            value={settings.supportEmail}
            onChange={(e) =>
              updateSetting("supportEmail", e.target.value)
            }
            placeholder="support@jobtrack.com"
          />
          <span>
            Email address users can contact for support.
          </span>
        </div>
      </div>
    </>
  );

  const renderUsers = () => (
    <>
      <SettingHeader
        title="User Management"
        description="Control how user accounts are created and managed."
      />

      <div className="admin-settings-options">
        <ToggleSetting
          title="Allow New Registrations"
          description="Allow new users to create JobTrack accounts."
          checked={settings.allowRegistration}
          onChange={(value) =>
            updateSetting("allowRegistration", value)
          }
        />

        <ToggleSetting
          title="Activate New Accounts"
          description="Newly registered accounts are active by default."
          checked={settings.defaultAccountActive}
          onChange={(value) =>
            updateSetting("defaultAccountActive", value)
          }
        />
      </div>
    </>
  );

  const renderSubscriptions = () => (
    <>
      <SettingHeader
        title="Subscription Settings"
        description="Configure the default subscription behaviour for new users."
      />

      <div className="admin-settings-form">
        <div className="admin-form-group">
          <label>Default Subscription Plan</label>

          <select
            value={settings.defaultPlan}
            onChange={(e) =>
              updateSetting("defaultPlan", e.target.value)
            }
          >
            <option value="free">Free</option>
            <option value="premium_3">
              Premium - 3 Months
            </option>
            <option value="premium_6">
              Premium - 6 Months
            </option>
          </select>

          <span>
            Plan automatically assigned to newly created users.
          </span>
        </div>
      </div>

      <div className="admin-info-box">
        <Crown size={20} />

        <div>
          <strong>Subscription plans</strong>
          <p>
            Pricing and Razorpay configuration will be managed
            separately from these platform settings.
          </p>
        </div>
      </div>
    </>
  );

  const renderGmail = () => (
    <>
      <SettingHeader
        title="Gmail Integration"
        description="Control the Gmail integration available to JobTrack users."
      />

      <div className="admin-settings-options">
        <ToggleSetting
          title="Enable Gmail Integration"
          description="Allow users to connect their Gmail accounts."
          checked={settings.gmailEnabled}
          onChange={(value) =>
            updateSetting("gmailEnabled", value)
          }
        />
      </div>

      <div className="admin-status-card">
        <div className="admin-status-icon">
          <Mail size={22} />
        </div>

        <div>
          <strong>Gmail Integration</strong>
          <p>
            OAuth credentials and Google API configuration remain
            protected in the backend environment.
          </p>
        </div>

        <span className="admin-status-badge">
          <CheckCircle2 size={15} />
          Configured
        </span>
      </div>
    </>
  );

  const renderNotifications = () => (
    <>
      <SettingHeader
        title="Notifications"
        description="Choose which platform notifications are enabled."
      />

      <div className="admin-settings-options">
        <ToggleSetting
          title="Email Notifications"
          description="Send important platform notifications through email."
          checked={settings.emailNotifications}
          onChange={(value) =>
            updateSetting("emailNotifications", value)
          }
        />

        <ToggleSetting
          title="Application Notifications"
          description="Notify users about application-related activity."
          checked={settings.applicationNotifications}
          onChange={(value) =>
            updateSetting(
              "applicationNotifications",
              value
            )
          }
        />

        <ToggleSetting
          title="Interview Notifications"
          description="Notify users about upcoming interview activity."
          checked={settings.interviewNotifications}
          onChange={(value) =>
            updateSetting(
              "interviewNotifications",
              value
            )
          }
        />

        <ToggleSetting
          title="System Notifications"
          description="Send important system and platform announcements."
          checked={settings.systemNotifications}
          onChange={(value) =>
            updateSetting(
              "systemNotifications",
              value
            )
          }
        />
      </div>
    </>
  );

  const renderSecurity = () => (
    <>
      <SettingHeader
        title="Security"
        description="Manage basic security and session behaviour."
      />

      <div className="admin-settings-form">
        <div className="admin-form-group">
          <label>Session Timeout</label>

          <select
            value={settings.sessionTimeout}
            onChange={(e) =>
              updateSetting(
                "sessionTimeout",
                e.target.value
              )
            }
          >
            <option value="1">1 hour</option>
            <option value="4">4 hours</option>
            <option value="8">8 hours</option>
            <option value="12">12 hours</option>
            <option value="24">24 hours</option>
          </select>

          <span>
            Controls how long an authenticated session remains
            valid.
          </span>
        </div>
      </div>

      <div className="admin-settings-options">
        <ToggleSetting
          title="Maintenance Mode"
          description="Temporarily restrict access while platform maintenance is being performed."
          checked={settings.maintenanceMode}
          onChange={(value) =>
            updateSetting("maintenanceMode", value)
          }
          danger
        />
      </div>
    </>
  );

  const renderSystem = () => (
    <>
      <SettingHeader
        title="System Information"
        description="View information about the JobTrack platform."
      />

      <div className="admin-system-grid">
        <SystemInfo
          label="Platform"
          value="JobTrack"
        />

        <SystemInfo
          label="Frontend"
          value="React + Vite"
        />

        <SystemInfo
          label="Backend"
          value="Django REST Framework"
        />

        <SystemInfo
          label="Database"
          value="Connected"
        />

        <SystemInfo
          label="Authentication"
          value="JWT"
        />

        <SystemInfo
          label="Environment"
          value="Development"
        />
      </div>

      <div className="admin-info-box">
        <Info size={20} />

        <div>
          <strong>System configuration</strong>
          <p>
            API version, database health and server status can
            later be connected to your Django backend.
          </p>
        </div>
      </div>
    </>
  );

  const renderContent = () => {
    switch (activeSection) {
      case "users":
        return renderUsers();

      case "subscriptions":
        return renderSubscriptions();

      case "gmail":
        return renderGmail();

      case "notifications":
        return renderNotifications();

      case "security":
        return renderSecurity();

      case "system":
        return renderSystem();

      default:
        return renderGeneral();
    }
  };

  return (
    <div className="admin-settings-page">
      {/* PAGE HEADER */}

      <div className="admin-settings-page-header">
        <div>
          <div className="admin-settings-eyebrow">
            <Settings size={17} />
            ADMINISTRATION
          </div>

          <h1>Settings</h1>

          <p>
            Manage JobTrack platform configuration and
            administration preferences.
          </p>
        </div>

        <div className="admin-settings-header-actions">
          <button
            type="button"
            className="admin-reset-button"
            onClick={handleReset}
          >
            <RefreshCw size={17} />
            Reset
          </button>

          <button
            type="button"
            className="admin-save-button"
            onClick={handleSave}
          >
            <Save size={17} />

            {saved ? "Saved" : "Save Changes"}
          </button>
        </div>
      </div>

      {/* SETTINGS CONTENT */}

      <div className="admin-settings-layout">
        {/* SIDEBAR */}

        <aside className="admin-settings-sidebar">
          <div className="admin-settings-sidebar-title">
            Settings
          </div>

          <nav>
            {SETTINGS_SECTIONS.map(
              ({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={
                    activeSection === id
                      ? "admin-settings-nav active"
                      : "admin-settings-nav"
                  }
                  onClick={() =>
                    setActiveSection(id)
                  }
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </button>
              )
            )}
          </nav>
        </aside>

        {/* MAIN SETTINGS CARD */}

        <main className="admin-settings-content">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

/* ============================================================
   SMALL COMPONENTS
   ============================================================ */

function SettingHeader({ title, description }) {
  return (
    <div className="admin-setting-header">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function ToggleSetting({
  title,
  description,
  checked,
  onChange,
  danger = false,
}) {
  return (
    <div
      className={
        danger
          ? "admin-toggle-setting danger"
          : "admin-toggle-setting"
      }
    >
      <div>
        <strong>{title}</strong>
        <p>{description}</p>
      </div>

      <button
        type="button"
        className={
          checked
            ? "admin-toggle active"
            : "admin-toggle"
        }
        onClick={() => onChange(!checked)}
        aria-pressed={checked}
      >
        <span />
      </button>
    </div>
  );
}

function SystemInfo({ label, value }) {
  return (
    <div className="admin-system-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default AdminSettings;