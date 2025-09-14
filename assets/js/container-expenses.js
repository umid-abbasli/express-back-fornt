let hot;
let fullData = [];
let currentPage = 1;
const pageSize = 100;
const manualOverrideExpences = {};

if (!localStorage.getItem("appPort")) {
  localStorage.setItem("appPort", "2540");
}
const buttons = document.querySelectorAll(".port_button");
const savedPort = localStorage.getItem("appPort");

// 3️⃣ Aktiv buttonu işarələ
buttons.forEach((btn) => {
  if (btn.dataset.port === savedPort) {
    btn.classList.add("active");
  }
});

// 4️⃣ Button klik hadisəsi
buttons.forEach((button) => {
  button.addEventListener("click", () => {
    const port = button.dataset.port;
    localStorage.setItem("appPort", port);
    location.reload(); // 🔁 Səhifəni yenilə
  });
});

const defaultPort = "2540";
const currentPort = localStorage.getItem("appPort") || defaultPort;
const API = `http://72.60.37.53:${currentPort}`;

function clean(value) {
  if (!value) return 0;
  return (
    parseFloat(
      String(value)
        .replace(/[^0-9.]/g, "")
        .replace(/,/g, "")
    ) || 0
  );
}

function paginateData(page) {
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return fullData.slice(start, end);
}

function renderPaginationControls(totalRows) {
  const pagination = document.getElementById("pagination-controls");
  const totalPages = Math.ceil(totalRows / pageSize);
  pagination.innerHTML = "";
  for (let i = 1; i <= totalPages; i++) {
    const btn = document.createElement("button");
    btn.textContent = i;
    btn.onclick = () => {
      currentPage = i;
      hot.loadData(paginateData(currentPage));
    };
    if (i === currentPage) btn.style.fontWeight = "bold";
    pagination.appendChild(btn);
  }
}

async function fetchData(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Data alınmadı!");
    return await response.json();
  } catch (err) {
    console.error("❌ Fetch xətası:", err);
    showError("Filter tətbiq edilə bilmədi.");
    return [];
  }
}

function mapToHotData(data) {
  return data.map((p) => [
    p.id || "",
    p.container_number || "",
    p.container_name || "",
    clean(p.yigilan_mebleg),
    clean(p.bank_hesabdan),
    clean(p.bank_avansdan),
    clean(p.kassa_negd),
    clean(p.qisa_idxal_hesabdan),
    clean(p.qisa_idxal_avansdan),
    clean(p.inspektor),
    clean(p.deklo),
    clean(p.vergi),
    clean(p.sertifikat_tsair),
    clean(p.cemi_xerc),
    clean(p.absheron_terminal),
    clean(p.gomruk_terminal),
    clean(p.fehle_surucu),
    clean(p.cin_bender),
    clean(p.turk_neq),
    clean(p.demuraj_ve_elave),
    clean(p.gurcu_gomruk),
    clean(p.ab_logistika),
    clean(p.expences),
    clean(p.endirim || 0), // Endirim kolonkası
    clean(p.menfeet_usd),
  ]);
}

