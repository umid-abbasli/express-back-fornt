import { fetchCustomers } from "./customer.js";
import { renderSuggestions } from "./customer.js";
import { updateCustomerUI } from "./products.js";
import { savePayment } from "./payments.js";
import { submitDepozit } from "./depozit.js";
import { updateCurrencySymbols } from "./currency.js";
import { printInvoice } from "./invoice.js";

import { loadKassaEmeliyyatlari } from "./transactions.js";

import { printReceipt } from "./receipt.js";
import {
  syncMeblegWithDoviz,
  calculateEndirim,
  validateAndAdjustInputs,
} from "./currency.js";
import { closeContactModal } from "./modals.js";

export function setupEventListeners() {
  // 🎯 Müştəri axtarışı
  const searchInput = document.getElementById("customerSearch");
  const suggestionBox = document.getElementById("customerSuggestions");

  searchInput.addEventListener("focus", async () => {
    await fetchCustomers();
    renderSuggestions(searchInput, suggestionBox, updateCustomerUI);
  });

  searchInput.addEventListener("input", () => {
    renderSuggestions(searchInput, suggestionBox, updateCustomerUI);
  });




  // 💾 Ödənişi yadda saxla
  document.getElementById("savePayment").addEventListener("click", async () => {
    await savePayment();
  });

  // ➕ Depozit
  document
    .getElementById("submitDepozit")
    .addEventListener("click", async () => {
      await submitDepozit();
    });



  // Endirim göndər




  // 🧲 Yalnız bu sahələrdə syncMebleg işləsin
  ["dovizNovu", "dovizKursu", "dovizMebleg"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", () => {
        syncMeblegWithDoviz();
        calculateEndirim();
        validateAndAdjustInputs();
      });
    }
  });

  // 🔥 Bu sahələrdə sadəcə endirim və validation
  ["cash", "card", "bank", "depositPayment"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", () => {
        calculateEndirim();
        validateAndAdjustInputs();
      });
    }
  });

  // ❌ Modal bağlama
  document.getElementById("closeModal").addEventListener("click", () => {
    closeContactModal();
  });

  // 🧾 Qəbz print
  document.addEventListener("click", async (e) => {
    if (e.target.classList.contains("print-receipt")) {
      const evrakNo = e.target.dataset.evrak;
      await printReceipt(evrakNo);
    }
  });

  // 🕓 Məhsul ödəniş tarixçəsi
  document.addEventListener("click", async (e) => {
    if (e.target.classList.contains("showHistoryBtn")) {
      const id = e.target.dataset.id;
      try {
        const res = await fetch(getApiUrl(`/product-payments?id=${id}`));

        const data = await res.json();

        if (!data || data.length === 0) {
          return toastr.info("Bu məhsul üçün ödəniş tarixçəsi yoxdur.");
        }

        const content = data
          .map(
            (p) =>
              `<li>${parseFloat(p.mebleg).toFixed(2)} ₼ - ${new Date(
                p.tarix
              ).toLocaleString("az-AZ")}</li>`
          )
          .join("");

        toastr.info(`<ul>${content}</ul>`, "💰 Ödəniş Tarixçəsi", {
          timeOut: 8000,
          extendedTimeOut: 8000,
        });
      } catch (err) {
        console.error("Tarixçə yüklənmədi:", err);
        toastr.error("Tarixçə yüklənərkən xəta baş verdi!");
      }
    }
  });

  // ===== helper: seçilən sətirlərdən konteyner və fişləri inputlara yaz (robust) =====
  function updateSelectedEndirimInputs() {
    const checkedRows = Array.from(
      document.querySelectorAll("#productList .productCheckbox:checked")
    ).map(ch => ch.closest("tr")).filter(Boolean);

    const lastRow = checkedRows.at(-1);
    if (!lastRow) return;

    let fis = lastRow?.dataset?.fis || "";
    let container = lastRow?.dataset?.konteyner || "";
    let kod = lastRow?.dataset?.kod || "";

    // Fallback: class
    if (!fis) {
      const fisEl = lastRow.querySelector(".col-fis");
      if (fisEl) fis = (fisEl.textContent || "").trim();
    }
    if (!container) {
      const cEl = lastRow.querySelector(".col-container");
      if (cEl) container = (cEl.textContent || "").trim();
    }

    // Fallback: index
    if (!fis || !container) {
      const tds = lastRow.querySelectorAll("td");
      if (!fis && tds[1]) fis = (tds[1].textContent || "").trim();
      if (!container && tds[2]) container = (tds[2].textContent || "").trim();
    }

    // təmizlə
    fis = (fis || "").replace(/\s+/g, "");
    container = (container || "").replace(/\s+/g, "");
    kod = (kod || "").replace(/\s+/g, "");

    // input-lara yaz
    const fisInput = document.getElementById("endirim_fis");
    const contInput = document.getElementById("endirim_container");
    const kodInput = document.getElementById("musteri_checked");

    if (fisInput) fisInput.value = fis;
    if (contInput) contInput.value = container;
    if (kodInput) kodInput.value = kod;

    // 🔍 debug
    console.log("Son seçilən sıra:", {
      dataFis: lastRow?.dataset?.fis,
      dataKonteyner: lastRow?.dataset?.konteyner,
      dataKod: lastRow?.dataset?.kod,
      pickedFis: fis,
      pickedContainer: container,
      pickedKod: kod
    });
  }



  document.getElementById("submitEndirim").addEventListener("click", async () => {
    const rawCn = (document.getElementById("endirim_container").value || "").trim();
    const musteri = (document.getElementById("musteri_checked").value || "").trim();
    const fis = (document.getElementById("endirim_fis").value || "").trim();


    const konteyner = rawCn.toUpperCase().replace(/\s+/g, "");
    const cash = Number(document.getElementById("endirim_cash").value || 0);
    const note = (document.getElementById("endirim_note").value || "").trim();

    if (!konteyner) return toastr.warning("Konteyner nömrəsi boş ola bilməz!");
    if (!(cash > 0)) return toastr.warning("Məbləğ 0-dan böyük olmalıdır!");

    // Lokal vaxt (YYYY-MM-DD HH:mm:ss)
    const pad = (n) => String(n).padStart(2, "0");
    const now = new Date();
    const emeliyyat_tarixi =
      `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ` +
      `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    // accessTitle-ı etibarlı oxu (bir neçə mümkün açarla)
    const keys = ["accessTitle", "access_title", "access", "role", "roleTitle"];
    let accessTitle = "";
    for (const k of keys) {
      const v = localStorage.getItem(k);
      if (v && String(v).trim()) { accessTitle = String(v).trim(); break; }
    }
    // Əgər JSON obyekt kimi saxlanıbsa (məs: {"title":"Admin"})
    if (!accessTitle) {
      try {
        const j = JSON.parse(localStorage.getItem("accessTitle") || "null");
        if (j && typeof j === "object") {
          accessTitle = String(j.title ?? j.name ?? j.role ?? "").trim();
        }
      } catch { }
    }

// Kassa adını select-dən götür
const kassaSelect = document.getElementById("kassaSelect");
const kassa_adi = kassaSelect?.value || "Endirim";

console.log("🔍 EventHandlers - Seçilən kassa adı:", kassa_adi);
console.log("🔍 EventHandlers - Select element value:", kassaSelect?.value);


    const payload = {
      konteyner_nomresi: konteyner,
      mebleg: cash,
      qeyd: note,
      musteri,
      fis, // <-- FİŞ BURADA GÖNDƏRİLİR
      emeliyyati_eden: accessTitle || "",
      kassa_adi,
      emeliyyat_tarixi,
      accessTitle
    };


    // Diaqnostika: serverə getməzdən əvvəl göstər
    console.log("SUBMIT-ENDIRIM payload:", payload);

    try {
      const res = await fetch(getApiUrl("/submit-endirim"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Debug/backup üçün header-da da göndəririk (backend oxumasa problem deyil)
          "X-Access-Title": accessTitle || ""
        },
        body: JSON.stringify(payload),
      });

      const ct = res.headers.get("content-type") || "";
      const result = ct.includes("application/json") ? await res.json() : { success: false, error: await res.text() };

      if (!res.ok || !result.success) {
        toastr.error(result.error || "Endirim tətbiq olunmadı!");
        return;
      }

      toastr.success(`Endirim tətbiq olundu. Yeni yığılan məbləğ: ${result.yeni_yigilan_mebleg}`);
      // location.reload();
    } catch (e) {
      console.error("❌ Endirim zamanı xəta:", e);
      toastr.error("Serverlə əlaqə zamanı xəta baş verdi!");
    }
  });


  // ==== Sətirə klik – checkbox toggle + inputların yenilənməsi + animasiyalar ====
  // Sətir klik – checkbox toggle və animasiya
  document.addEventListener("click", (e) => {
    const row = e.target.closest("tr.clickable-row");
    if (!row) return;

    if (
      e.target.tagName === "INPUT" ||
      e.target.tagName === "BUTTON" ||
      e.target.classList.contains("productPaymentInput") ||
      e.target.classList.contains("product-endirim-input") ||
      e.target.classList.contains("showHistoryBtn")
    ) return;

    const checkbox = row.querySelector(".productCheckbox");
    if (!checkbox) return;

    checkbox.checked = !checkbox.checked;

    const inputDiv = row.querySelector(".payment-input");
    const inputSayDiv = row.querySelector(".input_say");
    const endirimDiv = row.querySelector(".endirim-input");

    const show = (el) => {
      if (!el) return; el.style.display = "flex"; el.style.opacity = 0;
      el.style.transition = "opacity .5s"; setTimeout(() => el.style.opacity = 1, 10);
    };
    const hide = (el, resetTo = "") => {
      if (!el) return; el.style.transition = "opacity .5s"; el.style.opacity = 0;
      setTimeout(() => { el.style.display = "none"; const i = el.querySelector("input"); if (i) i.value = resetTo; }, 500);
    };

    if (checkbox.checked) {
      show(inputDiv); show(inputSayDiv); show(endirimDiv);
    } else {
      hide(inputDiv, ""); hide(inputSayDiv, ""); hide(endirimDiv, "0");
    }

    updateSelectedEndirimInputs(); // 👈
  });

  // Checkbox birbaşa kliklənsə
  document.addEventListener("change", (e) => {
    if (e.target.classList.contains("productCheckbox")) {
      updateSelectedEndirimInputs();
    }
  });




  // ==== Checkbox birbaşa kliklənəndə də inputları yenilə ====
  document.addEventListener("change", (e) => {
    if (e.target.classList.contains("productCheckbox")) {
      updateSelectedEndirimInputs();
    }
  });




  // exportTransactions üçün click event
  document
    .getElementById("exportTransactions")
    ?.addEventListener("click", async () => {
      console.log("📦 Export düyməsinə klikləndi");

      // BURADA istədiyin export funksiyasını çağır:
      // məsələn:
      await exportTransactionsToExcel(); // bu funksiyanı aşağıda yazırıq
    });

  async function exportTransactionsToExcel() {
    try {
      const res = await fetch(getApiUrl("/kassa-emeliyyati"));
      const data = await res.json();

      if (!Array.isArray(data) || data.length === 0) {
        return toastr.warning("⚠️ Ödəniş məlumatı tapılmadı!");
      }

      let csv = "Müştəri,Kassa,Məbləğ,Tarix\n";
      data.forEach((op) => {
        csv += `${op.musteri_kodu},${op.kassa_adi},${op.mebleg},${new Date(
          op.emeliyyat_tarixi
        ).toLocaleString("az-AZ")}\n`;
      });

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.setAttribute("download", `kassa_export_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toastr.success("📤 Excel faylı çıxarıldı!");
    } catch (err) {
      console.error("❌ Export xətası:", err);
      toastr.error("Excel çıxarışı alınmadı!");
    }
  }

  // 🛡️ Döviz növü dəyişəndə default kursu yaz
  const defaultKurslar = { USD: 1.7, EUR: 1.85, TRY: 0.09 };

  document.getElementById("dovizNovu").addEventListener("change", () => {
    const dovizNovu = document.getElementById("dovizNovu").value;
    const kursInput = document.getElementById("dovizKursu");

    if (defaultKurslar[dovizNovu]) {
      kursInput.value = defaultKurslar[dovizNovu].toFixed(4);
    } else {
      kursInput.value = "";
    }
  });

  // 🧾 Faktura yarat
  // 🧾 Faktura yarat
  document.addEventListener("click", async (e) => {
    if (e.target.classList.contains("print-invoice")) {
      const evrakNo = e.target.dataset.evrak;
      await printInvoice(evrakNo); // tx burada yoxdur, istifadə ETMƏ!
    }
  });

  // 🧲 Grup seçimi dəyişəndə depozit/ödəniş inputlarını aç/gizlət
  document.getElementById("odenis_qrup").addEventListener("change", (e) => {
    const value = e.target.value;
    const odenisDiv = document.querySelector(".odenis");
    const depozitDiv = document.querySelector(".depozit");
    const endirimDiv = document.querySelector(".endirim");

    if (value === "DEPOZIT") {
      depozitDiv.style.display = "block";
      odenisDiv.style.display = "none";
      endirimDiv.style.display = "none";
      document
        .querySelectorAll(".odenis input")
        .forEach((input) => (input.value = ""));

      // Döviz məbləği varsa depozit_cash-a yaz
      const dovizMebleg =
        parseFloat(document.getElementById("dovizMebleg").value) || 0;
      if (dovizMebleg) {
        const depozitCashInput = document.getElementById("depozit_cash");
        if (depozitCashInput) {
          depozitCashInput.value = dovizMebleg.toFixed(2);
        }
      }
    } else if (value === "ENDIRIM") {

      endirimDiv.style.display = "block";
      odenisDiv.style.display = "none";
      depozitDiv.style.display = "none";
      document
        .querySelectorAll(".endirim input")
        .forEach((input) => (input.value = ""));

      // Döviz məbləği varsa depozit_cash-a yaz
      const dovizMebleg =
        parseFloat(document.getElementById("dovizMebleg").value) || 0;
      if (dovizMebleg) {
        const depozitCashInput = document.getElementById("endirim_cash");
        if (depozitCashInput) {
          depozitCashInput.value = dovizMebleg.toFixed(2);
        }
      }
    }

    else {
      depozitDiv.style.display = "none";
      odenisDiv.style.display = "grid";
      endirimDiv.style.display = "grid";
      document
        .querySelectorAll(".depozit input")
        .forEach((input) => (input.value = ""));

      // Döviz məbləği varsa cash-a yaz
      const dovizMebleg =
        parseFloat(document.getElementById("dovizMebleg").value) || 0;
      if (dovizMebleg) {
        const cashInput = document.getElementById("cash");
        if (cashInput) {
          cashInput.value = dovizMebleg.toFixed(2);
        }
      }
    }
  });

  // 🔥 Döviz məbləği yazılanda Nağd inputu avtomatik doldur
  // 🔥 Döviz məbləği yazılanda Nağd inputu avtomatik doldur (DÜZGÜN ID ilə)
  document.getElementById("dovizMebleg").addEventListener("input", (e) => {
    const dovizValue = parseFloat(e.target.value) || 0;
    const depozitCashInput = document.getElementById("depozit_cash");

    if (depozitCashInput) {
      depozitCashInput.value = dovizValue.toFixed(2);
    }
  });
  // 🔥 Döviz məbləği yazılanda uyğun inputu doldur
  const dovizInput = document.getElementById("dovizMebleg");
  if (dovizInput) {
    dovizInput.addEventListener("input", (e) => {
      const dovizValue = parseFloat(e.target.value) || 0;
      const group = document.getElementById("odenis_qrup").value;

      if (group === "DEPOZIT") {
        const depozitCashInput = document.getElementById("depozit_cash");
        if (depozitCashInput) {
          depozitCashInput.value = dovizValue.toFixed(2);
        }
      } else {
        const cashInput = document.getElementById("cash");
        if (cashInput) {
          cashInput.value = dovizValue.toFixed(2);
        }
      }
    });
  }
  document.getElementById("dovizNovu").addEventListener("change", () => {
    updateCurrencySymbols(); // ✅ Valyuta simvollarını yenilə
    syncMeblegWithDoviz(); // ✅ Məbləği sinxronlaşdır
  });
}
