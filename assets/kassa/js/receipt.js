// receipt.js
export async function printReceipt(evrakNo) {
  try {
    const apiPort = localStorage.getItem("apiPort") || "2545"; // Fallback əgər tapmasa
    const res = await fetch(
      `http://72.60.37.53:${apiPort}/qebz?evrak=${evrakNo}`
    );
    if (!res.ok) throw new Error("Server cavabı alınmadı");

    const data = await res.json();
    const { operation, products } = data;

    if (!products || products.length === 0) {
      return toastr.warning("Qəbz üçün məhsul tapılmadı.");
    }

    const tarix = new Date(operation.emeliyyat_tarixi).toLocaleString("az-AZ");
    const musteri = operation.musteri_kodu || "Müştəri";
    const evrak_no = operation.evrak_no || "-";

    let total = 0;
    let itemsHtml = "";

    products.forEach((item) => {
      const mehsul = item.mehsul_aciqlamasi || `Məhsul ID: ${item.product_id}`;
      const mebleg = parseFloat(item.mebleg || 0).toFixed(2);
      total += parseFloat(mebleg);
      itemsHtml += `
          <tr>
            <td style="text-align: left;">1x ${mehsul}</td>
            <td style="text-align: right;">₼ ${mebleg}</td>
          </tr>
        `;
    });

    const negd = parseFloat(operation.negd || 0);
    const qaliq = negd - total;

    const receiptHtml = `
        <div style="font-family: Arial; max-width: 400px; margin: auto; padding: 20px; border: 1px dashed #000;">
          <h2 style="text-align: center;">🧾 ÖDƏNİŞ QƏBZI</h2>
          <p><strong>Müştəri:</strong> ${musteri}</p>
          <p><strong>Tarix:</strong> ${tarix}</p>
          <p><strong>Evrak №:</strong> ${evrak_no}</p>
          <table style="width: 100%; margin-top: 20px;">
            ${itemsHtml}
          </table>
          <hr style="border-top: 2px dashed #000; margin: 20px 0;">
          <table style="width: 100%;">
            <tr>
              <td><strong>Ümumi məbləğ:</strong></td>
              <td style="text-align: right;"><strong>₼ ${total.toFixed(
                2
              )}</strong></td>
            </tr>
            <tr>
              <td><strong>Nağd ödəniş:</strong></td>
              <td style="text-align: right;">₼ ${negd.toFixed(2)}</td>
            </tr>
            <tr>
              <td><strong>Qalıq:</strong></td>
              <td style="text-align: right;">₼ ${qaliq.toFixed(2)}</td>
            </tr>
          </table>
          <hr style="border-top: 2px dashed #000; margin: 20px 0;">
          <h3 style="text-align: center;">TƏŞƏKKÜR EDİRİK</h3>
          <div style="margin-top: 20px; text-align: center;">
            <img src="https://barcode.tec-it.com/barcode.ashx?data=${evrak_no}&code=Code128&translate-esc=true" alt="Barkod" />
          </div>
        </div>
      `;

    const htmlDoc = `
        <html>
          <head><meta charset="utf-8" /><title>Qəbz</title></head>
          <body>${receiptHtml}</body>
        </html>
      `;

    const blob = new Blob([htmlDoc], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `qebz_${Date.now()}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toastr.success("📥 Qəbz yaradıldı və yükləndi!");
  } catch (err) {
    console.error("❌ Qəbz yaradılmadı:", err);
    toastr.error("Qəbz məlumatı alınmadı!");
  }
}
