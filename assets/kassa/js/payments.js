import { loadKassaEmeliyyatlari } from "./transactions.js";
import { getSelectedCustomer } from "./customer.js";
import { loadConfig, getMaxDiscount } from "../../js/endirim.js";

// ======================== Helpers ========================
const num = (v) => parseFloat(String(v ?? "").replace(",", ".")) || 0;

function getKassaAdiFromPort() {
  const apiPort = localStorage.getItem("apiPort"); // 2545, 2535, 2525, 2555
  const portMap = {
    "2545": "guanzhou",
    "2535": "yiwu", 
    "2525": "turkiye",
    "2555": "dubai",
  };
  return portMap[apiPort] || "";
}

function getKassaAdi() {
  // varsa select-dən götür, yoxdursa port xəritəsindən
  const sel = document.getElementById("kassaSelect");
  const fromSelect = sel?.value || "";
  return fromSelect || getKassaAdiFromPort();
}

function updateKassaSelectFromPort() {
  const kassaSelect = document.getElementById("kassaSelect");
  if (kassaSelect) {
    const defaultKassa = getKassaAdiFromPort();
    if (defaultKassa) {
      kassaSelect.value = defaultKassa;
    }
  }
}

// normalizasiya üçün lazım olacaqsa:
function safeToastrWarning(msg) {
  window.toastr?.warning?.(msg);
}
function safeToastrInfo(msg, opts = {}) {
  window.toastr?.info?.(msg, "", { timeOut: 2000, closeButton: true, progressBar: true, escapeHtml: false, ...opts });
}
function safeToastrError(msg) {
  window.toastr?.error?.(msg);
}
function safeToastrSuccess(msg) {
  window.toastr?.success?.(msg);
}

// ======================== Init ========================
window.addEventListener("DOMContentLoaded", () => {
  init();
});

// API port dəyişəndə kassa select box-ı yenilə
window.addEventListener("storage", (e) => {
  if (e.key === "apiPort") {
    updateKassaSelectFromPort();
  }
});

let lastWarningTimeout = null;

async function init() {
  await loadConfig(); // MAX_DISCOUNT serverdən gəlir!

  // Kassa select box-ı default dəyərlə təyin et
  updateKassaSelectFromPort();

  const endirimInput = document.getElementById("endirim");
  if (!endirimInput) {
    console.warn("⚠️ endirim input tapılmadı!");
    return;
  }

  // Endirim limit qoruması
  endirimInput.addEventListener("input", () => {
    let value = num(endirimInput.value);
    if (value > getMaxDiscount()) {
      endirimInput.value = String(getMaxDiscount());
      safeToastrWarning(`Endirim ${getMaxDiscount()}$-dan artıq ola bilməz!`);
    }
  });

  // Ödəniş inputlarını dinlə
  ["cash", "card", "bank", "depositPayment", "dovizMebleg"].forEach((id) => {
    const input = document.getElementById(id);
    input?.addEventListener("input", () => {
      const value = num(endirimInput.value);
      const grup = document.getElementById("odenis_qrup")?.value || "";
      if (grup !== "DEPOZIT" && value > getMaxDiscount()) {
        safeToastrWarning(`Endirim ${getMaxDiscount()}$-dan artıq ola bilməz!`);
      }
      checkTotalPaymentsAndWarn();
    });
  });

  // İlk renderdən sonra məhsul inputlarını bağla
  setTimeout(addProductPaymentInputsListeners, 300);

  // Kassa select box event listener
  const kassaSelect = document.getElementById("kassaSelect");
  if (kassaSelect) {
    kassaSelect.addEventListener("change", () => {
      console.log("Seçilən kassa:", kassaSelect.value);
    });
  }

  const saveBtn = document.getElementById("savePaymentBtn");
  saveBtn?.addEventListener("click", savePayment);
}

// Dinamik renderdən sonra da çağır: addProductPaymentInputsListeners()
export function addProductPaymentInputsListeners() {
  document.querySelectorAll(".payment-input input").forEach((inp) => {
    inp.removeEventListener("input", window.showDovizQaligiToastr);
    inp.addEventListener("input", window.showDovizQaligiToastr);

    inp.removeEventListener("input", checkTotalPaymentsAndWarn);
    inp.addEventListener("input", checkTotalPaymentsAndWarn);
  });

  ["cash", "card", "bank", "depositPayment"].forEach((id) => {
    const input = document.getElementById(id);
    if (input) {
      input.removeEventListener("input", checkTotalPaymentsAndWarn);
      input.addEventListener("input", checkTotalPaymentsAndWarn);
    }
  });
}

// ======================== Doviz qalığı toaster ========================
window.showDovizQaligiToastr = function () {
  const dovizInput = document.getElementById("dovizMebleg");
  if (!dovizInput) return;

  const dovizTotal = num(dovizInput.value);

  let paidSum = 0;
  document.querySelectorAll(".payment-input input").forEach((input) => {
    paidSum += num(input.value);
  });

  if (dovizTotal === 0 && paidSum === 0) return;

  const qaliq = dovizTotal - paidSum; // <-- typo düzəldildi (qalig → qaliq)
  safeToastrInfo(`Qalan döviz məbləği: <b>${qaliq.toFixed(2)}</b>`);
};

