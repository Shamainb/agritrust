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
  CREATE TABLE IF NOT EXISTS sales (
    id            SERIAL PRIMARY KEY,
    sale_id       VARCHAR(20) UNIQUE NOT NULL,
    farmer_id     VARCHAR(20) NOT NULL,
    sale_date     DATE,
    floor         TEXT,
    grade         VARCHAR(5),
    weight_kg     NUMERIC,
    price_per_kg  NUMERIC,
    total_value   NUMERIC,
    buyer         TEXT,
    market_avg    NUMERIC,
    fairness      TEXT,
    created_at    TIMESTAMPTZ DEFAULT NOW()
  );
`).catch(console.error);

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM sales WHERE farmer_id=$1 ORDER BY created_at DESC",
      [req.params.farmerId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch sales" });
  }
});

router.post("/", async (req, res) => {
  const { sale_date, floor, grade, weight_kg, price_per_kg, buyer, market_avg } = req.body;
  if (!weight_kg || !price_per_kg) return res.status(400).json({ error: "Weight and price are required" });
  const total_value = parseFloat(weight_kg) * parseFloat(price_per_kg);
  let fairness = "Fair";
  if (market_avg) {
    const ratio = parseFloat(price_per_kg) / parseFloat(market_avg);
    if (ratio >= 1.05) fairness = "Above Market";
    else if (ratio < 0.95) fairness = "Below Market";
  }
  const sale_id = "SALE-" + Math.floor(1000 + Math.random() * 9000);
  try {
    const result = await pool.query(
      `INSERT INTO sales (sale_id, farmer_id, sale_date, floor, grade, weight_kg, price_per_kg, total_value, buyer, market_avg, fairness)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [sale_id, req.params.farmerId, sale_date || null, floor, grade, weight_kg, price_per_kg, total_value, buyer, market_avg || null, fairness]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to create sale" });
  }
});

router.patch("/:saleId", async (req, res) => {
  const { sale_date, floor, grade, weight_kg, price_per_kg, buyer, market_avg } = req.body;
  const total_value = parseFloat(weight_kg) * parseFloat(price_per_kg);
  let fairness = "Fair";
  if (market_avg) {
    const ratio = parseFloat(price_per_kg) / parseFloat(market_avg);
    if (ratio >= 1.05) fairness = "Above Market";
    else if (ratio < 0.95) fairness = "Below Market";
  }
  try {
    const result = await pool.query(
      `UPDATE sales SET sale_date=$1, floor=$2, grade=$3, weight_kg=$4,
       price_per_kg=$5, total_value=$6, buyer=$7, market_avg=$8, fairness=$9
       WHERE sale_id=$10 AND farmer_id=$11 RETURNING *`,
      [sale_date || null, floor, grade, weight_kg, price_per_kg, total_value, buyer, market_avg || null, fairness, req.params.saleId, req.params.farmerId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Sale not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to update sale" });
  }
});

router.delete("/:saleId", async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM sales WHERE sale_id=$1 AND farmer_id=$2 RETURNING *",
      [req.params.saleId, req.params.farmerId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Sale not found" });
    res.json({ message: "Sale deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete sale" });
  }
});

module.exports = router;
