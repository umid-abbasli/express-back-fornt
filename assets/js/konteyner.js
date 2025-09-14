// 2️⃣ Butonları götür

let productsHot = null;
let containerHot = null;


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
function isValidDate(d) {
  return d && !isNaN(new Date(d).getTime());
}
// 5️⃣ API adresini formalaşdır
const defaultPort = "2540";
const currentPort = localStorage.getItem("appPort") || defaultPort;
const API = `http://72.60.37.53:${currentPort}`;

async function sendDataToServer(data, endpoint) {
  try {
    const response = await fetch(
      `http://72.60.37.53:${currentPort}/save-or-update-container`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }
    );
    const result = await response.json();
    if (!response.ok) {
      console.error("❌ Server error:", result);
      throw new Error(result.error || "Server error");
    }
    console.log("✅ Server cavabı:", result);
    return result;
  } catch (error) {
    console.error("❌ sendDataToServer error:", error);
    throw error;
  }
}

async function fetchContainers(limit = 200) {
  try {
    const response = await fetch(`${API}/get-containers?limit=${limit}`);
    if (!response.ok) throw new Error("Konteynerlər yüklənə bilmir!");
    const data = await response.json();
    return data.map((container) => ({
      id: container.id || "",
      container_number: container.container_number || "",
      container_name: container.container_name || "",
      yola_cixib: container.yola_cixib || "",
      departure_date: isValidDate(container.departure_date)
        ? new Date(container.departure_date).toISOString().split("T")[0]
        : "",
      konteyner_statusu: container.konteyner_statusu || "",
      created_at: container.created_at || "",
      origin: container.origin || "Bilinmir",
    }));
  } catch (error) {
    console.error("❌ Xəta: Konteynerlər yüklənmədi:", error);
    return [];
  }
}
function buttonRenderer(instance, td, row, col, prop, value, cellProperties) {
  Handsontable.renderers.TextRenderer.apply(this, arguments);
  td.innerHTML = `<button type="button">Bax</button>`;
  return td;
}
async function createContainerTable(limit = 200) {
  const containerDiv = document.getElementById("excel-like-table");
  if (!containerDiv) return console.error("❌ containerDiv tapılmadı!");

  const containers = await fetchContainers(limit);
  const data = containers.length
    ? containers.map((c) => [
        c.id,
        c.container_number,
        c.container_name,
        "Bax",
        c.created_at,
        c.origin,
        c.yola_cixib,
        c.departure_date,
        c.konteyner_statusu,
      ])
    : [["", "", "", "Bax", "", "", "", "", ""]];

  if (containerHot && typeof containerHot.loadData === "function") {
    containerHot.loadData(data);
  } else {
    containerHot = new Handsontable(containerDiv, {
      data: data,
      rowHeaders: true,
      colHeaders: [
        "ID",
        "Konteyner Kodu",
        "Konteyner Adı",
        "Məhsullara bax",
        "Yaradılma tarixi",
        "Haradan gəlir",
        "Yola çıxıb",
        "Çatma tarixi",
        "Konteyner Statusu",
      ],
      columns: [
        { data: 0 },
        { data: 1 },
        { data: 2 },
        { data: 3, renderer: buttonRenderer },
        { data: 4 },
        { data: 5 },
        { data: 6 },
        {
          data: 7,
          type: "date",
          dateFormat: "YYYY-MM-DD",
          correctFormat: true,
        },
        {
          data: 8,
          type: "dropdown",
          source: [
            "Expess (anbarda)",
            "Yoldadır",
            "Gömrükdə",
            "Bakı anbarında",
          ],
        },
      ],
      minSpareRows: 1,
      height: "auto",
      stretchH: "all",
      contextMenu: true,
      manualColumnResize: true,
      manualRowResize: true,
      filters: true,
      dropdownMenu: true,
      columnSorting: true,
      autoColumnSize: true,
      licenseKey: "non-commercial-and-evaluation",
    });

    containerHot.addHook("afterOnCellMouseDown", function (_, coords) {
      if (coords.col === 3) {
        const rowData = containerHot.getDataAtRow(coords.row);
        const containerNumber = rowData[1];
        const containerNameSpan = document.querySelector("#container_name");
        if (containerNameSpan) containerNameSpan.textContent = containerNumber;
        createOrUpdateProductsTable(containerNumber);
      }
    });
  }
}

document.getElementById("limitForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const limit = parseInt(document.getElementById("limitInput").value) || 200;
  await createContainerTable(limit);
  const currentData = containerHot?.getSourceData?.() || [];
  document.getElementById(
    "containerCount"
  ).innerText = `🔢 Gələn konteyner sayı: ${currentData.length}`;
});