// ======================== Yoxlama ========================
function checkTotalPaymentsAndWarn() {
  // Məhsul məbləği (AZN) cəmi
  let productTotal = 0;
  document.querySelectorAll(".payment-input input").forEach((inp) => {
    productTotal += num(inp.value) * (num(document.getElementById("dovizKursu")?.value) || 1);
  });

  // Ödəniş inputları (AZN) cəmi
  const dovizKursu = num(document.getElementById("dovizKursu")?.value) || 1;
  const cash = num(document.getElementById("cash")?.value) * dovizKursu;
  const card = num(document.getElementById("card")?.value) * dovizKursu;
  const bank = num(document.getElementById("bank")?.value) * dovizKursu;
  const deposit = num(document.getElementById("depositPayment")?.value) * dovizKursu;

  const paymentTotal = cash + card + bank + deposit;

  if (Math.abs(paymentTotal - productTotal) > 0.01) {
    if (!lastWarningTimeout) {
      safeToastrWarning(
        `⚠️ Ödənişlərin cəmi (${paymentTotal.toFixed(
          2
        )}) məhsul məbləğlərinin cəminə (${productTotal.toFixed(2)}) bərabər deyil!`
      );
      lastWarningTimeout = setTimeout(() => (lastWarningTimeout = null), 1200);
    }
    return false;
  }
  return true;
}

// ======================== Save Payment ========================
export async function savePayment() {
  const musteri = JSON.parse(localStorage.getItem("selectedCustomer"));
  if (!musteri) {
    safeToastrError("⚠️ Müştəri seçilməyib!");
    return;
  }

  // cəmlər uyğun olmalıdır
  if (!checkTotalPaymentsAndWarn()) {
    safeToastrError("Ödəniş cəmi məhsul məbləğləri cəminə bərabər deyil!");
    return;
  }

  const endirim = num(document.getElementById("endirim")?.value);
  if (endirim > getMaxDiscount()) {
    safeToastrError(
      `Endirim limitini keçdiyiniz üçün ödəniş göndərilə bilməz!`
    );
    return;
  }

  const cash = num(document.getElementById("cash")?.value);
  const card = num(document.getElementById("card")?.value);
  const bank = num(document.getElementById("bank")?.value);
  const depositInputValue = num(document.getElementById("depositPayment")?.value);
  const dovizNovu = document.getElementById("dovizNovu")?.value || "";
  const dovizKursu = num(document.getElementById("dovizKursu")?.value) || 1;
  const dovizMebleg = num(document.getElementById("dovizMebleg")?.value);
  const qeyd = document.getElementById("qeyd")?.value || "";
  const grup = document.getElementById("odenis_qrup")?.value || "ODEME";
  const evrakNo = document.getElementById("evrakNo")?.value || "";



  const selectedProducts = Array.from(
    document.querySelectorAll(".productCheckbox:checked")
  );

  const emeliyyati_eden = localStorage.getItem("accessTitle"); // ✅ düzəldildi
  const kassa_adi = getKassaAdi(); // ✅ Yeni funksiya istifadə edirik

  console.log("Seçilən kassa:", kassa_adi);

  const productPayments = selectedProducts.map((checkbox) => {
    const row = checkbox.closest("tr");
    const meblegInput = row.querySelector(".payment-input input");
    const sayInput = row.querySelector(".input_say input");
    const endirimInput = row.querySelector(".product-endirim-input");
    const fis = row.dataset.kod || null;           // FİŞ
    const konteyner = row.dataset.konteyner || "";
    const product_id = parseInt(row.dataset.id);

    const meblegVal = num(meblegInput?.value);
    const sayVal = num(sayInput?.value);
    const endirimVal = num(endirimInput?.value);

    const aznMebleg = meblegVal * dovizKursu;

    return {
      product_id,
      product_kod: fis,            // HƏMİŞƏ FİŞ
      mebleg: aznMebleg.toFixed(2),
      say: sayVal,
      endirim: endirimVal,
      konteyner,
    };
  });

  // Məhsul məbləğlərinin (AZN) cəmi
  let productTotal = 0;
  productPayments.forEach((item) => (productTotal += num(item.mebleg)));

  try {
    const response = await fetch(getApiUrl("/kassa-emeliyyati"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        musteri_kodu: musteri.cari_kodu,
        kassa_adi,                       // ✅ burada oturduldu
        emeliyyati_eden,
        emeliyyat_tarixi: new Date().toISOString(),
        mebleg: productTotal,
        negd: cash * dovizKursu,         // AZN
        kart: card * dovizKursu,         // AZN
        bank: bank * dovizKursu,         // AZN
        depozit: depositInputValue,      // $ → backend azn_mebleg-dən istifadə edir
        qeyd,
        doviz_novu: dovizNovu,
        doviz_kursu: dovizKursu,
        doviz_mebleg: dovizMebleg,       // ümumi döviz məbləği (istəsən topla)
        grup,
        evrak_no: evrakNo,
        productPayments,
        endirim,
      }),
    });

    const result = await response.json();

    if (response.ok) {
      safeToastrSuccess(result.message || "✅ Ödəniş yadda saxlanıldı!");
      setTimeout(() => window.location.reload(), 1000);
    } else {
      safeToastrError(result.error || "⚠️ Ödəniş zamanı xəta baş verdi!");
    }
  } catch (err) {
    console.error("❌ Ödəniş saxlanmadı:", err);
    safeToastrError("😓 Server xətası!");
  }
}
