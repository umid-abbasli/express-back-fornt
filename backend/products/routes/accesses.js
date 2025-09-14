const { queryAsync } = require('../config/database');

// GET /accesses - Get all access roles
const getAccesses = async (request, reply) => {
  try {
    const rows = await queryAsync("SELECT * FROM accesses2");
    return rows;
  } catch (err) {
    console.error("❌ Access route xətası:", err);
    reply.code(500).send({ error: "Server xətası" });
  }
};

// POST /update-access - Update access permissions
const updateAccess = async (request, reply) => {
  const { title, field, value } = request.body;

  if (!title || !field) {
    return reply.code(400).send({ error: "title və field tələb olunur" });
  }

  try {
    const sql = `UPDATE accesses2 SET ?? = ? WHERE title = ?`;
    await queryAsync(sql, [field, value, title]);
    return { success: true, message: "Access yeniləndi" };
  } catch (err) {
    console.error("❌ Update access xətası:", err);
    reply.code(500).send({ error: "Server xətası" });
  }
};

module.exports = {
  getAccesses,
  updateAccess
};
