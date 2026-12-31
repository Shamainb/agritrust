import { useNavigate, useSearchParams } from "react-router-dom";

const RegisterError = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const message = params.get("message") || "An unexpected error occurred.";

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center",
      justifyContent: "center", background: "#f9fafb"
    }}>
      <div className="card" style={{ maxWidth: 480, width: "100%", textAlign: "center" }}>
        <div style={{
          width: 72, height: 72, borderRadius: "50%",
          background: "#fee2e2", display: "flex",
          alignItems: "center", justifyContent: "center",
          margin: "0 auto 20px", fontSize: 32
        }}>
          ✗
        </div>

        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8, color: "#dc2626" }}>
          MOSIP Linking Failed
        </h2>
        <p style={{ color: "#6b7280", marginBottom: 16 }}>
          The farmer was registered in AgriTrust but their MOSIP Digital ID could not be linked.
        </p>
        <div style={{
          background: "#fef2f2", border: "1px solid #fca5a5",
          padding: 12, borderRadius: 8, fontSize: 13,
          color: "#991b1b", marginBottom: 24, wordBreak: "break-word"
        }}>
          {decodeURIComponent(message)}
        </div>
        <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 24 }}>
          You can retry the MOSIP linking from the Dashboard using the <strong>"Link MOSIP ID"</strong> action.
        </p>

        <button className="btn-primary" onClick={() => navigate("/")}>
          Go to Dashboard
        </button>
      </div>
    </div>
  );
};

export default RegisterError;