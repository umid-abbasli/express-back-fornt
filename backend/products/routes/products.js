const { queryAsync, promiseDb } = require('../config/database');

// GET /get-products - Paginated products with filters
const getProducts = async (request, reply) => {
  const {
    page = 1,
    limit = 50,
    search = "",
    konteyner = "",
    kod = "",
    gonderen = "",
    alici = "",
    hesablanma_usulu = "",
    startDate = "",
    endDate = ""
  } = request.query;

  const offset = (page - 1) * limit;
  let sql = `
    SELECT 
      id, fis, kod, gonderen, alici, elaqe, hesablanma_usulu,
      konteyner_nomresi, container_name, mehsul_aciqlamasi,
      total_qiymet, odenen, qiymet, discount, yaradilma_tarixi
    FROM products
  `;
  
  let sqlCount = `SELECT COUNT(*) as total FROM products`;
  const params = [];
  const whereClauses = [];

  if (search) {
    whereClauses.push(`(
      fis LIKE ? OR kod LIKE ? OR gonderen LIKE ? OR alici LIKE ? OR 
      elaqe LIKE ? OR mehsul_aciqlamasi LIKE ?
    )`);
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (konteyner) {
    whereClauses.push(`konteyner_nomresi LIKE ?`);
    params.push(`%${konteyner}%`);
  }

  if (kod) {
    whereClauses.push(`kod LIKE ?`);
    params.push(`%${kod}%`);
  }

  if (gonderen) {
    whereClauses.push(`gonderen LIKE ?`);
    params.push(`%${gonderen}%`);
  }

  if (alici) {
    whereClauses.push(`alici LIKE ?`);
    params.push(`%${alici}%`);
  }

  if (hesablanma_usulu) {
    whereClauses.push(`hesablanma_usulu = ?`);
    params.push(hesablanma_usulu);
  }

  if (startDate) {
    whereClauses.push(`yaradilma_tarixi >= ?`);
    params.push(startDate + " 00:00:00");
  }

  if (endDate) {
    whereClauses.push(`yaradilma_tarixi <= ?`);
    params.push(endDate + " 23:59:59");
  }

  if (whereClauses.length > 0) {
    const whereClause = whereClauses.join(" AND ");
    sql += ` WHERE ${whereClause}`;
    sqlCount += ` WHERE ${whereClause}`;
  }

  sql += ` ORDER BY yaradilma_tarixi DESC LIMIT ?, ?`;
  params.push(offset, limit);

  try {
    const [products] = await promiseDb.query(sql, params);
    const [countResult] = await promiseDb.query(sqlCount, params.slice(0, params.length - 2));
    const total = countResult[0].total;
    return { products, total };
  } catch (err) {
    console.error("❌ SQL error:", err.message);
    reply.code(500).send({ error: "Məhsullar yüklənə bilmir!" });
  }
};

// GET /get-all-products - All products
const getAllProducts = async (request, reply) => {
  try {
    const [products] = await promiseDb.query("SELECT * FROM products");
    return { products };
  } catch (err) {
    console.error("❌ SQL error:", err.message);
    reply.code(500).send({ error: "Məhsullar yüklənə bilmir!" });
  }
};

// GET /get-all-products-fast - Hızlı ürün yükleme (sadece gerekli alanlar)
const getAllProductsFast = async (request, reply) => {
  try {
    const startTime = Date.now();
    const [products] = await promiseDb.query(`
      SELECT 
        id, fis, kod, gonderen, alici, elaqe, hesablanma_usulu,
        konteyner_nomresi, container_name, mehsul_aciqlamasi,
        total_qiymet, odenen, qiymet, discount, yaradilma_tarixi
      FROM products 
      ORDER BY yaradilma_tarixi DESC
    `);
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
    console.log(`⚡ Fast products loaded in ${loadTime}ms (${products.length} records)`);
    
    return { 
      products, 
      count: products.length,
      loadTime: `${loadTime}ms`
    };
  } catch (err) {
    console.error("❌ Fast products error:", err.message);
    reply.code(500).send({ error: "Məhsullar yüklənə bilmir!" });
  }
};

// GET /get-all-products-minimal - Minimal alanlarla maksimum hız
const getAllProductsMinimal = async (request, reply) => {
  try {
    const startTime = Date.now();
    const [products] = await promiseDb.query(`
      SELECT 
        id, kod, alici, total_qiymet, odenen, 
        konteyner_nomresi, yaradilma_tarixi
      FROM products 
      ORDER BY yaradilma_tarixi DESC
    `);
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
    console.log(`🚀 Minimal products loaded in ${loadTime}ms (${products.length} records)`);
    
    return { 
      products, 
      count: products.length,
      loadTime: `${loadTime}ms`
    };
  } catch (err) {
    console.error("❌ Minimal products error:", err.message);
    reply.code(500).send({ error: "Məhsullar yüklənə bilmir!" });
  }
};

// GET /get-products-count - Sadece ürün sayısı
const getProductsCount = async (request, reply) => {
  try {
    const startTime = Date.now();
    const [result] = await promiseDb.query("SELECT COUNT(*) as count FROM products");
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
    console.log(`📊 Products count loaded in ${loadTime}ms`);
    
    return { 
      count: result[0].count,
      loadTime: `${loadTime}ms`
    };
  } catch (err) {
    console.error("❌ Products count error:", err.message);
    reply.code(500).send({ error: "Ürün sayısı alınamadı!" });
  }
};

// GET /get-products-stream - Streaming ile büyük veri
const getProductsStream = async (request, reply) => {
  try {
    const startTime = Date.now();
    
    // Streaming response
    reply.type('application/json');
    reply.raw.writeHead(200, {
      'Content-Type': 'application/json',
      'Transfer-Encoding': 'chunked'
    });
    
    // Başlangıç
    reply.raw.write('{"products":[');
    
    let first = true;
    const query = promiseDb.query(`
      SELECT 
        id, kod, alici, total_qiymet, odenen, 
        konteyner_nomresi, yaradilma_tarixi
      FROM products 
      ORDER BY yaradilma_tarixi DESC
    `);
    
    query.on('result', (row) => {
      if (!first) reply.raw.write(',');
      reply.raw.write(JSON.stringify(row));
      first = false;
    });
    
    query.on('end', () => {
      const endTime = Date.now();
      const loadTime = endTime - startTime;
      
      reply.raw.write(`],"count":${first ? 0 : '?'},"loadTime":"${loadTime}ms"}`);
      reply.raw.end();
      
      console.log(`🌊 Products streamed in ${loadTime}ms`);
    });
    
    query.on('error', (err) => {
      console.error("❌ Stream error:", err.message);
      reply.raw.end();
    });
    
  } catch (err) {
    console.error("❌ Stream products error:", err.message);
    reply.code(500).send({ error: "Məhsullar stream edilə bilmir!" });
  }
};

// GET /get-product-stats - Product statistics
const getProductStats = async (request, reply) => {
  const sql = `
    SELECT 
      SUM(COALESCE(total_qiymet, 0)) AS total_price,
      SUM(COALESCE(odenen, 0)) AS total_paid
    FROM products
  `;

  try {
    const [results] = await promiseDb.query(sql);
    const stats = results[0];
    const totalPrice = parseFloat(stats.total_price || 0);
    const totalPaid = parseFloat(stats.total_paid || 0);
    const totalDebt = totalPrice - totalPaid;

    return {
      total_price: totalPrice.toFixed(2),
      total_paid: totalPaid.toFixed(2),
      total_debt: totalDebt.toFixed(2),
    };
  } catch (err) {
    console.error("❌ Statistik məlumat alınmadı:", err.message);
    reply.code(500).send({ error: "Statistik məlumat alınarkən xəta baş verdi" });
  }
};

// GET /get-unique-values - Get unique values for a field
const getUniqueValues = async (request, reply) => {
  const { field } = request.query;
  const allowedFields = [
    "id", "fis", "kod", "gonderen", "alici", "elaqe", "hesablanma_usulu",
    "konteyner_nomresi", "yaradilma_tarixi"
  ];

  if (!allowedFields.includes(field)) {
    return reply.code(400).send({ error: "Yanlış sütun adı!" });
  }

  try {
    const [results] = await promiseDb.query(
      `SELECT DISTINCT ?? FROM products WHERE ?? IS NOT NULL ORDER BY ?? DESC LIMIT 1000`, 
      [field, field, field]
    );
    const values = results.map((row) => row[field]);
    return { values };
  } catch (err) {
    console.error("❌ unique-values error:", err.message);
    reply.code(500).send({ error: "Server xətası!" });
  }
};

// POST /save-products - Save/update products
const saveProducts = async (request, reply) => {
  const { products } = request.body;
  if (!products || !Array.isArray(products) || products.length === 0) {
    return reply.code(400).send({ error: "Yenilənəcək məhsul yoxdur!" });
  }

  const insertQueries = [], updateQueries = [];
  let skippedCount = 0, insertedCount = 0, updatedCount = 0, deletedCount = 0;

  function isReallyEmpty(val) {
    return val === null || val === undefined || val === "" || val === 0;
  }

  async function updateContainerTotal(containerNumber) {
    if (!containerNumber) return;
    const [{ sum }] = await queryAsync(
      `SELECT SUM(total_qiymet) AS sum FROM products WHERE konteyner_nomresi = ?`,
      [containerNumber]
    );
    await queryAsync(
      `UPDATE containers SET yigilan_mebleg = ? WHERE container_number = ?`,
      [parseFloat(sum) || 0, containerNumber]
    );
  }

  try {
    for (const product of products) {
      const productFields = [
        product.kod, product.alici, product.total_qiymet, product.odenen,
        product.qiymet, product.konteyner_nomresi, product.container_name,
        product.mehsul_aciqlamasi, product.gonderen, product.elaqe,
        product.hesablanma_usulu, product.discount, product.fis
      ];

      if (product.action === "delete") {
        if (product.id) {
          await queryAsync("DELETE FROM products WHERE id = ?", [product.id]);
          deletedCount++;
        }
        continue;
      }

      if (product.id && !isReallyEmpty(product.id)) {
        // Update existing product
        const updateSql = `
          UPDATE products SET 
            kod=?, alici=?, total_qiymet=?, odenen=?, qiymet=?, 
            konteyner_nomresi=?, container_name=?, mehsul_aciqlamasi=?, 
            gonderen=?, elaqe=?, hesablanma_usulu=?, discount=?, fis=?
          WHERE id=?
        `;
        await queryAsync(updateSql, [...productFields, product.id]);
        updatedCount++;
      } else {
        // Insert new product
        const insertSql = `
          INSERT INTO products 
            (kod, alici, total_qiymet, odenen, qiymet, konteyner_nomresi, 
             container_name, mehsul_aciqlamasi, gonderen, elaqe, 
             hesablanma_usulu, discount, fis, yaradilma_tarixi)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `;
        await queryAsync(insertSql, productFields);
        insertedCount++;
      }

      // Update container totals
      if (product.konteyner_nomresi) {
        await updateContainerTotal(product.konteyner_nomresi);
      }
    }

    return {
      success: true,
      inserted: insertedCount,
      updated: updatedCount,
      deleted: deletedCount,
      skipped: skippedCount
    };
  } catch (err) {
    console.error("❌ Save products error:", err);
    reply.code(500).send({ error: "Məhsullar saxlanıla bilmədi!" });
  }
};

module.exports = {
  getProducts,
  getAllProducts,
  getAllProductsFast,
  getAllProductsMinimal,
  getProductsCount,
  getProductsStream,
  getProductStats,
  getUniqueValues,
  saveProducts
};
