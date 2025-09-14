const { queryAsync } = require('../config/database');

// GET /config
const getConfig = async (request, reply) => {
  const program = request.query.program_name;
  const [row] = await queryAsync(
    `SELECT discount_amount, expires_at FROM program_discounts 
     WHERE program_name = ? 
     AND (expires_at IS NULL OR expires_at > NOW()) 
     ORDER BY expires_at DESC LIMIT 1`,
    [program]
  );

  const max_discount = row ? parseFloat(row.discount_amount) : 1000;
  return { max_discount };
};

module.exports = {
  getConfig
};
