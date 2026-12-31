import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api";

const AutoFillBox = ({ recordType, onExtracted }) => {
  const fileRef = useRef(null);
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setStatus("reading");
    setMessage("Reading document...");

    const formData = new FormData();
    formData.append("document", file);
    formData.append("record_type", recordType);

    try {
      const res = await fetch(`${API}/extract`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Extraction failed");
      onExtracted(data.extracted);
      setStatus("done");
      setMessage("Fields filled from document. Review and confirm.");
    } catch (err) {
      setStatus("error");
      setMessage(err.message || "Could not read document");
    } finally {
      e.target.value = "";
    }
  };

  const bgMap = { idle: "#f0fdf4", reading: "#eff6ff", done: "#f0fdf4", error: "#fef2f2" };
  const borderMap = { idle: "#86efac", reading: "#93c5fd", done: "#86efac", error: "#fca5a5" };
  const colorMap = { idle: "#166534", reading: "#1e40af", done: "#166534", error: "#dc2626" };

  return (
    <div style={{
      background: bgMap[status], border: `1px solid ${borderMap[status]}`,
      borderRadius: 10, padding: "14px 16px", marginBottom: 18,
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: colorMap[status], marginBottom: 2 }}>
          {status === "idle" && "Auto-fill from Document"}
          {status === "reading" && "Reading document..."}
          {status === "done" && "Fields auto-filled"}
          {status === "error" && "Could not read document"}
        </div>
        <div style={{ fontSize: 12, color: colorMap[status], opacity: 0.8 }}>
          {status === "idle"
            ? "Upload a PDF or photo of the document to fill in fields automatically"
            : message}
        </div>
      </div>
      {status !== "reading" && (
        <>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            style={{
              padding: "8px 16px", borderRadius: 8, border: "none",
              background: status === "error" ? "#ef4444" : "#22c55e",
              color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap"
            }}>
            {status === "done" ? "Re-upload" : status === "error" ? "Try Again" : "Upload Document"}
          </button>
          <input ref={fileRef} type="file" hidden accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleFile} />
        </>
      )}
      {status === "reading" && (
        <div style={{ fontSize: 13, color: "#1e40af", fontWeight: 600 }}>Please wait...</div>
      )}
    </div>
  );
};

const fmt = (d) => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";

const StatusBadge = ({ status }) => {
  const colors = {
    Active: { bg: "#dcfce7", color: "#16a34a" },
    Completed: { bg: "#f3f4f6", color: "#6b7280" },
    Pending: { bg: "#fef9c3", color: "#ca8a04" },
    Repaid: { bg: "#f3f4f6", color: "#6b7280" },
    Overdue: { bg: "#fee2e2", color: "#dc2626" },
    Defaulted: { bg: "#fee2e2", color: "#dc2626" },
    "Above Market": { bg: "#dcfce7", color: "#16a34a" },
    "Fair": { bg: "#dbeafe", color: "#2563eb" },
    "Below Market": { bg: "#fee2e2", color: "#dc2626" },
  };
  const s = colors[status] || { bg: "#f3f4f6", color: "#6b7280" };
  return <span style={{ background: s.bg, color: s.color, padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 600 }}>{status}</span>;
};

const InfoRow = ({ label, value }) => (
  <div style={{ display: "flex", justifyContent: "space-between", padding: "11px 0", borderBottom: "1px solid #f3f4f6" }}>
    <span style={{ fontSize: 13, color: "#6b7280" }}>{label}</span>
    <span style={{ fontSize: 13, fontWeight: 600 }}>{value || "—"}</span>
  </div>
);

const ConfirmDialog = ({ message, onConfirm, onCancel }) => (
  <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000 }}>
    <div style={{ background: "#fff", borderRadius: 14, padding: 28, maxWidth: 380, width: "100%", margin: 16, boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
      <h3 style={{ margin: "0 0 10px", fontSize: 17, fontWeight: 700 }}>Are you sure?</h3>
      <p style={{ margin: "0 0 22px", color: "#6b7280", fontSize: 14 }}>{message}</p>
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={onCancel} style={{ flex: 1, padding: "10px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", fontWeight: 500 }}>Cancel</button>
        <button onClick={onConfirm} style={{ flex: 1, padding: "10px", borderRadius: 8, border: "none", background: "#ef4444", color: "#fff", cursor: "pointer", fontWeight: 700 }}>Delete</button>
      </div>
    </div>
  </div>
);

const ThreeDotMenu = ({ onEdit, onDelete }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={() => setOpen(o => !o)} style={{
        background: "none", border: "none", cursor: "pointer", padding: "4px 8px",
        borderRadius: 6, fontSize: 18, color: "#9ca3af", lineHeight: 1
      }}>...</button>
      {open && (
        <div style={{
          position: "absolute", right: 0, top: "100%", background: "#fff",
          borderRadius: 10, boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          border: "1px solid #f3f4f6", zIndex: 100, minWidth: 130, overflow: "hidden"
        }}>
          <button onClick={() => { onEdit(); setOpen(false); }} style={{
            display: "block", width: "100%", padding: "10px 16px", background: "none",
            border: "none", cursor: "pointer", textAlign: "left", fontSize: 13,
            fontWeight: 500, color: "#374151"
          }}
            onMouseEnter={e => e.target.style.background = "#f9fafb"}
            onMouseLeave={e => e.target.style.background = "none"}
          >Edit</button>
          <button onClick={() => { onDelete(); setOpen(false); }} style={{
            display: "block", width: "100%", padding: "10px 16px", background: "none",
            border: "none", cursor: "pointer", textAlign: "left", fontSize: 13,
            fontWeight: 500, color: "#ef4444"
          }}
            onMouseEnter={e => e.target.style.background = "#fef2f2"}
            onMouseLeave={e => e.target.style.background = "none"}
          >Delete</button>
        </div>
      )}
    </div>
  );
};

