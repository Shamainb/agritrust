const axios = require("axios");

const sendSMS = async (phone, message) => {
  try {
    const params = new URLSearchParams();
    params.append("username", process.env.AT_USERNAME || "sandbox");
    params.append("to", phone);
    params.append("message", message);

    const response = await axios.post(
      "https://api.sandbox.africastalking.com/version1/messaging",
      params.toString(),
      {
        headers: {
          "apiKey": process.env.AT_API_KEY,
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/json",
        },
      }
    );
    return { success: true, data: response.data };
  } catch (err) {
    const errMsg = err.response?.data || err.message;
    console.error("Γ¥î SMS failed:", errMsg);
    return { success: false, error: errMsg };
  }
};

const buildSaleMessage = ({ farmerName, growerNumber, grade, weightKg, pricePerKg, totalValue, marketAvg, fairness }) => {
  const fairnessEmoji = {
    "Above Market": "[Above Market]",
    "Fair": "[Fair]",
    "Below Market": "[Below Market]",
  }[fairness] || "ΓÜ¬";

  return (
    `AgriTrust Sale Alert\n` +
    `Farmer: ${farmerName}\n` +
    `Grower No: ${growerNumber}\n` +
    `Grade: ${grade} | ${weightKg}kg\n` +
    `Price: $${pricePerKg}/kg\n` +
    `Total: $${totalValue}\n` +
    `Market Avg: $${marketAvg}/kg\n` +
    `Status: ${fairness}`
  );
};

module.exports = { sendSMS, buildSaleMessage };
