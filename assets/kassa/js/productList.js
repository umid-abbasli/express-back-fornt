import { fetchCustomerProducts } from "./customer.js";

function getApiUrl(path) {
  const port = localStorage.getItem("apiPort") || "2525";
  return `http://72.60.37.53:${port}${path}`;
}

export async function updateCustomerUI(c) {
  const totalDebtEl = document.getElementById("totalDebt");
  const paidEl = document.getElementById("paid");
  const remainingEl = document.getElementById("remaining");
  const depositEl = document.getElementById("deposit");
  const productList = document.getElementById("productList");

  try {
    const res = await fetch(getApiUrl("/musteriler"));
    const allCustomers = await res.json();
    const latest = allCustomers.find((cus) => cus.cari_kodu === c.cari_kodu);

    if (!latest) {
      toastr.error("❌ Müştəri məlumatı tapılmadı!");
      return;
    }

    totalDebtEl.textContent = parseFloat(latest.toplam_borc || 0).toFixed(2);
    paidEl.textContent = parseFloat(latest.odenen || 0).toFixed(2);
    remainingEl.textContent = parseFloat(latest.qaliq || 0).toFixed(2);
    depositEl.textContent = parseFloat(latest.depozit || 0).toFixed(2);

    const products = await fetchCustomerProducts(latest.cari_kodu);
    productList.innerHTML = "";

    if (!Array.isArray(products)) {
      toastr.warning("⚠️ Məhsul məlumatları düzgün gəlmədi.");
      return;
    }

    // 🧠 Valyuta simvolunu seçir
    const dovizNovu = document.getElementById("dovizNovu")?.value || "AZN";
    const currencySymbols = {
      USD: "$",
      EUR: "€",
      TRY: "₺",
      AZN: "₼",
    };
    const currencySymbol = currencySymbols[dovizNovu] || "$";

    // Checkbox-lara görə inputları göstər/gizlət
    document.addEventListener("change", (e) => {
      if (e.target.classList.contains("productCheckbox")) {
        const row = e.target.closest("tr");
        const sayInputDiv = row.querySelector(".input_say");
        const paymentInputDiv = row.querySelector(".payment-input");
        const endirimInputDiv = row.querySelector(".endirim-input");

        if (e.target.checked) {
          sayInputDiv.style.display = "flex";
          paymentInputDiv.style.display = "flex";
          endirimInputDiv.style.display = "flex";
        } else {
          sayInputDiv.style.display = "none";
          paymentInputDiv.style.display = "none";
          endirimInputDiv.style.display = "none";
        }
      }
    });

    // Məhsulları cədvələ yaz
    const toNum = (v) => Number(String(v ?? 0).toString().replace(",", ".")) || 0;
    const toInt = (v) => parseInt(v ?? 0, 10) || 0;

    products.forEach((p) => {
      // Debug: API-dən gələn datanı yoxla
      console.log("Product data:", p);
      
      // Məbləğlər
      const totalQiymet = toNum(p.total_qiymet);            // Ümumi Qiymət
      const odenen = toNum(p.odenen);
      const qaliq = totalQiymet - odenen;

      // Miqdar/ölçü vahidləri
      const unitQiymet = toNum(p.qiymet);                  // Qiymət (vahid)
      const qutu = toInt(p.total_ctn);
      const ceki = toNum(p.umumi_ceki || p.ceki || p.weight);   // Çəki (kg) - fərqli field adları yoxla
      const kub = toNum(p.total_kub || p.kub || p.cube);        // Kub (m³) - fərqli field adları yoxla

      const prevDiscount = toNum(p.discount);

      productList.innerHTML += `
    <tr
      data-id="${p.id}"
      data-kod="${p.kod || ""}"
      data-konteyner="${p.konteyner_nomresi || ""}"
      data-fis="${p.fis || ""}"
      data-discount="${prevDiscount}"
      class="clickable-row"
    >
      <!-- Seç -->
      <td><input type="checkbox" class="productCheckbox" value="${p.kod || ""}"></td>

      <!-- FİŞ -->
      <td class="col-fis">${p.fis || "–"}</td>

      <!-- Konteyner -->
      <td class="col-container">${p.konteyner_nomresi || "–"}</td>

      <!-- Kodu -->
      <td>${p.kod || "–"}</td>

      <!-- Ümumi Qiymət -->
      <td>${totalQiymet.toFixed(2)} ${currencySymbol}</td>

      <!-- Ödənilib -->
      <td>${odenen.toFixed(2)} ${currencySymbol}</td>

      <!-- Qalıq -->
      <td><span style="color:#d40000;">${qaliq.toFixed(2)} ${currencySymbol}</span></td>

      <!-- Qiymət (vahid) -->
      <td>${unitQiymet.toFixed(2)}</td>

           <!-- Qutu -->
      <td>${qutu}</td>

      <!-- Çəki (kg) -->
      <td>${ceki > 0 ? ceki.toFixed(2) + ' kg' : '0 kg'}</td>
      
      <!-- Kub (m³) -->
      <td>${kub > 0 ? kub.toFixed(3) + ' m³' : '0 m³'}</td>

      <!-- Ödəniş -->
      <td>
        <div class="payment-input" style="display:none; align-items:center; gap:5px;">
          <input type="number" step="0.01" class="productPaymentInput" placeholder="Məbləğ (${currencySymbol})" min="0" />
        </div>
      </td>

      <!-- Endirim -->
      <td>
        <div class="endirim-input" style="display:none; align-items:center; gap:5px;">
          <input type="number" step="0.01" class="product-endirim-input" placeholder="Endirim" min="0" />
        </div>
      </td>

      <!-- Extra Fee -->
      <td>${toNum(p.extra_fee || 0).toFixed(2)} ${currencySymbol}</td>

      <!-- Extra Açıqlama -->
      <td>${p.extra || "–"}</td>

      <!-- Məhsul Açıqlaması -->
      <td>${p.mehsul_aciqlamasi || "–"}</td>

      <!-- Tarix (Əlavə edilmə) -->
      <td>${p.yaradilma_tarixi ? new Date(p.yaradilma_tarixi).toLocaleDateString('az-AZ') : "–"}</td>
    </tr>`;
    });

    // Məhsullar renderdən sonra bütün endirim inputlarını yoxla və dinamik limit qoy
    setTimeout(() => {
      // maxDiscount localStorage-dan oxu, yoxdursa default 100
      let maxDiscount = 100;
      try {
        maxDiscount = parseFloat(localStorage.getItem("maxDiscount")) || 100;
      } catch {
        maxDiscount = 100;
      }

      document.querySelectorAll(".product-endirim-input").forEach((input) => {
        input.addEventListener("input", function () {
          const row = input.closest("tr");
          const prevDiscount = parseFloat(row.dataset.discount || 0);
          let currentInput = parseFloat(input.value) || 0;
          const totalDiscount = prevDiscount + currentInput;
          if (totalDiscount > maxDiscount) {
            input.value =
              maxDiscount - prevDiscount > 0 ? maxDiscount - prevDiscount : 0;
            toastr.warning(
              `Bu məhsula artıq ${prevDiscount}$ endirim verilib. Maksimum ${maxDiscount}$ endirim ola bilər!`
            );
          }
        });
      });
    }, 100);
  } catch (err) {
    console.error("❌ updateCustomerUI xətası:", err);
    toastr.error("😓 Müştəri məlumatı yüklənə bilmədi!");
  }
}
// Sonda bunu əlavə elə!
import { addProductPaymentInputsListeners } from "./payments.js";
setTimeout(addProductPaymentInputsListeners, 100); // və ya dərhal çağır
