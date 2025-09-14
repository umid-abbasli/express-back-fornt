const { queryAsync, promiseDb } = require('../config/database');

// GET /get-joined-kassa-payments
const getJoinedKassaPayments = async (request, reply) => {
  const {
    musteri_kodu, emeliyyati_eden, startDate, endDate, minAmount, maxAmount,
    kassa_adi, evrak_no, qeyd, grup, doviz_novu, product_kod, konteyner,
    limit = 1000,
  } = request.query;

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
    const cleaned = konteyner.toLowerCase().replace(/[^a-z0-9]/g, '');
    whereClauses.push(`
      REPLACE(REPLACE(REPLACE(LOWER(pp.konteyner), '-', ''), ' ', ''), '_', '') LIKE ?
    `);
    params.push(`%${cleaned}%`);
  }

  const sql = `
    SELECT 
  kt.id, kt.evrak_no, kt.musteri_kodu, c.istifadeci_adi AS musteri_adi,
  kt.kassa_adi, kt.emeliyyati_eden, kt.emeliyyat_tarixi, kt.mebleg,
  kt.negd, kt.kart, kt.bank, kt.depozit, kt.qeyd, kt.doviz_novu,
  kt.doviz_kursu, kt.doviz_mebleg, kt.azn_mebleg, kt.grup, kt.endirim,
  pp.id AS pp_id, pp.product_kod, pp.avans, pp.say, pp.tarix AS pp_tarix,
  pp.endirim AS pp_endirim, pp.konteyner, pp.product_id,
  pp.mebleg AS kasaya_elave_mebleg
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
    return { success: true, data: rows };
  } catch (err) {
    console.error("Get kassa payments error:", err);
    reply.code(500).send({ error: "Server xətası!", details: err });
  }
};

// POST /update-joined-kassa-payments
const updateJoinedKassaPayments = async (request, reply) => {
  const kassa = request.body.kassa || [];
  const payments = request.body.payments || [];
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

      const [[prev]] = await promiseDb.query(
        "SELECT mebleg, depozit, doviz_mebleg, grup FROM kassa_transactions WHERE id = ?",
        [id]
      );
      const prevMebleg = toNum(prev?.mebleg);
      const prevDepozit = toNum(prev?.depozit);
      const prevDoviz = toNum(prev?.doviz_mebleg);
      const prevGrup = normGroup(prev?.grup);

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

      if (musteri_kodu) {
        const [[cust]] = await promiseDb.query(
          "SELECT COALESCE(odenen,0) AS odenen, COALESCE(depozit,0) AS depozit, COALESCE(toplam_borc,0) AS toplam_borc FROM customers WHERE cari_kodu=?",
          [musteri_kodu]
        );
        let odenen = toNum(cust.odenen);
        let depo = toNum(cust.depozit);
        let toplam_borc = toNum(cust.toplam_borc);

        if (grup === "PEREVOD" && newDepozit === 0) {
          odenen += newMebleg - prevMebleg;
        }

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

        if (grup === "PEREVOD" && newDepozit > 0 && evrak_no?.startsWith("EVR-")) {
          const depoDiff = newDepozit - prevDepozit;
          depo -= depoDiff;
          odenen += depoDiff * -1;
        }

        if (grup === "ENDIRIM" && evrak_no?.startsWith("END-") && product_kod) {
          const endirimDiff = newMebleg - prevMebleg;
        
          await promiseDb.query(
            "UPDATE products SET total_qiymet = total_qiymet - ? WHERE fis=?",
            [endirimDiff, product_kod]
          );
        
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
        
          toplam_borc = Number(toplam_borc) - Number(endirimDiff);
        }
        
        const qaliq = Number(toplam_borc) - Number(odenen);
        
        await promiseDb.query(
          "UPDATE customers SET odenen=?, depozit=?, toplam_borc=?, qaliq=? WHERE cari_kodu=?",
          [odenen, depo, toplam_borc, qaliq, musteri_kodu]
        );
      }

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

    for (const p of payments) {
      await promiseDb.query(
        `UPDATE product_payments SET
         product_kod=?, mebleg=?, doviz_mebleg=?, avans=?, say=?, tarix=?, endirim=?, konteyner=?, product_id=?
         WHERE id=?`,
        [p.product_kod, p.mebleg, p.doviz_mebleg, p.avans, p.say, p.tarix, p.endirim, p.konteyner, p.product_id, p.id]
      );
    }

    return { success: true };
  } catch (err) {
    console.error("❌ Update error:", err);
    reply.code(500).send({ error: "Update failed", details: err.message });
  }
};

module.exports = {
  getJoinedKassaPayments,
  updateJoinedKassaPayments
};
