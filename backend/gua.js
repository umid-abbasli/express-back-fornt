const express = require("express");
const bodyParser = require("body-parser");
const mysql = require("mysql2"); // MySQL package
const XLSX = require("xlsx");
const cors = require("cors");
const app = express();
const PORT = 2540;
app.use(cors());
// Verilənlər bazasına qoşulma
const db = mysql.createConnection({
  host: "localhost",
  user: "gua", // MySQL istifadəçi adı
  password: "gua2390%", // MySQL şifrəsi
  database: "gua", // Verilənlər bazası adı
});


const dbConfig = {
  host: "localhost",
  user: "gua",
  password: "gua2390%",
  database: "gua",
};

const promiseDb = db.promise(); // 💫 Convert to promise interface

app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Promise əsaslı sorğu funksiyası
function queryAsync(sql, params) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) {
        return reject(err);
      }
      resolve(results);
    });
  });
}

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));


app.get("/containers-name", (req, res) => {
  const sql = "SELECT * FROM containers ORDER BY id DESC";
  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ DB xətası:", err);
      return res.status(500).json({ error: "Verilənlər bazası xətası." });
    }
    res.json(results);
  });
});


app.get("/musteri-detalli", async (req, res) => {
  const { userCode } = req.query;

  if (!userCode) {
    return res.status(400).json({ error: "userCode parametri tələb olunur" });
  }

  try {
    // Müştəri məlumatını alırıq
    const customerResult = await queryAsync(
      "SELECT * FROM customers WHERE cari_kodu = ? LIMIT 1",
      [userCode]
    );

    if (customerResult.length === 0) {
      return res.status(404).json({ error: "Müştəri tapılmadı" });
    }

    const customer = customerResult[0];

    // Məhsul məlumatlarını alırıq
    const productResult = await queryAsync(
      "SELECT * FROM products WHERE kod = ?",
      [userCode]
    );

    res.json({
      customer,
      products: productResult,
    });
  } catch (err) {
    console.error("❌ /musteri-detalli error:", err);
    res.status(500).json({ error: "Server xətası", details: err.message });
  }
});


app.get("/get-joined-kassa-payments", async (req, res) => {
  const {
    musteri_kodu,
    emeliyyati_eden,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    kassa_adi,
    evrak_no,
    qeyd,
    grup,
    doviz_novu,
    product_kod,
    konteyner,
    limit = 1000,
  } = req.query;

  const params = [];
  let whereClauses = ["1=1"];

  if (musteri_kodu) {
    whereClauses.push("kt.musteri_kodu = ?");
    params.push(musteri_kodu);
  }
  if (evrak_no) {
    whereClauses.push("kt.evrak_no LIKE ?");
    params.push(`%${evrak_no}%`);
  }
  if (emeliyyati_eden) {
    whereClauses.push("kt.emeliyyati_eden LIKE ?");
    params.push(`%${emeliyyati_eden}%`);
  }
  if (startDate) {
    whereClauses.push("kt.emeliyyat_tarixi >= ?");
    params.push(startDate + " 00:00:00");
  }
  if (endDate) {
    whereClauses.push("kt.emeliyyat_tarixi <= ?");
    params.push(endDate + " 23:59:59");
  }
  if (minAmount) {
    whereClauses.push("kt.mebleg >= ?");
    params.push(Number(minAmount));
  }
  if (maxAmount) {
    whereClauses.push("kt.mebleg <= ?");
    params.push(Number(maxAmount));
  }
  if (kassa_adi) {
    whereClauses.push("kt.kassa_adi LIKE ?");
    params.push(`%${kassa_adi}%`);
  }
  if (qeyd) {
    whereClauses.push("kt.qeyd LIKE ?");
    params.push(`%${qeyd}%`);
  }
  if (grup) {
    whereClauses.push("kt.grup LIKE ?");
    params.push(`%${grup}%`);
  }
  if (doviz_novu) {
    whereClauses.push("kt.doviz_novu LIKE ?");
    params.push(`%${doviz_novu}%`);
  }
  if (product_kod) {
    whereClauses.push("pp.product_kod LIKE ?");
    params.push(`%${product_kod}%`);
  }
if (konteyner) {
  const cleaned = konteyner.toLowerCase().replace(/[^a-z0-9]/g, ''); // yalnız hərf və rəqəmləri saxla
  whereClauses.push(`
    REPLACE(REPLACE(REPLACE(LOWER(pp.konteyner), '-', ''), ' ', ''), '_', '') LIKE ?
  `);
  params.push(`%${cleaned}%`);
}




  const sql = `
    SELECT 
  kt.id,
  kt.evrak_no,
  kt.musteri_kodu,
  c.istifadeci_adi AS musteri_adi,
  kt.kassa_adi,
  kt.emeliyyati_eden,
  kt.emeliyyat_tarixi,
  kt.mebleg,
  kt.negd,
  kt.kart,
  kt.bank,
  kt.depozit,
  kt.qeyd,
  kt.doviz_novu,
  kt.doviz_kursu,
  kt.doviz_mebleg,
  kt.azn_mebleg,
  kt.grup,
  kt.endirim,
  pp.id AS pp_id,
  pp.product_kod,
  pp.avans,
  pp.say,
  pp.tarix AS pp_tarix,
  pp.endirim AS pp_endirim,
  pp.konteyner,
  pp.product_id,
  pp.mebleg AS kasaya_elave_mebleg  -- ⬅️ burada
FROM kassa_transactions kt
LEFT JOIN customers c ON kt.musteri_kodu = c.cari_kodu
LEFT JOIN product_payments pp ON kt.evrak_no = pp.evrak_no
WHERE ${whereClauses.join(" AND ")}
ORDER BY kt.emeliyyat_tarixi DESC
LIMIT ?

  `;

  params.push(Number(limit) || 1000);

  try {
    const [rows] = await promiseDb.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("Get kassa payments error:", err);
    res.status(500).json({ error: "Server xətası!", details: err });
  }
});

