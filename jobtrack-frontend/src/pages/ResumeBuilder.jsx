import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import client from "../api/client";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Plus,
  Save,
  Sparkles,
  Trash2,
  User,
  BriefcaseBusiness,
  GraduationCap,
  FolderKanban,
  Wrench,
  Award,
  Trophy,
  Link as LinkIcon,
  Upload,
  X,
} from "lucide-react";

const STORAGE_KEY = "jobtrack_resume_draft";

const createEducation = () => ({
  id: crypto.randomUUID(),
  degree: "",
  institution: "",
  location: "",
  startDate: "",
  endDate: "",
  description: "",
});

const createExperience = () => ({
  id: crypto.randomUUID(),
  jobTitle: "",
  company: "",
  location: "",
  startDate: "",
  endDate: "",
  current: false,
  description: "",
});

const createProject = () => ({
  id: crypto.randomUUID(),
  name: "",
  technologies: "",
  link: "",
  description: "",
});

const createInitialResume = () => ({
  resumeTitle: "Data Analyst Resume",

  personal: {
    fullName: "",
    jobTitle: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    portfolio: "",
    github: "",
  },

  summary: "",

  education: [createEducation()],

  experience: [createExperience()],

  projects: [createProject()],

  skills: "",

  certifications: "",

  achievements: "",
});


const SECTION_ITEMS = [
  {
    id: "personal",
    label: "Personal Information",
    icon: User,
  },
  {
    id: "summary",
    label: "Professional Summary",
    icon: FileText,
  },
  {
    id: "experience",
    label: "Experience",
    icon: BriefcaseBusiness,
  },
  {
    id: "education",
    label: "Education",
    icon: GraduationCap,
  },
  {
    id: "projects",
    label: "Projects",
    icon: FolderKanban,
  },
  {
    id: "skills",
    label: "Skills",
    icon: Wrench,
  },
  {
    id: "certifications",
    label: "Certifications",
    icon: Award,
  },
  {
    id: "achievements",
    label: "Achievements",
    icon: Trophy,
  },
];


function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#5F594F]">
        {label}
      </span>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-[#DDD5C9] bg-white px-3 text-sm text-[#1B2A4A] outline-none transition placeholder:text-[#AAA297] focus:border-[#1B2A4A] focus:ring-2 focus:ring-[#1B2A4A]/10"
      />
    </label>
  );
}


function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 5,
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#5F594F]">
        {label}
      </span>

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full resize-y rounded-lg border border-[#DDD5C9] bg-white px-3 py-2.5 text-sm leading-6 text-[#1B2A4A] outline-none transition placeholder:text-[#AAA297] focus:border-[#1B2A4A] focus:ring-2 focus:ring-[#1B2A4A]/10"
      />
    </label>
  );
}


function SectionCard({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <section className="rounded-2xl border border-[#E2D9CC] bg-white p-5 shadow-[0_5px_20px_rgba(27,42,74,0.035)] sm:p-6">
      <div className="mb-5 flex items-start gap-3">

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF1F8] text-[#1B2A4A]">
          <Icon size={18} />
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#1B2A4A]">
            {title}
          </h2>

          <p className="mt-0.5 text-xs leading-5 text-[#81796E]">
            {description}
          </p>
        </div>

      </div>

      {children}
    </section>
  );
}


