const router = require("express").Router();
const { Pool } = require("pg");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "db",
  database: process.env.DB_NAME || "agritrust",
  password: process.env.DB_PASSWORD || "postgres",
  port: process.env.DB_PORT || 5432,
});

const docsDir = path.join(__dirname, "../uploads/docs");
if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, docsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/\s+/g, "-");
    cb(null, `${base}-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error("Only PDF/JPG/PNG allowed"));
  },
});

pool.query(`
  CREATE TABLE IF NOT EXISTS documents (
    id          SERIAL PRIMARY KEY,
    record_type TEXT NOT NULL,
    record_id   TEXT NOT NULL,
    farmer_id   TEXT NOT NULL,
    filename    TEXT NOT NULL,
    file_url    TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
  );
`).catch(console.error);

router.get("/:recordType/:recordId", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM documents WHERE record_type=$1 AND record_id=$2 ORDER BY uploaded_at DESC",
      [req.params.recordType, req.params.recordId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch documents" });
  }
});

router.post("/:recordType/:recordId", upload.single("document"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const { recordType, recordId } = req.params;
  const { farmer_id } = req.body;
  const file_url = `http://localhost:5000/uploads/docs/${req.file.filename}`;

  try {
    const result = await pool.query(
      `INSERT INTO documents (record_type, record_id, farmer_id, filename, file_url)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [recordType, recordId, farmer_id, req.file.originalname, file_url]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to save document" });
  }
});

router.delete("/:docId", async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM documents WHERE id=$1 RETURNING *",
      [req.params.docId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Document not found" });

    const doc = result.rows[0];
    const filename = path.basename(doc.file_url);
    const filePath = path.join(__dirname, "../uploads/docs", filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    res.json({ message: "Document deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete document" });
  }
});

module.exports = router;
