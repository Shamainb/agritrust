const router = require("express").Router({ mergeParams: true });
const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "db",
  database: process.env.DB_NAME || "agritrust",
  password: process.env.DB_PASSWORD || "postgres",
  port: process.env.DB_PORT || 5432,
});

pool.query(`
  CREATE TABLE IF NOT EXISTS harvests (
    id             SERIAL PRIMARY KEY,
    harvest_id     VARCHAR(20) UNIQUE NOT NULL,
    farmer_id      VARCHAR(20) NOT NULL,
    crop_type      TEXT DEFAULT 'Tobacco',
    season         VARCHAR(20),
    grade          VARCHAR(5),
    hectares       NUMERIC,
    weight_kg      NUMERIC,
    yield_tons     NUMERIC,
    selling_price  NUMERIC,
    buyer          TEXT,
    delivered_date DATE,
    warehouse      TEXT,
    created_at     TIMESTAMPTZ DEFAULT NOW()
  );
`).catch(console.error);

pool.query(`
  ALTER TABLE harvests
    ADD COLUMN IF NOT EXISTS crop_type TEXT DEFAULT 'Tobacco',
    ADD COLUMN IF NOT EXISTS hectares NUMERIC,
    ADD COLUMN IF NOT EXISTS yield_tons NUMERIC,
    ADD COLUMN IF NOT EXISTS selling_price NUMERIC,
    ADD COLUMN IF NOT EXISTS buyer TEXT;
`).catch(console.error);

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM harvests WHERE farmer_id=$1 ORDER BY created_at DESC",
      [req.params.farmerId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch harvests" });
  }
});

router.post("/", async (req, res) => {
  const {
    crop_type, season, grade, hectares, weight_kg,
    yield_tons, selling_price, buyer, delivered_date, warehouse
  } = req.body;
  if (!weight_kg) return res.status(400).json({ error: "Yield (kg) is required" });
  const harvest_id = "HRV-" + Math.floor(1000 + Math.random() * 9000);
  const tons = yield_tons || (weight_kg ? (parseFloat(weight_kg) / 1000).toFixed(2) : null);
  try {
    const result = await pool.query(
      `INSERT INTO harvests
        (harvest_id, farmer_id, crop_type, season, grade, hectares,
         weight_kg, yield_tons, selling_price, buyer, delivered_date, warehouse)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        harvest_id, req.params.farmerId, crop_type || "Tobacco",
        season, grade, hectares || null, weight_kg, tons,
        selling_price || null, buyer, delivered_date || null, warehouse
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create harvest" });
  }
});

router.patch("/:harvestId", async (req, res) => {
  const {
    crop_type, season, grade, hectares, weight_kg,
    yield_tons, selling_price, buyer, delivered_date, warehouse
  } = req.body;
  const tons = yield_tons || (weight_kg ? (parseFloat(weight_kg) / 1000).toFixed(2) : null);
  try {
    const result = await pool.query(
      `UPDATE harvests SET
        crop_type=$1, season=$2, grade=$3, hectares=$4, weight_kg=$5,
        yield_tons=$6, selling_price=$7, buyer=$8,
        delivered_date=$9, warehouse=$10
       WHERE harvest_id=$11 AND farmer_id=$12 RETURNING *`,
      [
        crop_type || "Tobacco", season, grade, hectares || null, weight_kg,
        tons, selling_price || null, buyer,
        delivered_date || null, warehouse,
        req.params.harvestId, req.params.farmerId
      ]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Harvest not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update harvest" });
  }
});

router.delete("/:harvestId", async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM harvests WHERE harvest_id=$1 AND farmer_id=$2 RETURNING *",
      [req.params.harvestId, req.params.farmerId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Harvest not found" });
    res.json({ message: "Harvest deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete harvest" });
  }
});

module.exports = router;
