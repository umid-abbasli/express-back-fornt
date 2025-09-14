export async function printInvoice(evrakNo) {
  try {
    const apiPort = localStorage.getItem("apiPort") || "2545"; // Fallback əgər tapmasa
    const res = await fetch(
      `http://72.60.37.53:${apiPort}/qebz?evrak=${evrakNo}`
    );
    if (!res.ok) throw new Error("Server cavabı alınmadı");
    const data = await res.json();

    if (!data || !data.tx) {
      toastr.error("Faktura məlumatı tapılmadı!");
      return;
    }

    const tx = data.tx;
    const products = data.products || [];
    const kassaAdi = localStorage.getItem("accessTitle") || tx.kassa_adi;

    const productList = products
      .map(
        (p, idx) => `
      <li style="margin-bottom: 8px;">
        <strong>${idx + 1}.</strong> 
        Kod: <strong>${p.product_kod || "—"}</strong>, 
        FİŞ: ${p.product_fis || "—"}, 
        Say: ${parseFloat(p.say || 0).toFixed(2)}, 
        Məbləğ: ${parseFloat(p.mebleg || 0).toFixed(2)} ₼, 
        Endirim: ${parseFloat(p.endirim || 0).toFixed(2)} ₼
      </li>
    `
      )
      .join("");

    const umumiEndirim = products.reduce(
      (sum, p) => sum + (parseFloat(p.endirim) || 0),
      0
    );

    const endirimText =
      umumiEndirim > 0
        ? `${umumiEndirim.toFixed(2)} ₼`
        : "<em style='color:gray;'>Endirim edilməyib</em>";

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
            <style>
              *{ font-family:'Arial'; }
            </style>
      <head><title>Faktura</title></head><body>
      <div style="font-family:'Arial'; font-size:12pt; max-width:800px; margin:auto;">
        <h2 style="text-align:center;">📄 FAKTURA</h2>
        <hr>
        <p><strong>Evrak No:</strong> ${tx.evrak_no}</p>
        <p><strong>Müştəri:</strong> ${tx.musteri_kodu} - ${
      tx.musteri_adi || "—"
    }</p>
        <p><strong>Tarix:</strong> ${new Date(
          tx.emeliyyat_tarixi
        ).toLocaleString("az-AZ")}</p>
        <p><strong>Kassa:</strong> ${kassaAdi}</p>

        <hr>
        <h3 style="font-family:'Arial';">📦 Məhsullar</h3>
        <ul style="padding-left: 18px;">
          ${productList || "<li>Məhsul yoxdur</li>"}
        </ul>

        <hr>
        <h3 style="font-family:'Arial';">💰 Ödəniş Detalları</h3>
        <p><strong>Nağd:</strong> ${parseFloat(tx.negd || 0).toFixed(2)} ₼</p>
        <p><strong>Kart:</strong> ${parseFloat(tx.kart || 0).toFixed(2)} ₼</p>
        <p><strong>Bank:</strong> ${parseFloat(tx.bank || 0).toFixed(2)} ₼</p>
        <p><strong>Depozit:</strong> ${parseFloat(tx.depozit || 0).toFixed(
          2
        )} ₼</p>
        <p><strong>Endirim:</strong> ${endirimText}</p>
        <p><strong>Valyuta:</strong> ${parseFloat(tx.doviz_mebleg || 0).toFixed(
          2
        )} ${tx.doviz_novu || ""}</p>
        <p><strong>Qeyd:</strong> ${tx.qeyd || "—"}</p>

        <hr>
        <p style="font-weight:bold;">🏢 Şirkət Məlumatı:</p>
        <p>Expess MMC<br>VÖEN: TEST-VOEN<br>Ünvan: Əhməd Rəcəbli küçəsi (test ofis)</p>
        <p style="text-align:right;"><em>Çıxarıldı: ${new Date().toLocaleString(
          "az-AZ"
        )}</em></p>
      </div>
      </body></html>
    `;

    const blob = new Blob(["\ufeff", html], {
      type: "application/msword",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `faktura_${tx.evrak_no}_list.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error("❌ Word faktura çıxarılmadı:", err);
    toastr.error("Faktura çıxarılarkən xəta baş verdi!");
  }
}