app.post("/update-joined-kassa-payments", async (req, res) => {
  const kassa = req.body.kassa || [];
  const payments = req.body.payments || [];
  const toNum = (v) => Number(String(v).replace(",", ".")) || 0;
  const normGroup = (s) =>
    String(s ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .trim();

  try {
    for (const row of kassa) {
      const id = row.id;
      const product_kod = row.product_kod;
      const musteri_kodu = row.musteri_kodu;
      const evrak_no = row.evrak_no;
      const grup = normGroup(row.grup);
      const newMebleg = toNum(row.mebleg);
      const newDepozit = toNum(row.depozit);
      const newDoviz = toNum(row.doviz_mebleg);

      // 1. Əvvəlki kassa əməliyyatını götür
      const [[prev]] = await promiseDb.query(
        "SELECT mebleg, depozit, doviz_mebleg, grup FROM kassa_transactions WHERE id = ?",
        [id]
      );
      const prevMebleg = toNum(prev?.mebleg);
      const prevDepozit = toNum(prev?.depozit);
      const prevDoviz = toNum(prev?.doviz_mebleg);
      const prevGrup = normGroup(prev?.grup);

      // 2. Kassa əməliyyatını yenilə
      await promiseDb.query(
        `UPDATE kassa_transactions SET 
          mebleg=?, negd=?, kart=?, bank=?, depozit=?, qeyd=?, 
          doviz_novu=?, doviz_kursu=?, doviz_mebleg=?, azn_mebleg=?, 
          grup=?, endirim=?, emeliyyat_tarixi=?, musteri_kodu=?, musteri_adi=?, 
          kassa_adi=?, emeliyyati_eden=?
        WHERE id=?`,
        [
          newMebleg, row.negd, row.kart, row.bank, newDepozit, row.qeyd,
          row.doviz_novu, row.doviz_kursu, newDoviz, row.azn_mebleg,
          grup, row.endirim, row.emeliyyat_tarixi, musteri_kodu, row.musteri_adi,
          row.kassa_adi, row.emeliyyati_eden, id
        ]
      );

      // 3. Müştəriyə təsir edən hissələr
      if (musteri_kodu) {
        const [[cust]] = await promiseDb.query(
          "SELECT COALESCE(odenen,0) AS odenen, COALESCE(depozit,0) AS depozit, COALESCE(toplam_borc,0) AS toplam_borc FROM customers WHERE cari_kodu=?",
          [musteri_kodu]
        );
        let odenen = toNum(cust.odenen);
        let depo = toNum(cust.depozit);
        let toplam_borc = toNum(cust.toplam_borc);

        // 3.1 Sadə PEREVOD (depozit = 0)
        if (grup === "PEREVOD" && newDepozit === 0) {
          odenen += newMebleg - prevMebleg;
        }

        // 3.2 DEPOZIT artımı (evrak_no DEP-)
       if (grup === "DEPOZIT ARTIMI" && evrak_no?.startsWith("DEP-") && musteri_kodu) {
  const [[d]] = await promiseDb.query(
    `SELECT SUM(depozit) AS depoSum 
     FROM kassa_transactions 
     WHERE UPPER(TRIM(grup)) = 'DEPOZIT ARTIMI' AND musteri_kodu = ?`,
    [musteri_kodu]
  );
  console.log("🟢 Yeni depozit cəmi:", d?.depoSum);
  depo = toNum(d?.depoSum);
}



        // 3.3 DEPOZIT-dən ödəniş (PEREVOD və depozit > 0)
        if (grup === "PEREVOD" && newDepozit > 0 && evrak_no?.startsWith("EVR-")) {
          const depoDiff = newDepozit - prevDepozit;
          depo -= depoDiff;
          odenen += depoDiff * -1; // dəyişiklik əksi istiqamətdə
        }

        // 3.4 ENDIRIM
        if (grup === "ENDIRIM" && evrak_no?.startsWith("END-") && product_kod) {
          const endirimDiff = newMebleg - prevMebleg;
        
          // 1. product total qiymət azaldılsın
          await promiseDb.query(
            "UPDATE products SET total_qiymet = total_qiymet - ? WHERE fis=?",
            [endirimDiff, product_kod]
          );
        
          // 2. konteyner tap, containers.yigilan_mebleg azaldılsın
          const [[p]] = await promiseDb.query(
            "SELECT konteyner_nomresi FROM products WHERE fis=? LIMIT 1",
            [product_kod]
          );
          if (p?.konteyner_nomresi) {
            await promiseDb.query(
              "UPDATE containers SET yigilan_mebleg = yigilan_mebleg - ? WHERE container_number=?",
              [endirimDiff, p.konteyner_nomresi]
            );
          }
        
          // 3. customer toplam_borc azaldılsın
          toplam_borc = Number(toplam_borc) - Number(endirimDiff);
        }
        
        // ❗ indi qaliq həmişə yenidən hesablansın
        const qaliq = Number(toplam_borc) - Number(odenen);
        
        await promiseDb.query(
          "UPDATE customers SET odenen=?, depozit=?, toplam_borc=?, qaliq=? WHERE cari_kodu=?",
          [odenen, depo, toplam_borc, qaliq, musteri_kodu]
        );

      }

      // 4. products.odenen yenilə (fis ilə)
      if (product_kod && grup !== "ENDIRIM") {
        const [[prod]] = await promiseDb.query(
          "SELECT id FROM products WHERE fis=? LIMIT 1", [product_kod]
        );
        if (prod?.id) {
          const [rows] = await promiseDb.query(
            "SELECT COALESCE(SUM(mebleg),0) AS paid FROM product_payments WHERE product_id=?",
            [prod.id]
          );
          const totalPaid = toNum(rows?.[0]?.paid);
          await promiseDb.query(
            "UPDATE products SET odenen=? WHERE fis=?", [totalPaid, product_kod]
          );
        }
      }
    }

    // 5. product_payments yenilə
    for (const p of payments) {
      await promiseDb.query(
        `UPDATE product_payments SET
         product_kod=?, mebleg=?, doviz_mebleg=?, avans=?, say=?, tarix=?, endirim=?, konteyner=?, product_id=?
         WHERE id=?`,
        [p.product_kod, p.mebleg, p.doviz_mebleg, p.avans, p.say, p.tarix, p.endirim, p.konteyner, p.product_id, p.id]
      );
    }

    res.json({ success: true });
  } catch (err) {
    console.error("❌ Update error:", err);
    res.status(500).json({ error: "Update failed", details: err.message });
  }
});






app.get("/config", async (req, res) => {
  const program = req.query.program_name;
  const [row] = await queryAsync(
    `SELECT discount_amount, expires_at FROM program_discounts 
     WHERE program_name = ? 
     AND (expires_at IS NULL OR expires_at > NOW()) 
     ORDER BY expires_at DESC LIMIT 1`,
    [program]
  );

  const max_discount = row ? parseFloat(row.discount_amount) : 1000;
  res.json({ max_discount });
});


app.get("/discount", async (req, res) => {
  const { program_id, program_name } = req.query;

  if (!program_id && !program_name) {
    return res.status(400).json({ error: "program_id və ya program_name tələb olunur" });
  }

  try {
    let query = `SELECT discount_amount FROM program_discounts 
      WHERE (expires_at IS NULL OR expires_at > NOW())`;
    const params = [];

    if (program_id) {
      query += ` AND program_id = ?`;
      params.push(program_id);
    } else if (program_name) {
      query += ` AND program_name = ?`;
      params.push(program_name);
    }

    query += ` ORDER BY created_at DESC LIMIT 1`;

    const rows = await queryAsync(query, params);
    const discount = rows[0]?.discount_amount || parseFloat(process.env.MAX_DISCOUNT) || 100;

    res.json({ discount });
  } catch (err) {
    console.error("❌ Endirim alına bilmədi:", err);
    res.status(500).json({ error: "Server xətası" });
  }
});



app.post("/discount", async (req, res) => {
  console.log("🔄 /discount çağırıldı");
  console.log("🧾 Body:", req.body);

  const { program_id, program_name, discount_amount } = req.body;

  // Əsas validasiya
  if ((!program_id && !program_name) || discount_amount == null) {
    console.warn("⚠️ Validasiyadan keçmədi");
    return res.status(400).json({
      error: "program_id və ya program_name və discount_amount tələb olunur",
    });
  }

  try {
    console.log("🧠 INSERT sorğusuna hazırlaşırıq...");
    const result = await queryAsync(
      `INSERT INTO program_discounts (program_id, program_name, discount_amount, created_at)
       VALUES (?, ?, ?, NOW())`,
      [program_id || null, program_name, discount_amount]
    );

    console.log("✅ Uğurla insert edildi, ID:", result.insertId);

    res.json({ success: true, inserted_id: result.insertId });
  } catch (err) {
    console.error("❌ Sorğu xətası:", err);
    res.status(500).json({ error: "Server xətası baş verdi" });
  }
});




app.get("/access", (req, res) => {
  const program = req.query.program || "default";

  const sql = "SELECT * FROM user_access WHERE program_title = ?";
  db.query(sql, [program], (err, rows) => {
    if (err) {
      console.error("❌ Access əldə edilərkən xəta:", err);
      return res.status(500).json({ error: "Server xətası!" });
    }

    if (rows.length === 0) {
      return res.status(404).json({ error: "Access tapılmadı." });
    }

    res.json(rows[0]);
  });
});

app.post("/access", (req, res) => {
  const {
    program_title,
    anbar_module = 0,
    user_module = 0,
    kontainer_module = 0,
    audit_module = 0,
    muhasib_module = 0,
    access_type_anbar = "none",
    access_until_anbar = null,
    access_type_user = "none",
    access_until_user = null,
    access_type_kontainer = "none",
    access_until_kontainer = null,
    access_type_audit = "none",
    access_until_audit = null,
    access_type_muhasib = "none",
    access_until_muhasib = null,
  } = req.body;

  const checkSql = "SELECT program_title FROM user_access WHERE program_title = ?";
  db.query(checkSql, [program_title], (err, existing) => {
    if (err) {
      console.error("❌ Access yoxlama xətası:", err);
      return res.status(500).json({ error: "Server xətası!" });
    }

    if (existing.length > 0) {
      // ✅ UPDATE varsa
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
        access_type_anbar, access_until_anbar,
        access_type_user, access_until_user,
        access_type_kontainer, access_until_kontainer,
        access_type_audit, access_until_audit,
        access_type_muhasib, access_until_muhasib,
        program_title
      ];

      db.query(updateSql, updateParams, (err) => {
        if (err) {
          console.error("❌ Access update xətası:", err);
          return res.status(500).json({ error: "Server xətası!" });
        }
        res.json({ message: "✅ Program access yeniləndi" });
      });
    } else {
      // ✅ INSERT yoxdursa
      const insertSql = `
        INSERT INTO program_access (
          program_title,
          anbar_module, user_module, kontainer_module, audit_module, muhasib_module,
          access_type_anbar, access_until_anbar,
          access_type_user, access_until_user,
          access_type_kontainer, access_until_kontainer,
          access_type_audit, access_until_audit,
          access_type_muhasib, access_until_muhasib
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const insertParams = [
        program_title,
        anbar_module, user_module, kontainer_module, audit_module, muhasib_module,
        access_type_anbar, access_until_anbar,
        access_type_user, access_until_user,
        access_type_kontainer, access_until_kontainer,
        access_type_audit, access_until_audit,
        access_type_muhasib, access_until_muhasib,
      ];

      db.query(insertSql, insertParams, (err) => {
        if (err) {
          console.error("❌ Access insert xətası:", err);
          return res.status(500).json({ error: "Server xətası!" });
        }
        res.json({ message: "✅ Yeni program access əlavə olundu" });
      });
    }
  });
});




app.get("/get-products", async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 30000;
  const offset = (page - 1) * limit;

  const field = req.query.filterField;
  const value = req.query.filterValue;

  let sql = `SELECT * FROM products`;
  let sqlCount = `SELECT COUNT(*) as total FROM products`;
  let queryParams = [];
  let countParams = [];

  try {
    if (field && value) {
      sql += ` WHERE ?? LIKE ? ORDER BY yaradilma_tarixi DESC LIMIT ?, ?`;
      sqlCount += ` WHERE ?? LIKE ?`;
      queryParams.push(field, `%${value}%`, offset, limit);
      countParams.push(field, `%${value}%`);
    } else {
      sql += ` ORDER BY yaradilma_tarixi DESC LIMIT ?, ?`;
      queryParams.push(offset, limit);
    }

    const [products] = await db.promise().query(sql, queryParams);
    const [countRes] = await db.promise().query(sqlCount, countParams);
    const total = countRes[0].total;

    res.json({ products, total });
  } catch (err) {
    console.error("❌ SQL error:", err.message);
    res.status(500).json({ error: "Məhsullar yüklənə bilmir!" });
  }
});


app.get("/filter-products", async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10000;
  const offset = (page - 1) * limit;

  const filters = [];
  const params = [];

  if (req.query.kod) {
    filters.push("kod LIKE ?");
    params.push(`%${req.query.kod}%`);
  }

  if (req.query.alici) {
    filters.push("alici LIKE ?");
    params.push(`%${req.query.alici}%`);
  }

  if (req.query.gonderen) {
    filters.push("gonderen LIKE ?");
    params.push(`%${req.query.gonderen}%`);
  }

  if (req.query.elaqe) {
    filters.push("elaqe LIKE ?");
    params.push(`%${req.query.elaqe}%`);
  }

  if (req.query.employee) {
    filters.push("employee LIKE ?");
    params.push(`%${req.query.employee}%`);
  }

  if (req.query.konteyner_nomresi) {
    filters.push("konteyner_nomresi LIKE ?");
    params.push(`%${req.query.konteyner_nomresi}%`);
  }

  if (req.query.container_name) {
    filters.push("container_name LIKE ?"); // 🔥 YENİ
    params.push(`%${req.query.container_name}%`);
  }

  if (req.query.mehsul_aciqlamasi) {
    filters.push("mehsul_aciqlamasi LIKE ?");
    params.push(`%${req.query.mehsul_aciqlamasi}%`);
  }

  if (req.query.yaradilma_tarixi_start) {
    filters.push("yaradilma_tarixi >= ?");
    params.push(req.query.yaradilma_tarixi_start);
  }

  if (req.query.yaradilma_tarixi_end) {
    filters.push("yaradilma_tarixi <= ?");
    params.push(req.query.yaradilma_tarixi_end);
  }

  if (req.query.min_total_qiymet) {
    filters.push("total_qiymet >= ?");
    params.push(parseFloat(req.query.min_total_qiymet));
  }

  if (req.query.max_total_qiymet) {
    filters.push("total_qiymet <= ?");
    params.push(parseFloat(req.query.max_total_qiymet));
  }

  if (req.query.min_odenen) {
    filters.push("odenen >= ?");
    params.push(parseFloat(req.query.min_odenen));
  }

  if (req.query.max_odenen) {
    filters.push("odenen <= ?");
    params.push(parseFloat(req.query.max_odenen));
  }

  let sql = `SELECT * FROM products`;
  let sqlCount = `SELECT COUNT(*) as total FROM products`;

  if (filters.length > 0) {
    const whereClause = filters.join(" AND ");
    sql += ` WHERE ${whereClause}`;
    sqlCount += ` WHERE ${whereClause}`;
  }

  sql += ` ORDER BY yaradilma_tarixi DESC LIMIT ?, ?`;
  params.push(offset, limit);

  try {
    const [products] = await db.promise().query(sql, params);
    const [countResult] = await db
      .promise()
      .query(sqlCount, params.slice(0, params.length - 2)); // paging üçün limit & offset çıxarılır
    const total = countResult[0].total;
    res.json({ products, total });
  } catch (err) {
    console.error("❌ SQL error:", err.message);
    res.status(500).json({ error: "Məhsullar yüklənə bilmir!" });
  }
});

// Bütün məhsulları JSON formatında qaytarır
app.get("/get-all-products", async (req, res) => {
  try {
    const [products] = await db.promise().query("SELECT * FROM products");
    res.json({ products });
  } catch (err) {
    console.error("❌ SQL error:", err.message);
    res.status(500).json({ error: "Məhsullar yüklənə bilmir!" });
  }
});

// Yeni route: Keçən ay konteyner endirim statistikası
app.get("/api/container-discounts", async (req, res) => {
  try {
    const containers = await queryAsync("SELECT * FROM containers");

    const products = await queryAsync(`
      SELECT konteyner_nomresi, discount 
      FROM products 
      WHERE konteyner_nomresi IS NOT NULL
    `);

    const discountMap = {};
    for (const p of products) {
      const key = (p.konteyner_nomresi || "").trim().toLowerCase();
      const d = parseFloat(p.discount || 0);
      if (!discountMap[key]) discountMap[key] = 0;
      discountMap[key] += d;
    }

    const finalData = containers.map((c) => {
      const containerKey = (c.container_number || "").trim().toLowerCase();
      return {
        id: c.id,
        container_number: c.container_number,
        container_name: c.container_name,
        origin: c.origin,
        yigilan_mebleg: parseFloat(c.yigilan_mebleg || 0),
        expences: parseFloat(c.expences || 0),
        menfeet_usd: parseFloat(c.menfeet_usd || 0),
        endirim: parseFloat(discountMap[containerKey] || 0),
        created_at: c.created_at, // ✅ budur əskik olan
      };
    });

    res.json(finalData);
  } catch (err) {
    console.error("/api/container-discounts xətası:", err);
    res.status(500).json({ error: "Server xətası!" });
  }
});

app.get("/get-product-stats", (req, res) => {
  const sql = `
    SELECT 
      SUM(COALESCE(total_qiymet, 0)) AS total_price,
      SUM(COALESCE(odenen, 0)) AS total_paid
    FROM products
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Statistik məlumat alınmadı:", err.message);
      return res.status(500).json({ error: "Statistik məlumat alınarkən xəta baş verdi" });
    }

    const stats = results[0];
    const totalPrice = parseFloat(stats.total_price || 0);
    const totalPaid = parseFloat(stats.total_paid || 0);
    const totalDebt = totalPrice - totalPaid;

    res.json({
      total_price: totalPrice.toFixed(2),
      total_paid: totalPaid.toFixed(2),
      total_debt: totalDebt.toFixed(2),
    });
  });
});



