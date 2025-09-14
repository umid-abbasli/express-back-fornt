let debounceTimer;

// 💸 Dövizdən gələn məbləği formaya tətbiq et
export function syncMeblegWithDoviz() {
  const doviz_novu = document.getElementById("dovizNovu")?.value;
  const kurs = parseFloat(document.getElementById("dovizKursu")?.value.replace(",", ".")) || 0;
  const miqdar = parseFloat(document.getElementById("dovizMebleg")?.value.replace(",", ".")) || 0;
  const cashInput = document.getElementById("cash");

  if (doviz_novu && kurs && miqdar) {
    if (!cashInput.value || cashInput.value === "0" || cashInput.value === "0.00") {
      cashInput.value = miqdar.toFixed(2);
    }
  }
}

// 🎯 Əsl endirim hesablaması
export function calculateEndirim() {
  const dovizMebleg = parseFloat(document.getElementById("dovizMebleg")?.value?.replace(",", ".")) || 0;

  const cash = parseFloat(document.getElementById("cash")?.value?.replace(",", ".")) || 0;
  const card = parseFloat(document.getElementById("card")?.value?.replace(",", ".")) || 0;
  const bank = parseFloat(document.getElementById("bank")?.value?.replace(",", ".")) || 0;
  
  // İki ehtimal var: depositPayment və ya deposit
  const depositInput = document.getElementById("depositPayment") || document.getElementById("depozit_cash");
  const deposit = depositInput ? parseFloat(depositInput.value?.replace(",", ".")) || 0 : 0;

  const toplamOdenis = cash + card + bank + deposit;

  const endirim = (dovizMebleg - toplamOdenis).toFixed(2);

  const endirimInput = document.getElementById("endirim");

  if (endirimInput) {
    if (parseFloat(endirim) > 0.01) {
      endirimInput.style.borderColor = "red";
      endirimInput.value = endirim;
    } else {
      endirimInput.style.borderColor = "";
      endirimInput.value = "0";
    }
  }
}

// ✅ Debounce ilə inputları yoxla
export function validateAndAdjustInputs() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    calculateEndirim();
  }, 300); // Daha sürətli cavab
}

// 🌟 Valyuta simvollarını UI-da dəyiş
export function updateCurrencySymbols() {
    const dovizNovu = document.getElementById("dovizNovu")?.value || "AZN";
  
    const currencySymbols = {
      USD: "$",
      EUR: "€",
      TRY: "₺",
      AZN: "₼"
    };
  
    const selectedSymbol = currencySymbols[dovizNovu] || "₼";
  
    // ✅ Cədvəldə 8-ci <th> Ödəniş başlığını tap və dəyiş
    const odemeTh = document.querySelector("thead tr th:nth-child(8)");
    if (odemeTh) {
      odemeTh.innerText = `Ödəniş (${selectedSymbol})`; // 💥 AZN əvəzinə USD/EUR/TRY olacaq
    }
  
    // ✅ Döviz Məbləği Labelını dəyiş
    const dovizMeblegLabel = document.querySelector("label[for='dovizMebleg']");
    if (dovizMeblegLabel) {
      dovizMeblegLabel.innerText = `Döviz Məbləği (${selectedSymbol})`;
    }
  
    // ✅ Məhsul ödəniş inputlarındakı simvolları dəyiş
    document.querySelectorAll(".payment-currency").forEach((span) => {
      span.textContent = selectedSymbol;
    });
  }
  
