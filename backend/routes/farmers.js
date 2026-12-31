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

const uploadDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `farmer-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error("Only JPG/PNG images allowed"));
  },
});

router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM farmers ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch farmers" });
  }
});

router.get("/:farmerId", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM farmers WHERE farmer_id = $1",
      [req.params.farmerId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Farmer not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch farmer" });
  }
});

router.post("/", upload.single("photo"), async (req, res) => {
  const { name, phone, email, location, national_id, grower_number, gender, dob } = req.body;
  if (!name) return res.status(400).json({ error: "Name is required" });

  const farmer_id = "AGR-" + Math.floor(1000 + Math.random() * 9000);

  const photo_url = req.file
    ? `http://localhost:5000/uploads/${req.file.filename}`
    : null;

  try {
    const result = await pool.query(
      `INSERT INTO farmers
        (farmer_id, name, phone, email, location, national_id, grower_number, gender, dob, photo_url, mosip_linked)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,FALSE)
       RETURNING *`,
      [farmer_id, name, phone, email, location, national_id, grower_number, gender, dob || null, photo_url]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to register farmer" });
  }
});

router.patch("/:farmerId/link-mosip", async (req, res) => {
  const { mosip_id } = req.body;
  const { farmerId } = req.params;
  if (!mosip_id) return res.status(400).json({ error: "mosip_id is required" });

  try {
    const existing = await pool.query("SELECT * FROM farmers WHERE mosip_id = $1", [mosip_id]);
    if (existing.rows.length) return res.status(409).json({ error: "MOSIP ID already linked" });

    const result = await pool.query(
      `UPDATE farmers SET mosip_id=$1, mosip_linked=TRUE WHERE farmer_id=$2 RETURNING *`,
      [mosip_id, farmerId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Farmer not found" });
    res.json({ message: "MOSIP ID linked", farmer: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: "Failed to link MOSIP ID" });
  }
});

module.exports = router;