app.get("/get-unique-values", async (req, res) => {
  const { field } = req.query;
  const allowedFields = [
    "id", "fis", "kod", "gonderen", "alici", "elaqe", "hesablanma_usulu",
    "konteyner_nomresi", "yaradilma_tarixi"
  ];

  if (!allowedFields.includes(field)) {
    return res.status(400).json({ error: "Yanlış sütun adı!" });
  }

  try {
    const [results] = await db
      .promise()
      .query(`SELECT DISTINCT ?? FROM products WHERE ?? IS NOT NULL ORDER BY ?? DESC LIMIT 1000`, [field, field, field]);
    const values = results.map((row) => row[field]);
    res.json({ values });
  } catch (err) {
    console.error("❌ unique-values error:", err.message);
    res.status(500).json({ error: "Server xətası!" });
  }
});

const logAction = async (user_id, action, details) => {
  const query = `
    INSERT INTO logs (user_id, action, details)
    VALUES (?, ?, ?)
  `;
  try {
    await queryAsync(query, [user_id, action, details]);
    console.log("📝 Log yazıldı:", action);
  } catch (err) {
    console.error("❌ Log yazmaq mümkün olmadı:", err);
  }
};


 
function getBakuDate(jsDate = new Date()) {
  return new Date(jsDate.toLocaleString("en-US", { timeZone: "Asia/Baku" }));
}

async function generateNewFis() {
  const result = await queryAsync(`SELECT fis FROM products WHERE fis LIKE 'gua%' ORDER BY id DESC LIMIT 1`);
  if (!Array.isArray(result) || result.length === 0) return "gua4001";
  const lastNumber = parseInt(result[0].fis.replace("gua", "")) || 4000;
  return `gua${lastNumber + 1}`;
}

async function updateCustomerTotals(customerCode) {
  if (!customerCode) return;

  const [{ toplam_borc = 0, odenen = 0 }] = await queryAsync(
    `SELECT 
       COALESCE(SUM(total_qiymet), 0) AS toplam_borc,
       COALESCE(SUM(odenen), 0) AS odenen
     FROM products
     WHERE kod = ?`,
    [customerCode]
  );

  await queryAsync(
    `UPDATE customers 
     SET toplam_borc = ?, odenen = ?, qaliq = ? 
     WHERE cari_kodu = ?`,
    [toplam_borc, odenen, toplam_borc - odenen, customerCode]
  );
}

app.post("/save-products", async (req, res) => {
  const { products } = req.body;
  if (!products || !Array.isArray(products) || products.length === 0) {
    return res.status(400).json({ error: "Yenilənəcək məhsul yoxdur!" });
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
        product.mehsul_aciqlamasi
      ];
      const isAllEmpty = productFields.every(isReallyEmpty);

      const rawDate = product.yaradilma_tarixi;
      const formattedDate = rawDate && !isNaN(Date.parse(rawDate))
        ? new Date(rawDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0];

      if (product.konteyner_nomresi) {
        const [exists] = await queryAsync(
          `SELECT COUNT(*) AS count FROM containers WHERE container_number = ?`,
          [product.konteyner_nomresi]
        );
        if (exists.count === 0) {
          await queryAsync(
            `INSERT INTO containers (container_number, container_name, origin, created_at)
             VALUES (?, ?, ?, ?)`,
            [product.konteyner_nomresi, product.container_name || "", "dubnzhou", formattedDate]
          );
        } else if (product.container_name) {
          await queryAsync(
            `UPDATE containers SET container_name = ? WHERE container_number = ?`,
            [product.container_name, product.konteyner_nomresi]
          );
        }
      }

      if (product.id && isAllEmpty) {
        const [row] = await queryAsync(`SELECT * FROM products WHERE id = ?`, [product.id]);
        if (row) {
          await queryAsync(
            `INSERT INTO \`del-products\` (id, fis, kod, gonderen, alici, elaqe, total_ctn, sayi, anbar_qaligi, umumi_ceki, umumi_yuklenen, total_kub, qiymet, total_qiymet, hesablanma_usulu, konteyner_nomresi, yaradilma_tarixi)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              row.id, row.fis, row.kod, row.gonderen, row.alici, row.elaqe, row.total_ctn, row.sayi,
              row.anbar_qaligi, row.umumi_ceki, row.umumi_yuklenen, row.total_kub, row.qiymet, row.total_qiymet,
              row.hesablanma_usulu, row.konteyner_nomresi, row.yaradilma_tarixi
            ]
          );
          await queryAsync(`DELETE FROM products WHERE id = ?`, [product.id]);
          deletedCount++;
          await updateContainerTotal(product.konteyner_nomresi);
          await updateCustomerTotals(product.kod);
        }
        continue;
      }

      if (product.kod && product.alici) {
        const [exists] = await queryAsync(`SELECT COUNT(*) AS count FROM customers WHERE cari_kodu = ?`, [product.kod]);
        if (exists.count === 0) {
          await queryAsync(
            `INSERT INTO customers (cari_kodu, istifadeci_adi, telefon, yaranma_tarixi)
             VALUES (?, ?, ?, ?)`,
            [product.kod, product.alici, product.elaqe || "", new Date()]
          );
        }
      }

      const fis = product.fis?.trim() || await generateNewFis();
      // ✅ icazəli enum dəyərləri
const ALLOWED_HS = ["ceki", "kub", "xususi"];

// gələn dəyəri təmizlə və yoxla
let hs = (product.hesablanma_usulu || "").trim();
const hsValue = ALLOWED_HS.includes(hs) ? hs : "xususi"; // boş/yanlış → xususi


      const values = [
        fis, product.kod || "", product.gonderen || "", product.alici || "", product.elaqe || "",
        parseInt(product.total_ctn) || 0, parseInt(product.sayi) || 0,
        parseFloat(product.umumi_ceki) || 0, parseFloat(product.umumi_yuklenen) || 0,
        parseFloat(product.total_kub) || 0, parseFloat(product.qiymet) || 0,
        parseFloat(product.elave_ceki) || 0, parseFloat(product.elave_ceki_tarifi) || 0,
        parseFloat(product.elave_ceki_total_qiymet) || 0, parseFloat(product.total_qiymet) || 0,
        hsValue,
        product.mehsul_aciqlamasi || "", product.extra || "",
        product.konteyner_nomresi || "", product.container_name || "", formattedDate,
        parseFloat(product.extra_fee) || 0, product.employee || "", parseFloat(product.odenen) || 0
      ];

      if (product.id) {
        updateQueries.push(queryAsync(
          `UPDATE products SET fis = ?, kod = ?, gonderen = ?, alici = ?, elaqe = ?, total_ctn = ?, sayi = ?, umumi_ceki = ?, umumi_yuklenen = ?, total_kub = ?, qiymet = ?, elave_ceki = ?, elave_ceki_tarifi = ?, elave_ceki_total_qiymet = ?, total_qiymet = ?, hesablanma_usulu = ?, mehsul_aciqlamasi = ?, extra = ?, konteyner_nomresi = ?, container_name = ?, yaradilma_tarixi = ?, extra_fee = ?, employee = ?, odenen = ? WHERE id = ?`,
          [...values, parseInt(product.id)]
        ));
        updatedCount++;
      } else {
        const [exists] = await queryAsync(`SELECT COUNT(*) AS count FROM products WHERE fis = ?`, [fis]);
        if (exists.count > 0) {
          skippedCount++;
          continue;
        }
        insertQueries.push(queryAsync(
          `INSERT INTO products (
            fis, kod, gonderen, alici, elaqe, total_ctn, sayi, umumi_ceki,
            umumi_yuklenen, total_kub, qiymet, elave_ceki, elave_ceki_tarifi,
            elave_ceki_total_qiymet, total_qiymet, hesablanma_usulu, mehsul_aciqlamasi,
            extra, konteyner_nomresi, container_name, yaradilma_tarixi, extra_fee, employee, odenen
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, // ✅ 25 dənə ?
          values // ✅ Burada 25 dəyər olmalıdır
        ));
        insertedCount++;
      }

      await updateContainerTotal(product.konteyner_nomresi);
      await updateCustomerTotals(product.kod);
    }

    await Promise.all([...insertQueries, ...updateQueries]);

    return res.status(200).json({
      message: "✅ Əməliyyat tamamlandı!",
      inserted: insertedCount,
      updated: updatedCount,
      skipped: skippedCount,
      deleted: deletedCount
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "❗ Bu FIS artıq mövcuddur!" });
    }
    return res.status(500).json({ error: error.message });
  }
});

// users hissesi

app.get("/get-customers", (req, res) => {
  const sql = "SELECT * FROM customers ORDER BY cari_kodu";
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching customers: ", err);
      return res.status(500).json({ error: "Database query failed." });
    }
    res.json({ customers: results });
  });
});

