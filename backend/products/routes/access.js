const { queryAsync } = require('../config/database');

// GET /access
const getAccess = async (request, reply) => {
  const program = request.query.program || "default";

  const sql = "SELECT * FROM user_access WHERE program_title = ?";
  try {
    const rows = await queryAsync(sql, [program]);
    if (rows.length === 0) {
      return reply.code(404).send({ error: "Access tapılmadı." });
    }
    return rows[0];
  } catch (err) {
    console.error("❌ Access əldə edilərkən xəta:", err);
    reply.code(500).send({ error: "Server xətası!" });
  }
};

// POST /access
const createOrUpdateAccess = async (request, reply) => {
  const {
    program_title, anbar_module = 0, user_module = 0, kontainer_module = 0,
    audit_module = 0, muhasib_module = 0, access_type_anbar = "none",
    access_until_anbar = null, access_type_user = "none", access_until_user = null,
    access_type_kontainer = "none", access_until_kontainer = null,
    access_type_audit = "none", access_until_audit = null,
    access_type_muhasib = "none", access_until_muhasib = null,
  } = request.body;

  const checkSql = "SELECT program_title FROM user_access WHERE program_title = ?";
  try {
    const existing = await queryAsync(checkSql, [program_title]);
    
    if (existing.length > 0) {
      const updateSql = `
        UPDATE program_access SET 
          anbar_module = ?, user_module = ?, kontainer_module = ?, audit_module = ?, muhasib_module = ?,
          access_type_anbar = ?, access_until_anbar = ?,
          access_type_user = ?, access_until_user = ?,
          access_type_kontainer = ?, access_until_kontainer = ?,
          access_type_audit = ?, access_until_audit = ?,
          access_type_muhasib = ?, access_until_muhasib = ?
        WHERE program_title = ?
      `;
      const updateParams = [
        anbar_module, user_module, kontainer_module, audit_module, muhasib_module,
        access_type_anbar, access_until_anbar, access_type_user, access_until_user,
        access_type_kontainer, access_until_kontainer, access_type_audit, access_until_audit,
        access_type_muhasib, access_until_muhasib, program_title
      ];

      await queryAsync(updateSql, updateParams);
      return { message: "✅ Program access yeniləndi" };
    } else {
      const insertSql = `
        INSERT INTO program_access (
          program_title, anbar_module, user_module, kontainer_module, audit_module, muhasib_module,
          access_type_anbar, access_until_anbar, access_type_user, access_until_user,
          access_type_kontainer, access_until_kontainer, access_type_audit, access_until_audit,
          access_type_muhasib, access_until_muhasib
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const insertParams = [
        program_title, anbar_module, user_module, kontainer_module, audit_module, muhasib_module,
        access_type_anbar, access_until_anbar, access_type_user, access_until_user,
        access_type_kontainer, access_until_kontainer, access_type_audit, access_until_audit,
        access_type_muhasib, access_until_muhasib,
      ];

      await queryAsync(insertSql, insertParams);
      return { message: "✅ Yeni program access əlavə olundu" };
    }
  } catch (err) {
    console.error("❌ Access xətası:", err);
    reply.code(500).send({ error: "Server xətası!" });
  }
};

module.exports = {
  getAccess,
  createOrUpdateAccess
};
