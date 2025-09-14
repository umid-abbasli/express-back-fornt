const { queryAsync, promiseDb } = require('../config/database');

// POST /apply-container-discount - Apply container discount
const applyContainerDiscount = async (request, reply) => {
  const {
    containerNumber,
    fisFromClient,
    requested,
    qeyd = "",
    accessTitle = "",
    kassa_adi = "",
    emeliyyati_eden = "",
    useClientTime = false,
    rawTime = null
  } = request.body;

  if (!containerNumber || !fisFromClient || !requested) {
    return reply.code(400).send({ 
      error: "containerNumber, fisFromClient və requested tələb olunur" 
    });
  }

  const conn = await promiseDb.getConnection();
  await conn.beginTransaction();

  try {
    const to2 = (v) => parseFloat(Number(v).toFixed(2));

    // 1) Container və product məlumatlarını al
    const [[container]] = await conn.execute(
      "SELECT container_name, yigilan_mebleg, endirim FROM containers WHERE container_number = ?",
      [containerNumber]
    );

    if (!container) {
      await conn.rollback();
      return reply.code(404).send({ error: "Konteyner tapılmadı" });
    }

    const currentYigilan = to2(container.yigilan_mebleg || 0);
    const currentEndirim = to2(container.endirim || 0);
    const containerName = container.container_name || "";

    const fisParam = fisFromClient.replace(/\s/g, "").toUpperCase();
    const [prods] = await conn.execute(
      `SELECT id, fis, total_qiymet, COALESCE(odenen, 0) AS paid, kod AS musteriKodu 
       FROM products 
       WHERE REPLACE(UPPER(fis), ' ', '') = ? AND konteyner_nomresi = ?`,
      [fisParam, containerNumber]
    );

    if (!prods.length) {
      await conn.rollback();
      return reply.code(404).send({ 
        error: `Bu konteynerdə '${fisParam}' FİŞ-li məhsul tapılmadı.` 
      });
    }

    const p = prods[0];
    const total = to2(p.total_qiymet);
    const paid = to2(p.paid);
    const remain = to2(total - paid);
    
    if (remain <= 0) {
      await conn.rollback();
      return reply.code(400).send({ 
        error: "Bu məhsula endirim ediləcək qalıq yoxdur." 
      });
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
    if (p.musteriKodu) {
      await conn.execute(
        `UPDATE customers
            SET toplam_borc = GREATEST(toplam_borc - ?, 0),
                qaliq       = GREATEST(toplam_borc - COALESCE(odenen,0), 0)
          WHERE cari_kodu = ?`,
        [applyAmount, p.musteriKodu]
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
        evrak_no, p.id, (p.fis || fisFromClient || ""), p.musteriKodu,
        rawTime, to2(applyAmount), containerNumber
      ];
    } else {
      finalPpArgs = [
        evrak_no, p.id, (p.fis || fisFromClient || ""), p.musteriKodu,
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
      ? [evrak_no, p.musteriKodu, containerName, (kassa_adi || ""), (emeliyyati_eden || ""), rawTime,
         applyAmount, noteWithAccess, applyAmount, applyAmount]
      : [evrak_no, p.musteriKodu, containerName, (kassa_adi || ""), (emeliyyati_eden || ""),
         applyAmount, noteWithAccess, applyAmount, applyAmount];
    await conn.execute(ktSql, ktArgs);

    await conn.commit();

    return {
      success: true,
      evrak_no,
      applied: applyAmount.toFixed(2),
      yeni_yigilan_mebleg: newYigilan.toFixed(2),
      yeni_endirim: newEndirim.toFixed(2),
    };
  } catch (err) {
    console.error("❌ Endirim xətası:", err);
    await conn.rollback();
    reply.code(500).send({ error: "Server xətası!" });
  } finally {
    await conn.end();
  }
};

module.exports = {
  applyContainerDiscount
};