app.get("/get-user-phones", (req, res) => {
  // "kod" sütununu customer_code kimi qaytarırıq,
  // "istifadeci_adi" sütunu müşteri adını və "nomre" sütunu telefon nömrəsini təmsil edir
  const sql =
    "SELECT cari_kodu AS customer_code, istifadeci_adi AS customer_name, telefon AS customer_number FROM customers";
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching user phones:", err);
      return res.status(500).json({ error: "Failed to fetch user phones" });
    }
    res.status(200).json({ customers: results });
  });
});
app.get("/get-users", (req, res) => {
  const sql = "SELECT * FROM customers";
  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Database query failed" });
    }
    res.json(results);
  });
});

app.get("/get-containers-main", (req, res) => {
  const sql = "SELECT * FROM containers";
  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Database query failed" });
    }
    res.json(results);
  });
});


app.get("/container-filter-tabulator", (req, res) => {
  const sql = "SELECT container_number, container_name FROM containers";
  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ DB error:", err);
      return res.status(500).json({ error: "Database query failed" });
    }
    // Hər bir konteyner üçün obyekt: {number: "...", name: "..."}
    const list = results.map(row => ({
      number: row.container_number,
      name: row.container_name,
      display: row.container_number + " | " + row.container_name // əlavə olaraq göstərmək üçün
    }));
    res.json(list);
  });
});









app.post("/filter-containers-acca", async (req, res) => {
  const {
    container_number,
    container_name,
    start_date,
    end_date,
    min_yigim,
    max_yigim,
    min_profit,
    max_profit,
  } = req.body;

  const conditions = [];
  const params = [];

  if (container_number) {
    conditions.push("LOWER(container_number) LIKE ?");
    params.push(`%${container_number.toLowerCase()}%`);
  }

  if (container_name) {
    conditions.push("LOWER(container_name) LIKE ?");
    params.push(`%${container_name.toLowerCase()}%`);
  }

  if (start_date) {
    conditions.push("DATE(departure_date) >= ?");
    params.push(start_date);
  }

  if (end_date) {
    conditions.push("DATE(departure_date) <= ?");
    params.push(end_date);
  }

  if (min_yigim) {
    conditions.push("yigilan_mebleg >= ?");
    params.push(parseFloat(min_yigim));
  }

  if (max_yigim) {
    conditions.push("yigilan_mebleg <= ?");
    params.push(parseFloat(max_yigim));
  }

  if (min_profit) {
    conditions.push("menfeet_usd >= ?");
    params.push(parseFloat(min_profit));
  }

  if (max_profit) {
    conditions.push("menfeet_usd <= ?");
    params.push(parseFloat(max_profit));
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    const containers = await queryAsync(
      `SELECT * FROM containers ${where} ORDER BY departure_date DESC`,
      params
    );
    res.json({ containers });
  } catch (error) {
    console.error("❌ Filter error:", error);
    res.status(500).json({ error: "Server xətası" });
  }
});


