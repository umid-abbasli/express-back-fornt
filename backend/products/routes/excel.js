const { queryAsync } = require('../config/database');
const XLSX = require('xlsx');

// POST /export-products-excel - Export products to Excel
const exportProductsExcel = async (request, reply) => {
  try {
    const { filters = {} } = request.body;
    
    let sql = "SELECT * FROM products";
    const params = [];
    const whereClauses = [];

    if (filters.search) {
      whereClauses.push(`(
        fis LIKE ? OR kod LIKE ? OR gonderen LIKE ? OR alici LIKE ? OR 
        elaqe LIKE ? OR mehsul_aciqlamasi LIKE ?
      )`);
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (filters.konteyner) {
      whereClauses.push(`konteyner_nomresi LIKE ?`);
      params.push(`%${filters.konteyner}%`);
    }

    if (filters.startDate) {
      whereClauses.push(`yaradilma_tarixi >= ?`);
      params.push(filters.startDate + " 00:00:00");
    }

    if (filters.endDate) {
      whereClauses.push(`yaradilma_tarixi <= ?`);
      params.push(filters.endDate + " 23:59:59");
    }

    if (whereClauses.length > 0) {
      sql += ` WHERE ${whereClauses.join(" AND ")}`;
    }

    sql += ` ORDER BY yaradilma_tarixi DESC`;

    const products = await queryAsync(sql, params);

    // Create workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(products);
    XLSX.utils.book_append_sheet(wb, ws, "Products");

    // Generate buffer
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    reply.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    reply.header('Content-Disposition', 'attachment; filename="products.xlsx"');
    return buffer;
  } catch (err) {
    console.error("❌ Excel export xətası:", err);
    reply.code(500).send({ error: "Excel export edilə bilmədi!" });
  }
};

module.exports = {
  exportProductsExcel
};
