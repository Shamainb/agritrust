import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const API = "http://localhost:5000/api";

const RegisterSuccess = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [farmer, setFarmer] = useState(null);
  const [loading, setLoading] = useState(true);

  const farmer_id = params.get("farmer_id");
  const mosip_id = decodeURIComponent(params.get("mosip_id") || "");
  const status = params.get("status");

  const cleanMosipId = mosip_id && !mosip_id.includes("native code") ? mosip_id : null;

  useEffect(() => {
    if (!farmer_id) return;
    fetch(`${API}/farmers/${farmer_id}`)
      .then(r => r.json())
      .then(data => { setFarmer(data.error ? null : data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [farmer_id]);

  const initials = farmer?.name?.split(" ").map(n => n[0]).join("").toUpperCase();
  const fmt = (d) => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center",
      justifyContent: "center", background: "#f9fafb", padding: 16
    }}>
      <div style={{ maxWidth: 520, width: "100%" }}>

        <div style={{
          background: "#dcfce7", borderRadius: 16, padding: "20px 24px",
          marginBottom: 16, display: "flex", alignItems: "center", gap: 14
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: "50%", background: "#22c55e",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontSize: 22, flexShrink: 0
          }}>✓</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: "#15803d" }}>
              {status === "already_linked" ? "Already Linked" : "Digital ID Linked Successfully!"}
            </div>
            <div style={{ fontSize: 13, color: "#166534", marginTop: 2 }}>
              {status === "already_linked"
                ? "This MOSIP identity was already linked to a farmer profile."
                : "Farmer registered and MOSIP Digital ID linked in one step."}
            </div>
          </div>
        </div>

        <div style={{
          background: "#fff", borderRadius: 16, padding: 24,
          boxShadow: "0 1px 3px rgba(0,0,0,0.08)", marginBottom: 16
        }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: 24, color: "#9ca3af" }}>Loading farmer details...</div>
          ) : farmer ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
                {farmer.photo_url ? (
                  <img src={farmer.photo_url} alt={farmer.name}
                    style={{ width: 72, height: 72, borderRadius: "50%", objectFit: "cover", border: "3px solid #dcfce7" }} />
                ) : (
                  <div style={{
                    width: 72, height: 72, borderRadius: "50%", background: "#dcfce7",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 24, fontWeight: 700, color: "#16a34a", flexShrink: 0
                  }}>{initials}</div>
                )}
                <div>
                  <div style={{ fontWeight: 700, fontSize: 18 }}>{farmer.name}</div>
                  <div style={{ fontSize: 13, color: "#6b7280", marginTop: 2 }}>{farmer.email}</div>
                  <div style={{ fontSize: 13, color: "#6b7280" }}>{farmer.phone}</div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                {[
                  { label: "FARMER ID", value: farmer.farmer_id, bg: "#dcfce7", color: "#16a34a" },
                  { label: "GROWER NO.", value: farmer.grower_number || "—", bg: "#f3f4f6", color: "#374151" },
                  { label: "LOCATION", value: farmer.location, bg: "#f3f4f6", color: "#374151" },
                  { label: "REGISTERED", value: fmt(farmer.created_at), bg: "#f3f4f6", color: "#374151" },
                ].map(({ label, value, bg, color }) => (
                  <div key={label} style={{ background: bg, borderRadius: 10, padding: "10px 14px" }}>
                    <div style={{ fontSize: 10, color: "#9ca3af", fontWeight: 600, letterSpacing: 1, marginBottom: 4 }}>{label}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color }}>{value}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: "#eff6ff", borderRadius: 10, padding: "12px 14px", marginBottom: 16 }}>
                <div style={{ fontSize: 10, color: "#93c5fd", fontWeight: 600, letterSpacing: 1, marginBottom: 6 }}>MOSIP DIGITAL ID</div>
                {cleanMosipId ? (
                  <code style={{ fontSize: 12, color: "#2563eb", wordBreak: "break-all", display: "block", lineHeight: 1.6 }}>
                    {cleanMosipId}
                  </code>
                ) : (
                  <div style={{ fontWeight: 600, color: "#2563eb", fontSize: 13 }}>✓ Linked via MOSIP eSignet</div>
                )}
              </div>

              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "10px 14px", background: "#f0fdf4", borderRadius: 10
              }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }}></div>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#16a34a" }}>
                  Digital ID Status: Active & Linked
                </span>
              </div>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: 24, color: "#9ca3af" }}>
              Farmer ID: {farmer_id}
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => navigate("/register-farmer")} style={{
            flex: 1, padding: 12, borderRadius: 10, border: "1px solid #e5e7eb",
            background: "#fff", cursor: "pointer", fontWeight: 500, fontSize: 14
          }}>
            Register Another
          </button>
          <button onClick={() => navigate(`/farmers/${farmer_id}`)} style={{
            flex: 1, padding: 12, borderRadius: 10, border: "none",
            background: "#3b82f6", color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 14
          }}>
            View Full Profile
          </button>
          <button onClick={() => navigate("/")} style={{
            flex: 1, padding: 12, borderRadius: 10, border: "none",
            background: "#22c55e", color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 14
          }}>
            Dashboard
          </button>
        </div>

      </div>
    </div>
  );
};

export default RegisterSuccess;