app.post("/update-customers", async (req, res) => {
  const { customers } = req.body;

  if (!customers || !Array.isArray(customers) || customers.length === 0) {
    return res.status(400).json({ error: "Heç bir müştəri göndərilmədi." });
  }

  const updateQueries = [];
  const insertQueries = [];

  for (const customer of customers) {
    const values = [
      customer.cari_kodu || "",
      customer.istifadeci_adi || "",
      customer.istifadeci_adi_2 || "",
      customer.toplam_borc || 0,
      customer.odenen || 0,
      customer.qaliq || 0,
      customer.numayende || "",
      customer.telefon || "",
      customer.telefon_1 || "",
      customer.telefon_2 || "",
      customer.ev_telefonu || "",
      customer.anbar || "",
      customer.qebul_eden || "",
      customer.ozel_kodu_1 || "",
      customer.ozel_kodu_2 || "",
      customer.depozit || 0,
      customer.aktiv || 0,
      customer.yaranma_tarixi || new Date(),
      customer.son_islem_tarihi || new Date(),
    ];

    if (customer.id) {
      // ✅ UPDATE – cari_kodu dəyişibsə və başqasında varsa, ERROR
      const conflictCheck = await queryAsync(
        "SELECT COUNT(*) AS count FROM customers WHERE cari_kodu = ? AND id != ?",
        [customer.cari_kodu, customer.id]
      );
      if (conflictCheck[0].count > 0) {
        console.warn(`⚠️ Cari kod təkrar tapıldı: ${customer.cari_kodu}, ID fərqlidir`);
        continue; // Bu sətiri atla
      }

      updateQueries.push(
        queryAsync(
          `UPDATE customers SET
              cari_kodu = ?, istifadeci_adi = ?, istifadeci_adi_2 = ?, toplam_borc = ?,
              odenen = ?, qaliq = ?, numayende = ?, telefon = ?, telefon_1 = ?,
              telefon_2 = ?, ev_telefonu = ?, anbar = ?, qebul_eden = ?, ozel_kodu_1 = ?,
              ozel_kodu_2 = ?, depozit = ?, aktiv = ?, yaranma_tarixi = ?, son_islem_tarihi = ?
            WHERE id = ?`,
          [...values, customer.id]
        )
      );
    } else {
      // ✅ INSERT – əvvəldən varsa, keç
      const exists = await queryAsync(
        "SELECT COUNT(*) AS count FROM customers WHERE cari_kodu = ?",
        [customer.cari_kodu]
      );
      if (exists[0].count > 0) {
        console.warn(`⚠️ ${customer.cari_kodu} artıq mövcuddur, insert skipped`);
        continue;
      }

      insertQueries.push(
        queryAsync(
          `INSERT INTO customers (
              cari_kodu, istifadeci_adi, istifadeci_adi_2, toplam_borc, odenen, qaliq,
              numayende, telefon, telefon_1, telefon_2, ev_telefonu, anbar, qebul_eden,
              ozel_kodu_1, ozel_kodu_2, depozit, aktiv, yaranma_tarixi, son_islem_tarihi
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          values
        )
      );
    }
  }

  try {
    await Promise.all([...updateQueries, ...insertQueries]);
    console.log("✅ Bütün müştərilər yadda saxlanıldı!");
    res.json({ message: "✅ Bütün müştərilər yadda saxlanıldı!" });
  } catch (error) {
    console.error("❌ Yadda saxlanarkən xəta:", error);
    res.status(500).json({ error: "❌ Yadda saxlanarkən xəta baş verdi." });
  }
});

app.delete("/delete-user", (req, res) => {
  const id = req.query.id;
  if (!id) return res.status(400).json({ error: "ID tələb olunur." });

  const sql = "DELETE FROM customers WHERE id = ?";
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json({ error: "Silinmə zamanı xəta." });
    res.json({ message: "✅ Müştəri silindi!" });
  });
});

app.get("/user-products", (req, res) => {
  const userCode = req.query.userCode;
  console.log("📦 İstək gəldi userCode:", userCode);

  if (!userCode)
    return res.status(400).json({ error: "userCode tələb olunur." });

  const sql = "SELECT * FROM products WHERE kod = ?";
  db.query(sql, [userCode], (err, results) => {
    if (err) {
      console.error("❌ Product fetch error:", err);
      return res.status(500).json({ error: "Məhsul sorğusunda xəta." });
    }
    res.json(results); // Burada array dönməlidir
  });
});
app.post("/update-user-products", async (req, res) => {
  const products = req.body.products;

  if (!Array.isArray(products)) {
    return res.status(400).json({ error: "Məhsul siyahısı düzgün göndərilməyib." });
  }

  const updateQueries = [];
  const insertQueries = [];

  for (const p of products) {
    const values = [
      p.fis || "",
      p.kod || "",
      p.gonderen || "",
      p.alici || "",
      p.elaqe || "",
      p.total_ctn || 0,
      p.sayi || 0,
      p.umumi_ceki || 0,
      p.umumi_yuklenen || 0,
      p.total_kub || 0,
      p.qiymet || 0,
      p.total_qiymet || 0,
      p.extra || "",
      p.mehsul_aciqlamasi || "",
      p.odenen || 0
    ];

    if (p.id) {
      updateQueries.push(
        queryAsync(
          `UPDATE products SET
            fis = ?, kod = ?, gonderen = ?, alici = ?, elaqe = ?, total_ctn = ?, sayi = ?, 
            umumi_ceki = ?, umumi_yuklenen = ?, total_kub = ?, qiymet = ?, total_qiymet = ?, 
            extra = ?, mehsul_aciqlamasi = ?, odenen = ?
          WHERE id = ?`,
          [...values, p.id]
        )
      );
    } else {
      insertQueries.push(
        queryAsync(
          `INSERT INTO products (
            fis, kod, gonderen, alici, elaqe, total_ctn, sayi, umumi_ceki, umumi_yuklenen,
            total_kub, qiymet, total_qiymet, extra, mehsul_aciqlamasi, odenen
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          values
        )
      );
    }
  }

  try {
    await Promise.all([...insertQueries, ...updateQueries]);
    res.json({ message: "✅ Məhsullar uğurla yadda saxlanıldı." });
  } catch (err) {
    console.error("❌ Verilənlər bazası xətası:", err);
    res.status(500).json({ error: "❌ Məhsul yadda saxlanarkən xəta baş verdi." });
  }
});

// container bolumu
app.post("/add-container-short", async (req, res) => {
  const body = req.body || {};
  const products_in_container = body.products_in_container || "";
  const origin = body.origin || "gua";

  // ⬇️ Daha doğru sıralama üçün: 00001, 00002, ... kimi
  const getLastContainerSQL = `
    SELECT container_number 
    FROM containers 
    WHERE container_number LIKE 'gua%' 
    ORDER BY CAST(SUBSTRING(container_number, 5) AS UNSIGNED) DESC 
    LIMIT 1
  `;

  db.query(getLastContainerSQL, async (err, results) => {
    if (err) {
      console.error("❌ Xəta: Son konteyner tapılmadı!", err);
      return res.status(500).json({ error: "Son konteyner tapıla bilmədi!" });
    }

    let newContainerNumber = "gua00001"; // Default

    if (results.length > 0 && results[0].container_number) {
      const lastContainerNumber = results[0].container_number.trim();
      const numericPart = Number(lastContainerNumber.slice(4)); // "gua" = 4 hərf

      if (!isNaN(numericPart)) {
        const nextNumber = numericPart + 1;
        newContainerNumber = `gua${nextNumber.toString().padStart(5, "0")}`;
      } else {
        console.warn("⚠️ Uyğunsuz konteyner formatı:", lastContainerNumber);
      }
    }

    // 🗓️ 23 gün sonra tarix
    const departureDate = new Date();
    departureDate.setDate(departureDate.getDate() + 23);
    const formattedDepartureDate = departureDate.toISOString().split("T")[0];

    const insertSQL = `
      INSERT INTO containers (
        container_number, 
        products_in_container, 
        origin, 
        created_at,
        departure_date
      ) 
      VALUES (?, ?, ?, NOW(), ?)
    `;

    db.query(
      insertSQL,
      [newContainerNumber, products_in_container, origin, formattedDepartureDate],
      (err, result) => {
        if (err) {
          console.error("❌ Konteyner əlavə edilərkən xəta:", err);
          return res.status(500).json({ error: "Konteyner əlavə edilə bilmədi!" });
        }

        res.status(200).json({
          message: "✅ Konteyner uğurla əlavə edildi!",
          containerId: result.insertId,
          container_number: newContainerNumber,
          departure_date: formattedDepartureDate,
        });
      }
    );
  });
});

app.post("/add-container", (req, res) => {
  const { containers } = req.body;

  if (!containers || containers.length === 0) {
    return res.status(400).json({ error: "Əlavə ediləcək konteyner yoxdur!" });
  }

  console.log("📥 Gələn konteynerlər:", containers);

  // 🔥 **Get last container number**
  const lastContainerQuery =
    "SELECT container_number FROM containers ORDER BY id DESC LIMIT 1";

  db.query(lastContainerQuery, (err, result) => {
    if (err) {
      console.error("❌ SQL Xətası: Son konteyneri götürə bilmədi", err);
      return res
        .status(500)
        .json({ error: "Son konteyner nömrəsini götürmək mümkün olmadı!" });
    }

    let nextContainerNumber = "K0001"; // Default
    if (result.length > 0) {
      const lastNumber = result[0].container_number;
      const numberPart = parseInt(lastNumber.replace(/\D/g, "")) + 1;
      nextContainerNumber = `K${String(numberPart).padStart(4, "0")}`;
    }

    console.log("🆕 Yeni konteyner nömrəsi:", nextContainerNumber);

    const validContainers = containers.filter(
      (container) =>
        (container.products_in_container &&
          container.products_in_container.trim() !== "") ||
        (container.origin && container.origin.trim() !== "")
    );

    if (validContainers.length === 0) {
      console.warn("⚠️ Boş konteynerlər gəldi, əlavə olunmadı.");
      return res
        .status(400)
        .json({ error: "Bütün sətirlər boşdur, heç nə əlavə edilmədi!" });
    }

    const values = validContainers.map((container) => [
      container.container_number?.trim() !== ""
        ? container.container_number
        : nextContainerNumber,
      container.products_in_container?.trim() !== ""
        ? container.products_in_container
        : "Məlumat yoxdur",
      new Date().toISOString().slice(0, 19).replace("T", " "),
      container.origin?.trim() !== "" ? container.origin : "Bilinmir",
    ]);

    console.log("📝 SQL-ə göndərilən dəyərlər:", values);

    const insertSql = `
            INSERT INTO containers 
            (container_number, products_in_container, created_at, origin) 
            VALUES ?
        `;

    db.query(insertSql, [values], (insertErr, result) => {
      if (insertErr) {
        console.error("❌ Konteyner əlavə edilərkən xəta:", insertErr);
        return res.status(500).json({ error: "Məlumatlar SQL-ə yazılmadı!" });
      }
      console.log("✅ Yeni konteyner əlavə edildi:", result);
      res.status(200).json({
        message: "✅ Konteyner uğurla əlavə edildi!",
        containerId: result.insertId,
      });
    });
  });
});
app.post("/update-container", (req, res) => {
  const { containers } = req.body;

  if (!Array.isArray(containers) || containers.length === 0) {
    return res.status(400).json({ error: "Yenilənəcək konteyner yoxdur!" });
  }

  console.log("📦 Gələn konteynerlər:", containers);

  const updateQueries = containers
    .filter(
      (container) =>
        container.id && container.container_number?.trim() !== "" &&
        (container.products_in_container?.trim() !== "" ||
          container.origin?.trim() !== "")
    )
    .map((container) => {
      return new Promise((resolve, reject) => {
        const updateSql = `
          UPDATE containers 
          SET 
            container_number = ?, 
            container_name = ?, 
            products_in_container = ?, 
            created_at = ?, 
            origin = ?, 
            yola_cixib = ?, 
            departure_date = ?, 
            konteyner_statusu = ?
          WHERE id = ?
        `;

        const values = [
          container.container_number,
          container.container_name || "",
          container.products_in_container?.trim() || "Məlumat yoxdur",
          new Date().toISOString().slice(0, 19).replace("T", " "),
          container.origin?.trim() || "Bilinmir",
          container.yola_cixib || "",
          container.departure_date || "",
          container.konteyner_statusu || "",
          container.id,
        ];

        console.log("📝 SQL UPDATE üçün:", values);

        db.query(updateSql, values, (err, result) => {
          if (err) {
            console.error("❌ SQL Xətası:", err.message);
            return reject(err);
          }
          resolve(result);
        });
      });
    });

  Promise.all(updateQueries)
    .then(() => {
      console.log("✅ Bütün konteynerlər uğurla yeniləndi!");
      res.status(200).json({ message: "✅ Konteynerlər uğurla yeniləndi!" });
    })
    .catch((error) => {
      console.error("❌ Konteynerlər yenilənmədi:", error);
      res.status(500).json({ error: "❌ Konteynerlər yenilənmədi!" });
    });
});


function isValidDate(value) {
  return !!value && !isNaN(new Date(value).getTime());
}

app.post("/save-or-update-container", (req, res) => {
  const { containers } = req.body;

  if (!Array.isArray(containers) || containers.length === 0) {
    return res.status(400).json({ error: "Göndərilən konteynerlər boşdur!" });
  }

  const saveQueries = containers.map((container) => {
    return new Promise((resolve, reject) => {
      const data = {
  container_number: container.container_number || "",
  container_name: container.container_name || "",
  products_in_container: "Məlumat yoxdur", // Default olaraq həmişə budur!
  created_at: new Date().toISOString().slice(0, 19).replace("T", " "),
  origin: container.origin?.trim() || "Bilinmir",
  yola_cixib: container.yola_cixib || "",
  departure_date: isValidDate(container.departure_date)
    ? new Date(container.departure_date).toISOString().slice(0, 19).replace("T", " ")
    : null,
  konteyner_statusu: container.konteyner_statusu || "",
};


      if (container.id) {
        // UPDATE
        const updateSql = `
          UPDATE containers SET
            container_number = ?, container_name = ?, products_in_container = ?,
            created_at = ?, origin = ?, yola_cixib = ?, departure_date = ?, konteyner_statusu = ?
          WHERE id = ?
        `;
        const updateValues = [...Object.values(data), container.id];

        db.query(updateSql, updateValues, (err, result) => {
          if (err) return reject(err);
          resolve(`UPDATED: ${container.id}`);
        });
      } else {
        // INSERT
        const insertSql = `
          INSERT INTO containers 
          (container_number, container_name, products_in_container, created_at, origin, yola_cixib, departure_date, konteyner_statusu)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const insertValues = Object.values(data);

        db.query(insertSql, insertValues, (err, result) => {
          if (err) return reject(err);
          resolve(`INSERTED: ${result.insertId}`);
        });
      }
    });
  });

  Promise.all(saveQueries)
    .then((results) => {
      console.log("✅ Uğurla tamamlandı:", results);
      res.status(200).json({ message: "🔥 Konteynerlər yadda saxlandı!", details: results });
    })
    .catch((error) => {
      console.error("❌ Save Error:", error);
      res.status(500).json({ error: "Xəta baş verdi!", details: error.message });
    });
});





app.get("/get-program-titles", async (req, res) => {
  try {
    const rows = await queryAsync("SELECT DISTINCT program_title FROM user_access");
    const titles = rows.map(r => r.program_title);
    res.json(titles);
  } catch (err) {
    console.error("❌ Title-lar çəkilərkən xəta:", err);
    res.status(500).json({ error: "Title-lar çəkilə bilmədi." });
  }
});


app.get("/get-containers2", async (req, res) => {
  try {
    const {
      container_number = "",
      container_name = "",
      start_date,
      end_date,
      min_price,
      max_price,
    } = req.query;

    let query = "SELECT * FROM containers WHERE 1=1";
    const params = [];

    if (container_number.trim()) {
      query += " AND container_number LIKE ?";
      params.push(`%${container_number.trim()}%`);
    }

    if (container_name.trim()) {
      query += " AND container_name LIKE ?";
      params.push(`%${container_name.trim()}%`);
    }

    if (start_date && !isNaN(Date.parse(start_date))) {
      query += " AND created_at >= ?";
      params.push(start_date + " 00:00:00");
    }

    if (end_date && !isNaN(Date.parse(end_date))) {
      query += " AND created_at <= ?";
      params.push(end_date + " 23:59:59");
    }

    if (!isNaN(parseFloat(min_price))) {
      query += " AND yigilan_mebleg >= ?";
      params.push(parseFloat(min_price));
    }

    if (!isNaN(parseFloat(max_price))) {
      query += " AND yigilan_mebleg <= ?";
      params.push(parseFloat(max_price));
    }

    const results = await queryAsync(query, params);
    res.json(results);
  } catch (error) {
    console.error("❌ Konteynerləri alarkən xəta:", error);
    res.status(500).json({ error: "Serverdə problem baş verdi." });
  }
});



app.post("/save-expense-diff", async (req, res) => {
  const expenses = req.body.expenses;

  try {
    for (const { id, fields } of expenses) {
      if (!id || !fields || Object.keys(fields).length === 0) continue;

      // 1️⃣ Dəyişən sahələri UPDATE et
      const setClause = Object.keys(fields).map(key => `${key} = ?`).join(", ");
      const values = Object.values(fields);
      values.push(id);

      await queryAsync(
        `UPDATE containers SET ${setClause} WHERE id = ?`,
        values
      );

      // 2️⃣ Yeni xərcləri hesabla
      const [row] = await queryAsync(`
  SELECT 
    IFNULL(sertifikat_tsair, 0) +
    IFNULL(absheron_terminal, 0) +
    IFNULL(gomruk_terminal, 0) +
    IFNULL(fehle_surucu, 0) +
    IFNULL(cin_bender, 0) +
    IFNULL(turk_neq, 0) +
    IFNULL(demuraj_ve_elave, 0) +
    IFNULL(gurcu_gomruk, 0) +
    IFNULL(ab_logistika, 0) AS total_expenses,
    IFNULL(yigilan_mebleg, 0) AS yigilan_mebleg
  FROM containers
  WHERE id = ?
`, [id]);


      const expences = parseFloat(row.total_expenses.toFixed(2));
      const menfeet_usd = parseFloat((row.yigilan_mebleg - expences).toFixed(2));

      // 3️⃣ `expences` və `menfeet_usd` güncəllə
      await queryAsync(`
        UPDATE containers
        SET expences = ?, menfeet_usd = ?
        WHERE id = ?
      `, [expences, menfeet_usd, id]);

      console.log(`✅ id=${id} → expences=${expences}, menfeet_usd=${menfeet_usd}`);
    }

    res.json({ message: "✅ Dəyişikliklər və hesablama uğurla tamamlandı!" });
  } catch (error) {
    console.error("❌ Server xətası:", error);
    res.status(500).json({ error: "Serverdə problem baş verdi." });
  }
});


app.get("/get-containers", async (req, res) => {
  const limit = parseInt(req.query.limit) || 200; // ✳️ Default 200

  const sql = `
    SELECT 
        id, 
        container_number, 
        container_name,
        yola_cixib,
        departure_date,
        konteyner_statusu,
        products_in_container,  
        created_at, 
        origin 
    FROM containers 
    ORDER BY id DESC
    LIMIT ?
  `;

  db.query(sql, [limit], (err, results) => {
    if (err) {
      console.error("❌ SQL Xətası:", err);
      return res
        .status(500)
        .json({ error: "Konteynerləri götürmək mümkün olmadı." });
    }

    const formattedResults = results.map((container) => ({
      id: container.id,
      container_number: container.container_number,
      container_name: container.container_name || "",
      yola_cixib: container.yola_cixib || "",
      departure_date:
        container.departure_date &&
        container.departure_date !== "0000-00-00 00:00:00"
          ? container.departure_date
          : "",
      konteyner_statusu: container.konteyner_statusu || "",
      products_in_container:
        container.products_in_container || "Məlumat yoxdur",
      created_at: container.created_at
        ? new Date(container.created_at).toLocaleString("az-AZ", {
            timeZone: "Asia/Baku",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        : "Tarix yoxdur",
      origin: container.origin || "",
    }));

    res.status(200).json(formattedResults);
  });
});

app.delete("/delete-container/:id", (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM containers WHERE id = ?";

  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error("❌ Konteyner silinərkən xəta:", err);
      return res.status(500).json({ error: "Konteyner silinə bilmədi!" });
    }

    res.status(200).json({ message: "✅ Konteyner uğurla silindi!" });
  });
});

app.post("/save-expenses", async (req, res) => {
  const { expenses } = req.body;

  if (!expenses || !Array.isArray(expenses)) {
    return res.status(400).json({ error: "Data doğru formatda deyil." });
  }

  try {
    for (const expense of expenses) {
      if (!expense.id) continue;

      const updateSQL = `
  UPDATE products SET 
    inspektor = ?, deklo = ?, vergi = ?, sertifikat_tsair = ?, cemi_xerc = ?,
    absheron_terminal = ?, gomruk_terminal = ?, fehle_surucu = ?, cin_bender = ?,
    turk_neq = ?, demuraj_ve_elave = ?, gurcu_gomruk = ?, ab_logistika = ?, 
    expences = ?, odenen = ?  -- ✅ ƏLAVƏ OLUNDU!
  WHERE id = ?
`;

      const params = [
        expense.inspektor,
        expense.deklo,
        expense.vergi,
        expense.sertifikat_tsair,
        expense.cemi_xerc,
        expense.absheron_terminal,
        expense.gomruk_terminal,
        expense.fehle_surucu,
        expense.cin_bender,
        expense.turk_neq,
        expense.demuraj_ve_elave,
        expense.gurcu_gomruk,
        expense.ab_logistika,
        expense.expences,
        expense.odenen || 0, // ✅ ƏLAVƏ OLUNDU!
        expense.id,
      ];

      await new Promise((resolve, reject) => {
        db.query(updateSQL, params, (err, result) => {
          if (err) {
            console.error(`❌ Xəta: product id ${expense.id}`, err);
            return reject(err);
          }
          resolve(result);
        });
      });
    }

    res.json({ message: "✅ Xərclər uğurla yadda saxlandı!" });
  } catch (error) {
    console.error("❌ Save Expenses Xəta:", error);
    res.status(500).json({ error: "Serverdə xəta baş verdi." });
  }
});

const fs = require("fs");
const multer = require("multer"); // Əgər queryAsync üçün bir wrapper faylı istifadə edirsənsə, bunu əlavə et

const storage = multer.memoryStorage();
const upload = multer({ storage });





// String təmizləyici funksiyalar
function cleanString(val) {
  return typeof val === "string" ? val.trim() : (val ?? "");
}

function cleanNumber(val) {
  if (typeof val === "string") {
    val = val.replace(",", ".").replace(/[^\d.-]/g, "");
  }
  const num = parseFloat(val);
  return isNaN(num) ? 0 : num;
}

// Boss-level endpoint
app.post("/upload-excel", upload.single("file"), async (req, res) => {
  try {
    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: "",
    });

    const insertPromises = [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length < 2) continue;

      const [
        fis, kod, gonderen, alici, elaqe,
        total_ctn, sayi, umumi_ceki, umumi_yuklenen,
        total_kub, qiymet, total_qiymet, extra, mehsul_aciqlamasi
      ] = [
        cleanString(row[0]),
        cleanString(row[1]),
        cleanString(row[2]),
        cleanString(row[3]),
        cleanString(row[4]),
        cleanNumber(row[5]),
        cleanNumber(row[6]),
        cleanNumber(row[7]),
        cleanNumber(row[8]),
        cleanNumber(row[9]),
        cleanNumber(row[10]),
        cleanNumber(row[11]),
        cleanString(row[12]),
        cleanString(row[13]),
      ];

      if (!fis || !kod) {
        console.warn(`⚠️ Satır ${i + 1}: FIS və ya KOD boşdur, keçildi`);
        continue;
      }

      const sql = `
        INSERT INTO products (
          fis, kod, gonderen, alici, elaqe, total_ctn, sayi, umumi_ceki,
          umumi_yuklenen, total_kub, qiymet, total_qiymet, extra, mehsul_aciqlamasi
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const values = [
        fis, kod, gonderen, alici, elaqe,
        total_ctn, sayi, umumi_ceki, umumi_yuklenen,
        total_kub, qiymet, total_qiymet, extra, mehsul_aciqlamasi,
      ];

      insertPromises.push(db.promise().query(sql, values));
    }

    await Promise.all(insertPromises);

    res.status(200).json({ message: "🎉 Excel boss məğlub oldu, hamısı insert edildi!" });
  } catch (err) {
    console.error("❌ BOOOST ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post("/expenses", async (req, res) => {
  const expenses = req.body.expenses;

  if (!Array.isArray(expenses)) {
    return res.status(400).json({ error: "Verilənlər düzgün formatda deyil." });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);

    for (const expense of expenses) {
      const {
        id,
        name,
        category,
        amount,
        description,
        date_time,
        recorded_by
      } = expense;

      // 🔒 Əgər hər şey boşdursa → atla
      const isAllEmpty =
        !name && !category && !amount && !description && !date_time && !recorded_by;
      if (isAllEmpty) continue;

      // 🔄 Boş tarixlər üçün NULL qoy
      const dateTimeValue = date_time && date_time.trim() !== "" ? date_time : null;

      // 🔢 Məbləği rəqəmə çevir, əgər boşdursa 0 qoy
      const amountFixed = parseFloat(amount) || 0;

      if (id) {
        // ✅ Məlumat varsa, update et
        await connection.execute(
          `UPDATE company_expenses 
           SET name = ?, category = ?, amount = ?, description = ?, date_time = ?, recorded_by = ? 
           WHERE id = ?`,
          [name, category, amountFixed, description, dateTimeValue, recorded_by, id]
        );
      } else {
        // ✅ Yeni sətir əlavə et
        await connection.execute(
          `INSERT INTO company_expenses 
           (name, category, amount, description, date_time, recorded_by)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [name, category, amountFixed, description, dateTimeValue, recorded_by]
        );
      }
    }

    await connection.end();
    res.status(201).json({ message: "Xərclər uğurla yadda saxlandı ✅" });
  } catch (err) {
    console.error("❌ SQL ERROR:", err.message);
    res.status(500).json({ error: "Database error", details: err.message });
  }
});


app.get("/expenses", (req, res) => {
  const query = "SELECT * FROM company_expenses ORDER BY date_time DESC";

  db.query(query, (err, results) => {
    if (err) {
      console.error("❌ SQL Xətası:", err.message);
      return res.status(500).json({
        error: "Database error",
        details: err.message,
      });
    }

    res.status(200).json(results);
  });
});


app.put("/expenses/:id", async (req, res) => {
  const { id } = req.params;
  const { name, category, amount, description, date_time, recorded_by } = req.body;

  try {
    const connection = await mysql.createConnection(dbConfig);

    await connection.execute(
      `UPDATE company_expenses SET name=?, category=?, amount=?, description=?, date_time=?, recorded_by=? WHERE id=?`,
      [name, category, amount, description, date_time, recorded_by, id]
    );

    await connection.end();
    res.json({ message: "Xərc uğurla yeniləndi 🔄" });
  } catch (err) {
    res.status(500).json({ error: "Database error", details: err.message });
  }
});

app.delete("/expenses/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const connection = await mysql.createConnection(dbConfig);

    await connection.execute(`DELETE FROM company_expenses WHERE id=?`, [id]);

    await connection.end();
    res.json({ message: "Xərc uğurla silindi 🗑️" });
  } catch (err) {
    res.status(500).json({ error: "Database error", details: err.message });
  }
});


app.get('/access-user', (req, res) => {
  const { title } = req.query;

  if (!title) {
    return res.status(400).json({ error: 'Title parametri verilməyib!' });
  }

  const query = 'SELECT * FROM accesses WHERE title = ?';

  db.query(query, [title], (err, results) => {
    if (err) {
      console.error('💥 MySQL Error:', err);
      return res.status(500).json({ error: 'Serverdə xəta baş verdi!' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Belə title tapılmadı 😢' });
    }

    res.json(results);
  });
});

app.get("/get-products-by-container", async (req, res) => {
  const { container_number } = req.query;

  if (!container_number) {
    return res.status(400).json({ error: "Konteyner nömrəsi tələb olunur!" });
  }

  try {
    const sql = `SELECT * FROM products WHERE konteyner_nomresi = ? ORDER BY id DESC`;
    const [products] = await db.promise().query(sql, [container_number]);

    res.json({ products });
  } catch (error) {
    console.error("❌ Xəta: Məhsullar tapılmadı:", error.message);
    res.status(500).json({ error: "Server xətası baş verdi." });
  }
});


app.post("/save-expenses-container-acca", async (req, res) => {
  const expenses = req.body.expenses;
  if (!Array.isArray(expenses)) {
    return res.status(400).json({ error: "Düzgün formatda data göndərilməyib." });
  }

  const updateQuery = `
    UPDATE containers SET 
      yigilan_mebleg = ?,
      bank_hesabdan = ?,
      bank_avansdan = ?,
      kassa_negd = ?,
      qisa_idxal_hesabdan = ?,
      qisa_idxal_avansdan = ?,
      inspektor = ?,
      deklo = ?,
      vergi = ?,
      sertifikat_tsair = ?,
      cemi_xerc = ?,
      absheron_terminal = ?,
      gomruk_terminal = ?,
      fehle_surucu = ?,
      cin_bender = ?,
      turk_neq = ?,
      demuraj_ve_elave = ?,
      gurcu_gomruk = ?,
      ab_logistika = ?,
      expences = ?,
      menfeet_usd = ?
    WHERE id = ?
  `;

  try {
    for (const row of expenses) {
      const values = [
        row.yigilan_mebleg,        // <-- DÜZGÜN QAYDADA BİRİNCİ
        row.bank_hesabdan,
        row.bank_avansdan,
        row.kassa_negd,            // ⚠️ `kassa_negd` istifadə olunur `kassa_negd` yox!
        row.qisa_idxal_hesabdan,
        row.qisa_idxal_avansdan,
        row.inspektor,
        row.deklo,
        row.vergi,
        row.sertifikat_tsair,
        row.cemi_xerc,
        row.absheron_terminal,
        row.gomruk_terminal,
        row.fehle_surucu,
        row.cin_bender,
        row.turk_neq,
        row.demuraj_ve_elave,
        row.gurcu_gomruk,
        row.ab_logistika,
        row.expences,
        row.menfeet_usd,
        row.id                  // <-- WHERE üçün axırda
      ];

      await queryAsync(updateQuery, values);
    }

    res.json({ success: true });
  } catch (error) {
    console.error("❌ Xərcləri yadda saxlama xətası:", error);
    res.status(500).json({ error: "Serverdə xəta baş verdi." });
  }
});


// GET bütün access-ləri
// GET bütün access-ləri
app.get("/access-user", async (req, res) => {
  const { title } = req.query;
  if (!title) return res.status(400).json({ error: "title tələb olunur!" });

  try {
    const [rows] = await queryAsync("SELECT * FROM accesses WHERE title = ?", [title]);
    res.json(rows);
  } catch (err) {
    console.error("❌ Access almaqda xəta:", err);
    res.status(500).json({ error: "Server xətası" });
  }
});

// GET bütün rolu-lar üçün
app.get("/accesses", async (req, res) => {
  try {
    const rows = await queryAsync("SELECT * FROM accesses2"); // DİQQƏT: [] yoxdur!
    res.json(rows); // ✔️ burda rows artıq array olur
  } catch (err) {
    console.error("❌ Access route xətası:", err);
    res.status(500).json({ error: "Server xətası" });
  }
});

app.post("/update-access", async (req, res) => {
  const { title, field, value } = req.body;

  // field adı valid olub-olmadığını yoxla (sql injection üçün)
  const allowedFields = [
    "products", "customers", "accounting", "containers",
    "kassa", "new-container", "container-expenses", "audit",
    "edit-enabled", "endrim"
  ];

  if (!allowedFields.includes(field)) {
    return res.status(400).json({ error: "❌ Yanlış field adı!" });
  }

  try {
    const sql = `UPDATE accesses SET \`${field}\` = ? WHERE title = ?`;
    await queryAsync(sql, [value, title]);

    res.json({ message: `✅ ${title} üçün ${field} sahəsi yeniləndi!` });
  } catch (err) {
    console.error("❌ Update Xətası:", err);
    res.status(500).json({ error: "Server xətası!" });
  }
});



// POST və ya PUT – əlavə və ya yenilə
app.post("/access-user", async (req, res) => {
  const {
    title, products, customers, accounting, containers,
    kassa, "new-container": newContainer, "container-expenses": containerExpenses,
    audit, "edit-enabled": editEnabled, endrim
  } = req.body;

  if (!title) return res.status(400).json({ error: "title tələb olunur" });

  try {
    const [existing] = await queryAsync("SELECT id FROM accesses WHERE title = ?", [title]);

    const values = [
      products, customers, accounting, containers, kassa,
      newContainer, containerExpenses, audit, editEnabled, endrim, new Date()
    ];

    if (existing.length > 0) {
      // UPDATE
      await queryAsync(
        `UPDATE accesses SET 
         products=?, customers=?, accounting=?, containers=?, kassa=?, 
         new-container=?, container-expenses=?, audit=?, edit-enabled=?, endrim=?, time=?
         WHERE title=?`,
        [...values, title]
      );
      res.json({ message: "✅ Access yeniləndi!" });
    } else {
      // INSERT
      await queryAsync(
        `INSERT INTO accesses 
         (title, products, customers, accounting, containers, kassa, 
         new-container, container-expenses, audit, edit-enabled, endrim, time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [title, ...values]
      );
      res.json({ message: "✅ Yeni access əlavə olundu!" });
    }
  } catch (err) {
    console.error("❌ Sorğu xətası:", err);
    res.status(500).json({ error: "Server xətası" });
  }
});








// 🔎 Konteynerə görə məhsulları çək
app.get("/get-container-products/:container_number", async (req, res) => {
  const { container_number } = req.params;

  try {
    const result = await queryAsync(
      "SELECT * FROM products WHERE konteyner_nomresi = ?",
      [container_number]
    );
    res.json(result);
  } catch (err) {
    console.error("❌ Konteyner məhsulları alınarkən xəta:", err);
    res.status(500).json({ error: "Server error" });
  }
});


app.get("/get-container-expense/:containerNumber", async (req, res) => {
  const { containerNumber } = req.params;

  if (!containerNumber) {
    return res.status(400).json({ error: "Konteyner nömrəsi tələb olunur." });
  }

  try {
    // 1. Konteynerə aid xərcləri toplayırıq
    const query = `
      SELECT 
        COALESCE(bank_hesabdan, 0) +
        COALESCE(bank_avansdan, 0) +
        COALESCE(kassa_negd, 0) +
        COALESCE(qisa_idxal_hesabdan, 0) +
        COALESCE(qisa_idxal_avansdan, 0) +
        COALESCE(inspektor, 0) +
        COALESCE(deklo, 0) +
        COALESCE(vergi, 0) +
        COALESCE(sertifikat_tsair, 0) +
        COALESCE(absheron_terminal, 0) +
        COALESCE(gomruk_terminal, 0) +
        COALESCE(fehle_surucu, 0) +
        COALESCE(cin_bender, 0) +
        COALESCE(turk_neq, 0) +
        COALESCE(demuraj_ve_elave, 0) +
        COALESCE(gurcu_gomruk, 0) +
        COALESCE(ab_logistika, 0)
        AS total_expense
      FROM containers
      WHERE container_number = ?
      LIMIT 1
    `;

    const [rows] = await queryAsync(query, [containerNumber]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: "Bu konteyner tapılmadı." });
    }

    const expense = rows[0].total_expense || 0;

    console.log(`💸 ${containerNumber} üçün ümumi xərc: ${expense} USD`);
    res.json({ expense });

  } catch (error) {
    console.error("❌ Xəta: Xərc hesablama zamanı:", error);
    res.status(500).json({ error: "Xərc məlumatı götürülə bilmədi." });
  }
});



app.get("/get-customer-debts", (req, res) => {
  const sql = `
    SELECT 
      c.cari_kodu, 
      c.istifadeci_adi AS adi,
      c.istifadeci_adi_2 AS soyadi,
      c.toplam_borc,
      c.odenen,
      (c.toplam_borc - c.odenen) AS qaliq,
      c.numayende,
      c.yaranma_tarixi AS son_islem_tarixi, -- <== burada düzəltdim
      c.ozel_kodu_1,
      c.ozel_kodu_2,
      '' AS ozel_kodu_3, -- yoxdur deyə boş saxladıq
      c.telefon AS cep_telefonu,
      c.telefon_1,
      c.telefon_2,
      c.ev_telefonu
    FROM customers c
    ORDER BY c.cari_kodu
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Xəta borc siyahısını çıxararkən:", err);
      return res.status(500).json({ error: "Məlumat gətirilə bilmədi." });
    }
    res.json({ debts: results });
  });
});


app.get("/get-last-month-container-products", async (req, res) => {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const searchMonth = lastMonth.toISOString().slice(0, 7); // format: "YYYY-MM"

  const sqlContainers = `
    SELECT container_number
    FROM containers
    WHERE DATE_FORMAT(departure_date, '%Y-%m') = ?
  `;

  db.query(sqlContainers, [searchMonth], (err, containerResults) => {
    if (err) {
      console.error("❌ Xəta konteynerləri taparkən:", err.sqlMessage);
      return res.status(500).json({ error: "Server xətası baş verdi (containers)." });
    }

    if (containerResults.length === 0) {
      return res.status(404).json({ error: "Keçən ay üçün konteyner tapılmadı." });
    }

    const containerNumbers = containerResults.map(c => c.container_number);
    const placeholders = containerNumbers.map(() => '?').join(',');

    const sqlProducts = `
      SELECT 
        p.id,
        p.mehsul_aciqlamasi AS mehsul_adi,
        c.istifadeci_adi AS sahibi,
        p.kod AS mehsul_kodu,
        p.fis,
        p.qiymet,
        p.sayi,
        p.discount AS endirim,
        (p.qiymet - IFNULL(p.discount, 0)) AS qaliq,
        p.konteyner_nomresi,
        ct.created_at AS konteyner_yaranma_tarixi
      FROM products p
      LEFT JOIN customers c ON c.cari_kodu = p.kod
      LEFT JOIN containers ct ON ct.container_number = p.konteyner_nomresi
      WHERE p.konteyner_nomresi IN (${placeholders})
    `;

    db.query(sqlProducts, containerNumbers, (err, productResults) => {
      if (err) {
        console.error("❌ Məhsulları çəkəndə xəta:", err.sqlMessage);
        return res.status(500).json({ error: "Server xətası baş verdi (products)." });
      }

      const totalPrice = productResults.reduce((sum, item) => sum + (parseFloat(item.qiymet) || 0), 0);
      const totalDiscount = productResults.reduce((sum, item) => sum + (parseFloat(item.endirim) || 0), 0);
      const difference = totalPrice - totalDiscount;

      res.json({
        containerNumbers,
        stats: {
          totalPrice,
          totalDiscount,
          difference,
        },
        products: productResults,
      });
    });
  });
});










app.get("/api/container-expenses-table", async (req, res) => {
  const sql = `
  SELECT 
    id AS nn,
    departure_date AS cont_gelme_tarixi,
    kont_kodu AS cont_kodu,
    container_number AS cont_no,
    container_name AS cont_adi,
    origin AS olke_seher,
    menfeet_usd AS yigilan_mebleg_usd,
    bank_hesabdan, bank_avansdan, kassa_negd,
    qisa_idxal_hesabdan, qisa_idxal_avansdan,
    inspektor, deklo, vergi, sertifikat_tsair,
    cemi_xerc,
    absheron_terminal,
    gomruk_terminal,
    fehle_surucu,
    cin_bender,
    turk_neq,
    demuraj_ve_elave,
    gurcu_gomruk,
    ab_logistika,
    expenses AS xerc_total
  FROM containers
  ORDER BY id DESC
`;


  try {
    const [results] = await db.promise().query(sql);
    res.json(results);
  } catch (err) {
    console.error("❌ SQL XƏTASI:", err.message);
    res.status(500).json({ error: err.message }); // <-- BUDUR ƏSAS HƏLL 🔥
  }
});



app.get("/api/test-containers", async (req, res) => {
  try {
    const [results] = await db.promise().query("SELECT id, container_name FROM containers LIMIT 5");
    res.json(results);
  } catch (err) {
    console.error("🔥 TEST XƏTASI:", err);
    res.status(500).json({ error: "Test alınmadı" });
  }
});































app.get("/get-customer-debt-details", (req, res) => {
  const userCode = req.query.userCode;

  if (!userCode) {
    return res.status(400).json({ error: "Müştəri kodu göndərilməyib." });
  }

  // Müştəri məlumatlarını çək
  const customerSQL = `
    SELECT 
      cari_kodu,
      istifadeci_adi,
      istifadeci_adi_2,
      telefon,
      telefon_1,
      telefon_2,
      ev_telefonu,
      (toplam_borc - odenen) AS qaliq
    FROM customers
    WHERE cari_kodu = ?
    LIMIT 1
  `;

  db.query(customerSQL, [userCode], (err, customerResults) => {
    if (err) {
      console.error("❌ Müştəri məlumatı çəkilərkən xəta:", err);
      return res.status(500).json({ error: "Server xətası." });
    }

    if (customerResults.length === 0) {
      return res.status(404).json({ error: "Müştəri tapılmadı." });
    }

    const customer = customerResults[0];

    // Müştərinin məhsullarını çək (indi kod ilə axtarırıq)
    const productsSQL = `
      SELECT 
        id,
        fis,
        kod,
        gonderen,
        alici,
        elaqe,
        total_ctn,
        sayi,
        umumi_ceki,
        umumi_yuklenen,
        total_kub,
        qiymet,
        total_qiymet,
        extra,
        mehsul_aciqlamasi
      FROM products
      WHERE kod = ?
    `;

    db.query(productsSQL, [userCode], (err, productResults) => {
      if (err) {
        console.error("❌ Məhsullar çəkilərkən xəta:", err);
        return res.status(500).json({ error: "Server xətası (məhsullar)." });
      }

      res.json({
        customer,
        products: productResults,
      });
    });
  });
});


// Express backend - server.js və ya api.js içində
app.get("/get-accounting-containers", async (req, res) => {
  try {
    const sql = `
      SELECT
        id,
        container_number,
        container_name,
        origin,
        departure_date,
        created_at,
        konteyner_statusu,
        inspektor,
        deklo,
        vergi,
        sertifikat_tsair,
        cemi_xerc,
        absheron_terminal,
        gomruk_terminal,
        fehle_surucu,
        cin_bender,
        turk_neq,
        demuraj_ve_elave,
        gurcu_gomruk,
        ab_logistika,
        expences,
        avans,
        bank_hesabdan,
        bank_avansdan,
        kassa_negd,
        qisa_idxal_hesabdan,
        qisa_idxal_avansdan,
        yigilan_mebleg,
        menfeet_usd
      FROM containers
      ORDER BY departure_date DESC
    `;

    const [rows] = await db.promise().query(sql);
    res.json(rows);
  } catch (err) {
    console.error("❌ Accounting üçün konteynerlər çəkilə bilmədi:", err);
    res.status(500).json({ error: "Server xətası!" });
  }
});

app.post("/company-expenses", async (req, res) => {
const {
  xercin_adi = "",
  kateqoriya = "",
  yazan_sexs = "",
  tarix_basla = "",
  tarix_bitir = "",
  min_mebleg = "",
  max_mebleg = ""
} = req.body;


  let sql = "SELECT * FROM company_expenses WHERE 1=1";
  const params = [];

  if (xercin_adi.trim()) {
    sql += " AND name LIKE ?";
    params.push(`%${xercin_adi}%`);
  }

  if (kateqoriya.trim()) {
    sql += " AND category = ?";
    params.push(kateqoriya);
  }

  if (yazan_sexs.trim()) {
    sql += " AND recorded_by LIKE ?";
    params.push(`%${yazan_sexs}%`);
  }
  
  if (min_mebleg.trim()) {
  sql += " AND amount >= ?";
  params.push(parseFloat(min_mebleg));
}

if (max_mebleg.trim()) {
  sql += " AND amount <= ?";
  params.push(parseFloat(max_mebleg));
}


if (tarix_basla) {
  sql += " AND DATE(date_time) >= ?";
  params.push(tarix_basla);
}

if (tarix_bitir) {
  sql += " AND DATE(date_time) <= ?";
  params.push(tarix_bitir);
}


  try {
    const results = await queryAsync(sql, params);
    res.json(results);
  } catch (err) {
    console.error("SQL xətası:", err.message);
    res.status(500).json({ error: "Server xətası baş verdi." });
  }
});




// /submit-endirim — fişlə seçilən məhsullara endirim yazır və PP-yə (mebleg + endirim) düşür
app.post("/submit-endirim", async (req, res) => {
  const {
    konteyner_nomresi, mebleg, qeyd, emeliyyati_eden, kassa_adi, musteri,
    fis: fisFromClient,
  } = req.body;

  if (!konteyner_nomresi || !(Number(mebleg) > 0)) {
    return res.status(400).json({ error: "Konteyner və məbləğ tələb olunur!" });
  }

  const conn = await mysql.createConnection(dbConfig);
  const to2 = (n) => Math.round(Number(n || 0) * 100) / 100;

  const rawTime = (req.body.emeliyyat_tarixi ?? "").toString().trim();
  const useClientTime = rawTime && !Number.isNaN(Date.parse(rawTime));
  const accessTitle = (req.body.accessTitle ?? "").toString().trim();

  const normalize = (s) => (s ?? "").toString().trim().toUpperCase().replace(/\s+/g, "");
  const cnParam = normalize(konteyner_nomresi);
  const musteriKodu = (musteri ?? "").toString().trim();
  const fisParam = normalize(fisFromClient);

  try {
    await conn.beginTransaction();

    // 0) Container lock
    const [[container]] = await conn.execute(
      `SELECT container_number, container_name, COALESCE(yigilan_mebleg,0) AS yigilan_mebleg,
              COALESCE(endirim,0) AS endirim
         FROM containers
        WHERE REPLACE(UPPER(container_number),' ','') = REPLACE(UPPER(?),' ','')
        FOR UPDATE`,
      [cnParam]
    );
    if (!container) {
      await conn.rollback();
      return res.status(404).json({ error: "Konteyner tapılmadı!" });
    }

    const containerNumber = container.container_number;
    const containerName = container.container_name || "";
    const currentYigilan = to2(container.yigilan_mebleg);
    const currentEndirim = to2(container.endirim);
    const requested = to2(mebleg);

    // 1) Fişə görə məhsul
    const [prods] = await conn.query(
      `SELECT p.id, p.kod, p.fis, p.konteyner_nomresi, p.total_qiymet, p.discount,
              COALESCE(SUM(pp.mebleg),0) AS paid
         FROM products p
    LEFT JOIN product_payments pp ON pp.product_id = p.id
        WHERE REPLACE(UPPER(p.fis), ' ', '') = ?
          AND REPLACE(UPPER(p.konteyner_nomresi), ' ', '') = ?
        GROUP BY p.id
        ORDER BY p.id ASC`,
      [fisParam, cnParam]
    );
    if (!prods.length) {
      await conn.rollback();
      return res.status(404).json({ error: `Bu konteynerdə '${fisParam}' FİŞ-li məhsul tapılmadı.` });
    }

    const p = prods[0];
    const total = to2(p.total_qiymet);
    const paid  = to2(p.paid);
    const remain = to2(total - paid);
    if (remain <= 0) {
      await conn.rollback();
      return res.status(400).json({ error: "Bu məhsula endirim ediləcək qalıq yoxdur." });
    }

    const applyAmount = Math.min(requested, remain);
    const evrak_no = "END-" + Date.now();
    const baseNote = `FİŞ ${fisFromClient} üçün konteyner endirimi ${containerNumber}${qeyd ? " - " + qeyd : ""}`;
    const noteWithAccess = accessTitle ? `${baseNote} | access: ${accessTitle}` : baseNote;
    const tarixExpr = useClientTime ? "?" : "NOW()";

    // 2) products: discount↑, total_qiymet↓
    await conn.execute(
      `UPDATE products 
          SET discount = COALESCE(discount, 0) + ?, 
              total_qiymet = GREATEST(total_qiymet - ?, 0)
        WHERE REPLACE(UPPER(fis), ' ', '') = ?`,
      [to2(applyAmount), to2(applyAmount), fisParam]
    );

    // 3) containers: yigilan_mebleg↓ və endirim↑
    const newYigilan = to2(currentYigilan - applyAmount);
    const newEndirim = to2(currentEndirim + applyAmount);
    await conn.execute(
      `UPDATE containers 
          SET yigilan_mebleg = ?, 
              endirim = ?
        WHERE container_number = ?`,
      [newYigilan, newEndirim, containerNumber]
    );

    // 4) customers: toplam_borc↓ və qaliq yenidən hesabla
    if (musteriKodu) {
      await conn.execute(
        `UPDATE customers
            SET toplam_borc = GREATEST(toplam_borc - ?, 0),
                qaliq       = GREATEST(toplam_borc - COALESCE(odenen,0), 0)
          WHERE cari_kodu = ?`,
        [applyAmount, musteriKodu]
      );
    }

    // 5) product_payments: ENDIRIM log-u
    const ppSql = `
      INSERT INTO product_payments
        (evrak_no, product_id, product_kod, musteri_kodu,
         mebleg, avans, tarix, endirim, konteyner, say)
      VALUES (?, ?, ?, ?, 0, 0, ${tarixExpr}, ?, ?, 0)
    `;
    let finalPpArgs;
    if (useClientTime) {
      finalPpArgs = [
        evrak_no, p.id, (p.fis || fisFromClient || ""), musteriKodu,
        rawTime, to2(applyAmount), containerNumber
      ];
    } else {
      finalPpArgs = [
        evrak_no, p.id, (p.fis || fisFromClient || ""), musteriKodu,
        to2(applyAmount), containerNumber
      ];
    }
    await conn.execute(ppSql, finalPpArgs);

    // 6) kassa_transactions: ENDIRIM log
    const ktSql = `
      INSERT INTO kassa_transactions 
        (evrak_no, musteri_kodu, musteri_adi, kassa_adi, emeliyyati_eden, emeliyyat_tarixi,
         mebleg, negd, kart, bank, depozit, qeyd, doviz_novu, doviz_kursu, doviz_mebleg, azn_mebleg, grup)
      VALUES (?, ?, ?, ?, ?, ${useClientTime ? "?" : "NOW()"},
        ?, 0, 0, 0, 0, ?, 'USD', 1, ?, ?, 'ENDIRIM')
    `;
    const ktArgs = useClientTime
      ? [evrak_no, musteriKodu, containerName, (kassa_adi || ""), (emeliyyati_eden || ""), rawTime,
         applyAmount, noteWithAccess, applyAmount, applyAmount]
      : [evrak_no, musteriKodu, containerName, (kassa_adi || ""), (emeliyyati_eden || ""),
         applyAmount, noteWithAccess, applyAmount, applyAmount];
    await conn.execute(ktSql, ktArgs);

    await conn.commit();

    res.json({
      success: true,
      evrak_no,
      applied: applyAmount.toFixed(2),
      yeni_yigilan_mebleg: newYigilan.toFixed(2),
      yeni_endirim: newEndirim.toFixed(2),
    });
  } catch (err) {
    console.error("❌ Endirim xətası:", err);
    await conn.rollback();
    res.status(500).json({ error: "Server xətası!" });
  } finally {
    await conn.end();
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${PORT}`);
});


module.exports = { app, PORT };