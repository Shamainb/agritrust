import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api";

const RegisterFarmer = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", growerNumber: "", phone: "" });
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.growerNumber || !form.phone) {
      setError("Farmer Name, Grower Number and Phone Number are required.");
      return;
    }
    setLoading(true);
    const formData = new FormData();
    formData.append("name", form.name.trim());
    formData.append("phone", form.phone);
    formData.append("email", "");
    formData.append("location", "");
    formData.append("national_id", "");
    formData.append("grower_number", form.growerNumber);
    formData.append("gender", "");
    formData.append("dob", "");
    try {
      const res = await fetch(`${API}/farmers`, { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Registration failed");
      }
      const farmer = await res.json();
      if (!farmer.farmer_id) throw new Error("Farmer ID not returned");
      window.location.href = `${API}/mosip/login?farmer_id=${farmer.farmer_id}`;
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container form-wrapper">
        <p className="back" onClick={() => navigate("/")}>{"<- Back to Dashboard"}</p>
        <h1 className="title">Link Digital ID</h1>



        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", padding: "12px 16px", borderRadius: 8, color: "#dc2626", marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="card">
            <h3 className="section-title">TIMB Registration Details</h3>
            <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 20 }}>
              All farmer personal details are held securely by TIMB.
              AgriTrust only requires the Grower Number to link auction records
              and the Phone Number to deliver SMS notifications.
            </p>

            <div className="field" style={{ marginBottom: 20 }}>
              <label style={{ fontWeight: 600, fontSize: 14, color: "#111827" }}>Farmer Name *</label>
              <input
                className="input" name="name" value={form.name}
                onChange={handleChange} placeholder="e.g. Paul Doe" required style={{ marginTop: 6 }}
              />
              <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                Used to identify the local AgriTrust farmer record before MOSIP verification.
              </p>
            </div>

            <div className="field" style={{ marginBottom: 20 }}>
              <label style={{ fontWeight: 600, fontSize: 14, color: "#111827" }}>Grower Number *</label>
              <input
                className="input" name="growerNumber" value={form.growerNumber}
                onChange={handleChange} placeholder="e.g. GRW-00123" required style={{ marginTop: 6 }}
              />
              <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                Issued by TIMB at grower registration. Used to match auction sale records.
              </p>
            </div>

            <div className="field">
              <label style={{ fontWeight: 600, fontSize: 14, color: "#111827" }}>Phone Number *</label>
              <input
                className="input" name="phone" value={form.phone}
                onChange={handleChange} placeholder="+263772123456" required style={{ marginTop: 6 }}
              />
              <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                Used to deliver SMS notifications when tobacco sells at auction.
              </p>
            </div>
          </div>



          <div className="form-buttons">
            <button type="button" className="btn-secondary" onClick={() => navigate("/")}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Linking..." : "Link Digital ID ->"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterFarmer;
