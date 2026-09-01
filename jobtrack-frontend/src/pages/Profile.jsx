import { useEffect, useRef, useState } from "react";
import {
  User,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Edit3,
  KeyRound,
  ChevronRight,
} from "lucide-react";
import client from "../api/client";

function Profile() {
  const [profile, setProfile] = useState(null);

  const [profilePhoto, setProfilePhoto] = useState(() =>
    localStorage.getItem("jobtrack_profile_photo") || ""
  );

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showRemovePhotoModal, setShowRemovePhotoModal] = useState(false);
  const profileMenuRef = useRef(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const [email, setEmail] = useState("");
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [pwError, setPwError] = useState("");
  const [pwSaved, setPwSaved] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  /* ============================================================
     PROFILE PHOTO
  ============================================================ */

  const handleProfilePhotoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      window.alert("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      window.alert("Please select an image smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const maxDimension = 800;
        let width = image.naturalWidth;
        let height = image.naturalHeight;

        if (width > maxDimension || height > maxDimension) {
          const scale = Math.min(
            maxDimension / width,
            maxDimension / height
          );

          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");

        if (!context) {
          window.alert("Unable to process this image.");
          return;
        }

        context.drawImage(image, 0, 0, width, height);

        const compressedImage = canvas.toDataURL("image/jpeg", 0.82);

        try {
          localStorage.setItem(
            "jobtrack_profile_photo",
            compressedImage
          );

          const currentUser = JSON.parse(
            localStorage.getItem("user") || "{}"
          );

          localStorage.setItem(
            "user",
            JSON.stringify({
              ...currentUser,
              profile_photo: compressedImage,
            })
          );

          setProfilePhoto(compressedImage);

          window.dispatchEvent(
            new CustomEvent("jobtrack-profile-photo-change", {
              detail: compressedImage,
            })
          );
        } catch (error) {
          console.error("Profile photo upload failed:", error);
          window.alert(
            "Unable to save this image. Please choose a smaller photo."
          );
        }
      };

      image.onerror = () => {
        window.alert(
          "Unable to process this image. Please try another photo."
        );
      };

      image.src = reader.result;
    };

    reader.onerror = () => {
      window.alert("Unable to read this image. Please try again.");
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleRemoveProfilePhoto = () => {
    if (!profilePhoto) {
      setShowProfileMenu(false);
      return;
    }

    setShowProfileMenu(false);
    setShowRemovePhotoModal(true);
  };

  const confirmRemoveProfilePhoto = () => {
    localStorage.removeItem("jobtrack_profile_photo");

    try {
      const currentUser = JSON.parse(
        localStorage.getItem("user") || "{}"
      );

      const updatedUser = { ...currentUser };
      delete updatedUser.profile_photo;

      localStorage.setItem(
        "user",
        JSON.stringify(updatedUser)
      );
    } catch (error) {
      console.error("Unable to update saved user data:", error);
    }

    setProfilePhoto("");
    setShowProfileMenu(false);
    setShowRemovePhotoModal(false);

    window.dispatchEvent(
      new CustomEvent("jobtrack-profile-photo-change", {
        detail: "",
      })
    );
  };

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener("mousedown", handleDocumentClick);

    return () => {
      document.removeEventListener("mousedown", handleDocumentClick);
    };
  }, []);

  useEffect(() => {
    if (!showRemovePhotoModal) {
      return;
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowRemovePhotoModal(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showRemovePhotoModal]);

  /* ============================================================
     LOAD PROFILE
  ============================================================ */

  useEffect(() => {
    client
      .get("/profile/")
      .then((res) => {
        setProfile(res.data);

        setFirstName(res.data.first_name || "");
        setLastName(res.data.last_name || "");
        setPhone(res.data.phone_number || "");
        setEmail(res.data.email || "");
      })
      .catch(() => {
        setError("Could not load profile.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  /* ============================================================
     SAVE PERSONAL INFORMATION
  ============================================================ */

  const handleSaveProfile = (e) => {
    e.preventDefault();

    setError("");
    setSaved(false);
    setSaving(true);

    client
      .patch("/profile/", {
        first_name: firstName,
        last_name: lastName,
        phone_number: phone,
      })
      .then((res) => {
        if (res.data) {
          setProfile((prev) => ({
            ...prev,
            ...res.data,
          }));

          // Keep the navbar/topbar user information in sync.
          // Profile.jsx updates the backend, localStorage, and then
          // notifies Topbar.jsx so the displayed name changes immediately.
          try {
            const currentUser = JSON.parse(
              localStorage.getItem("user") || "{}"
            );

            const updatedUser = {
              ...currentUser,
              ...res.data,
              first_name: res.data.first_name ?? firstName,
              last_name: res.data.last_name ?? lastName,
            };

            const displayName =
              updatedUser.first_name || updatedUser.last_name
                ? `${updatedUser.first_name || ""} ${
                    updatedUser.last_name || ""
                  }`.trim()
                : updatedUser.username || updatedUser.email || "User";

            updatedUser.name = displayName;

            localStorage.setItem(
              "user",
              JSON.stringify(updatedUser)
            );

            window.dispatchEvent(
              new CustomEvent("jobtrack-user-change", {
                detail: updatedUser,
              })
            );
          } catch (storageError) {
            console.error(
              "Unable to update saved user data:",
              storageError
            );
          }
        }

        setSaved(true);
      })
      .catch(() => {
        setError("Could not update profile.");
      })
      .finally(() => {
        setSaving(false);
      });
  };

  /* ============================================================
     SAVE EMAIL
  ============================================================ */

  const handleSaveEmail = (e) => {
    e.preventDefault();

    setEmailError("");
    setEmailSaved(false);
    setEmailSaving(true);

    client
      .patch("/profile/", {
        email,
      })
      .then((res) => {
        if (res.data) {
          setProfile((prev) => ({
            ...prev,
            ...res.data,
          }));

          // Keep the navbar/topbar email and user data in sync.
          try {
            const currentUser = JSON.parse(
              localStorage.getItem("user") || "{}"
            );

            const updatedUser = {
              ...currentUser,
              ...res.data,
              email: res.data.email ?? email,
            };

            const displayName =
              updatedUser.first_name || updatedUser.last_name
                ? `${updatedUser.first_name || ""} ${
                    updatedUser.last_name || ""
                  }`.trim()
                : updatedUser.username || updatedUser.email || "User";

            updatedUser.name = displayName;

            localStorage.setItem(
              "user",
              JSON.stringify(updatedUser)
            );

            window.dispatchEvent(
              new CustomEvent("jobtrack-user-change", {
                detail: updatedUser,
              })
            );
          } catch (storageError) {
            console.error(
              "Unable to update saved user data:",
              storageError
            );
          }
        }

        setEmailSaved(true);
      })
      .catch(() => {
        setEmailError("Could not update email.");
      })
      .finally(() => {
        setEmailSaving(false);
      });
  };

  /* ============================================================
     CHANGE PASSWORD
  ============================================================ */

  const handleChangePassword = (e) => {
    e.preventDefault();

    setPwError("");
    setPwSaved(false);

    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }

    setPwSaving(true);

    client
      .post("/profile/change-password/", {
        current_password: currentPassword,
        new_password: newPassword,
      })
      .then(() => {
        setPwSaved(true);

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      })
      .catch(() => {
        setPwError(
          "Could not change password. Check your current password."
        );
      })
      .finally(() => {
        setPwSaving(false);
      });
  };

  /* ============================================================
     USER DISPLAY DATA
  ============================================================ */

  const initials =
    `${firstName?.[0] || ""}${lastName?.[0] || ""}`.trim() ||
    email?.[0]?.toUpperCase() ||
    "?";

  const fullName =
    firstName || lastName
      ? `${firstName} ${lastName}`.trim()
      : "Your Profile";

  /* ============================================================
     LOADING
  ============================================================ */

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-[3px] border-[#dfe5e3] border-t-[#0f9f8f] animate-spin" />

          <p className="text-sm text-[#69736f]">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  /* ============================================================
     ERROR
  ============================================================ */

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center px-6">
        <div className="bg-white border border-[#e6e9e8] rounded-2xl p-8 text-center max-w-md shadow-[0_10px_35px_rgba(20,30,28,0.06)]">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#fff2f1] flex items-center justify-center mb-4">
            <AlertCircle size={22} className="text-[#d92d20]" />
          </div>

          <h2 className="text-lg font-semibold text-[#17201f]">
            Unable to load profile
          </h2>

          <p className="text-sm text-[#737c79] mt-2">
            {error}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#17201f]">

      {/* ============================================================
          PAGE
      ============================================================ */}

      <main className="max-w-[1180px] mx-auto px-5 md:px-8 py-8 md:py-10">

        {/* ============================================================
            PAGE HEADER
        ============================================================ */}

        <div className="mb-8">

          <div className="flex items-center gap-2 text-[#0f8f81] mb-3">
            <User size={16} />

            <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
              Account
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">

            <div>
              <h1 className="text-[32px] md:text-[40px] font-semibold tracking-[-0.035em] text-[#151918]">
                Profile settings
              </h1>

              <p className="mt-2 text-[14px] md:text-[15px] text-[#69736f]">
                Manage your personal information and account security.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 self-start md:self-auto px-3 py-2 rounded-lg bg-white border border-[#e2e7e5]">
              <span className="w-2 h-2 rounded-full bg-[#14b8a6]" />

              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#47716b]">
                Account active
              </span>
            </div>

          </div>
        </div>

        {/* ============================================================
            PROFILE HERO
        ============================================================ */}

        <section className="relative overflow-visible rounded-2xl border border-[#dfe5e3] bg-white shadow-[0_8px_30px_rgba(25,35,32,0.05)] mb-7">

          {/* Decorative top */}
          <div className="h-[92px] bg-gradient-to-r from-[#eaf8f5] via-[#f4f5fc] to-[#f0ebfb]" />

          <div className="px-6 md:px-8 pb-7">

            <div className="flex flex-col md:flex-row md:items-end gap-5 -mt-10">

              {/* Avatar */}

              <div
                ref={profileMenuRef}
                className="relative shrink-0"
              >

                <label
                  className="relative block w-[88px] h-[88px] rounded-2xl cursor-pointer group"
                  title="Update profile photo"
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    className="sr-only"
                    onChange={handleProfilePhotoChange}
                  />

                  <div className="w-[88px] h-[88px] rounded-2xl bg-gradient-to-br from-[#14b8a6] to-[#6d28d9] border-[4px] border-white shadow-[0_8px_25px_rgba(20,30,28,0.14)] flex items-center justify-center overflow-hidden">
                    {profilePhoto ? (
                      <img
                        src={profilePhoto}
                        alt={`${fullName} profile`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[28px] font-bold text-white tracking-tight">
                        {initials.toUpperCase()}
                      </span>
                    )}

                    <span className="absolute inset-0 rounded-2xl bg-black/45 text-white text-[10px] font-semibold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      Change photo
                    </span>
                  </div>
                </label>

                {/* Edit button replaces the old green status dot. */}
                <button
                  type="button"
                  onClick={() =>
                    setShowProfileMenu((previous) => !previous)
                  }
                  className="absolute bottom-[-3px] right-[-3px] w-7 h-7 rounded-full bg-white border border-[#dfe5e3] text-[#303936] flex items-center justify-center shadow-[0_3px_10px_rgba(20,30,28,0.14)] hover:bg-[#f2faf8] hover:text-[#0f8f81] hover:border-[#14b8a6] transition-all z-10"
                  aria-label="Edit profile photo"
                  aria-haspopup="menu"
                  aria-expanded={showProfileMenu}
                >
                  <Edit3 size={13} />
                </button>

                {showProfileMenu && (
                  <div
                    role="menu"
                    className="absolute left-0 top-[calc(100%+10px)] z-50 w-48 rounded-xl border border-[#dfe5e3] bg-white p-1.5 shadow-[0_12px_35px_rgba(20,30,28,0.14)]"
                  >
                    <label
                      role="menuitem"
                      className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-[12px] font-semibold text-[#303936] hover:bg-[#f2faf8] hover:text-[#0f8f81] cursor-pointer transition-colors"
                    >
                      <Edit3 size={14} />
                      <span>Edit profile</span>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        className="sr-only"
                        onChange={(event) => {
                          handleProfilePhotoChange(event);
                          setShowProfileMenu(false);
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleRemoveProfilePhoto}
                      disabled={!profilePhoto}
                      className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-[12px] font-semibold text-[#d92d20] hover:bg-[#fff2f1] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span className="text-[15px] leading-none">×</span>
                      <span>Remove profile</span>
                    </button>
                  </div>
                )}

              </div>

              {/* User */}

              <div className="flex-1 min-w-0">

                <div
                  role="heading"
                  aria-level="2"
                  className="text-[24px] font-semibold tracking-[-0.02em] truncate"
                  style={{ color: "#151918" }}
                >
                  {fullName}
                </div>

                <p className="text-[14px] text-[#707a77] mt-1 truncate">
                  {email}
                </p>

                <div className="flex flex-wrap gap-2 mt-3">

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#edf9f7] border border-[#d1eee9] text-[#087f72] text-[10px] font-bold uppercase tracking-[0.08em]">
                    <ShieldCheck size={12} />
                    Verified
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#f3f0fb] border border-[#e5def6] text-[#6941a5] text-[10px] font-bold uppercase tracking-[0.08em]">
                    JobTrack member
                  </span>

                </div>

              </div>



            </div>

          </div>
        </section>

        {/* ============================================================
            CONTENT GRID
        ============================================================ */}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-7">

          {/* ==========================================================
              LEFT
          ========================================================== */}

          <div className="space-y-6">

            {/* ========================================================
                PERSONAL INFORMATION
            ======================================================== */}

            <section className="bg-white border border-[#dfe5e3] rounded-2xl shadow-[0_5px_22px_rgba(25,35,32,0.04)] overflow-hidden">

              <SectionHeader
                icon={<User size={17} />}
                title="Personal information"
                description="Update the name and contact details associated with your account."
              />

              <form
                onSubmit={handleSaveProfile}
                className="p-6 md:p-7"
              >

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                  <ProfileInput
                    label="First name"
                    value={firstName}
                    onChange={setFirstName}
                    placeholder="Enter first name"
                  />

                  <ProfileInput
                    label="Last name"
                    value={lastName}
                    onChange={setLastName}
                    placeholder="Enter last name"
                  />

                </div>

                <div className="mt-5">

                  <label className="flex items-center gap-1.5 text-[12px] font-semibold text-[#303936] mb-2">
                    <Phone size={13} className="text-[#78837f]" />
                    Contact number
                  </label>

                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 bg-[#f8faf9] border border-[#dfe5e3] rounded-xl px-4 text-[14px] text-[#17201f] placeholder:text-[#a1aaa7] outline-none focus:bg-white focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/10 transition-all"
                  />

                </div>

                {error && (
                  <div className="mt-5">
                    <StatusMessage
                      type="error"
                      message={error}
                    />
                  </div>
                )}

                {saved && (
                  <div className="mt-5">
                    <StatusMessage
                      type="success"
                      message="Your profile has been updated successfully."
                    />
                  </div>
                )}

                <div className="flex justify-end mt-6 pt-5 border-t border-[#edf0ef]">

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 min-w-[145px] h-11 px-5 rounded-xl bg-[#17201f] text-white text-[12px] font-semibold hover:bg-[#0f9183] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Edit3 size={14} />

                    {saving ? "Saving..." : "Save changes"}
                  </button>

                </div>

              </form>

            </section>

            {/* ========================================================
                EMAIL
            ======================================================== */}

            <section className="bg-white border border-[#dfe5e3] rounded-2xl shadow-[0_5px_22px_rgba(25,35,32,0.04)] overflow-hidden">

              <SectionHeader
                icon={<Mail size={17} />}
                title="Email address"
                description="Use this address for account communication and notifications."
                purple
              />

              <form
                onSubmit={handleSaveEmail}
                className="p-6 md:p-7"
              >

                <label className="text-[12px] font-semibold text-[#303936] mb-2 block">
                  Email address
                </label>

                <div className="relative">

                  <Mail
                    size={16}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#87918e]"
                  />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 bg-[#f8faf9] border border-[#dfe5e3] rounded-xl pl-11 pr-4 text-[14px] text-[#17201f] outline-none focus:bg-white focus:border-[#6d28d9] focus:ring-4 focus:ring-[#6d28d9]/10 transition-all"
                  />

                </div>

                {emailError && (
                  <div className="mt-5">
                    <StatusMessage
                      type="error"
                      message={emailError}
                    />
                  </div>
                )}

                {emailSaved && (
                  <div className="mt-5">
                    <StatusMessage
                      type="success"
                      message="Your email address has been updated."
                    />
                  </div>
                )}

                <div className="flex justify-end mt-6 pt-5 border-t border-[#edf0ef]">

                  <button
                    type="submit"
                    disabled={emailSaving}
                    className="inline-flex items-center justify-center gap-2 min-w-[145px] h-11 px-5 rounded-xl border border-[#d8d2eb] bg-white text-[#62449b] text-[12px] font-semibold hover:bg-[#f7f4fc] transition-all disabled:opacity-60"
                  >
                    <Mail size={14} />

                    {emailSaving ? "Updating..." : "Update email"}
                  </button>

                </div>

              </form>

            </section>

            {/* ========================================================
                SECURITY
            ======================================================== */}

            <section className="bg-white border border-[#dfe5e3] rounded-2xl shadow-[0_5px_22px_rgba(25,35,32,0.04)] overflow-hidden">

              <SectionHeader
                icon={<Lock size={17} />}
                title="Password & security"
                description="Change your password regularly to keep your account protected."
              />

              <form
                onSubmit={handleChangePassword}
                className="p-6 md:p-7"
              >

                <PasswordInput
                  label="Current password"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">

                  <PasswordInput
                    label="New password"
                    value={newPassword}
                    onChange={setNewPassword}
                  />

                  <PasswordInput
                    label="Confirm new password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                  />

                </div>

                {/* Password requirement */}

                <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#f7f9f8] border border-[#e4e9e7] px-4 py-3">

                  <KeyRound
                    size={15}
                    className="text-[#65736f] mt-0.5 shrink-0"
                  />

                  <div>

                    <p className="text-[12px] font-semibold text-[#394441]">
                      Password requirement
                    </p>

                    <p className="text-[11px] text-[#7b8683] mt-0.5">
                      Your password must contain at least 8 characters.
                    </p>

                  </div>

                </div>

                {pwError && (
                  <div className="mt-5">
                    <StatusMessage
                      type="error"
                      message={pwError}
                    />
                  </div>
                )}

                {pwSaved && (
                  <div className="mt-5">
                    <StatusMessage
                      type="success"
                      message="Your password has been changed successfully."
                    />
                  </div>
                )}

                <div className="flex justify-end mt-6 pt-5 border-t border-[#edf0ef]">

                  <button
                    type="submit"
                    disabled={pwSaving}
                    className="inline-flex items-center justify-center gap-2 min-w-[155px] h-11 px-5 rounded-xl bg-[#17201f] text-white text-[12px] font-semibold hover:bg-[#0f9183] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Lock size={14} />

                    {pwSaving
                      ? "Updating..."
                      : "Change password"}
                  </button>

                </div>

              </form>

            </section>

          </div>

          {/* ==========================================================
              RIGHT SIDEBAR
          ========================================================== */}

          <aside className="space-y-5">

            {/* ACCOUNT OVERVIEW */}

            <section className="bg-white border border-[#dfe5e3] rounded-2xl p-5 shadow-[0_5px_22px_rgba(25,35,32,0.04)]">

              <div className="flex items-center justify-between mb-5">

                <h3 className="text-[14px] font-semibold text-[#202725]">
                  Account overview
                </h3>

                <ShieldCheck
                  size={16}
                  className="text-[#0f9183]"
                />

              </div>

              <div className="space-y-4">

                <OverviewRow
                  label="Account status"
                  value="Active"
                  green
                />

                <OverviewRow
                  label="Email"
                  value="Verified"
                  green
                />

                <OverviewRow
                  label="Profile"
                  value="Personal"
                />

              </div>

            </section>

            {/* SECURITY CARD */}

            <section className="rounded-2xl bg-[#17201f] text-white p-6 shadow-[0_12px_35px_rgba(20,30,28,0.14)]">

              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center mb-5">

                <Lock
                  size={18}
                  className="text-[#5eead4]"
                />

              </div>

              <h3 className="text-[17px] font-semibold">
                Keep your account secure
              </h3>

              <p className="text-[12px] text-white/60 leading-5 mt-2">
                Use a strong password and keep your account information
                up to date.
              </p>

              <div className="mt-5 flex items-center gap-2 text-[11px] text-[#a7f3d0] font-medium">
                <CheckCircle2 size={14} />
                Security settings available
              </div>

            </section>

            {/* HELP */}

            <section className="bg-white border border-[#dfe5e3] rounded-2xl p-5">

              <p className="text-[10px] uppercase tracking-[0.13em] font-bold text-[#88928f]">
                Account settings
              </p>

              <h3 className="text-[15px] font-semibold mt-2">
                Everything in one place
              </h3>

              <p className="text-[12px] text-[#78837f] leading-5 mt-2">
                Update your personal information, email and password
                whenever you need.
              </p>

              <div className="mt-4 flex items-center gap-1 text-[11px] font-semibold text-[#0f8175]">
                <span>Manage your account</span>
                <ChevronRight size={13} />
              </div>

            </section>

          </aside>

        </div>

        {/* ============================================================
            FOOTER
        ============================================================ */}

        <div className="flex items-center justify-center gap-2 mt-8 text-[10px] uppercase tracking-[0.12em] text-[#9aa3a0]">

          <ShieldCheck size={13} />

          Your account information is protected

        </div>



      {showRemovePhotoModal && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 px-5 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-profile-photo-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowRemovePhotoModal(false);
            }
          }}
        >
          <div className="w-full max-w-[420px] rounded-2xl border border-[#dfe5e3] bg-white p-6 shadow-[0_24px_70px_rgba(15,25,22,0.24)]">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff2f1] text-[#d92d20]">
                <AlertCircle size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <h2
                  id="remove-profile-photo-title"
                  className="text-[17px] font-semibold text-[#17201f]"
                >
                  Remove profile photo?
                </h2>

                <p className="mt-2 text-[13px] leading-5 text-[#69736f]">
                  Your current profile photo will be removed from your
                  profile and navbar.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowRemovePhotoModal(false)}
                className="h-10 rounded-xl border border-[#dfe5e3] bg-white px-4 text-[13px] font-semibold text-[#303936] transition-colors hover:bg-[#f5f7f6]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmRemoveProfilePhoto}
                className="h-10 rounded-xl bg-[#d92d20] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#b42318]"
              >
                Remove photo
              </button>
            </div>
          </div>
        </div>
      )}
      </main>
    </div>
  );
}

/* ================================================================
   SECTION HEADER
================================================================ */

function SectionHeader({
  icon,
  title,
  description,
  purple = false,
}) {
  return (
    <div className="px-6 md:px-7 py-5 border-b border-[#edf0ef] flex items-start gap-3">

      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
          purple
            ? "bg-[#f2effb] text-[#6d28d9]"
            : "bg-[#eaf8f5] text-[#0f9183]"
        }`}
      >
        {icon}
      </div>

      <div>

        <h2 className="text-[16px] font-semibold text-[#202725]">
          {title}
        </h2>

        <p className="text-[11px] text-[#858f8c] mt-1 leading-5">
          {description}
        </p>

      </div>

    </div>
  );
}

/* ================================================================
   PROFILE INPUT
================================================================ */

function ProfileInput({
  label,
  value,
  onChange,
  placeholder,
}) {
  return (
    <div>

      <label className="text-[12px] font-semibold text-[#303936] mb-2 block">
        {label}
      </label>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-11 bg-[#f8faf9] border border-[#dfe5e3] rounded-xl px-4 text-[14px] text-[#17201f] placeholder:text-[#a1aaa7] outline-none focus:bg-white focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/10 transition-all"
      />

    </div>
  );
}

/* ================================================================
   PASSWORD INPUT
================================================================ */

function PasswordInput({
  label,
  value,
  onChange,
}) {
  return (
    <div>

      <label className="text-[12px] font-semibold text-[#303936] mb-2 block">
        {label}
      </label>

      <div className="relative">

        <Lock
          size={15}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#87918e]"
        />

        <input
          type="password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-11 bg-[#f8faf9] border border-[#dfe5e3] rounded-xl pl-11 pr-4 text-[14px] text-[#17201f] outline-none focus:bg-white focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/10 transition-all"
        />

      </div>

    </div>
  );
}

/* ================================================================
   OVERVIEW ROW
================================================================ */

function OverviewRow({
  label,
  value,
  green = false,
}) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-[#edf0ef] last:border-b-0">

      <span className="text-[12px] text-[#78837f]">
        {label}
      </span>

      <span
        className={`text-[11px] font-semibold ${
          green
            ? "text-[#087f72]"
            : "text-[#3d4744]"
        }`}
      >
        {value}
      </span>

    </div>
  );
}

/* ================================================================
   STATUS MESSAGE
================================================================ */

function StatusMessage({
  type,
  message,
}) {
  const isSuccess = type === "success";

  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-[12px] font-medium ${
        isSuccess
          ? "bg-[#eaf8f5] border border-[#ccece6] text-[#087f72]"
          : "bg-[#fff3f2] border border-[#f5d4d1] text-[#b42318]"
      }`}
    >

      {isSuccess ? (
        <CheckCircle2 size={15} />
      ) : (
        <AlertCircle size={15} />
      )}

      <span>{message}</span>

    </div>
  );
}

export default Profile;