function ResumePreview({ resume }) {
  const {
    personal,
    summary,
    education,
    experience,
    projects,
    skills,
    certifications,
    achievements,
  } = resume;

  const skillList = skills
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);

  const certificationList = certifications
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

  const achievementList = achievements
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

  const hasPersonalData =
    personal.fullName ||
    personal.jobTitle ||
    personal.email ||
    personal.phone ||
    personal.location;

  return (
    <div className="mx-auto min-h-[1123px] w-full max-w-[794px] rounded-sm border border-[#E5E7EB] bg-white px-8 py-9 text-[#202020] shadow-[0_15px_45px_rgba(15,23,42,0.08)] sm:px-10 sm:py-10">

      {/* HEADER */}
      <header className="border-b-2 border-[#1B2A4A] pb-5">

        <h1 className="text-[27px] font-bold tracking-tight text-[#1B2A4A]">
          {personal.fullName || "Your Name"}
        </h1>

        <p className="mt-1 text-sm font-semibold uppercase tracking-[0.14em] text-[#B8925A]">
          {personal.jobTitle || "Target Job Title"}
        </p>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[9.5px] text-[#555]">

          {personal.email && (
            <a
              href={`mailto:${personal.email.trim()}`}
              className="resume-contact-link"
              title={`Email ${personal.email}`}
            >
              {personal.email}
            </a>
          )}

          {personal.phone && (
            <a
              href={`tel:${personal.phone.replace(/[^0-9+]/g, "")}`}
              className="resume-contact-link"
              title={`Call ${personal.phone}`}
            >
              {personal.phone}
            </a>
          )}

          {personal.location && (
            <span>{personal.location}</span>
          )}

          {personal.linkedin && (
            <a
              href={/^https?:\/\//i.test(personal.linkedin.trim())
                ? personal.linkedin.trim()
                : `https://${personal.linkedin.trim()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="resume-contact-link"
              title="Open LinkedIn profile"
            >
              {personal.linkedin}
            </a>
          )}

          {personal.github && (
            <a
              href={/^https?:\/\//i.test(personal.github.trim())
                ? personal.github.trim()
                : `https://${personal.github.trim()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="resume-contact-link"
              title="Open GitHub profile"
            >
              {personal.github}
            </a>
          )}

          {personal.portfolio && (
            <a
              href={/^https?:\/\//i.test(personal.portfolio.trim())
                ? personal.portfolio.trim()
                : `https://${personal.portfolio.trim()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="resume-contact-link"
              title="Open portfolio"
            >
              {personal.portfolio}
            </a>
          )}

        </div>
      </header>


      {/* SUMMARY */}
      {summary.trim() && (
        <ResumePreviewSection title="Professional Summary">
          <p className="text-[10.5px] leading-[1.65] text-[#444]">
            {summary}
          </p>
        </ResumePreviewSection>
      )}


      {/* EXPERIENCE */}
      {experience.some(
        (item) =>
          item.jobTitle ||
          item.company ||
          item.description
      ) && (
        <ResumePreviewSection title="Experience">

          {experience
            .filter(
              (item) =>
                item.jobTitle ||
                item.company ||
                item.description
            )
            .map((item) => (
              <div
                key={item.id}
                className="mb-4 last:mb-0"
              >
                <div className="flex flex-col justify-between gap-1 sm:flex-row">

                  <div>
                    <h3 className="text-[11px] font-bold text-[#202020]">
                      {item.jobTitle || "Job Title"}
                    </h3>

                    <p className="text-[10px] font-semibold text-[#555]">
                      {item.company || "Company"}
                      {item.location
                        ? ` · ${item.location}`
                        : ""}
                    </p>
                  </div>

                  {(item.startDate ||
                    item.endDate ||
                    item.current) && (
                    <p className="text-[9px] text-[#777]">
                      {item.startDate || "Start"}
                      {" – "}
                      {item.current
                        ? "Present"
                        : item.endDate || "End"}
                    </p>
                  )}

                </div>

                {item.description && (
                  <p className="mt-1.5 whitespace-pre-line text-[10px] leading-[1.55] text-[#444]">
                    {item.description}
                  </p>
                )}
              </div>
            ))}

        </ResumePreviewSection>
      )}


      {/* EDUCATION */}
      {education.some(
        (item) =>
          item.degree ||
          item.institution
      ) && (
        <ResumePreviewSection title="Education">

          {education
            .filter(
              (item) =>
                item.degree ||
                item.institution
            )
            .map((item) => (
              <div
                key={item.id}
                className="mb-3 last:mb-0"
              >

                <div className="flex flex-col justify-between gap-1 sm:flex-row">

                  <div>
                    <h3 className="text-[11px] font-bold text-[#202020]">
                      {item.degree || "Degree"}
                    </h3>

                    <p className="text-[10px] text-[#555]">
                      {item.institution || "Institution"}
                      {item.location
                        ? ` · ${item.location}`
                        : ""}
                    </p>
                  </div>

                  {(item.startDate ||
                    item.endDate) && (
                    <p className="text-[9px] text-[#777]">
                      {item.startDate || "Start"}
                      {" – "}
                      {item.endDate || "End"}
                    </p>
                  )}

                </div>

                {item.description && (
                  <p className="mt-1 text-[9.5px] leading-[1.5] text-[#555]">
                    {item.description}
                  </p>
                )}

              </div>
            ))}

        </ResumePreviewSection>
      )}


      {/* PROJECTS */}
      {projects.some(
        (item) =>
          item.name ||
          item.description
      ) && (
        <ResumePreviewSection title="Projects">

          {projects
            .filter(
              (item) =>
                item.name ||
                item.description
            )
            .map((item) => (
              <div
                key={item.id}
                className="mb-3 last:mb-0"
              >

                <h3 className="text-[11px] font-bold text-[#202020]">
                  {item.name || "Project Name"}
                </h3>

                {item.technologies && (
                  <p className="text-[9.5px] font-semibold text-[#B8925A]">
                    {item.technologies}
                  </p>
                )}

                {item.description && (
                  <p className="mt-1 text-[10px] leading-[1.55] text-[#444]">
                    {item.description}
                  </p>
                )}

                {item.link && (
                  <p className="mt-1 text-[9px] text-[#666]">
                    {item.link}
                  </p>
                )}

              </div>
            ))}

        </ResumePreviewSection>
      )}


      {/* SKILLS */}
      {skillList.length > 0 && (
        <ResumePreviewSection title="Skills">
          <div className="flex flex-wrap gap-x-2 gap-y-1.5">
            {skillList.map((skill) => (
              <span
                key={skill}
                className="text-[10px] text-[#444]"
              >
                {skill}
              </span>
            ))}
          </div>
        </ResumePreviewSection>
      )}


      {/* CERTIFICATIONS */}
      {certificationList.length > 0 && (
        <ResumePreviewSection title="Certifications">

          <ul className="list-disc space-y-1 pl-4">
            {certificationList.map((item) => (
              <li
                key={item}
                className="text-[10px] leading-[1.5] text-[#444]"
              >
                {item}
              </li>
            ))}
          </ul>

        </ResumePreviewSection>
      )}


      {/* ACHIEVEMENTS */}
      {achievementList.length > 0 && (
        <ResumePreviewSection title="Achievements">

          <ul className="list-disc space-y-1 pl-4">
            {achievementList.map((item) => (
              <li
                key={item}
                className="text-[10px] leading-[1.5] text-[#444]"
              >
                {item}
              </li>
            ))}
          </ul>

        </ResumePreviewSection>
      )}


      {/* EMPTY STATE */}
      {!hasPersonalData &&
        !summary &&
        !experience.some(
          (item) =>
            item.jobTitle ||
            item.company ||
            item.description
        ) &&
        !education.some(
          (item) =>
            item.degree ||
            item.institution
        ) &&
        !projects.some(
          (item) =>
            item.name ||
            item.description
        ) &&
        !skills &&
        !certifications &&
        !achievements && (
          <div className="flex min-h-[300px] items-center justify-center text-center">

            <div>
              <FileText
                size={35}
                className="mx-auto text-[#C7BDAE]"
              />

              <p className="mt-3 text-sm font-semibold text-[#777]">
                Your resume preview will appear here
              </p>

              <p className="mt-1 text-xs text-[#999]">
                Start filling the form to build your resume.
              </p>
            </div>

          </div>
        )}

    </div>
  );
}


function ResumePreviewSection({
  title,
  children,
}) {
  return (
    <section className="pt-5">

      <h2 className="mb-2.5 border-b border-[#D8D8D8] pb-1 text-[11px] font-bold uppercase tracking-[0.13em] text-[#1B2A4A]">
        {title}
      </h2>

      {children}

    </section>
  );
}


function ResumeBuilder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedResumeId = searchParams.get("resume");

  const [resume, setResume] = useState(
    createInitialResume()
  );

  const [activeSection, setActiveSection] =
    useState("personal");

  const [saved, setSaved] = useState(false);

  const [resumeId, setResumeId] = useState(null);

  const [isSaving, setIsSaving] = useState(false);

  const [saveError, setSaveError] = useState("");

  const [isImporting, setIsImporting] = useState(false);

  const [importError, setImportError] = useState("");

  const [importSuccess, setImportSuccess] = useState("");

  const fileInputRef = useRef(null);

  const [mobilePreview, setMobilePreview] =
    useState(false);


  /* =========================================================
     LOAD SAVED DRAFT
  ========================================================= */

  useEffect(() => {
    let cancelled = false;

    const loadResume = async () => {
      try {
        if (requestedResumeId) {
          const response = await client.get(`/resumes/${requestedResumeId}/`);
          const requestedResume = response.data;

          if (!cancelled && requestedResume?.data) {
            setResumeId(requestedResume.id);
            setResume(requestedResume.data);
            localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify(requestedResume.data)
            );
            return;
          }
        } else {
          const response = await client.get("/resumes/");
          const resumes = Array.isArray(response.data)
            ? response.data
            : response.data?.results || [];

          if (!cancelled && resumes.length > 0) {
            const latest = resumes[0];
            setResumeId(latest.id);
            if (latest.data) {
              setResume(latest.data);
              localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(latest.data)
              );
            }
            return;
          }
        }
      } catch (error) {
        console.warn(
          "Could not load the requested resume from the server. Using local draft.",
          error
        );
      }

      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && !cancelled) {
          setResume(JSON.parse(stored));
        }
      } catch (error) {
        console.error(
          "Could not load resume draft:",
          error
        );
      }
    };

    loadResume();

    return () => {
      cancelled = true;
    };
  }, [requestedResumeId]);


  /* =========================================================
     IMPORT EXISTING RESUME
  ========================================================= */

  const importExistingResume = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setIsImporting(true);
    setImportError("");
    setImportSuccess("");
    setSaveError("");
    setSaved(false);

    try {
      const extension = file.name.toLowerCase().split(".").pop();

      if (!["pdf", "docx"].includes(extension)) {
        throw new Error("Please choose a PDF or DOCX resume.");
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error("Resume file must be 10 MB or smaller.");
      }

      const formData = new FormData();
      formData.append("file", file);

      const response = await client.post(
        "/resumes/import/",
        formData
      );

      if (!response.data?.data) {
        throw new Error("The server did not return a parsed resume.");
      }

      const importedResume = response.data.data;

      setResumeId(null);
      setResume(importedResume);
      setActiveSection("personal");

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(importedResume)
      );

      setImportSuccess(
        `${file.name} imported. Review the information before saving.`
      );

      window.setTimeout(() => {
        setImportSuccess("");
      }, 6000);
    } catch (error) {
      console.error("Could not import resume:", error);

      const detail =
        error?.response?.data?.detail ||
        error?.message ||
        "Could not import this resume. Please try again.";

      setImportError(detail);
    } finally {
      setIsImporting(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };


  /* =========================================================
     SAVE RESUME
  ========================================================= */

  const saveResume = async () => {
    setIsSaving(true);
    setSaveError("");

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(resume)
      );

      const payload = {
        title: resume.resumeTitle || "My Resume",
        data: resume,
      };

      let response;

      if (resumeId) {
        response = await client.patch(
          `/resumes/${resumeId}/`,
          payload
        );
      } else {
        response = await client.post(
          "/resumes/",
          payload
        );
        setResumeId(response.data.id);
      }

      if (response?.data?.data) {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(response.data.data)
        );
      }

      setSaved(true);

      window.setTimeout(() => {
        setSaved(false);
      }, 2200);
    } catch (error) {
      console.error(
        "Could not save resume:",
        error
      );

      setSaveError(
        "Saved locally. Sign in again or reconnect the server to save this resume to your JobTrack account."
      );

      setSaved(true);

      window.setTimeout(() => {
        setSaved(false);
      }, 2200);
    } finally {
      setIsSaving(false);
    }
  };


  /* =========================================================
     CALCULATE READINESS
  ========================================================= */

  const readiness = useMemo(() => {
    let score = 0;

    if (resume.personal.fullName) score += 10;
    if (resume.personal.email) score += 10;
    if (resume.personal.phone) score += 5;
    if (resume.personal.jobTitle) score += 5;

    if (resume.summary.trim()) score += 15;

    if (
      resume.education.some(
        (item) =>
          item.degree &&
          item.institution
      )
    ) {
      score += 15;
    }

    if (
      resume.experience.some(
        (item) =>
          item.jobTitle &&
          item.company
      )
    ) {
      score += 15;
    }

    if (
      resume.projects.some(
        (item) =>
          item.name &&
          item.description
      )
    ) {
      score += 10;
    }

    if (resume.skills.trim()) score += 10;

    if (resume.certifications.trim()) score += 3;

    if (resume.achievements.trim()) score += 2;

    return Math.min(score, 100);
  }, [resume]);


  /* =========================================================
     PERSONAL UPDATE
  ========================================================= */

  const updatePersonal = (
    field,
    value
  ) => {
    setResume((current) => ({
      ...current,

      personal: {
        ...current.personal,
        [field]: value,
      },
    }));
  };


  /* =========================================================
     EDUCATION UPDATE
  ========================================================= */

  const updateEducation = (
    id,
    field,
    value
  ) => {
    setResume((current) => ({
      ...current,

      education:
        current.education.map(
          (item) =>
            item.id === id
              ? {
                  ...item,
                  [field]: value,
                }
              : item
        ),
    }));
  };


  const addEducation = () => {
    setResume((current) => ({
      ...current,

      education: [
        ...current.education,
        createEducation(),
      ],
    }));
  };


  const removeEducation = (id) => {
    setResume((current) => ({
      ...current,

      education:
        current.education.length > 1
          ? current.education.filter(
              (item) => item.id !== id
            )
          : current.education,
    }));
  };


  /* =========================================================
     EXPERIENCE UPDATE
  ========================================================= */

  const updateExperience = (
    id,
    field,
    value
  ) => {
    setResume((current) => ({
      ...current,

      experience:
        current.experience.map(
          (item) =>
            item.id === id
              ? {
                  ...item,
                  [field]: value,
                }
              : item
        ),
    }));
  };


  const addExperience = () => {
    setResume((current) => ({
      ...current,

      experience: [
        ...current.experience,
        createExperience(),
      ],
    }));
  };


  const removeExperience = (id) => {
    setResume((current) => ({
      ...current,

      experience:
        current.experience.length > 1
          ? current.experience.filter(
              (item) => item.id !== id
            )
          : current.experience,
    }));
  };


  /* =========================================================
     PROJECT UPDATE
  ========================================================= */

  const updateProject = (
    id,
    field,
    value
  ) => {
    setResume((current) => ({
      ...current,

      projects:
        current.projects.map(
          (item) =>
            item.id === id
              ? {
                  ...item,
                  [field]: value,
                }
              : item
        ),
    }));
  };


  const addProject = () => {
    setResume((current) => ({
      ...current,

      projects: [
        ...current.projects,
        createProject(),
      ],
    }));
  };


  const removeProject = (id) => {
    setResume((current) => ({
      ...current,

      projects:
        current.projects.length > 1
          ? current.projects.filter(
              (item) => item.id !== id
            )
          : current.projects,
    }));
  };


  /* =========================================================
     PRINT / DOWNLOAD
  ========================================================= */

  const handleDownload = () => {
    window.print();
  };


  return (
    <main className="min-h-[calc(100vh-72px)] bg-white">

      {/* =====================================================
          TOP HEADER
      ====================================================== */}

      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">

        <div className="flex min-h-[70px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

          <div className="flex min-w-0 items-center gap-3">

            <button
              type="button"
              onClick={() =>
                navigate("/resume-ats")
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#1B2A4A] transition hover:bg-[#F8FAFC]"
              title="Back to Resume & ATS"
            >
              <ArrowLeft size={17} />
            </button>

            <div className="min-w-0">

              <div className="flex items-center gap-2">

                <h1 className="truncate text-base font-semibold text-[#1B2A4A] sm:text-lg">
                  Resume Builder
                </h1>

                <span className="hidden rounded-full bg-[#EEF1F8] px-2 py-0.5 text-[10px] font-semibold text-[#1B2A4A] sm:inline-flex">
                  Draft
                </span>

              </div>

              <p className="hidden text-xs text-[#64748B] sm:block">
                Build your ATS-ready resume
              </p>

            </div>

          </div>


          <div className="flex items-center gap-2">

            <div className="hidden items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 md:flex">

              <div className="h-2 w-2 rounded-full bg-[#168B7D]" />

              <span className="text-xs font-medium text-[#686156]">
                {readiness}% ready
              </span>

            </div>


            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={importExistingResume}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1B2A4A] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload size={15} />
              <span className="hidden sm:inline">
                {isImporting ? "Importing..." : "Import Resume"}
              </span>
            </button>

            <button
              type="button"
              onClick={saveResume}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1B2A4A] transition hover:bg-[#F8FAFC]"
            >
              {saved ? (
                <Check size={15} />
              ) : (
                <Save size={15} />
              )}

              <span className="hidden sm:inline">
                {isSaving
                  ? "Saving..."
                  : saved
                    ? "Saved"
                    : "Save Draft"}
              </span>
            </button>


            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#1B2A4A] px-3 text-xs font-semibold text-white transition hover:bg-[#14213A]"
            >
              <Download size={15} />

              <span className="hidden sm:inline">
                Download PDF
              </span>
            </button>

          </div>

        </div>
      </header>

      {saveError && (
        <div className="border-b border-[#E7D5B5] bg-[#FFF8EA] px-4 py-2 text-center text-xs font-medium text-[#8A6A32] sm:px-6 lg:px-8">
          {saveError}
        </div>
      )}


      {/* =====================================================
          MOBILE PREVIEW TOGGLE
      ====================================================== */}

      <div className="border-b border-[#E0D7CA] bg-white px-4 py-3 lg:hidden">

        <button
          type="button"
          onClick={() =>
            setMobilePreview(
              (current) => !current
            )
          }
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white py-2.5 text-sm font-semibold text-[#1B2A4A]"
        >
          <Eye size={16} />

          {mobilePreview
            ? "Back to Editor"
            : "Preview Resume"}
        </button>

      </div>


      {/* =====================================================
          MAIN BUILDER
      ====================================================== */}

      <div className="mx-auto grid w-full max-w-[1800px] grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)]">

        {/* ===================================================
            LEFT SECTION NAV
        ==================================================== */}

        {!mobilePreview && (
          <aside className="hidden border-r border-[#E5E7EB] bg-white lg:block">

            <div className="sticky top-[70px] p-4">

              <div className="mb-4 px-2">

                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#A09587]">
                  Resume Sections
                </p>

              </div>


              <nav className="space-y-1">

                {SECTION_ITEMS.map(
                  ({
                    id,
                    label,
                    icon: Icon,
                  }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        setActiveSection(id)
                      }
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                        activeSection === id
                          ? "bg-[#1B2A4A] text-white shadow-sm"
                          : "text-[#6D665C] hover:bg-white hover:text-[#1B2A4A]"
                      }`}
                    >

                      <Icon
                        size={16}
                        strokeWidth={1.8}
                      />

                      <span className="truncate">
                        {label}
                      </span>

                    </button>
                  )
                )}

              </nav>


              {/* AI BOX */}
              <div className="mt-7 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">

                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#B8925A]">
                  <Sparkles size={15} />
                </div>

                <p className="mt-3 text-xs font-bold text-[#1B2A4A]">
                  AI optimization
                </p>

                <p className="mt-1 text-[10px] leading-5 text-[#766B5D]">
                  Add a Job Description later and JobTrack will optimize your resume for it.
                </p>

              </div>

            </div>

          </aside>
        )}


        {(importError || importSuccess) && (
          <div className="pointer-events-none fixed left-1/2 top-[84px] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2">
            <div
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg ${
                importError
                  ? "border-[#F1B5B5] text-[#9F2D2D]"
                  : "border-[#B7DED7] text-[#166B61]"
              }`}
            >
              <div className="min-w-0 flex-1 text-xs font-medium leading-5">
                {importError || importSuccess}
              </div>

              <button
                type="button"
                onClick={() => {
                  setImportError("");
                  setImportSuccess("");
                }}
                className="shrink-0 rounded-md p-1 hover:bg-black/5"
                aria-label="Close message"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        <div className="min-w-0 bg-white">

        {/* ===================================================
            IMPORT EXISTING RESUME
        ==================================================== */}

        <section className="border-b border-[#E5E7EB] bg-white px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1500px] flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF1F8] text-[#1B2A4A]">
                <FileText size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1B2A4A]">
                  Already have a resume?
                </p>
                <p className="mt-0.5 text-xs leading-5 text-[#64748B]">
                  Import a PDF or DOCX and we’ll turn it into editable Resume Builder fields. Review everything before saving.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1B2A4A] px-4 text-xs font-semibold text-white transition hover:bg-[#14213A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload size={15} />
              {isImporting ? "Importing resume..." : "Upload PDF / DOCX"}
            </button>
          </div>
        </section>

        <div className="grid min-w-0 grid-cols-1 border-t border-[#E5E7EB] xl:grid-cols-[minmax(460px,0.9fr)_minmax(440px,1.1fr)]">

        {/* ===================================================
            CENTER EDITOR
        ==================================================== */}

        {!mobilePreview && (
          <section className="border-r border-[#E5E7EB] bg-white">

            <div className="mx-auto max-w-[620px] space-y-5 p-4 sm:p-6 lg:p-7">

              {/* TITLE */}
              <div className="mb-2">

                <label className="block">

                  <span className="mb-1.5 block text-xs font-semibold text-[#5F594F]">
                    Resume Name
                  </span>

                  <input
                    value={resume.resumeTitle}
                    onChange={(event) =>
                      setResume(
                        (current) => ({
                          ...current,
                          resumeTitle:
                            event.target.value,
                        })
                      )
                    }
                    className="h-11 w-full rounded-xl border border-[#DDD5C9] bg-white px-4 text-sm font-semibold text-[#1B2A4A] outline-none focus:border-[#1B2A4A] focus:ring-2 focus:ring-[#1B2A4A]/10"
                    placeholder="e.g. Data Analyst Resume"
                  />

                </label>

              </div>


              {/* PERSONAL */}
              {activeSection === "personal" && (
                <SectionCard
                  icon={User}
                  title="Personal Information"
                  description="Add the contact details recruiters need to reach you."
                >

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                    <InputField
                      label="Full Name"
                      value={resume.personal.fullName}
                      onChange={(value) =>
                        updatePersonal(
                          "fullName",
                          value
                        )
                      }
                      placeholder="Ashish Jakkala"
                    />

                    <InputField
                      label="Target Job Title"
                      value={resume.personal.jobTitle}
                      onChange={(value) =>
                        updatePersonal(
                          "jobTitle",
                          value
                        )
                      }
                      placeholder="Data Analyst"
                    />

                    <InputField
                      label="Email"
                      type="email"
                      value={resume.personal.email}
                      onChange={(value) =>
                        updatePersonal(
                          "email",
                          value
                        )
                      }
                      placeholder="you@example.com"
                    />

                    <InputField
                      label="Phone"
                      value={resume.personal.phone}
                      onChange={(value) =>
                        updatePersonal(
                          "phone",
                          value
                        )
                      }
                      placeholder="+91 98765 43210"
                    />

                    <InputField
                      label="Location"
                      value={resume.personal.location}
                      onChange={(value) =>
                        updatePersonal(
                          "location",
                          value
                        )
                      }
                      placeholder="Hyderabad, India"
                    />

                    <InputField
                      label="LinkedIn"
                      value={resume.personal.linkedin}
                      onChange={(value) =>
                        updatePersonal(
                          "linkedin",
                          value
                        )
                      }
                      placeholder="linkedin.com/in/yourname"
                    />

                    <InputField
                      label="GitHub"
                      value={resume.personal.github}
                      onChange={(value) =>
                        updatePersonal(
                          "github",
                          value
                        )
                      }
                      placeholder="github.com/yourname"
                    />

                    <InputField
                      label="Portfolio"
                      value={resume.personal.portfolio}
                      onChange={(value) =>
                        updatePersonal(
                          "portfolio",
                          value
                        )
                      }
                      placeholder="yourportfolio.com"
                    />

                  </div>

                </SectionCard>
              )}


              {/* SUMMARY */}
              {activeSection === "summary" && (
                <SectionCard
                  icon={FileText}
                  title="Professional Summary"
                  description="Write a concise summary highlighting your strongest professional value."
                >

                  <TextAreaField
                    label="Summary"
                    value={resume.summary}
                    onChange={(value) =>
                      setResume(
                        (current) => ({
                          ...current,
                          summary: value,
                        })
                      )
                    }
                    placeholder="Example: Detail-oriented Data Analyst with experience in SQL, Python, Excel and Power BI. Skilled at transforming complex datasets into actionable insights..."
                    rows={8}
                  />

                  <div className="mt-3 flex items-center justify-between">

                    <p className="text-[10px] text-[#9A9185]">
                      Aim for 3–5 concise sentences.
                    </p>

                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1E6D2] px-3 py-1.5 text-[10px] font-semibold text-[#B8925A] opacity-80"
                    >
                      <Sparkles size={12} />
                      AI Generate
                    </button>

                  </div>

                </SectionCard>
              )}


              {/* EXPERIENCE */}
              {activeSection === "experience" && (
                <SectionCard
                  icon={BriefcaseBusiness}
                  title="Experience"
                  description="Add your professional experience and describe measurable impact."
                >

                  <div className="space-y-5">

                    {resume.experience.map(
                      (item, index) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#E4DCD1] bg-[#FCFAF6] p-4"
                        >

                          <div className="mb-4 flex items-center justify-between">

                            <p className="text-xs font-bold text-[#1B2A4A]">
                              Experience {index + 1}
                            </p>

                            {resume.experience.length >
                              1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeExperience(
                                    item.id
                                  )
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#A05B5B] transition hover:bg-[#F7EAEA]"
                                title="Remove experience"
                              >
                                <Trash2
                                  size={14}
                                />
                              </button>
                            )}

                          </div>


                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            <InputField
                              label="Job Title"
                              value={item.jobTitle}
                              onChange={(value) =>
                                updateExperience(
                                  item.id,
                                  "jobTitle",
                                  value
                                )
                              }
                              placeholder="Data Analyst Intern"
                            />

                            <InputField
                              label="Company"
                              value={item.company}
                              onChange={(value) =>
                                updateExperience(
                                  item.id,
                                  "company",
                                  value
                                )
                              }
                              placeholder="Company Name"
                            />

                            <InputField
                              label="Location"
                              value={item.location}
                              onChange={(value) =>
                                updateExperience(
                                  item.id,
                                  "location",
                                  value
                                )
                              }
                              placeholder="Hyderabad, India"
                            />

                            <InputField
                              label="Start Date"
                              value={item.startDate}
                              onChange={(value) =>
                                updateExperience(
                                  item.id,
                                  "startDate",
                                  value
                                )
                              }
                              placeholder="Jun 2025"
                            />

                            <InputField
                              label="End Date"
                              value={item.endDate}
                              onChange={(value) =>
                                updateExperience(
                                  item.id,
                                  "endDate",
                                  value
                                )
                              }
                              placeholder="Aug 2026"
                            />

                            <label className="flex items-end pb-1">

                              <span className="flex items-center gap-2 text-xs font-semibold text-[#5F594F]">

                                <input
                                  type="checkbox"
                                  checked={
                                    item.current
                                  }
                                  onChange={(event) =>
                                    updateExperience(
                                      item.id,
                                      "current",
                                      event.target
                                        .checked
                                    )
                                  }
                                  className="h-4 w-4 rounded border-[#CFC5B8] text-[#1B2A4A] focus:ring-[#1B2A4A]"
                                />

                                Currently working here

                              </span>

                            </label>

                          </div>


                          <div className="mt-4">

                            <TextAreaField
                              label="Description"
                              value={
                                item.description
                              }
                              onChange={(value) =>
                                updateExperience(
                                  item.id,
                                  "description",
                                  value
                                )
                              }
                              placeholder="• Analyzed sales data using SQL and Python to identify trends..."
                              rows={6}
                            />

                          </div>

                        </div>
                      )
                    )}

                  </div>


                  <button
                    type="button"
                    onClick={addExperience}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg border border-dashed border-[#CDBFAE] px-4 text-xs font-semibold text-[#1B2A4A] transition hover:bg-[#F8FAFC]"
                  >
                    <Plus size={15} />
                    Add Experience
                  </button>

                </SectionCard>
              )}


              {/* EDUCATION */}
              {activeSection === "education" && (
                <SectionCard
                  icon={GraduationCap}
                  title="Education"
                  description="Add your degrees, institutions and relevant academic details."
                >

                  <div className="space-y-5">

                    {resume.education.map(
                      (item, index) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#E4DCD1] bg-[#FCFAF6] p-4"
                        >

                          <div className="mb-4 flex items-center justify-between">

                            <p className="text-xs font-bold text-[#1B2A4A]">
                              Education {index + 1}
                            </p>

                            {resume.education.length >
                              1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeEducation(
                                    item.id
                                  )
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#A05B5B] transition hover:bg-[#F7EAEA]"
                                title="Remove education"
                              >
                                <Trash2
                                  size={14}
                                />
                              </button>
                            )}

                          </div>


                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            <InputField
                              label="Degree"
                              value={item.degree}
                              onChange={(value) =>
                                updateEducation(
                                  item.id,
                                  "degree",
                                  value
                                )
                              }
                              placeholder="B.Tech in Computer Science"
                            />

                            <InputField
                              label="Institution"
                              value={
                                item.institution
                              }
                              onChange={(value) =>
                                updateEducation(
                                  item.id,
                                  "institution",
                                  value
                                )
                              }
                              placeholder="University / College"
                            />

                            <InputField
                              label="Location"
                              value={item.location}
                              onChange={(value) =>
                                updateEducation(
                                  item.id,
                                  "location",
                                  value
                                )
                              }
                              placeholder="Hyderabad, India"
                            />

                            <InputField
                              label="Start Date"
                              value={
                                item.startDate
                              }
                              onChange={(value) =>
                                updateEducation(
                                  item.id,
                                  "startDate",
                                  value
                                )
                              }
                              placeholder="2022"
                            />

                            <InputField
                              label="End Date"
                              value={item.endDate}
                              onChange={(value) =>
                                updateEducation(
                                  item.id,
                                  "endDate",
                                  value
                                )
                              }
                              placeholder="2026"
                            />

                          </div>


                          <div className="mt-4">

                            <TextAreaField
                              label="Relevant Details"
                              value={
                                item.description
                              }
                              onChange={(value) =>
                                updateEducation(
                                  item.id,
                                  "description",
                                  value
                                )
                              }
                              placeholder="CGPA, relevant coursework, achievements..."
                              rows={4}
                            />

                          </div>

                        </div>
                      )
                    )}

                  </div>


                  <button
                    type="button"
                    onClick={addEducation}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg border border-dashed border-[#CDBFAE] px-4 text-xs font-semibold text-[#1B2A4A] transition hover:bg-[#F8FAFC]"
                  >
                    <Plus size={15} />
                    Add Education
                  </button>

                </SectionCard>
              )}


              {/* PROJECTS */}
              {activeSection === "projects" && (
                <SectionCard
                  icon={FolderKanban}
                  title="Projects"
                  description="Showcase projects that prove your technical and professional skills."
                >

                  <div className="space-y-5">

                    {resume.projects.map(
                      (item, index) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#E4DCD1] bg-[#FCFAF6] p-4"
                        >

                          <div className="mb-4 flex items-center justify-between">

                            <p className="text-xs font-bold text-[#1B2A4A]">
                              Project {index + 1}
                            </p>

                            {resume.projects.length >
                              1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeProject(
                                    item.id
                                  )
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#A05B5B] transition hover:bg-[#F7EAEA]"
                                title="Remove project"
                              >
                                <Trash2
                                  size={14}
                                />
                              </button>
                            )}

                          </div>


                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            <InputField
                              label="Project Name"
                              value={item.name}
                              onChange={(value) =>
                                updateProject(
                                  item.id,
                                  "name",
                                  value
                                )
                              }
                              placeholder="Sales Dashboard"
                            />

                            <InputField
                              label="Technologies"
                              value={
                                item.technologies
                              }
                              onChange={(value) =>
                                updateProject(
                                  item.id,
                                  "technologies",
                                  value
                                )
                              }
                              placeholder="Python, SQL, Power BI"
                            />

                            <div className="sm:col-span-2">

                              <InputField
                                label="Project Link"
                                value={item.link}
                                onChange={(value) =>
                                  updateProject(
                                    item.id,
                                    "link",
                                    value
                                  )
                                }
                                placeholder="github.com/your-project"
                              />

                            </div>

                          </div>


                          <div className="mt-4">

                            <TextAreaField
                              label="Description"
                              value={
                                item.description
                              }
                              onChange={(value) =>
                                updateProject(
                                  item.id,
                                  "description",
                                  value
                                )
                              }
                              placeholder="Built an interactive dashboard that analyzed..."
                              rows={6}
                            />

                          </div>

                        </div>
                      )
                    )}

                  </div>


                  <button
                    type="button"
                    onClick={addProject}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg border border-dashed border-[#CDBFAE] px-4 text-xs font-semibold text-[#1B2A4A] transition hover:bg-[#F8FAFC]"
                  >
                    <Plus size={15} />
                    Add Project
                  </button>

                </SectionCard>
              )}


              {/* SKILLS */}
              {activeSection === "skills" && (
                <SectionCard
                  icon={Wrench}
                  title="Skills"
                  description="Add skills separated by commas. These will later be compared against Job Description keywords."
                >

                  <TextAreaField
                    label="Skills"
                    value={resume.skills}
                    onChange={(value) =>
                      setResume(
                        (current) => ({
                          ...current,
                          skills: value,
                        })
                      )
                    }
                    placeholder="Python, SQL, Excel, Power BI, Tableau, Statistics, Data Visualization, Git"
                    rows={7}
                  />

                  <div className="mt-3 rounded-xl bg-[#F5F1E9] p-3">

                    <p className="text-[10px] font-semibold text-[#6F665A]">
                      Tip
                    </p>

                    <p className="mt-1 text-[10px] leading-5 text-[#8B8277]">
                      Later, JobTrack will compare these skills with the Job Description and identify missing keywords.
                    </p>

                  </div>

                </SectionCard>
              )}


              {/* CERTIFICATIONS */}
              {activeSection === "certifications" && (
                <SectionCard
                  icon={Award}
                  title="Certifications"
                  description="Add certifications that are relevant to your target role."
                >

                  <TextAreaField
                    label="Certifications"
                    value={
                      resume.certifications
                    }
                    onChange={(value) =>
                      setResume(
                        (current) => ({
                          ...current,
                          certifications:
                            value,
                        })
                      )
                    }
                    placeholder={`Google Data Analytics Professional Certificate
Microsoft Power BI Data Analyst
Python for Data Science`}
                    rows={8}
                  />

                  <p className="mt-2 text-[10px] text-[#9A9185]">
                    Add one certification per line.
                  </p>

                </SectionCard>
              )}


              {/* ACHIEVEMENTS */}
              {activeSection === "achievements" && (
                <SectionCard
                  icon={Trophy}
                  title="Achievements"
                  description="Highlight awards, competitions, leadership, publications or measurable accomplishments."
                >

                  <TextAreaField
                    label="Achievements"
                    value={resume.achievements}
                    onChange={(value) =>
                      setResume(
                        (current) => ({
                          ...current,
                          achievements:
                            value,
                        })
                      )
                    }
                    placeholder={`Won first place in college hackathon
Organized technical workshop for 100+ students
Achieved top 10% ranking in coding competition`}
                    rows={8}
                  />

                  <p className="mt-2 text-[10px] text-[#9A9185]">
                    Add one achievement per line.
                  </p>

                </SectionCard>
              )}


              {/* NAVIGATION */}
              <div className="flex items-center justify-between pt-2">

                <button
                  type="button"
                  onClick={() => {
                    const currentIndex =
                      SECTION_ITEMS.findIndex(
                        (item) =>
                          item.id ===
                          activeSection
                      );

                    if (currentIndex > 0) {
                      setActiveSection(
                        SECTION_ITEMS[
                          currentIndex - 1
                        ].id
                      );
                    }
                  }}
                  disabled={
                    activeSection ===
                    SECTION_ITEMS[0].id
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#1B2A4A] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft size={14} />
                  Previous
                </button>


                <button
                  type="button"
                  onClick={() => {
                    const currentIndex =
                      SECTION_ITEMS.findIndex(
                        (item) =>
                          item.id ===
                          activeSection
                      );

                    if (
                      currentIndex <
                      SECTION_ITEMS.length - 1
                    ) {
                      setActiveSection(
                        SECTION_ITEMS[
                          currentIndex + 1
                        ].id
                      );
                    }
                  }}
                  disabled={
                    activeSection ===
                    SECTION_ITEMS[
                      SECTION_ITEMS.length - 1
                    ].id
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1B2A4A] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronDown
                    size={14}
                    className="-rotate-90"
                  />
                </button>

              </div>

            </div>

          </section>
        )}


        {/* ===================================================
            RIGHT LIVE PREVIEW
        ==================================================== */}

        <section
          className={`min-w-0 bg-white ${
            mobilePreview
              ? "block"
              : "hidden lg:block"
          }`}
        >

          <div className="sticky top-[70px] flex min-h-[calc(100vh-70px)] justify-center overflow-auto border-l border-[#E5E7EB] p-4 sm:p-6 lg:p-8">

            <div className="w-full max-w-[794px]">

              {/* PREVIEW TOOLBAR */}

              <div className="mb-4 flex items-center justify-between">

                <div>

                  <p className="text-xs font-semibold text-[#4D4942]">
                    Live Preview
                  </p>

                  <p className="mt-0.5 text-[10px] text-[#81796E]">
                    Updates automatically as you type
                  </p>

                </div>

                <div className="hidden items-center gap-2 sm:flex">

                  <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-[#6D665C]">
                    A4
                  </span>

                  <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-[#168B7D]">
                    ATS Friendly
                  </span>

                </div>

              </div>


              <ResumePreview resume={resume} />

            </div>

          </div>

        </section>

        </div>

        </div>

      </div>


      {/* =====================================================
          PRINT-ONLY RESUME
          This is intentionally separate from the editor UI so
          browser "Save as PDF" prints only the actual resume.
      ====================================================== */}

      <div
        className="print-only-resume"
        aria-hidden="true"
      >
        <ResumePreview resume={resume} />
      </div>


      {/* =====================================================
          PRINT STYLES
      ====================================================== */}

      <style>
        {`
          /* Contact links remain clickable on screen and in exported PDFs. */
          .resume-contact-link {
            color: inherit;
            text-decoration: none;
          }

          .resume-contact-link:hover {
            text-decoration: underline;
          }

          /* Keep the real printable document out of the normal UI. */
          .print-only-resume {
            display: none;
          }

          @media print {
            @page {
              size: A4;
              margin: 0;
            }

            html,
            body {
              width: 100%;
              min-width: 0;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
            }

            /*
             * The Resume Builder lives inside the application's global
             * layout. That layout contains the JobTrack sidebar/topbar,
             * so hiding only ResumeBuilder's direct children is not enough.
             *
             * For printing, hide EVERYTHING first and then reveal only the
             * dedicated print-only resume. This guarantees that the PDF
             * contains the A4 resume and nothing from the JobTrack UI.
             */
            body * {
              visibility: hidden !important;
            }

            .print-only-resume,
            .print-only-resume * {
              visibility: visible !important;
            }

            .print-only-resume {
              display: block !important;
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 210mm !important;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
            }

            .print-only-resume > div {
              margin: 0 !important;
            }

            /*
             * ResumePreview is designed for the on-screen A4 preview
             * (794px wide). For printing, make it a true A4-width
             * document and let its natural height flow onto additional
             * pages instead of clipping at the first viewport.
             */
            .print-only-resume > div {
              width: 210mm !important;
              max-width: none !important;
              min-height: 297mm !important;
              height: auto !important;
              margin: 0 !important;
              border: 0 !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              box-sizing: border-box !important;
              padding: 12mm !important;
              overflow: visible !important;
              background: white !important;
              color: #202020 !important;
            }

            /*
             * Keep headings and individual resume entries together when
             * the browser has room, while still allowing long content
             * to continue naturally onto the next page.
             */
            .print-only-resume section {
              border: 0 !important;
              box-shadow: none !important;
              break-inside: auto;
              page-break-inside: auto;
            }

            .print-only-resume h2 {
              break-after: avoid;
              page-break-after: avoid;
            }

            .print-only-resume h3,
            .print-only-resume li {
              break-inside: avoid;
              page-break-inside: avoid;
            }

            /*
             * Do not let flex layout or viewport-specific styles create
             * a narrow/clipped print area.
             */
            .print-only-resume * {
              max-width: 100%;
            }
          }
        `}
      </style>

    </main>
  );
}

export default ResumeBuilder;