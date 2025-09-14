// endirim.js
import { getApiUrl } from "./api.js";
import { loadKassaEmeliyyatlari } from "./transactions.js"; // istəsən istifadə et

export async function submitEndirim() {
  const btn = document.getElementById("submitEndirim");

  // helper-lər
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  const toList = (s) => uniq(String(s || "")
    .split(",")
    .map(x => x.trim())
    .filter(Boolean));

  const pad = (n) => String(n).padStart(2, "0");
  const now = new Date();
  const emeliyyat_tarixi =
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ` +
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  try {
    const container = (document.getElementById("endirim_container")?.value || "").trim();
    const fis       = (document.getElementById("endirim_fis")?.value || "").trim();
    const mebleg    = Number(document.getElementById("endirim_cash")?.value || 0);
    const qeyd      = (document.getElementById("endirim_note")?.value || "").trim();

    if (!container) return toastr.warning("Konteyner(lər) boş ola bilməz!");
    if (!fis)       return toastr.warning("Məhsul fiş(lər)i boş ola bilməz!");
    if (!(mebleg > 0)) return toastr.warning("Məbləğ 0-dan böyük olmalıdır!");

    const konteyner_nomresi = toList(container); // <-- backend bu açarı gözləyir
    const fis_list          = toList(fis);       // <-- backend bu açarı gözləyir

    const accessTitle =
      (localStorage.getItem("accessTitle")
        || localStorage.getItem("username")
        || localStorage.getItem("role")
        || "").trim();

    // Kassa adını select-dən götür
    const kassaSelect = document.getElementById("kassaSelect");
    const kassa_adi = kassaSelect?.value || "Endirim";
    
    // Debug: hansı kassa adı göndərilir
    console.log("🔍 Endirim - Seçilən kassa adı:", kassa_adi);
    console.log("🔍 Endirim - Select element value:", kassaSelect?.value);
    
    const payload = {
      // BACKEND-Ə UYĞUN AÇARLAR
      konteyner_nomresi,
      fis_list,
      mebleg,
      qeyd,
      emeliyyati_eden: accessTitle || "system",
      kassa_adi: kassa_adi, // ✅ Seçilən kassa adı
      emeliyyat_tarixi,
      accessTitle, // kassa qeydində "access: …" üçün
    };

    // request
    btn && (btn.disabled = true, btn.innerText = "Gözləyin...");
    console.log("📤 ENDIRIM REQUEST:", payload);

    const res = await fetch(getApiUrl("/submit-endirim"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const ct = res.headers.get("content-type") || "";
    const result = ct.includes("application/json")
      ? await res.json()
      : { success: false, error: await res.text() };

    console.log("📥 ENDIRIM RESPONSE:", result);

    if (!res.ok || !result.success) {
      toastr.error(result.error || "Endirim tətbiq olunmadı!");
      return;
    }

    toastr.success(`✅ Endirim tətbiq olundu. Evrak: ${result.evrak_no || "—"}`);

    // istəsən kassa siyahısını yenilə
    // await loadKassaEmeliyyatlari();

    // UI-da PP-ləri göstərmək istəyirsənsə (backend pp_rows qaytarırsa):
    // if (Array.isArray(result.pp_rows)) renderProductPayments(result.pp_rows);

  } catch (err) {
    console.error("❌ Endirim xətası:", err);
    toastr.error("Xəta baş verdi. Konsola bax.");
  } finally {
    if (btn) { btn.disabled = false; btn.innerText = "Endirim et"; }
  }
}