function initializeHot(container, data) {
  const readOnlyIndexes = [0, 1, 2];
  const columns = Array(25)
    .fill(null)
    .map((_, i) => ({
      type: "text",
      readOnly: readOnlyIndexes.includes(i),
      editor: Handsontable.editors.TextEditor,
      renderer: function (_, td, __, ___, ____, value) {
        const val = Number(String(value).replace(/,/g, "")).toLocaleString(
          "en-US"
        );
        td.innerText = isNaN(val) ? value : val;
        td.style.textAlign = "right";
      },
    }));

  hot = new Handsontable(container, {
    data,
    rowHeaders: true,
    colHeaders: [
      "ID",
      "Container No",
      "Container Adı",
      "Yığılan Məbləğ",
      "Bank Hesabdan",
      "Bank Avansdan",
      "Kassa Nəğd",
      "Qısa Hesabdan",
      "Qısa Avansdan",
      "İnspektor",
      "Deklo",
      "Vergi",
      "Sertifikat",
      "Cəmi Gömrük",
      "Abşeron Terminal",
      "Gömrük Terminal",
      "Fəhlə/Sürücü",
      "Çin-Bəndər",
      "Türkiyə Nəqliyyat",
      "Demuraj",
      "Gürcü Gömrük",
      "AB Logistika",
      "Cəmi Xərc",
      "Endirim",
      "Mənfəət",
    ],
    columns,
    stretchH: "all",
    height: "auto",
    licenseKey: "non-commercial-and-evaluation",
    contextMenu: true,
    manualColumnResize: true,
    manualRowResize: true,
    afterChange(changes, source) {
      if (!changes || source === "loadData" || source === "autoCalc") return;
      const kurs = 0.5859;
      const recalcIndexes = new Set();
      changes.forEach(([row, col]) => {
        recalcIndexes.add(row);
        if (col === 22) manualOverrideExpences[row] = true;
      });
      recalcIndexes.forEach((i) => {
        const row = hot.getDataAtRow(i);
        if (!manualOverrideExpences[i]) {
          const cemi =
            (clean(row[4]) +
              clean(row[5]) +
              clean(row[6]) +
              clean(row[7]) +
              clean(row[8]) +
              clean(row[9]) +
              clean(row[10]) +
              clean(row[11]) +
              clean(row[12])) *
            kurs;
          hot.setDataAtCell(i, 13, parseFloat(cemi.toFixed(2)), "autoCalc");
          const xerc =
            cemi +
            clean(row[14]) +
            clean(row[15]) +
            clean(row[16]) +
            clean(row[17]) +
            clean(row[18]) +
            clean(row[19]) +
            clean(row[20]) +
            clean(row[21]);
          hot.setDataAtCell(i, 22, parseFloat(xerc.toFixed(2)), "autoCalc");
        }
        const endirim = clean(row[23]); // Endirim (yeni kolonka)
        const menfet = clean(row[3]) - clean(row[22]) - endirim;
        hot.setDataAtCell(i, 24, parseFloat(menfet.toFixed(2)), "autoCalc");
      });
    },
  });
}

async function initPage() {
  const container = document.getElementById("expenses-table");
  const data = await fetchData(`${API}/get-containers2`);
  fullData = mapToHotData(data);
  initializeHot(container, paginateData(currentPage));
  renderPaginationControls(fullData.length);
}

document.addEventListener("DOMContentLoaded", () => {
  initPage();

  document
    .getElementById("save_expenses_btn")
    .addEventListener("click", async () => {
      const allRows = hot.getSourceData().map((r) => ({
        id: r[0],
        container_number: r[1],
        container_name: r[2],
        yigilan_mebleg: clean(r[3]),
        bank_hesabdan: clean(r[4]),
        bank_avansdan: clean(r[5]),
        kassa_negd: clean(r[6]),
        qisa_idxal_hesabdan: clean(r[7]),
        qisa_idxal_avansdan: clean(r[8]),
        inspektor: clean(r[9]),
        deklo: clean(r[10]),
        vergi: clean(r[11]),
        sertifikat_tsair: clean(r[12]),
        cemi_xerc: clean(r[13]),
        absheron_terminal: clean(r[14]),
        gomruk_terminal: clean(r[15]),
        fehle_surucu: clean(r[16]),
        cin_bender: clean(r[17]),
        turk_neq: clean(r[18]),
        demuraj_ve_elave: clean(r[19]),
        gurcu_gomruk: clean(r[20]),
        ab_logistika: clean(r[21]),
        expences: clean(r[22]),
        endirim: clean(r[23]), // Endirim kolonkası
        menfeet_usd: clean(r[24]),
      }));
      await fetch(`${API}/save-expenses-container-acca`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expenses: allRows }),
      })
        .then((r) => r.json())
        .then((result) => {
          if (result.success) {
            showSuccess("Dəyişikliklər yadda saxlandı!");
            // Обновляем страницу после успешного POST запроса
            setTimeout(() => {
              location.reload();
            }, 1500);
          } else {
            showError("Server xətası: " + (result.error || "Naməlum xəta"));
          }
        });
    });

  document
    .getElementById("filter_button")
    .addEventListener("click", async () => {
      const getVal = (id) => document.getElementById(id)?.value || "";
      const query = new URLSearchParams({
        container_number: getVal("filter_container_number"),
        container_name: getVal("filter_container_name"),
        start_date: getVal("filter_start_date"),
        end_date: getVal("filter_end_date"),
        min_price: getVal("filter_min_price"),
        max_price: getVal("filter_max_price"),
      });
      const data = await fetchData(
        `${API}/get-containers2?${query}`
      );
      fullData = mapToHotData(data);
      currentPage = 1;
      hot.loadData(paginateData(currentPage));
      renderPaginationControls(fullData.length);
    });
});
