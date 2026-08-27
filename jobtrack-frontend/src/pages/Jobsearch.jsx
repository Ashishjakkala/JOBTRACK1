import { useState } from "react";
import client from "../api/client";
import "../App.css";

function JobSearch({ onTracked }) {
  const [query, setQuery] = useState("developer");
  const [location, setLocation] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    client
      .get("/jobs/search/", { params: { q: query, location } })
      .then((res) => setResults(res.data.results))
      .catch(() => setError("Could not fetch jobs. Try again."))
      .finally(() => setLoading(false));
  };

  const handleTrack = (job) => {
    client
      .post("/applications/", {
        company: job.company,
        role_title: job.title,
        status: "interested",
        source: "adzuna",
      })
      .then(() => {
        onTracked();
      })
      .catch(() => {
        setError("Could not track this job.");
      });
  };

  return (
    <div className="card">
      <h3>Discover Jobs</h3>

      <form onSubmit={handleSearch} className="search-row">
        <input
          type="text"
          className="input"
          placeholder="Job title (e.g. developer)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <input
          type="text"
          className="input"
          placeholder="Location (optional)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && <p className="error-text">{error}</p>}

      {results.map((job, idx) => (
        <div key={idx} className="job-row">
          <div>
            <div className="title">{job.title}</div>
            <div className="meta">
              {job.company} — {job.location}
            </div>
          </div>
          <button onClick={() => handleTrack(job)} className="btn btn-secondary">
            Track This
          </button>
        </div>
      ))}
    </div>
  );
}

export default JobSearch;