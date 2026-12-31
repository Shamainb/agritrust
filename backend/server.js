const express = require("express");
const cors = require("cors");
const path = require("path");
const { Pool } = require("pg");
const app = express();
app.use(cors({ origin: "*", methods: ["GET", "POST", "PATCH", "PUT", "DELETE"], allowedHeaders: ["Content-Type"] }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "db",
  database: process.env.DB_NAME || "agritrust",
  password: process.env.DB_PASSWORD || "postgres",
  port: process.env.DB_PORT || 5432,
});
app.use("/api/mosip", require("./routes/mosip.routes"));
app.use("/api/farmers", require("./routes/farmers"));
app.use("/api/farmers/:farmerId/contracts", require("./routes/contracts"));
app.use("/api/farmers/:farmerId/loans", require("./routes/loans"));
app.use("/api/farmers/:farmerId/harvests", require("./routes/harvests"));
app.use("/api/farmers/:farmerId/sales", require("./routes/sales"));
app.use("/api/auction", require("./routes/auction"));
app.use("/api/documents", require("./routes/documents"));
app.use("/api/ussd", require("./routes/ussd"));
app.use("/api/extract", require("./routes/extract"));
app.get("/api/live-feed", (req, res) => {
  const { getRecentActivity } = require("./poller");
  res.json(getRecentActivity());
});
app.get("/api/market-prices", (req, res) => {
  const { MARKET_PRICES } = require("./poller");
  res.json({ prices: MARKET_PRICES, currency: "USD", unit: "per kg", source: "TIMB Zimbabwe" });
});
const startServer = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS farmers (
        id            SERIAL PRIMARY KEY,
        farmer_id     VARCHAR(20) UNIQUE NOT NULL,
        mosip_id      TEXT UNIQUE,
        name          TEXT NOT NULL,
        phone         TEXT,
        email         TEXT,
        location      TEXT,
        national_id   TEXT,
        grower_number TEXT,
        gender        TEXT,
        dob           DATE,
        photo_url     TEXT,
        mosip_linked  BOOLEAN DEFAULT FALSE,
        created_at    TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS photo_url TEXT;`);
    console.log("Database ready");
    app.listen(5000, () => {
      console.log("Server running on port 5000");
      const { startPoller } = require("./poller");
      startPoller(3600);
    });
  } catch (err) {
    console.error("Startup error:", err);
  }
};
startServer();