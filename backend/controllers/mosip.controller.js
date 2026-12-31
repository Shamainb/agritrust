const mosip = require("../services/mosip.service");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "db",
  database: process.env.DB_NAME || "agritrust",
  password: process.env.DB_PASSWORD || "postgres",
  port: process.env.DB_PORT || 5432,
});

exports.login = (req, res) => {
  const { farmer_id } = req.query;
  if (!farmer_id) return res.status(400).json({ error: "farmer_id is required" });
  const authURL = mosip.getAuthURL(farmer_id);
  res.redirect(authURL);
};

exports.callback = async (req, res) => {
  const { code, state: farmer_id } = req.query;
  if (!code || !farmer_id) {
    return res.status(400).json({ error: "Missing code or state (farmer_id)" });
  }

  try {
    const tokenData = await mosip.exchangeCode(code);
    const accessToken = tokenData.access_token;

    const userRaw = await mosip.getUser(accessToken);

    // eSignet returns userinfo as a signed JWT string ΓÇö decode it
    let mosip_id;
    if (typeof userRaw === "string") {
      // Decode JWT without verification to extract sub
      const decoded = jwt.decode(userRaw);
      mosip_id = decoded?.sub;
    } else {
      // Plain JSON object
      mosip_id = userRaw.sub;
    }


    if (!mosip_id) {
      throw new Error("Could not extract mosip_id from eSignet response");
    }

    const existingLink = await pool.query(
      "SELECT * FROM farmers WHERE mosip_id = $1",
      [mosip_id]
    );

    if (existingLink.rows.length) {
      const farmer = existingLink.rows[0];
      return res.redirect(
        `${process.env.FRONTEND_URL}/register-success?farmer_id=${farmer.farmer_id}&mosip_id=${encodeURIComponent(mosip_id)}&status=already_linked`
      );
    }

    const result = await pool.query(
      `UPDATE farmers SET mosip_id=$1, mosip_linked=TRUE WHERE farmer_id=$2 RETURNING *`,
      [mosip_id, farmer_id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: `Farmer ${farmer_id} not found` });
    }

    const farmer = result.rows[0];
    res.redirect(
      `${process.env.FRONTEND_URL}/register-success?farmer_id=${farmer.farmer_id}&mosip_id=${encodeURIComponent(mosip_id)}&status=linked`
    );

  } catch (err) {
    console.error("MOSIP callback error:", err.message);
    res.redirect(
      `${process.env.FRONTEND_URL}/register-error?message=${encodeURIComponent(err.message)}`
    );
  }
};
