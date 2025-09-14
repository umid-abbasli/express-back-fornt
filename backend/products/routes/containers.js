const { queryAsync } = require('../config/database');

// GET /containers-name
const getContainers = async (request, reply) => {
  const sql = "SELECT * FROM containers ORDER BY id DESC";
  try {
    const results = await queryAsync(sql);
    return results;
  } catch (err) {
    console.error("❌ DB xətası:", err);
    reply.code(500).send({ error: "Verilənlər bazası xətası." });
  }
};

module.exports = {
  getContainers
};
