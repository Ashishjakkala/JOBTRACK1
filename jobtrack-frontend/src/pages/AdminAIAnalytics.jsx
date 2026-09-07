import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  User,
  Users,
  XCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import client from "../api/client";
import "./AdminAIAnalytics.css";


function AdminAIAnalytics() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedDetails, setSelectedDetails] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadUsers = async (showRefresh = false) => {
    try {
      setError("");

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await client.get("/admin/ai-analytics/");
      setData(response.data);
    } catch (err) {
      console.error("Failed to load Admin AI Analytics:", err);
      setError(
        err?.response?.data?.detail ||
        "Unable to load AI user analytics."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadUserDetails = async (user) => {
    try {
      setError("");
      setSelectedUser(user);
      setSelectedDetails(null);
      setDetailsLoading(true);

      const response = await client.get(
        `/admin/ai-analytics/?user_id=${user.id}`
      );

      setSelectedDetails(response.data);
    } catch (err) {
      console.error("Failed to load AI user details:", err);
      setError(
        err?.response?.data?.detail ||
        "Unable to load this user's AI details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const users = data?.users || [];

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return users;
    }

    return users.filter((user) =>
      [
        user.name,
        user.username,
        user.email,
        user.target_role,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [users, search]);

  const formatDate = (value) => {
    if (!value) return "Never";

    try {
      return new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  const scoreClass = (score) => {
    if (score >= 80) return "excellent";
    if (score >= 65) return "good";
    if (score >= 50) return "medium";
    return "low";
  };

  if (loading) {
    return (
      <main className="admin-ai-users-page">
        <div className="admin-ai-users-loading">
          <Loader2 size={34} className="admin-ai-spin" />
          <p>Loading AI users...</p>
        </div>
      </main>
    );
  }

  if (selectedUser && detailsLoading) {
    return (
      <main className="admin-ai-users-page">
        <div className="admin-ai-detail-loading">
          <button
            type="button"
            className="admin-ai-back-button"
            onClick={() => {
              setSelectedUser(null);
              setSelectedDetails(null);
            }}
          >
            <ArrowLeft size={16} />
            Back to AI users
          </button>

          <div className="admin-ai-users-loading">
            <Loader2 size={34} className="admin-ai-spin" />
            <p>Loading {selectedUser.name}'s AI details...</p>
          </div>
        </div>
      </main>
    );
  }

  const detail = selectedDetails;
  const detailUser = detail?.user || selectedUser;
  const overview = detail?.overview || {};
  const insights = detail?.match_insights || {};
  const distribution = insights.distribution || {};
  const components = insights.component_averages || {};
  const goals = detail?.career_goals || [];
  const matches = detail?.recent_matches || [];
  const plans = detail?.copilot_plans || [];
  const gaps = insights.recurring_skill_gaps || [];
  const strengths = insights.strongest_skills || [];

  return (
    <main className="admin-ai-users-page">

      {!selectedUser ? (
        <>
          <section className="admin-ai-users-header">
            <div>
              <div className="admin-ai-users-eyebrow">
                <BrainCircuit size={16} />
                AI USER INTELLIGENCE
              </div>

              <h1>AI Users</h1>

              <p>
                Select any JobTrack user to inspect their complete AI
                activity, Job Match history, Career Insights and Copilot
                plans.
              </p>
            </div>

            <div className="admin-ai-header-actions">
              <button
                type="button"
                className="admin-ai-refresh-button"
                onClick={() => loadUsers(true)}
                disabled={refreshing}
              >
                {refreshing ? (
                  <Loader2 size={17} className="admin-ai-spin" />
                ) : (
                  <RefreshCw size={17} />
                )}
                Refresh
              </button>
            </div>
          </section>

          {error && (
            <div className="admin-ai-error">
              <XCircle size={18} />
              {error}
            </div>
          )}

          <section className="admin-ai-overview-strip">
            <div className="admin-ai-overview-card">
              <div className="admin-ai-overview-icon blue">
                <Users size={20} />
              </div>
              <div>
                <span>Total users</span>
                <strong>{data?.overview?.total_users ?? 0}</strong>
              </div>
            </div>

            <div className="admin-ai-overview-card">
              <div className="admin-ai-overview-icon purple">
                <Sparkles size={20} />
              </div>
              <div>
                <span>AI users</span>
                <strong>{data?.overview?.ai_users ?? 0}</strong>
              </div>
            </div>

            <div className="admin-ai-overview-card">
              <div className="admin-ai-overview-icon green">
                <Target size={20} />
              </div>
              <div>
                <span>Job matches</span>
                <strong>{data?.overview?.job_matches ?? 0}</strong>
              </div>
            </div>

            <div className="admin-ai-overview-card">
              <div className="admin-ai-overview-icon orange">
                <BrainCircuit size={20} />
              </div>
              <div>
                <span>Copilot plans</span>
                <strong>
                  {data?.overview?.career_copilot_plans ?? 0}
                </strong>
              </div>
            </div>
          </section>

          <section className="admin-ai-user-directory">
            <div className="admin-ai-directory-header">
              <div>
                <h2>All users</h2>
                <p>
                  {filteredUsers.length} of {users.length} users
                </p>
              </div>

              <div className="admin-ai-search">
                <Search size={17} />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email or target role..."
                />
              </div>
            </div>

            <div className="admin-ai-user-table">
              <div className="admin-ai-user-table-head">
                <span>User</span>
                <span>Target role</span>
                <span>Job matches</span>
                <span>Avg match</span>
                <span>Copilot</span>
                <span>Last AI activity</span>
                <span />
              </div>

              {filteredUsers.length === 0 ? (
                <div className="admin-ai-directory-empty">
                  <Users size={28} />
                  <strong>No users found</strong>
                  <span>Try a different search.</span>
                </div>
              ) : (
                filteredUsers.map((user) => (
                  <button
                    type="button"
                    className="admin-ai-user-row"
                    key={user.id}
                    onClick={() => loadUserDetails(user)}
                  >
                    <div className="admin-ai-user-identity">
                      <div className="admin-ai-user-avatar">
                        {(user.name || "U").charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <strong>{user.name}</strong>
                        <span>{user.email || user.username || "No email"}</span>
                      </div>
                    </div>

                    <div className="admin-ai-target-role">
                      {user.target_role || "No career goal"}
                    </div>

                    <div className="admin-ai-count">
                      {user.job_matches}
                    </div>

                    <div>
                      <span
                        className={`admin-ai-score-badge ${scoreClass(
                          user.average_match
                        )}`}
                      >
                        {user.job_matches > 0
                          ? `${user.average_match}%`
                          : "—"}
                      </span>
                    </div>

                    <div className="admin-ai-count">
                      {user.copilot_plans}
                    </div>

                    <div className="admin-ai-last-activity">
                      {user.last_ai_activity
                        ? formatDate(user.last_ai_activity)
                        : "No AI activity"}
                    </div>

                    <ChevronRight size={19} className="admin-ai-row-arrow" />
                  </button>
                ))
              )}
            </div>
          </section>

          <footer className="admin-ai-users-footer">
            AI analytics is based on stored Job Match and Career Copilot
            activity. Selecting a user opens their AI-specific details.
          </footer>
        </>
      ) : (
        <>
          <section className="admin-ai-detail-header">
            <button
              type="button"
              className="admin-ai-back-button"
              onClick={() => {
                setSelectedUser(null);
                setSelectedDetails(null);
                setError("");
              }}
            >
              <ArrowLeft size={16} />
              Back to all users
            </button>

            <div className="admin-ai-detail-identity">
              <div className="admin-ai-detail-avatar">
                {(detailUser?.name || "U").charAt(0).toUpperCase()}
              </div>

              <div>
                <div className="admin-ai-users-eyebrow">
                  <BrainCircuit size={15} />
                  USER AI PROFILE
                </div>
                <h1>{detailUser?.name || "User"}</h1>
                <p>
                  {detailUser?.email || detailUser?.username || "No email"}
                  {detailUser?.is_staff ? " • Administrator" : ""}
                </p>
              </div>

              <div
                className={`admin-ai-status-pill ${
                  detailUser?.is_active ? "active" : "inactive"
                }`}
              >
                {detailUser?.is_active ? "Active" : "Inactive"}
              </div>
            </div>
          </section>

          {error && (
            <div className="admin-ai-error">
              <XCircle size={18} />
              {error}
            </div>
          )}

          <section className="admin-ai-detail-stat-grid">
            <div className="admin-ai-detail-stat">
              <span>AI Job Matches</span>
              <strong>{overview.total_job_matches ?? 0}</strong>
              <small>Total analyses</small>
            </div>

            <div className="admin-ai-detail-stat">
              <span>Average Match</span>
              <strong>{overview.average_match ?? 0}%</strong>
              <small>Across analyzed jobs</small>
            </div>

            <div className="admin-ai-detail-stat">
              <span>Best Match</span>
              <strong>{overview.best_match ?? 0}%</strong>
              <small>Highest analyzed score</small>
            </div>

            <div className="admin-ai-detail-stat">
              <span>Copilot Readiness</span>
              <strong>{overview.average_readiness ?? 0}%</strong>
              <small>Average plan readiness</small>
            </div>

            <div className="admin-ai-detail-stat">
              <span>Copilot Plans</span>
              <strong>{overview.career_copilot_plans ?? 0}</strong>
              <small>Generated plans</small>
            </div>
          </section>

          <section className="admin-ai-detail-grid">

            <div className="admin-ai-detail-panel">
              <div className="admin-ai-detail-panel-heading">
                <div>
                  <h2>Career goal</h2>
                  <p>Latest target selected by the user.</p>
                </div>
                <Target size={20} />
              </div>

              {goals.length === 0 ? (
                <div className="admin-ai-detail-empty">
                  No career goal has been created.
                </div>
              ) : (
                <div className="admin-ai-goal-card">
                  <span>Current target role</span>
                  <strong>{goals[0].target_role || "Not specified"}</strong>
                  {goals[0].target_date && (
                    <small>
                      Target date: {formatDate(goals[0].target_date)}
                    </small>
                  )}
                </div>
              )}
            </div>

            <div className="admin-ai-detail-panel">
              <div className="admin-ai-detail-panel-heading">
                <div>
                  <h2>AI performance</h2>
                  <p>How this user's analyzed jobs are scoring.</p>
                </div>
                <BarChart3 size={20} />
              </div>

              <div className="admin-ai-detail-distribution">
                {[
                  ["Strong", distribution.strong, "strong"],
                  ["Good", distribution.good, "good"],
                  ["Consider", distribution.consider, "consider"],
                  ["Low", distribution.low, "low"],
                ].map(([label, count, key]) => (
                  <div key={key} className="admin-ai-detail-distribution-row">
                    <span>{label}</span>
                    <div>
                      <div
                        className={`admin-ai-detail-bar ${key}`}
                        style={{
                          width: `${
                            overview.total_job_matches
                              ? Math.min(
                                  100,
                                  (count / overview.total_job_matches) * 100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <strong>{count || 0}</strong>
                  </div>
                ))}
              </div>
            </div>

          </section>

          <section className="admin-ai-detail-grid">

            <div className="admin-ai-detail-panel">
              <div className="admin-ai-detail-panel-heading">
                <div>
                  <h2>Score components</h2>
                  <p>Average Job Match components for this user.</p>
                </div>
                <CheckCircle2 size={20} />
              </div>

              <div className="admin-ai-component-list">
                {[
                  ["Skills", components.skills],
                  ["Experience", components.experience],
                  ["Projects", components.projects],
                  ["Education", components.education],
                  ["Keywords", components.keywords],
                ].map(([label, value]) => (
                  <div className="admin-ai-component-item" key={label}>
                    <div>
                      <span>{label}</span>
                      <strong>{value ?? 0}%</strong>
                    </div>
                    <div className="admin-ai-component-track">
                      <div
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, value || 0)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-ai-detail-panel">
              <div className="admin-ai-detail-panel-heading">
                <div>
                  <h2>Skill intelligence</h2>
                  <p>Recurring strengths and gaps from Job Match history.</p>
                </div>
                <Sparkles size={20} />
              </div>

              <div className="admin-ai-skill-columns">
                <div>
                  <h3>
                    <CheckCircle2 size={15} />
                    Strongest skills
                  </h3>
                  <div className="admin-ai-skill-list">
                    {strengths.length === 0 ? (
                      <span className="admin-ai-muted">No matched skills yet.</span>
                    ) : (
                      strengths.slice(0, 10).map((item) => (
                        <div key={item.skill}>
                          <span>{item.skill}</span>
                          <strong>{item.count}</strong>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <h3>
                    <TrendingDown size={15} />
                    Recurring gaps
                  </h3>
                  <div className="admin-ai-skill-list">
                    {gaps.length === 0 ? (
                      <span className="admin-ai-muted">No recurring gaps yet.</span>
                    ) : (
                      gaps.slice(0, 10).map((item) => (
                        <div key={item.skill}>
                          <span>{item.skill}</span>
                          <strong>{item.count}</strong>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

          </section>

          <section className="admin-ai-detail-panel admin-ai-match-history">
            <div className="admin-ai-detail-panel-heading">
              <div>
                <h2>AI Job Match history</h2>
                <p>
                  Complete recent analysis details for {detailUser?.name || "this user"}.
                </p>
              </div>
              <Clock3 size={20} />
            </div>

            {matches.length === 0 ? (
              <div className="admin-ai-detail-empty">
                This user has not analyzed any jobs yet.
              </div>
            ) : (
              <div className="admin-ai-match-list">
                {matches.map((match) => (
                  <div className="admin-ai-match-card" key={match.id}>
                    <div className="admin-ai-match-main">
                      <div>
                        <div className="admin-ai-match-title-row">
                          <h3>{match.job_title}</h3>
                          <span
                            className={`admin-ai-score-badge ${scoreClass(
                              match.score
                            )}`}
                          >
                            {match.score}%
                          </span>
                        </div>

                        <p>
                          {match.company}
                          {match.location ? ` • ${match.location}` : ""}
                        </p>
                      </div>

                      <span className="admin-ai-match-date">
                        {formatDate(match.created_at)}
                      </span>
                    </div>

                    <div className="admin-ai-match-components">
                      <span>Skills {match.skills_score}%</span>
                      <span>Experience {match.experience_score}%</span>
                      <span>Projects {match.projects_score}%</span>
                      <span>Education {match.education_score}%</span>
                      <span>Keywords {match.keyword_score}%</span>
                    </div>

                    <div className="admin-ai-match-detail-columns">
                      <div>
                        <h4>Matched skills</h4>
                        <div className="admin-ai-inline-chips">
                          {(match.matched_skills || []).length === 0 ? (
                            <span>None recorded</span>
                          ) : (
                            match.matched_skills.slice(0, 8).map((skill) => (
                              <span key={skill}>{skill}</span>
                            ))
                          )}
                        </div>
                      </div>

                      <div>
                        <h4>Missing skills</h4>
                        <div className="admin-ai-inline-chips missing">
                          {(match.missing_skills || []).length === 0 ? (
                            <span>None recorded</span>
                          ) : (
                            match.missing_skills.slice(0, 8).map((skill) => (
                              <span key={skill}>{skill}</span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {(match.recommendation || match.recommendation_reason) && (
                      <div className="admin-ai-match-recommendation">
                        <strong>
                          Recommendation:{" "}
                          {match.recommendation || "Not specified"}
                        </strong>
                        {match.recommendation_reason && (
                          <span>{match.recommendation_reason}</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="admin-ai-detail-panel">
            <div className="admin-ai-detail-panel-heading">
              <div>
                <h2>Career Copilot plans</h2>
                <p>Plans generated for this user's career goals.</p>
              </div>
              <BrainCircuit size={20} />
            </div>

            {plans.length === 0 ? (
              <div className="admin-ai-detail-empty">
                This user has not generated a Career Copilot plan yet.
              </div>
            ) : (
              <div className="admin-ai-copilot-list">
                {plans.map((plan) => (
                  <div className="admin-ai-copilot-card" key={plan.id}>
                    <div className="admin-ai-copilot-top">
                      <div>
                        <span>Target role</span>
                        <h3>{plan.target_role}</h3>
                      </div>

                      <div className="admin-ai-readiness">
                        <span>Readiness</span>
                        <strong>{plan.readiness_score}%</strong>
                      </div>
                    </div>

                    <p>{plan.summary || "No summary recorded."}</p>

                    <div className="admin-ai-copilot-meta">
                      <span>
                        Created {formatDate(plan.created_at)}
                      </span>
                      <span>
                        {Array.isArray(plan.weekly_plan)
                          ? `${plan.weekly_plan.length} roadmap weeks`
                          : "Roadmap available"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <footer className="admin-ai-users-footer">
            Last AI activity: {formatDate(overview.last_ai_activity)}.
            This view is limited to AI-related product data.
          </footer>
        </>
      )}
    </main>
  );
}

export default AdminAIAnalytics;
