import { useState } from "react";
import client from "../api/client";
import "../App.css";

function AddApplication({ onAdded }) {
  const [company, setCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    client
      .post("/applications/", {
        company,
        role_title: roleTitle,
        status: "interested",
      })
      .then(() => {
        setCompany("");
        setRoleTitle("");
        onAdded();
      })
      .catch(() => {
        setError("Could not add application.");
      });
  };

  return (
    <div className="card">
      <h3>Add Application Manually</h3>

      <form onSubmit={handleSubmit} className="search-row">
        <input
          type="text"
          className="input"
          placeholder="Company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />
        <input
          type="text"
          className="input"
          placeholder="Role title"
          value={roleTitle}
          onChange={(e) => setRoleTitle(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          Add
        </button>
      </form>

      {error && <p className="error-text">{error}</p>}
    </div>
  );
}

export default AddApplication;