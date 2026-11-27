import React, { useEffect, useState } from "react";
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
  AlertCircle,
  Loader2,
} from "lucide-react";
import "./AdminSettings.css";
// ============================================================
// API
// ============================================================
const API_BASE = "http://127.0.0.1:8000/api";
// ============================================================
// SETTINGS SECTIONS
// ============================================================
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
// ============================================================
// DEFAULT SETTINGS
// ============================================================
const DEFAULT_SETTINGS = {
  general: {
    platform_name: "JobTrack",
    platform_description:
      "Career Assistant and Job Application Management Platform",
    support_email: "support@jobtrack.com",
  },
  user_management: {
    allow_new_registrations: true,
    activate_new_accounts: true,
    auto_apply_enabled: true,
  },
  subscriptions: {
    default_subscription_plan: "free",
  },
  gmail: {
    enable_gmail_integration: true,
  },
  notifications: {
    email_notifications: true,
    application_notifications: true,
    interview_notifications: true,
    system_notifications: true,
  },
  security: {
    session_timeout_hours: 8,
    maintenance_mode: false,
  },
  system: {
    created_at: null,
    updated_at: null,
  },
};
// ============================================================
// ADMIN SETTINGS
// ============================================================
function AdminSettings() {
  const [activeSection, setActiveSection] = useState("general");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  // ==========================================================
  // GET TOKEN
  // ==========================================================
  const getAccessToken = () => {
    return localStorage.getItem("access");
  };
  // ==========================================================
  // AUTH HEADERS
  // ==========================================================
  const getHeaders = () => {
    const token = getAccessToken();
    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  };
  // ==========================================================
  // LOAD SETTINGS
  // ==========================================================
  const loadSettings = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");
      setSaved(false);
      const response = await fetch(
        `${API_BASE}/admin/settings/`,
        {
          method: "GET",
          headers: getHeaders(),
        }
      );
      const data = await response.json();
      console.log("ADMIN SETTINGS STATUS:", response.status);
      console.log("ADMIN SETTINGS DATA:", data);
      if (!response.ok) {
        throw new Error(
          data?.detail ||
          data?.message ||
          "Failed to load admin settings."
        );
      }
      setSettings({
        general: {
          platform_name:
            data?.general?.platform_name ??
            DEFAULT_SETTINGS.general.platform_name,
          platform_description:
            data?.general?.platform_description ??
            DEFAULT_SETTINGS.general.platform_description,
          support_email:
            data?.general?.support_email ??
            DEFAULT_SETTINGS.general.support_email,
        },
        user_management: {
          allow_new_registrations:
            data?.user_management?.allow_new_registrations ??
            DEFAULT_SETTINGS.user_management.allow_new_registrations,
          activate_new_accounts:
            data?.user_management?.activate_new_accounts ??
            DEFAULT_SETTINGS.user_management.activate_new_accounts,
          auto_apply_enabled:
            data?.user_management?.auto_apply_enabled ??
            DEFAULT_SETTINGS.user_management.auto_apply_enabled,
        },
        subscriptions: {
          default_subscription_plan:
            data?.subscriptions?.default_subscription_plan ??
            DEFAULT_SETTINGS.subscriptions.default_subscription_plan,
        },
        gmail: {
          enable_gmail_integration:
            data?.gmail?.enable_gmail_integration ??
            DEFAULT_SETTINGS.gmail.enable_gmail_integration,
        },
        notifications: {
          email_notifications:
            data?.notifications?.email_notifications ??
            DEFAULT_SETTINGS.notifications.email_notifications,
          application_notifications:
            data?.notifications?.application_notifications ??
            DEFAULT_SETTINGS.notifications.application_notifications,
          interview_notifications:
            data?.notifications?.interview_notifications ??
            DEFAULT_SETTINGS.notifications.interview_notifications,
          system_notifications:
            data?.notifications?.system_notifications ??
            DEFAULT_SETTINGS.notifications.system_notifications,
        },
        security: {
          session_timeout_hours:
            data?.security?.session_timeout_hours ??
            DEFAULT_SETTINGS.security.session_timeout_hours,
          maintenance_mode:
            data?.security?.maintenance_mode ??
            DEFAULT_SETTINGS.security.maintenance_mode,
        },
        system: {
          created_at:
            data?.system?.created_at ?? null,
          updated_at:
            data?.system?.updated_at ?? null,
        },
      });
    } catch (err) {
      console.error("ADMIN SETTINGS ERROR:", err);
      setError(
        err.message ||
        "Unable to load admin settings."
      );
    } finally {
      setLoading(false);
    }
  };
  // ==========================================================
  // LOAD ON PAGE OPEN
  // ==========================================================
  useEffect(() => {
    loadSettings();
  }, []);
  // ==========================================================
  // UPDATE NESTED SETTING
  // ==========================================================
  const updateSetting = (
    section,
    key,
    value
  ) => {
    setSettings((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [key]: value,
      },
    }));
    setSaved(false);
    setMessage("");
    setError("");
  };
  // ==========================================================
  // SAVE SETTINGS
  // ==========================================================
  const handleSave = async () => {
    try {
      setSaving(true);
      setSaved(false);
      setError("");
      setMessage("");
      const response = await fetch(
        `${API_BASE}/admin/settings/`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify({
            general: {
              platform_name:
                settings.general.platform_name,
              platform_description:
                settings.general.platform_description,
              support_email:
                settings.general.support_email,
            },
            user_management: {
              allow_new_registrations:
                settings.user_management
                  .allow_new_registrations,
              activate_new_accounts:
                settings.user_management
                  .activate_new_accounts,
              auto_apply_enabled:
                settings.user_management
                  .auto_apply_enabled,
            },
            subscriptions: {
              default_subscription_plan:
                settings.subscriptions
                  .default_subscription_plan,
            },
            gmail: {
              enable_gmail_integration:
                settings.gmail
                  .enable_gmail_integration,
            },
            notifications: {
              email_notifications:
                settings.notifications
                  .email_notifications,
              application_notifications:
                settings.notifications
                  .application_notifications,
              interview_notifications:
                settings.notifications
                  .interview_notifications,
              system_notifications:
                settings.notifications
                  .system_notifications,
            },
            security: {
              session_timeout_hours:
                Number(
                  settings.security
                    .session_timeout_hours
                ),
              maintenance_mode:
                settings.security
                  .maintenance_mode,
            },
          }),
        }
      );
      const data = await response.json();
      console.log(
        "SAVE SETTINGS STATUS:",
        response.status
      );
      console.log(
        "SAVE SETTINGS DATA:",
        data
      );
      if (!response.ok) {
        throw new Error(
          data?.detail ||
          data?.message ||
          "Failed to save settings."
        );
      }
      setSaved(true);
      setMessage(
        data?.message ||
        "Settings updated successfully."
      );
      // Reload from database so UI always
      // reflects the actual saved values.
      await loadSettings();
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        setMessage("");
      }, 3000);
    } catch (err) {
      console.error(
        "SAVE SETTINGS ERROR:",
        err
      );
      setError(
        err.message ||
        "Unable to save settings."
      );
    } finally {
      setSaving(false);
    }
  };
  // ==========================================================
  // RESET
  // ==========================================================
  //
  // Reset means:
  // "Throw away unsaved frontend changes and
  // reload the values from Django database."
  //
  // It does NOT reset database values to defaults.
  //
  // ==========================================================
  const handleReset = async () => {
    await loadSettings();
  };
  // ==========================================================
  // GENERAL
  // ==========================================================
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
            value={
              settings.general.platform_name
            }
            onChange={(e) =>
              updateSetting(
                "general",
                "platform_name",
                e.target.value
              )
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
            value={
              settings.general
                .platform_description
            }
            onChange={(e) =>
              updateSetting(
                "general",
                "platform_description",
                e.target.value
              )
            }
            placeholder="Enter platform description"
          />
          <span>
            Description of the JobTrack platform.
          </span>
        </div>
        <div className="admin-form-group">
          <label>Support Email</label>
          <input
            type="email"
            value={
              settings.general.support_email
            }
            onChange={(e) =>
              updateSetting(
                "general",
                "support_email",
                e.target.value
              )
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
  // ==========================================================
  // USER MANAGEMENT
  // ==========================================================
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
          checked={
            settings.user_management
              .allow_new_registrations
          }
          onChange={(value) =>
            updateSetting(
              "user_management",
              "allow_new_registrations",
              value
            )
          }
        />
        <ToggleSetting
          title="Activate New Accounts"
          description="Newly registered accounts are active by default."
          checked={
            settings.user_management
              .activate_new_accounts
          }
          onChange={(value) =>
            updateSetting(
              "user_management",
              "activate_new_accounts",
              value
            )
          }
        />
        <ToggleSetting
          title="Enable Auto-Apply"
          description="Allow normal JobTrack users to use the AI Auto-Apply feature. Turning this off disables Auto-Apply platform-wide for users."
          checked={
            settings.user_management
              .auto_apply_enabled
          }
          onChange={(value) =>
            updateSetting(
              "user_management",
              "auto_apply_enabled",
              value
            )
          }
        />
      </div>
    </>
  );
  // ==========================================================
  // SUBSCRIPTIONS
  // ==========================================================
  const renderSubscriptions = () => (
    <>
      <SettingHeader
        title="Subscription Settings"
        description="Configure the default subscription behaviour for new users."
      />
      <div className="admin-settings-form">
        <div className="admin-form-group">
          <label>
            Default Subscription Plan
          </label>
          <select
            value={
              settings.subscriptions
                .default_subscription_plan
            }
            onChange={(e) =>
              updateSetting(
                "subscriptions",
                "default_subscription_plan",
                e.target.value
              )
            }
          >
            <option value="free">
              Free
            </option>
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
          <strong>
            Subscription plans
          </strong>
          <p>
            Pricing and Razorpay configuration will be
            managed separately from these platform settings.
          </p>
        </div>
      </div>
    </>
  );
  // ==========================================================
  // GMAIL
  // ==========================================================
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
          checked={
            settings.gmail
              .enable_gmail_integration
          }
          onChange={(value) =>
            updateSetting(
              "gmail",
              "enable_gmail_integration",
              value
            )
          }
        />
      </div>
      <div className="admin-status-card">
        <div className="admin-status-icon">
          <Mail size={22} />
        </div>
        <div>
          <strong>
            Gmail Integration
          </strong>
          <p>
            OAuth credentials and Google API configuration
            remain protected in the backend environment.
          </p>
        </div>
        <span className="admin-status-badge">
          <CheckCircle2 size={15} />
          Configured
        </span>
      </div>
    </>
  );
  // ==========================================================
  // NOTIFICATIONS
  // ==========================================================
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
          checked={
            settings.notifications
              .email_notifications
          }
          onChange={(value) =>
            updateSetting(
              "notifications",
              "email_notifications",
              value
            )
          }
        />
        <ToggleSetting
          title="Application Notifications"
          description="Notify users about application-related activity."
          checked={
            settings.notifications
              .application_notifications
          }
          onChange={(value) =>
            updateSetting(
              "notifications",
              "application_notifications",
              value
            )
          }
        />
        <ToggleSetting
          title="Interview Notifications"
          description="Notify users about upcoming interview activity."
          checked={
            settings.notifications
              .interview_notifications
          }
          onChange={(value) =>
            updateSetting(
              "notifications",
              "interview_notifications",
              value
            )
          }
        />
        <ToggleSetting
          title="System Notifications"
          description="Send important system and platform announcements."
          checked={
            settings.notifications
              .system_notifications
          }
          onChange={(value) =>
            updateSetting(
              "notifications",
              "system_notifications",
              value
            )
          }
        />
      </div>
    </>
  );
  // ==========================================================
  // SECURITY
  // ==========================================================
  const renderSecurity = () => (
    <>
      <SettingHeader
        title="Security"
        description="Manage basic security and session behaviour."
      />
      <div className="admin-settings-form">
        <div className="admin-form-group">
          <label>
            Session Timeout
          </label>
          <select
            value={
              settings.security
                .session_timeout_hours
            }
            onChange={(e) =>
              updateSetting(
                "security",
                "session_timeout_hours",
                Number(e.target.value)
              )
            }
          >
            <option value="1">
              1 hour
            </option>
            <option value="4">
              4 hours
            </option>
            <option value="8">
              8 hours
            </option>
            <option value="12">
              12 hours
            </option>
            <option value="24">
              24 hours
            </option>
          </select>
          <span>
            Controls how long an authenticated session remains valid.
          </span>
        </div>
      </div>
      <div className="admin-settings-options">
        <ToggleSetting
          title="Maintenance Mode"
          description="Temporarily restrict access while platform maintenance is being performed."
          checked={
            settings.security
              .maintenance_mode
          }
          onChange={(value) =>
            updateSetting(
              "security",
              "maintenance_mode",
              value
            )
          }
          danger
        />
      </div>
    </>
  );
  // ==========================================================
  // SYSTEM INFORMATION
  // ==========================================================
  const renderSystem = () => (
    <>
      <SettingHeader
        title="System Information"
        description="View information about the JobTrack platform."
      />
      <div className="admin-system-grid">
        <SystemInfo
          label="Platform"
          value={
            settings.general.platform_name
          }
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
          <strong>
            System configuration
          </strong>
          <p>
            Platform settings are stored in the Django
            database and managed through the admin settings API.
          </p>
        </div>
      </div>
      {settings.system.updated_at && (
        <div
          className="admin-system-last-updated"
          style={{
            marginTop: "20px",
            fontSize: "14px",
            opacity: 0.7,
          }}
        >
          Last updated:{" "}
          {new Date(
            settings.system.updated_at
          ).toLocaleString()}
        </div>
      )}
    </>
  );
  // ==========================================================
  // CONTENT
  // ==========================================================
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
  // ==========================================================
  // LOADING
  // ==========================================================
  if (loading) {
    return (
      <div className="admin-settings-page">
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <Loader2
            size={32}
            className="admin-settings-spinner"
          />
          <p>
            Loading platform settings...
          </p>
        </div>
      </div>
    );
  }
  // ==========================================================
  // PAGE
  // ==========================================================
  return (
    <div className="admin-settings-page">
      {/* ======================================================
          PAGE HEADER
          ====================================================== */}
      <div className="admin-settings-page-header">
        <div>
          <div className="admin-settings-eyebrow">
            <Settings size={17} />
            ADMINISTRATION
          </div>
          <h1>
            Settings
          </h1>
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
            disabled={loading || saving}
          >
            <RefreshCw size={17} />
            Reset
          </button>
          <button
            type="button"
            className="admin-save-button"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? (
              <Loader2
                size={17}
                className="admin-settings-spinner"
              />
            ) : (
              <Save size={17} />
            )}
            {saving
              ? "Saving..."
              : saved
              ? "Saved"
              : "Save Changes"}
          </button>
        </div>
      </div>
      {/* ======================================================
          ERROR
          ====================================================== */}
      {error && (
        <div
          className="admin-settings-alert error"
          style={{
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "14px 18px",
            borderRadius: "12px",
            background: "#fff1f2",
            color: "#dc2626",
            border: "1px solid #fecdd3",
          }}
        >
          <AlertCircle size={18} />
          <span>
            {error}
          </span>
        </div>
      )}
      {/* ======================================================
          SUCCESS
          ====================================================== */}
      {message && !error && (
        <div
          className="admin-settings-alert success"
          style={{
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "14px 18px",
            borderRadius: "12px",
            background: "#ecfdf5",
            color: "#059669",
            border: "1px solid #a7f3d0",
          }}
        >
          <CheckCircle2 size={18} />
          <span>
            {message}
          </span>
        </div>
      )}
      {/* ======================================================
          SETTINGS CONTENT
          ====================================================== */}
      <div className="admin-settings-layout">
        {/* ====================================================
            SIDEBAR
            ==================================================== */}
        <aside className="admin-settings-sidebar">
          <div className="admin-settings-sidebar-title">
            Settings
          </div>
          <nav>
            {SETTINGS_SECTIONS.map(
              ({
                id,
                label,
                icon: Icon,
              }) => (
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
                  <span>
                    {label}
                  </span>
                </button>
              )
            )}
          </nav>
        </aside>
        {/* ====================================================
            MAIN CONTENT
            ==================================================== */}
        <main className="admin-settings-content">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
// ============================================================
// SETTING HEADER
// ============================================================
function SettingHeader({
  title,
  description,
}) {
  return (
    <div className="admin-setting-header">
      <h2>
        {title}
      </h2>
      <p>
        {description}
      </p>
    </div>
  );
}
// ============================================================
// TOGGLE
// ============================================================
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
        <strong>
          {title}
        </strong>
        <p>
          {description}
        </p>
      </div>
      <button
        type="button"
        className={
          checked
            ? "admin-toggle active"
            : "admin-toggle"
        }
        onClick={() =>
          onChange(!checked)
        }
        aria-pressed={checked}
      >
        <span />
      </button>
    </div>
  );
}
// ============================================================
// SYSTEM INFO
// ============================================================
function SystemInfo({
  label,
  value,
}) {
  return (
    <div className="admin-system-card">
      <span>
        {label}
      </span>
      <strong>
        {value}
      </strong>
    </div>
  );
}
export default AdminSettings;
