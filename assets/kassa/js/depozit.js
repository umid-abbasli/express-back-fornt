import { getSelectedCustomer } from "./customer.js";
import { loadKassaEmeliyyatlari } from "./transactions.js";

function getApiPort() {
  return localStorage.getItem("apiPort") || "2525";
}

function getApiUrl(path) {
  const port = getApiPort();
  return `http://72.60.37.53:${port}${path}`;
}

export async function submitDepozit() {
  const selectedCustomer = JSON.parse(localStorage.getItem("selectedCustomer"));
  const qeyd = (document.getElementById("depozit_qeyd")?.value || "").trim();

  if (!selectedCustomer) {
    toastr.error("Müştəri seçilməyib!");
    return;
  }

  const cash = parseFloat(document.getElementById("depozit_cash").value || 0);
  const dovizNovu = document.getElementById("dovizNovu").value;
  const dovizKursu = parseFloat(document.getElementById("dovizKursu").value || 1);

  if (cash <= 0) {
    toastr.warning("Depozit məbləği düzgün deyil!");
    return;
  }

  // ⚡ Kompüterin vaxtını götür (local datetime)
  const emeliyyatTarixi = new Date().toISOString().slice(0, 19).replace("T", " ");

  // ⚡ Kassa adını select-dən götür
  const kassaSelect = document.getElementById("kassaSelect");
  const kassa_adi = kassaSelect?.value || "Depozit kassa";
  
  // Debug: hansı kassa adı göndərilir
  console.log("🔍 Depozit - Seçilən kassa adı:", kassa_adi);
  console.log("🔍 Depozit - Select element value:", kassaSelect?.value);
  
  const emeliyyati_eden = localStorage.getItem("accessTitle") || "";

  try {
    const res = await fetch(getApiUrl("/submit-depozit"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        musteri_kodu: selectedCustomer.cari_kodu,
        mebleg: cash,
        doviz_novu: dovizNovu,
        doviz_kursu: dovizKursu,
        qeyd,
        emeliyyat_tarixi: emeliyyatTarixi, // ✅ kompüter vaxtı
        emeliyyati_eden,                   // ✅ localStorage-dan
        kassa_adi,                         // ✅ portMap-dən
      }),
    });

    const result = await res.json();

    if (result.success) {
      toastr.success("Depozit uğurla əlavə olundu! 🎯");
      // location.reload();
    } else {
      toastr.error("Depozit əlavə olunmadı!");
    }
  } catch (err) {
    console.error("❌ Depozit əlavə olunarkən xəta:", err);
    toastr.error("Depozit əlavə olunarkən xəta baş verdi!");
  }
}