const DocumentSection = ({ recordType, recordId, farmerId }) => {
  const [docs, setDocs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!recordId) return;
    fetch(`${API}/documents/${recordType}/${recordId}`)
      .then(r => r.json())
      .then(d => setDocs(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [recordType, recordId]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("document", file);
    formData.append("farmer_id", farmerId);
    try {
      const res = await fetch(`${API}/documents/${recordType}/${recordId}`, {
        method: "POST", body: formData
      });
      const doc = await res.json();
      if (res.ok) setDocs(p => [doc, ...p]);
    } catch (err) { console.error(err); }
    finally { setUploading(false); e.target.value = ""; }
  };

  const handleDelete = async (docId) => {
    try {
      await fetch(`${API}/documents/${docId}`, { method: "DELETE" });
      setDocs(p => p.filter(d => d.id !== docId));
    } catch (err) { console.error(err); }
  };

  const getIcon = (filename) => {
    if (!filename) return "DOC";
    const ext = filename.split(".").pop()?.toLowerCase();
    if (ext === "pdf") return "PDF";
    if (["jpg", "jpeg", "png", "webp"].includes(ext)) return "IMG";
    return "DOC";
  };

  return (
    <div style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid #f3f4f6" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <label style={{ fontSize: 13, fontWeight: 700, color: "#374151" }}>Attached Documents</label>
        <button onClick={() => fileRef.current?.click()} disabled={uploading} style={{
          padding: "6px 14px", borderRadius: 7, border: "1px solid #e5e7eb",
          background: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#374151"
        }}>
          {uploading ? "Uploading..." : "+ Upload"}
        </button>
        <input ref={fileRef} type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={handleUpload} />
      </div>

      {docs.length === 0 ? (
        <div style={{
          border: "2px dashed #e5e7eb", borderRadius: 10, padding: "20px",
          textAlign: "center", cursor: "pointer", color: "#9ca3af", fontSize: 13
        }} onClick={() => fileRef.current?.click()}>
          Click Upload to attach documents (PDF, JPG, PNG)
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {docs.map(doc => (
            <div key={doc.id} style={{
              display: "flex", alignItems: "center", gap: 10,
              background: "#f9fafb", borderRadius: 8, padding: "10px 14px",
              border: "1px solid #f3f4f6"
            }}>
              <span style={{ fontSize: 11, fontWeight: 700, background: "#e5e7eb", padding: "2px 6px", borderRadius: 4, color: "#374151" }}>{getIcon(doc.filename)}</span>
              <a href={doc.file_url} target="_blank" rel="noreferrer" style={{
                flex: 1, fontSize: 13, color: "#2563eb", textDecoration: "none",
                fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
              }}>
                {doc.filename}
              </a>
              <span style={{ fontSize: 11, color: "#9ca3af", whiteSpace: "nowrap" }}>
                {new Date(doc.uploaded_at).toLocaleDateString("en-GB")}
              </span>
              <button onClick={() => handleDelete(doc.id)} style={{
                background: "none", border: "none", cursor: "pointer",
                color: "#9ca3af", fontSize: 16, padding: "2px 4px", lineHeight: 1
              }}
                onMouseEnter={e => e.target.style.color = "#ef4444"}
                onMouseLeave={e => e.target.style.color = "#9ca3af"}
              >x</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const Modal = ({ title, onClose, children }) => (
  <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
    <div style={{ background: "#fff", borderRadius: 16, padding: 28, width: "100%", maxWidth: 580, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h3 style={{ fontWeight: 700, fontSize: 18, margin: 0 }}>{title}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#9ca3af" }}>x</button>
      </div>
      {children}
    </div>
  </div>
);

const inp = { padding: "10px 12px", borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 14, outline: "none", width: "100%", boxSizing: "border-box" };
const sel = { ...inp, background: "#fff" };

const Field = ({ label, children, required }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}>
    <label style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>
      {label}{required && <span style={{ color: "#ef4444" }}> *</span>}
    </label>
    {children}
  </div>
);

const SectionLabel = ({ children }) => (
  <div style={{ gridColumn: "1 / -1", fontSize: 11, fontWeight: 700, color: "#9ca3af", letterSpacing: "0.08em", textTransform: "uppercase", paddingTop: 6, paddingBottom: 2, borderBottom: "1px solid #f3f4f6", marginBottom: 4 }}>
    {children}
  </div>
);

const ErrBox = ({ msg }) => msg ? (
  <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", padding: "10px 14px", borderRadius: 8, color: "#dc2626", marginBottom: 14, fontSize: 13 }}>{msg}</div>
) : null;

const FormBtns = ({ onClose, saving, label }) => (
  <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
    <button type="button" onClick={onClose} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", fontWeight: 500 }}>Cancel</button>
    <button type="submit" disabled={saving} style={{ flex: 1, padding: 10, borderRadius: 8, border: "none", background: "#22c55e", color: "#fff", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>
      {saving ? "Saving..." : label}
    </button>
  </div>
);

const ContractForm = ({ farmerId, initial, onSave, onClose }) => {
  const isEdit = !!initial;
  const [form, setForm] = useState({
    buyer: initial?.buyer || "",
    contract_type: initial?.contract_type || "Supply",
    grade: initial?.grade || "A",
    quantity_kg: initial?.quantity_kg || "",
    value: initial?.value || "",
    interest_rate: initial?.interest_rate || "",
    repayment: initial?.repayment || "",
    start_date: initial?.start_date?.split("T")[0] || "",
    end_date: initial?.end_date?.split("T")[0] || "",
    status: initial?.status || "Active",
    season: initial?.season || new Date().getFullYear().toString()
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleExtracted = (extracted) => {
    setForm(f => ({
      ...f,
      buyer: extracted.buyer || f.buyer,
      contract_type: extracted.contract_type || f.contract_type,
      grade: extracted.grade || f.grade,
      quantity_kg: extracted.quantity_kg || f.quantity_kg,
      value: extracted.value || f.value,
      interest_rate: extracted.interest_rate || f.interest_rate,
      repayment: extracted.repayment || f.repayment,
      start_date: extracted.start_date || f.start_date,
      end_date: extracted.end_date || f.end_date,
      status: extracted.status || f.status,
      season: extracted.season || f.season,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.buyer) return setErr("Buyer / lender name is required");
    setSaving(true); setErr("");
    try {
      const url = isEdit
        ? `${API}/farmers/${farmerId}/contracts/${initial.contract_id}`
        : `${API}/farmers/${farmerId}/contracts`;
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      onSave(data, isEdit);
    } catch (e) { setErr(e.message); setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit}>
      <AutoFillBox recordType="contract" onExtracted={handleExtracted} />
      <ErrBox msg={err} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>

        <SectionLabel>Contract Details</SectionLabel>

        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Buyer / Lender Name" required>
            <input style={inp} value={form.buyer} onChange={e => set("buyer", e.target.value)} placeholder="e.g. Tobacco Sales Ltd" />
          </Field>
        </div>

        <Field label="Contract Type" required>
          <select style={sel} value={form.contract_type} onChange={e => set("contract_type", e.target.value)}>
            <option>Supply</option>
            <option>Loan</option>
            <option>Lease</option>
            <option>Other</option>
          </select>
        </Field>

        <Field label="Status">
          <select style={sel} value={form.status} onChange={e => set("status", e.target.value)}>
            <option>Active</option>
            <option>Pending</option>
            <option>Completed</option>
            <option>Defaulted</option>
          </select>
        </Field>

        <Field label="Start Date"><input style={inp} type="date" value={form.start_date} onChange={e => set("start_date", e.target.value)} /></Field>
        <Field label="End Date"><input style={inp} type="date" value={form.end_date} onChange={e => set("end_date", e.target.value)} /></Field>

        <SectionLabel>Financial Terms</SectionLabel>

        <Field label="Amount / Contract Value ($)">
          <input style={inp} type="number" value={form.value} onChange={e => set("value", e.target.value)} placeholder="6200" />
        </Field>

        <Field label="Interest Rate (%)">
          <input style={inp} type="number" value={form.interest_rate} onChange={e => set("interest_rate", e.target.value)} placeholder="15" />
        </Field>

        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Repayment Terms">
            <input style={inp} value={form.repayment} onChange={e => set("repayment", e.target.value)} placeholder="e.g. Deducted at auction" />
          </Field>
        </div>

        <SectionLabel>Tobacco Details</SectionLabel>

        <Field label="Grade">
          <select style={sel} value={form.grade} onChange={e => set("grade", e.target.value)}>
            <option>A</option><option>B</option><option>C</option><option>D</option>
          </select>
        </Field>

        <Field label="Quantity (kg)">
          <input style={inp} type="number" value={form.quantity_kg} onChange={e => set("quantity_kg", e.target.value)} placeholder="2000" />
        </Field>

        <Field label="Season">
          <input style={inp} value={form.season} onChange={e => set("season", e.target.value)} placeholder="e.g. 2025/2026" />
        </Field>

      </div>

      {isEdit && initial?.contract_id && (
        <DocumentSection recordType="contract" recordId={initial.contract_id} farmerId={farmerId} />
      )}
      <FormBtns onClose={onClose} saving={saving} label={isEdit ? "Update Contract" : "Save Contract"} />
    </form>
  );
};

const LoanForm = ({ farmerId, initial, onSave, onClose }) => {
  const isEdit = !!initial;
  const [form, setForm] = useState({
    type: initial?.type || "",
    amount: initial?.amount || "",
    interest_rate: initial?.interest_rate || "",
    issued_date: initial?.issued_date?.split("T")[0] || "",
    due_date: initial?.due_date?.split("T")[0] || "",
    repayment_schedule: initial?.repayment_schedule || "",
    outstanding_balance: initial?.outstanding_balance || "",
    status: initial?.status || "Active",
    supplier: initial?.supplier || ""
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleExtracted = (extracted) => {
    setForm(f => ({
      ...f,
      type: extracted.type || f.type,
      supplier: extracted.supplier || f.supplier,
      amount: extracted.amount || f.amount,
      interest_rate: extracted.interest_rate || f.interest_rate,
      outstanding_balance: extracted.outstanding_balance || f.outstanding_balance,
      repayment_schedule: extracted.repayment_schedule || f.repayment_schedule,
      issued_date: extracted.issued_date || f.issued_date,
      due_date: extracted.due_date || f.due_date,
      status: extracted.status || f.status,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.type || !form.amount) return setErr("Input type and amount are required");
    setSaving(true); setErr("");
    try {
      const url = isEdit
        ? `${API}/farmers/${farmerId}/loans/${initial.loan_id}`
        : `${API}/farmers/${farmerId}/loans`;
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      onSave(data, isEdit);
    } catch (e) { setErr(e.message); setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit}>
      <AutoFillBox recordType="loan" onExtracted={handleExtracted} />
      <ErrBox msg={err} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>

        <SectionLabel>Loan Details</SectionLabel>

        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Input Type" required>
            <select style={sel} value={form.type} onChange={e => set("type", e.target.value)}>
              <option value="">Select type</option>
              <option>Fertiliser</option>
              <option>Seed Pack</option>
              <option>Chemicals</option>
              <option>Equipment</option>
              <option>Cash Advance</option>
              <option>Other</option>
            </select>
          </Field>
        </div>

        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Supplier">
            <input style={inp} value={form.supplier} onChange={e => set("supplier", e.target.value)} placeholder="e.g. Seedco, Windmill, Agricura" />
          </Field>
        </div>

        <SectionLabel>Financial Terms</SectionLabel>

        <Field label="Loan Amount ($)" required>
          <input style={inp} type="number" value={form.amount} onChange={e => set("amount", e.target.value)} placeholder="1200" />
        </Field>

        <Field label="Interest Rate (%)">
          <input style={inp} type="number" value={form.interest_rate} onChange={e => set("interest_rate", e.target.value)} placeholder="12" />
        </Field>

        <Field label="Outstanding Balance ($)">
          <input style={inp} type="number" value={form.outstanding_balance} onChange={e => set("outstanding_balance", e.target.value)} placeholder="800" />
        </Field>

        <Field label="Status">
          <select style={sel} value={form.status} onChange={e => set("status", e.target.value)}>
            <option>Active</option>
            <option>Repaid</option>
            <option>Overdue</option>
            <option>Defaulted</option>
          </select>
        </Field>

        <Field label="Disbursement Date">
          <input style={inp} type="date" value={form.issued_date} onChange={e => set("issued_date", e.target.value)} />
        </Field>

        <Field label="Due Date">
          <input style={inp} type="date" value={form.due_date} onChange={e => set("due_date", e.target.value)} />
        </Field>

        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Repayment Schedule">
            <input style={inp} value={form.repayment_schedule} onChange={e => set("repayment_schedule", e.target.value)} placeholder="e.g. Monthly deductions at auction, or lump sum at season end" />
          </Field>
        </div>

      </div>

      {isEdit && initial?.loan_id && (
        <DocumentSection recordType="loan" recordId={initial.loan_id} farmerId={farmerId} />
      )}
      <FormBtns onClose={onClose} saving={saving} label={isEdit ? "Update Loan" : "Save Loan"} />
    </form>
  );
};

const HarvestForm = ({ farmerId, initial, onSave, onClose }) => {
  const isEdit = !!initial;
  const [form, setForm] = useState({
    crop_type: initial?.crop_type || "Tobacco",
    season: initial?.season || new Date().getFullYear().toString(),
    grade: initial?.grade || "A",
    hectares: initial?.hectares || "",
    weight_kg: initial?.weight_kg || "",
    selling_price: initial?.selling_price || "",
    buyer: initial?.buyer || "",
    delivered_date: initial?.delivered_date?.split("T")[0] || "",
    warehouse: initial?.warehouse || ""
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleExtracted = (extracted) => {
    setForm(f => ({
      ...f,
      crop_type: extracted.crop_type || f.crop_type,
      season: extracted.season || f.season,
      grade: extracted.grade || f.grade,
      hectares: extracted.hectares || f.hectares,
      weight_kg: extracted.weight_kg || f.weight_kg,
      selling_price: extracted.selling_price || f.selling_price,
      buyer: extracted.buyer || f.buyer,
      delivered_date: extracted.delivered_date || f.delivered_date,
      warehouse: extracted.warehouse || f.warehouse,
    }));
  };

  const yieldTons = form.weight_kg ? (parseFloat(form.weight_kg) / 1000).toFixed(2) : null;
  const totalValue = form.weight_kg && form.selling_price
    ? (parseFloat(form.weight_kg) * parseFloat(form.selling_price)).toFixed(2) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.weight_kg) return setErr("Yield (kg) is required");
    setSaving(true); setErr("");
    try {
      const url = isEdit
        ? `${API}/farmers/${farmerId}/harvests/${initial.harvest_id}`
        : `${API}/farmers/${farmerId}/harvests`;
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, yield_tons: yieldTons })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      onSave(data, isEdit);
    } catch (e) { setErr(e.message); setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit}>
      <AutoFillBox recordType="harvest" onExtracted={handleExtracted} />
      <ErrBox msg={err} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>

        <SectionLabel>Crop Details</SectionLabel>

        <Field label="Crop Type">
          <select style={sel} value={form.crop_type} onChange={e => set("crop_type", e.target.value)}>
            <option>Tobacco</option>
            <option>Maize</option>
            <option>Soya Bean</option>
            <option>Cotton</option>
            <option>Other</option>
          </select>
        </Field>

        <Field label="Season">
          <input style={inp} value={form.season} onChange={e => set("season", e.target.value)} placeholder="e.g. 2025/2026" />
        </Field>

        <Field label="Grade">
          <select style={sel} value={form.grade} onChange={e => set("grade", e.target.value)}>
            <option>A</option><option>B</option><option>C</option><option>D</option>
          </select>
        </Field>

        <Field label="Hectares Planted">
          <input style={inp} type="number" step="0.1" value={form.hectares} onChange={e => set("hectares", e.target.value)} placeholder="5.0" />
        </Field>

        <SectionLabel>Yield</SectionLabel>

        <Field label="Yield (kg)" required>
          <input style={inp} type="number" value={form.weight_kg} onChange={e => set("weight_kg", e.target.value)} placeholder="1800" />
        </Field>

        <Field label="Yield (tons) — auto">
          <input style={{ ...inp, background: "#f9fafb", color: "#6b7280" }} readOnly value={yieldTons || ""} placeholder="Auto-calculated" />
        </Field>

        <SectionLabel>Sale Details</SectionLabel>

        <Field label="Selling Price ($/kg)">
          <input style={inp} type="number" step="0.01" value={form.selling_price} onChange={e => set("selling_price", e.target.value)} placeholder="3.10" />
        </Field>

        <Field label="Buyer">
          <input style={inp} value={form.buyer} onChange={e => set("buyer", e.target.value)} placeholder="e.g. Tobacco Sales Ltd" />
        </Field>

        <Field label="Delivered Date">
          <input style={inp} type="date" value={form.delivered_date} onChange={e => set("delivered_date", e.target.value)} />
        </Field>

        <Field label="Warehouse / Depot">
          <input style={inp} value={form.warehouse} onChange={e => set("warehouse", e.target.value)} placeholder="e.g. Harare Auction Floor 1" />
        </Field>

      </div>

      {totalValue && (
        <div style={{ background: "#f9fafb", borderRadius: 10, padding: 14, marginBottom: 12, marginTop: 4, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 2 }}>ESTIMATED TOTAL VALUE</div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>${Number(totalValue).toLocaleString()}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 2 }}>YIELD</div>
            <div style={{ fontWeight: 600, fontSize: 15, color: "#374151" }}>{yieldTons} tons</div>
          </div>
        </div>
      )}

      {isEdit && initial?.harvest_id && (
        <DocumentSection recordType="harvest" recordId={initial.harvest_id} farmerId={farmerId} />
      )}
      <FormBtns onClose={onClose} saving={saving} label={isEdit ? "Update Record" : "Save Record"} />
    </form>
  );
};

const Sidebar = ({ navigate }) => (
  <div className="sidebar">
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 30 }}>
      <img src="/logo.png" alt="AgriTrust" style={{ width: 38, height: 38, objectFit: "contain" }} />
      <span style={{ fontSize: 18, fontWeight: 700, color: "#111" }}>AgriTrust</span>
    </div>
    <p className="menu-title">MAIN MENU</p>
    <button className="menu-item" onClick={() => navigate("/")}>Dashboard</button>
    <button className="menu-item" onClick={() => navigate("/register-farmer")}>Link Digital ID</button>
  </div>
);

const FarmerProfile = () => {
  const { farmerId } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [farmer, setFarmer] = useState(null);
  const [contracts, setContracts] = useState([]);
  const [loans, setLoans] = useState([]);
  const [harvests, setHarvests] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    if (!farmerId) return;
    setLoading(true);
    Promise.all([
      fetch(`${API}/farmers/${farmerId}`).then(r => r.json()),
      fetch(`${API}/farmers/${farmerId}/contracts`).then(r => r.json()),
      fetch(`${API}/farmers/${farmerId}/loans`).then(r => r.json()),
      fetch(`${API}/farmers/${farmerId}/harvests`).then(r => r.json()),
      fetch(`${API}/farmers/${farmerId}/sales`).then(r => r.json()),
    ]).then(([f, c, l, h, s]) => {
      setFarmer(f.error ? null : f);
      setContracts(Array.isArray(c) ? c : []);
      setLoans(Array.isArray(l) ? l : []);
      setHarvests(Array.isArray(h) ? h : []);
      setSales(Array.isArray(s) ? s : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [farmerId]);

  const handleSave = (type, data, isEdit) => {
    if (type === "contract") setContracts(p => isEdit ? p.map(r => r.contract_id === data.contract_id ? data : r) : [data, ...p]);
    if (type === "loan") setLoans(p => isEdit ? p.map(r => r.loan_id === data.loan_id ? data : r) : [data, ...p]);
    if (type === "harvest") setHarvests(p => isEdit ? p.map(r => r.harvest_id === data.harvest_id ? data : r) : [data, ...p]);
    if (type === "sale") setSales(p => isEdit ? p.map(r => r.sale_id === data.sale_id ? data : r) : [data, ...p]);
    setModal(null);
  };

  const handleDelete = async () => {
    if (!confirm) return;
    const { type, id } = confirm;
    const urls = {
      contract: `${API}/farmers/${farmerId}/contracts/${id}`,
      loan: `${API}/farmers/${farmerId}/loans/${id}`,
      harvest: `${API}/farmers/${farmerId}/harvests/${id}`,
      sale: `${API}/farmers/${farmerId}/sales/${id}`,
    };
    try {
      await fetch(urls[type], { method: "DELETE" });
      if (type === "contract") setContracts(p => p.filter(r => r.contract_id !== id));
      if (type === "loan") setLoans(p => p.filter(r => r.loan_id !== id));
      if (type === "harvest") setHarvests(p => p.filter(r => r.harvest_id !== id));
      if (type === "sale") setSales(p => p.filter(r => r.sale_id !== id));
    } catch (err) { console.error(err); }
    setConfirm(null);
  };

  if (loading) return (
    <div className="layout">
      <Sidebar navigate={navigate} />
      <div className="main" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#9ca3af" }}>Loading farmer profile...</p>
      </div>
    </div>
  );

  if (!farmer) return (
    <div className="layout">
      <Sidebar navigate={navigate} />
      <div className="main" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <h2>Farmer not found</h2>
          <p style={{ color: "#6b7280", marginBottom: 20 }}>No record found for ID: {farmerId}</p>
          <button className="btn-primary" onClick={() => navigate("/")}>Back to Dashboard</button>
        </div>
      </div>
    </div>
  );

  const initials = farmer.name?.split(" ").map(n => n[0]).join("").toUpperCase();
  const totalSalesValue = sales.reduce((sum, s) => sum + parseFloat(s.total_value || 0), 0);
  const totalLoans = loans.reduce((sum, l) => sum + parseFloat(l.amount || 0), 0);
  const totalOutstanding = loans.filter(l => l.status === "Active" || l.status === "Overdue")
    .reduce((sum, l) => sum + parseFloat(l.outstanding_balance || l.amount || 0), 0);

  const AddBtn = ({ label, onClick }) => (
    <button onClick={onClick} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#22c55e", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
      + {label}
    </button>
  );

  const EmptyState = ({ msg }) => (
    <div style={{ textAlign: "center", padding: "48px 24px", color: "#9ca3af", fontSize: 13 }}>{msg}</div>
  );

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "contracts", label: `Contracts (${contracts.length})` },
    { key: "loans", label: `Loans (${loans.length})` },
    { key: "harvest", label: `Harvest (${harvests.length})` },
    { key: "sales", label: `Sales (${sales.length})` },
  ];

  return (
    <div className="layout">
      <Sidebar navigate={navigate} />
      <div className="main">

        <button onClick={() => navigate("/")} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280", fontSize: 14, marginBottom: 20, padding: 0 }}>
          Back to Dashboard
        </button>
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            {farmer.photo_url ? (
              <img src={farmer.photo_url} alt={farmer.name} style={{ width: 76, height: 76, borderRadius: "50%", objectFit: "cover", border: "3px solid #dcfce7" }} />
            ) : (
              <div style={{ width: 76, height: 76, borderRadius: "50%", background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 700, color: "#16a34a" }}>
                {initials}
              </div>
            )}
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: "0 0 8px", fontSize: 21, fontWeight: 700 }}>{farmer.name}</h2>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <code style={{ background: "#f3f4f6", color: "#374151", padding: "3px 10px", borderRadius: 6, fontSize: 13, fontWeight: 600, border: "1px solid #e5e7eb" }}>{farmer.farmer_id}</code>
                {!farmer.mosip_id && (
                  <code style={{ background: "#fef9c3", color: "#92400e", padding: "3px 10px", borderRadius: 6, fontSize: 12, border: "1px solid #fde68a" }}>MOSIP Pending</code>
                )}
              </div>
              <p style={{ margin: "5px 0 0", fontSize: 12, color: "#9ca3af" }}>Registered: {fmt(farmer.created_at)}</p>
            </div>
            <StatusBadge status={farmer.mosip_linked ? "Active" : "Pending"} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginTop: 20, paddingTop: 20, borderTop: "1px solid #f3f4f6" }}>
            {[
              { label: "Contracts", value: contracts.length },
              { label: "Total Disbursed", value: `$${totalLoans.toLocaleString()}` },
              { label: "Outstanding Loans", value: `$${totalOutstanding.toLocaleString()}` },
              { label: "Total Sales", value: `$${totalSalesValue.toLocaleString()}` },
            ].map(({ label, value }) => (
              <div key={label} style={{ textAlign: "center", background: "#f9fafb", borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 17, fontWeight: 700, color: "#22c55e" }}>{value}</div>
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 2, marginBottom: 16, background: "#f3f4f6", padding: 4, borderRadius: 10 }}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              flex: 1, padding: "9px 8px", borderRadius: 8, border: "none", cursor: "pointer",
              fontWeight: 500, fontSize: 13,
              background: tab === t.key ? "#fff" : "transparent",
              color: tab === t.key ? "#111" : "#6b7280",
              boxShadow: tab === t.key ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
            }}>{t.label}</button>
          ))}
        </div>
        {tab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="card">
              <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700 }}>TIMB Registration</h3>
              <InfoRow label="Grower Number" value={farmer.grower_number} />
              <InfoRow label="Phone" value={farmer.phone} />
              <InfoRow label="MOSIP Digital ID" value={farmer.mosip_linked ? "Linked via eSignet" : "Pending"} />
              <InfoRow label="Registered" value={fmt(farmer.created_at)} />
            </div>
            <div className="card">
              <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700 }}>Farming Summary</h3>
              <InfoRow label="Contracts" value={String(contracts.length)} />
              <InfoRow label="Total Loans Disbursed" value={"$" + totalLoans.toLocaleString()} />
              <InfoRow label="Outstanding Balance" value={"$" + totalOutstanding.toLocaleString()} />
              <InfoRow label="Total Sales Value" value={"$" + totalSalesValue.toLocaleString()} />
            </div>
            <div className="card" style={{ gridColumn: "1 / -1", background: "#f0fdf4", border: "1px solid #86efac" }}>
              <div style={{ fontSize: 12, color: "#166534", lineHeight: 1.6 }}>
                Farmer personal details including name, date of birth, address and National ID
                are held securely by TIMB and are not stored by AgriTrust.
                AgriTrust only stores the MOSIP Digital ID linked via eSignet consent.
              </div>
            </div>
          </div>
        )}
        {tab === "contracts" && (
          <div className="card" style={{ padding: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid #f3f4f6" }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Growing Contracts</h3>
              <AddBtn label="Add Contract" onClick={() => setModal({ type: "contract", mode: "add", data: null })} />
            </div>
            {contracts.length === 0 ? <EmptyState msg="No contracts recorded yet." /> : (
              <table className="table">
                <thead><tr>
                  <th>CONTRACT ID</th>
                  <th>BUYER</th>
                  <th>TYPE</th>
                  <th>AMOUNT</th>
                  <th>START DATE</th>
                  <th>END DATE</th>
                  <th>STATUS</th>
                  <th></th>
                </tr></thead>
                <tbody>
                  {contracts.map(c => (
                    <tr key={c.id}>
                      <td><code style={{ fontSize: 12, background: "#f3f4f6", padding: "2px 7px", borderRadius: 4 }}>{c.contract_id}</code></td>
                      <td style={{ fontWeight: 500 }}>{c.buyer}</td>
                      <td><span style={{ background: "#eff6ff", color: "#2563eb", padding: "2px 8px", borderRadius: 4, fontSize: 12, fontWeight: 600 }}>{c.contract_type || "—"}</span></td>
                      <td style={{ fontWeight: 600 }}>{c.value ? `$${Number(c.value).toLocaleString()}` : "—"}</td>
                      <td style={{ color: "#6b7280", fontSize: 13 }}>{fmt(c.start_date)}</td>
                      <td style={{ color: "#6b7280", fontSize: 13 }}>{fmt(c.end_date)}</td>
                      <td><StatusBadge status={c.status} /></td>
                      <td>
                        <ThreeDotMenu
                          onEdit={() => setModal({ type: "contract", mode: "edit", data: c })}
                          onDelete={() => setConfirm({ type: "contract", id: c.contract_id, label: `contract ${c.contract_id}` })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {tab === "loans" && (
          <div className="card" style={{ padding: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid #f3f4f6" }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Input Loans</h3>
              <AddBtn label="Add Loan" onClick={() => setModal({ type: "loan", mode: "add", data: null })} />
            </div>
            {loans.length === 0 ? <EmptyState msg="No loans recorded yet." /> : (
              <table className="table">
                <thead><tr>
                  <th>LOAN ID</th>
                  <th>TYPE</th>
                  <th>AMOUNT</th>
                  <th>INTEREST</th>
                  <th>OUTSTANDING</th>
                  <th>DUE DATE</th>
                  <th>STATUS</th>
                  <th></th>
                </tr></thead>
                <tbody>
                  {loans.map(l => (
                    <tr key={l.id}>
                      <td><code style={{ fontSize: 12, background: "#f3f4f6", padding: "2px 7px", borderRadius: 4 }}>{l.loan_id}</code></td>
                      <td style={{ fontWeight: 500 }}>{l.type}</td>
                      <td style={{ fontWeight: 700 }}>${Number(l.amount).toLocaleString()}</td>
                      <td style={{ color: "#6b7280", fontSize: 13 }}>{l.interest_rate ? `${l.interest_rate}%` : "—"}</td>
                      <td style={{ fontWeight: 600, color: l.outstanding_balance > 0 ? "#dc2626" : "#16a34a" }}>
                        {l.outstanding_balance != null ? `$${Number(l.outstanding_balance).toLocaleString()}` : "—"}
                      </td>
                      <td style={{ color: "#6b7280", fontSize: 13 }}>{fmt(l.due_date)}</td>
                      <td><StatusBadge status={l.status} /></td>
                      <td>
                        <ThreeDotMenu
                          onEdit={() => setModal({ type: "loan", mode: "edit", data: l })}
                          onDelete={() => setConfirm({ type: "loan", id: l.loan_id, label: `loan ${l.loan_id}` })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {tab === "harvest" && (
          <div className="card" style={{ padding: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid #f3f4f6" }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Harvest Records</h3>
              <AddBtn label="Add Record" onClick={() => setModal({ type: "harvest", mode: "add", data: null })} />
            </div>
            {harvests.length === 0 ? <EmptyState msg="No harvest records yet." /> : (
              <table className="table">
                <thead><tr>
                  <th>RECORD ID</th>
                  <th>CROP</th>
                  <th>SEASON</th>
                  <th>HECTARES</th>
                  <th>YIELD (KG)</th>
                  <th>YIELD (TONS)</th>
                  <th>PRICE/KG</th>
                  <th>BUYER</th>
                  <th></th>
                </tr></thead>
                <tbody>
                  {harvests.map(h => (
                    <tr key={h.id}>
                      <td><code style={{ fontSize: 12, background: "#f3f4f6", padding: "2px 7px", borderRadius: 4 }}>{h.harvest_id}</code></td>
                      <td style={{ fontWeight: 500 }}>{h.crop_type || "Tobacco"}</td>
                      <td>{h.season}</td>
                      <td>{h.hectares ? `${h.hectares} ha` : "—"}</td>
                      <td style={{ fontWeight: 600 }}>{Number(h.weight_kg).toLocaleString()} kg</td>
                      <td>{h.yield_tons ? `${h.yield_tons} t` : h.weight_kg ? `${(h.weight_kg / 1000).toFixed(2)} t` : "—"}</td>
                      <td>{h.selling_price ? `$${Number(h.selling_price).toFixed(2)}` : "—"}</td>
                      <td>{h.buyer || "—"}</td>
                      <td>
                        <ThreeDotMenu
                          onEdit={() => setModal({ type: "harvest", mode: "edit", data: h })}
                          onDelete={() => setConfirm({ type: "harvest", id: h.harvest_id, label: `harvest record ${h.harvest_id}` })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {tab === "sales" && (
          <div className="card" style={{ padding: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid #f3f4f6" }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Auction Sales</h3>
              <span style={{ fontSize: 12, color: "#6b7280", fontWeight: 600 }}>TIMB webhook only</span>
            </div>
            {sales.length === 0 ? <EmptyState msg="No sales recorded yet." /> : (
              <table className="table">
                <thead><tr>
                  <th>SALE ID</th><th>DATE</th><th>FLOOR</th><th>GRADE</th>
                  <th>WEIGHT</th><th>PRICE/KG</th><th>TOTAL</th><th>FAIRNESS</th>
                </tr></thead>
                <tbody>
                  {sales.map(s => (
                    <tr key={s.id}>
                      <td><code style={{ fontSize: 12, background: "#f3f4f6", padding: "2px 7px", borderRadius: 4 }}>{s.sale_id}</code></td>
                      <td style={{ color: "#6b7280", fontSize: 13 }}>{fmt(s.sale_date)}</td>
                      <td style={{ fontSize: 13 }}>{s.floor}</td>
                      <td><span style={{ background: "#f3f4f6", padding: "2px 8px", borderRadius: 4, fontSize: 12, fontWeight: 600 }}>{s.grade}</span></td>
                      <td>{Number(s.weight_kg).toLocaleString()} kg</td>
                      <td>${Number(s.price_per_kg).toFixed(2)}</td>
                      <td style={{ fontWeight: 700 }}>${Number(s.total_value).toLocaleString()}</td>
                      <td><StatusBadge status={s.fairness} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
      {modal?.type === "contract" && (
        <Modal title={modal.mode === "edit" ? "Edit Contract" : "Add Contract"} onClose={() => setModal(null)}>
          <ContractForm farmerId={farmer.farmer_id} initial={modal.data}
            onSave={(data, isEdit) => handleSave("contract", data, isEdit)}
            onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "loan" && (
        <Modal title={modal.mode === "edit" ? "Edit Loan" : "Add Input Loan"} onClose={() => setModal(null)}>
          <LoanForm farmerId={farmer.farmer_id} initial={modal.data}
            onSave={(data, isEdit) => handleSave("loan", data, isEdit)}
            onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "harvest" && (
        <Modal title={modal.mode === "edit" ? "Edit Harvest Record" : "Add Harvest Record"} onClose={() => setModal(null)}>
          <HarvestForm farmerId={farmer.farmer_id} initial={modal.data}
            onSave={(data, isEdit) => handleSave("harvest", data, isEdit)}
            onClose={() => setModal(null)} />
        </Modal>
      )}
      {confirm && (
        <ConfirmDialog
          message={`This will permanently delete this ${confirm.label}. This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
};

export default FarmerProfile;