document.addEventListener("DOMContentLoaded", async function () {
  const containerDiv = document.getElementById("excel-like-table");
  const productsContainerDiv = document.getElementById("products_in_container");
  const saveButton = document.getElementById("save_btn");

  console.log("containerDiv:", containerDiv);
  console.log("productsContainerDiv:", productsContainerDiv);

  if (!containerDiv) {
    console.error("❌ Xəta: 'excel-like-table' ID-si tapılmadı.");
    return;
  }
  if (!productsContainerDiv) {
    console.error("❌ Xəta: 'products_in_container' ID-si tapılmadı.");
    return;
  }

  // async function fetchContainers(limit = 200) {
  //   try {
  //     const response = await fetch(
  //       `http://72.60.37.53:${currentPort}/get-containers?limit=${limit}`
  //     );
  //     if (!response.ok) throw new Error("Konteynerlər yüklənə bilmir!");
  //     const data = await response.json();
  //     console.log("📥 API-dən gələn konteyner məlumatları:", data);
  //     return data.map((container) => ({
  //       id: container.id || "",
  //       container_number: container.container_number || "",
  //       container_name: container.container_name || "",
  //       yola_cixib: container.yola_cixib || "",
  //       departure_date: isValidDate(container.departure_date)
  //         ? new Date(container.departure_date).toISOString().split("T")[0]
  //         : "",
  //       konteyner_statusu: container.konteyner_statusu || "",
  //       created_at: container.created_at || "",
  //       origin: container.origin || "Bilinmir",
  //     }));
  //   } catch (error) {
  //     console.error("❌ Xəta: Konteynerlər yüklənmədi:", error);
  //     return [];
  //   }
  // }

  // Bu yeni funksiya:
  function isValidDate(d) {
    return d && !isNaN(new Date(d).getTime());
  }

  async function fetchProductsByContainer(containerNumber) {
    try {
      const response = await fetch(
        `http://72.60.37.53:${currentPort}/get-products-by-container?container_number=${encodeURIComponent(
          containerNumber
        )}`
      );
      if (!response.ok) throw new Error("Məhsullar yüklənə bilmədi!");
      const data = await response.json();
      if (Array.isArray(data.products)) {
        return data.products;
      } else {
        throw new Error("Məhsul massivi tapılmadı!");
      }
    } catch (error) {
      console.error("❌ Fetch xətası:", error);
      return [];
    }
  }

  // async function createContainerTable(limit = 200) {
  //   const containers = await fetchContainers(limit);
  //   const data =
  //     containers.length > 0
  //       ? containers.map((container) => [
  //           container.id,
  //           container.container_number,
  //           container.container_name,
  //           "Bax",
  //           container.created_at,
  //           container.origin,
  //           container.yola_cixib,
  //           container.departure_date,
  //           container.konteyner_statusu,
  //         ])
  //       : [["", "", "", "Bax", "", "", "", "", ""]];

  //   if (window.containerHot && typeof containerHot.loadData === "function") {
  //     containerHot.loadData(data);
  //   } else {
  //     window.containerHot = new Handsontable(containerDiv, {
  //       data: data,
  //       rowHeaders: true,
  //       colHeaders: [
  //         "ID",
  //         "Konteyner Kodu",
  //         "Konteyner Adı",
  //         "Məhsullara bax",
  //         "Yaradılma tarixi",
  //         "Haradan gəlir",
  //         "Yola çıxıb",
  //         "Çatma tarixi",
  //         "Konteyner Statusu",
  //       ],
  //       columns: [
  //         { data: 0 },
  //         { data: 1 },
  //         { data: 2 },
  //         { data: 3, renderer: buttonRenderer },
  //         { data: 4 },
  //         { data: 5 },
  //         { data: 6 },
  //         {
  //           data: 7,
  //           type: "date",
  //           dateFormat: "YYYY-MM-DD",
  //           correctFormat: true,
  //         },
  //         {
  //           data: 8,
  //           type: "dropdown",
  //           source: [
  //             "Expess (anbarda)",
  //             "Yoldadır",
  //             "Gömrükdə",
  //             "Bakı anbarında",
  //           ],
  //         },
  //       ],
  //       minSpareRows: 1,
  //       height: "auto",
  //       stretchH: "all",
  //       contextMenu: true,
  //       manualColumnResize: true,
  //       manualRowResize: true,
  //       filters: true,
  //       dropdownMenu: true,
  //       columnSorting: true,
  //       autoColumnSize: true,
  //       licenseKey: "non-commercial-and-evaluation",
  //     });

  //     containerHot.addHook(
  //       "afterOnCellMouseDown",
  //       function (event, coords, TD) {
  //         if (coords.col === 3) {
  //           const rowData = containerHot.getDataAtRow(coords.row);
  //           const containerNumber = rowData[1];

  //           const containerNameSpan = document.querySelector("#container_name");
  //           if (containerNameSpan) {
  //             containerNameSpan.textContent = containerNumber;
  //           } else {
  //             console.error("❌ Xəta: '#container_name' elementi tapılmadı!");
  //           }

  //           createOrUpdateProductsTable(containerNumber);
  //         }
  //       }
  //     );
  //   }
  // }

  document
    .getElementById("limitForm")
    .addEventListener("submit", async function (e) {
      e.preventDefault();
      const limit =
        parseInt(document.getElementById("limitInput").value) || 200;

      await createContainerTable(limit); // 🔄 Yeni limitlə yenidən yığ

      const currentData = containerHot.getSourceData();
      document.getElementById(
        "containerCount"
      ).innerText = `🔢 Gələn konteyner sayı: ${currentData.length}`;
    });

  function buttonRenderer(instance, td, row, col, prop, value, cellProperties) {
    Handsontable.renderers.TextRenderer.apply(this, arguments);
    td.innerHTML = `<button type="button">Bax</button>`;
    return td;
  }

  async function createOrUpdateProductsTable(containerNumber) {
    const products = await fetchProductsByContainer(containerNumber);

    console.log("📦 API-dən gələn məhsullar:", products);
    console.log("🔎 Filter üçün konteyner nömrəsi:", containerNumber);

    const filteredProducts = products.filter((product) => {
      console.log("Yoxlanır:", product.konteyner_nomresi, containerNumber);
      return (
        String(product.konteyner_nomresi).trim() ===
        String(containerNumber).trim()
      );
    });

    console.log("✅ Tapılan məhsullar:", filteredProducts);

    const data =
      filteredProducts.length > 0
        ? filteredProducts.map((product) => [
            product.id || "",
            product.fis || "",
            product.kod || "",
            product.gonderen || "",
            product.alici || "",
            product.elaqe || "",
            product.total_ctn || "",
            product.sayi || "",
            product.umumi_ceki || "",
            product.umumi_yuklenen || "",
            product.total_kub || "",
            product.qiymet || "",
            product.total_qiymet || "",
            product.extra || "",
            product.mehsul_aciqlamasi || "",
            product.konteyner_nomresi || "",
          ])
        : [];

    if (productsHot) {
      productsHot.loadData(data);
    } else {
      productsHot = new Handsontable(productsContainerDiv, {
        data: data,
        rowHeaders: true,
        colHeaders: [
          "ID",
          "Fis",
          "Kod",
          "Göndərən",
          "Alıcı",
          "Əlaqə",
          "Total CTN",
          "Say",
          "Ümumi Çəki",
          "Ümumi Yüklənən",
          "Total Kub",
          "Qiymət",
          "Total Qiymət",
          "Extra",
          "Məhsul Açıqlaması",
          "Konteyner Nömrəsi",
        ],
        readOnly: true,
        height: "auto",
        stretchH: "all",
        licenseKey: "non-commercial-and-evaluation",
      });
    }
  }
  saveButton.addEventListener("click", async function () {
    // Cədvəldəki bütün sətirləri əldə edirik
    const data = containerHot.getData();
    const containersToSave = [];

    // Hər sətiri yoxlayırıq; əgər ən azı 2 sütun doludursa, həmin sətiri göndəririk
    data.forEach((row) => {
      // Məsələn: ID, Konteyner Kodu, Yarandığı tarix, Haradan gəlir sütunları (2-ci sütun "Bax" düyməsi olduğu üçün onu nəzərə almırıq)
      const filledCells = [row[0], row[1], row[3], row[4]].filter(
        (cell) => cell !== "" && cell !== null && cell !== undefined
      );
      if (filledCells.length < 2) return;

      let idValue = row[0];
      if (!idValue || idValue === "" || idValue === "0") {
        idValue = null;
      }

      containersToSave.push({
        id: idValue,
        container_number: row[1] || "",
        container_name: row[2] || "",
        created_at: row[4] || "",
        origin: row[5] || "",
        yola_cixib: row[6] || "",
        departure_date: row[7] || "",
        konteyner_statusu: row[8] || "",
        // products_in_container YOXDUR və lazım da deyil!
      });
    });

    if (containersToSave.length === 0) {
      showWarning("Heç bir sətir dolu deyil!");
      return;
    }

    try {
      await sendDataToServer(
        { containers: containersToSave },
        "update-container"
      );
      showSuccess("Konteyner məlumatları yadda saxlandı!");
      setTimeout(() => {
        location.reload();
      }, 1500);
    } catch (error) {
      console.error("Xəta baş verdi:", error);
      showError("Xəta baş verdi: " + error.message);
    }
  });

  createContainerTable();
});
