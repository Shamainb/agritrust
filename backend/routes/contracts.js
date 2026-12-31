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
  CREATE TABLE IF NOT EXISTS contracts (
    id            SERIAL PRIMARY KEY,
    contract_id   VARCHAR(20) UNIQUE NOT NULL,
    farmer_id     VARCHAR(20) NOT NULL,
    buyer         TEXT NOT NULL,
    contract_type TEXT DEFAULT 'Supply',
    grade         VARCHAR(5),
    quantity_kg   NUMERIC,
    value         NUMERIC,
    interest_rate NUMERIC,
    repayment     TEXT,
    start_date    DATE,
    end_date      DATE,
    season        TEXT,
    status        TEXT DEFAULT 'Active',
    created_at    TIMESTAMPTZ DEFAULT NOW()
  );
`).catch(console.error);

pool.query(`
  ALTER TABLE contracts
    ADD COLUMN IF NOT EXISTS contract_type TEXT DEFAULT 'Supply',
    ADD COLUMN IF NOT EXISTS end_date DATE,
    ADD COLUMN IF NOT EXISTS season TEXT;
`).catch(console.error);

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM contracts WHERE farmer_id=$1 ORDER BY created_at DESC",
      [req.params.farmerId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch contracts" });
  }
});

router.post("/", async (req, res) => {
  const {
    buyer, contract_type, grade, quantity_kg, value,
    interest_rate, repayment, start_date, end_date, season, status
  } = req.body;
  if (!buyer) return res.status(400).json({ error: "Buyer is required" });
  const contract_id = "CTR-" + Math.floor(1000 + Math.random() * 9000);
  try {
    const result = await pool.query(
      `INSERT INTO contracts
        (contract_id, farmer_id, buyer, contract_type, grade, quantity_kg, value,
         interest_rate, repayment, start_date, end_date, season, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [
        contract_id, req.params.farmerId, buyer, contract_type || "Supply",
        grade, quantity_kg, value, interest_rate, repayment,
        start_date || null, end_date || null, season, status || "Active"
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create contract" });
  }
});

router.patch("/:contractId", async (req, res) => {
  const {
    buyer, contract_type, grade, quantity_kg, value,
    interest_rate, repayment, start_date, end_date, season, status
  } = req.body;
  try {
    const result = await pool.query(
      `UPDATE contracts SET
        buyer=$1, contract_type=$2, grade=$3, quantity_kg=$4, value=$5,
        interest_rate=$6, repayment=$7, start_date=$8, end_date=$9,
        season=$10, status=$11
       WHERE contract_id=$12 AND farmer_id=$13 RETURNING *`,
      [
        buyer, contract_type || "Supply", grade, quantity_kg, value,
        interest_rate, repayment, start_date || null, end_date || null,
        season, status, req.params.contractId, req.params.farmerId
      ]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Contract not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update contract" });
  }
});

router.delete("/:contractId", async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM contracts WHERE contract_id=$1 AND farmer_id=$2 RETURNING *",
      [req.params.contractId, req.params.farmerId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Contract not found" });
    res.json({ message: "Contract deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete contract" });
  }
});

module.exports = router;
