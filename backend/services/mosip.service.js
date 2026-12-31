const axios = require("axios");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const crypto = require("crypto");

const PRIVATE_KEY_PATH = process.env.MOSIP_PRIVATE_KEY_PATH || "/app/keys/private.pem";

const getPrivateKey = () => {
  try {
    return fs.readFileSync(PRIVATE_KEY_PATH, "utf8");
  } catch (err) {
    console.error("Γ¥î Cannot read private key:", err.message);
    throw new Error("Private key not found at " + PRIVATE_KEY_PATH);
  }
};

// Browser-facing URL ΓÇö always localhost so browser can reach it
exports.getAuthURL = (farmer_id) => {
  const params = new URLSearchParams({
    client_id: process.env.MOSIP_CLIENT_ID || "agritrust-client",
    response_type: "code",
    redirect_uri: process.env.MOSIP_REDIRECT_URI || "http://localhost:5000/api/mosip/callback",
    scope: "openid profile",
    acr_values: "mosip:idp:acr:static-code",
    state: farmer_id,
    nonce: crypto.randomBytes(16).toString("hex"),
  });
  return `http://localhost:3000/authorize?${params.toString()}`;
};

exports.exchangeCode = async (code) => {
  const privateKey = getPrivateKey();
  const clientId = process.env.MOSIP_CLIENT_ID || "agritrust-client";

  // tokenEndpoint for actual HTTP call ΓÇö uses host.docker.internal
  const tokenEndpoint = process.env.MOSIP_TOKEN_URL || "http://host.docker.internal:8088/v1/esignet/oauth/v2/token";

  // aud in JWT must match what eSignet knows itself as ΓÇö localhost:8088
  const tokenAud = "http://localhost:8088/v1/esignet/oauth/v2/token";

  const now = Math.floor(Date.now() / 1000);
  const clientAssertion = jwt.sign(
    {
      iss: clientId,
      sub: clientId,
      aud: tokenAud,
      iat: now,
      exp: now + 180,
      jti: crypto.randomBytes(16).toString("hex"),
    },
    privateKey,
    {
      algorithm: "RS256",
      keyid: "agritrust-key-1",
    }
  );

  const params = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: process.env.MOSIP_REDIRECT_URI || "http://localhost:5000/api/mosip/callback",
    client_id: clientId,
    client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
    client_assertion: clientAssertion,
  });

  const res = await axios.post(tokenEndpoint, params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return res.data;
};

exports.getUser = async (access_token) => {
  const userinfoUrl = process.env.MOSIP_USERINFO_URL || "http://host.docker.internal:8088/v1/esignet/oidc/userinfo";
  const res = await axios.get(userinfoUrl, {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  return res.data;
};
