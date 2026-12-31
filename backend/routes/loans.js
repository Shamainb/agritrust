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
  CREATE TABLE IF NOT EXISTS loans (
    id                  SERIAL PRIMARY KEY,
    loan_id             VARCHAR(20) UNIQUE NOT NULL,
    farmer_id           VARCHAR(20) NOT NULL,
    type                TEXT NOT NULL,
    supplier            TEXT,
    amount              NUMERIC NOT NULL,
    interest_rate       NUMERIC,
    outstanding_balance NUMERIC,
    repayment_schedule  TEXT,
    issued_date         DATE,
    due_date            DATE,
    status              TEXT DEFAULT 'Active',
    created_at          TIMESTAMPTZ DEFAULT NOW()
  );
`).catch(console.error);

pool.query(`
  ALTER TABLE loans
    ADD COLUMN IF NOT EXISTS supplier TEXT,
    ADD COLUMN IF NOT EXISTS interest_rate NUMERIC,
    ADD COLUMN IF NOT EXISTS outstanding_balance NUMERIC,
    ADD COLUMN IF NOT EXISTS repayment_schedule TEXT;
`).catch(console.error);

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM loans WHERE farmer_id=$1 ORDER BY created_at DESC",
      [req.params.farmerId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch loans" });
  }
});

router.post("/", async (req, res) => {
  const {
    type, supplier, amount, interest_rate, outstanding_balance,
    repayment_schedule, issued_date, due_date, status
  } = req.body;
  if (!type || !amount) return res.status(400).json({ error: "Type and amount are required" });
  const loan_id = "LN-" + Math.floor(1000 + Math.random() * 9000);
  try {
    const result = await pool.query(
      `INSERT INTO loans
        (loan_id, farmer_id, type, supplier, amount, interest_rate,
         outstanding_balance, repayment_schedule, issued_date, due_date, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        loan_id, req.params.farmerId, type, supplier, amount,
        interest_rate || null, outstanding_balance || null,
        repayment_schedule, issued_date || null, due_date || null,
        status || "Active"
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create loan" });
  }
});

router.patch("/:loanId", async (req, res) => {
  const {
    type, supplier, amount, interest_rate, outstanding_balance,
    repayment_schedule, issued_date, due_date, status
  } = req.body;
  try {
    const result = await pool.query(
      `UPDATE loans SET
        type=$1, supplier=$2, amount=$3, interest_rate=$4,
        outstanding_balance=$5, repayment_schedule=$6,
        issued_date=$7, due_date=$8, status=$9
       WHERE loan_id=$10 AND farmer_id=$11 RETURNING *`,
      [
        type, supplier, amount, interest_rate || null,
        outstanding_balance || null, repayment_schedule,
        issued_date || null, due_date || null, status,
        req.params.loanId, req.params.farmerId
      ]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Loan not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update loan" });
  }
});

router.delete("/:loanId", async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM loans WHERE loan_id=$1 AND farmer_id=$2 RETURNING *",
      [req.params.loanId, req.params.farmerId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Loan not found" });
    res.json({ message: "Loan deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete loan" });
  }
});

module.exports = router;
