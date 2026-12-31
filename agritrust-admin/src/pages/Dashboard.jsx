import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api";

const Dashboard = () => {
  const navigate = useNavigate();
  const [farmers, setFarmers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  useEffect(() => {
    fetch(`${API}/farmers`)
      .then(r => r.json())
      .then(data => { setFarmers(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      fetch(`${API}/farmers`)
        .then(r => r.json())
        .then(data => { if (Array.isArray(data)) setFarmers(data); })
        .catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const filtered = farmers.filter(f =>
    f.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.farmer_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.grower_number?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = [
    { label: "Total Farmers", value: farmers.length, color: "#22c55e", bg: "#f0fdf4" },
    { label: "MOSIP Linked", value: farmers.filter(f => f.mosip_linked).length, color: "#3b82f6", bg: "#eff6ff" },
    { label: "Pending Linking", value: farmers.filter(f => !f.mosip_linked).length, color: "#f59e0b", bg: "#fffbeb" },
    { label: "Provinces", value: [...new Set(farmers.map(f => f.location).filter(Boolean))].length, color: "#8b5cf6", bg: "#f5f3ff" },
  ];

  const handleLinkMOSIP = (farmerId) => {
    window.open(`http://localhost:5000/api/mosip/login?farmer_id=${farmerId}`, "_blank");
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 30 }}>
          <img src="/logo.png" alt="AgriTrust" style={{ width: 38, height: 38, objectFit: "contain" }} />
          <span style={{ fontSize: 18, fontWeight: 700, color: "#111" }}>AgriTrust</span>
        </div>
        <p className="menu-title">MAIN MENU</p>
        <button className="menu-item active">Dashboard</button>
        <button className="menu-item" onClick={() => navigate("/register-farmer")}>Link Digital ID</button>
      </div>

      <div className="main">
        <div className="topbar">
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>Farmers Directory</h1>
            <p style={{ margin: "4px 0 0", color: "#6b7280", fontSize: 13 }}>{today}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Admin</div>
              <div style={{ fontSize: 12, color: "#6b7280" }}>AgriTrust System</div>
            </div>
            <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#22c55e", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700 }}>A</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
          {stats.map(({ label, value, color, bg }) => (
            <div key={label} className="card" style={{ display: "flex", alignItems: "center", gap: 16, padding: "20px 24px" }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: bg, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 700, color }}>{value}</div>
              </div>
              <div>
                <div style={{ fontSize: 13, color: "#6b7280" }}>{label}</div>
              </div>
            </div>
          ))}
        </div>

        {farmers.filter(f => !f.mosip_linked).length > 0 && (
          <div style={{
            background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10,
            padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 10
          }}>
            <span style={{ fontSize: 18 }}></span>
            <div>
              <span style={{ fontWeight: 600, color: "#92400e", fontSize: 13 }}>
                {farmers.filter(f => !f.mosip_linked).length} farmer(s) pending MOSIP Digital ID linking.
              </span>
              <span style={{ color: "#92400e", fontSize: 13 }}> Click "Link MOSIP ID" to link their identity via eSignet.</span>
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12 }}>
          <input
            className="input"
            placeholder="Search by name, farmer ID or grower number..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ flex: 1, maxWidth: 400 }}
          />
          <button className="btn-primary" onClick={() => navigate("/register-farmer")}>
            + Link Digital ID
          </button>
        </div>

        <div className="card table-card">
          {loading ? (
            <div className="empty"><p style={{ color: "#9ca3af" }}>Loading farmers...</p></div>
          ) : filtered.length === 0 ? (
            <div className="empty">
              <div className="empty-icon"></div>
              <p>No farmers found. Register your first farmer.</p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>FARMER</th>
                  <th>FARMER ID</th>
                  <th>GROWER NO.</th>
                  <th>PHONE</th>
                  <th>PROVINCE</th>
                  <th>DIGITAL ID</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(f => (
                  <tr key={f.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{f.name}</div>
                    </td>
                    <td>
                      <code style={{ background: "#f3f4f6", padding: "2px 8px", borderRadius: 4, fontSize: 12 }}>
                        {f.farmer_id}
                      </code>
                    </td>
                    <td style={{ color: "#6b7280", fontSize: 13 }}>{f.grower_number || "-"}</td>
                    <td style={{ fontSize: 13 }}>{f.phone}</td>
                    <td style={{ fontSize: 13 }}>{f.location}</td>
                    <td>
                      {f.mosip_linked ? (
                        <span style={{ background: "#dcfce7", color: "#16a34a", padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 600 }}>
                          Linked Linked
                        </span>
                      ) : (
                        <span style={{ background: "#fef9c3", color: "#ca8a04", padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 600 }}>
                          Pending
                        </span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          onClick={() => navigate(`/farmers/${f.farmer_id}`)}
                          style={{
                            background: "#22c55e", color: "#fff", border: "none",
                            borderRadius: 8, padding: "7px 14px", fontWeight: 600,
                            fontSize: 13, cursor: "pointer"
                          }}
                        >
                          View
                        </button>
                        {!f.mosip_linked && (
                          <button
                            onClick={() => handleLinkMOSIP(f.farmer_id)}
                            style={{
                              background: "#eff6ff", color: "#2563eb", border: "1px solid #bfdbfe",
                              borderRadius: 8, padding: "7px 14px", fontWeight: 600,
                              fontSize: 13, cursor: "pointer", whiteSpace: "nowrap"
                            }}
                          >
                            Link MOSIP ID
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="table-footer">
            <span style={{ fontSize: 13, color: "#6b7280" }}>
              Showing {filtered.length} of {farmers.length} farmers
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
