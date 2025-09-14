// transactions.js
// transactions.js və ya eventHandlers.js və ya əsas JS faylında:


function formatMebleg(dovizNovu, dovizMebleg, aznMebleg) {
  if (!dovizNovu || dovizNovu === "AZN") {
    return `${parseFloat(aznMebleg || 0).toFixed(2)} $`;
  } else {
    return `${parseFloat(dovizMebleg || 0).toFixed(
      2
    )} ${dovizNovu} (${parseFloat(aznMebleg || 0).toFixed(2)} $)`;
  }
}
function getApiUrl(path) {
  const port = localStorage.getItem("apiPort") || "2525";
  return `http://72.60.37.53:${port}${path}`;
}

export async function loadKassaEmeliyyatlari({ startDate = '', endDate = '', musteriKodu = '' } = {}) {
  try {
    // API URL-ni qur (filtr varsa əlavə elə)
    let url = getApiUrl('/kassa-emeliyyatlari?');
    if (startDate) url += `startDate=${encodeURIComponent(startDate)}&`;
    if (endDate) url += `endDate=${encodeURIComponent(endDate)}&`;
    if (musteriKodu) url += `musteriKodu=${encodeURIComponent(musteriKodu)}&`;

    const res = await fetch(url);
    const data = await res.json();
    const tbody = document.getElementById("transactionsList");
    tbody.innerHTML = "";

    data.forEach((item) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${item.musteri_kodu}</td>
        <td>${parseFloat(item.negd || 0).toFixed(2)} $</td>
        <td>${parseFloat(item.kart || 0).toFixed(2)} $</td>
        <td>${parseFloat(item.bank || 0).toFixed(2)} $</td>
        <td>${parseFloat(item.depozit || 0).toFixed(2)} $</td>
        <td>${formatMebleg(
          item.doviz_novu,
          item.doviz_mebleg,
          item.azn_mebleg
        )}</td>
        <td>${item.doviz_novu || "—"}</td>
        <td>${new Date(item.emeliyyat_tarixi).toLocaleString("az-AZ")}</td>
        <td style="display: flex;gap: 5px;align-items:center">
          <button class="btn btn-sm btn-outline-primary print-receipt" data-evrak="${item.evrak_no}">
            🧾 Qəbz
          </button>
          <button class="btn btn-sm btn-outline-success print-invoice" data-evrak="${item.evrak_no}">
            📄 Faktura
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error("❌ Əməliyyatlar yüklənmədi:", err);
    toastr.error("Əməliyyat siyahısı yüklənərkən xəta baş verdi!");
  }
}
