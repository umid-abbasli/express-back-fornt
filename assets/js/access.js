document.addEventListener("DOMContentLoaded", () => {
  const titleAcces = localStorage.getItem("accessTitle");

  if (!titleAcces) {
    window.location.href = "login.html";
  } else {
    fetch(`http://72.60.37.53:9110/access-user?title=${encodeURIComponent(titleAcces)}`)
      .then(res => {
        if (!res.ok) throw new Error("Access API-dən düzgün cavab gəlmədi!");
        return res.json();
      })
      .then(data => {
        const access = data[0];

        // ✅ 1. Atributlara görə menyu
        document.querySelectorAll("[data-access]").forEach(el => {
          const key = el.getAttribute("data-access");
          el.style.display = (access[key] === 1 || access[key] === true) ? "list-item" : "none";
        });

        // ✅ 2. Düymələr üçün editable kontrol
        const editable = access["edit-enabled"] === 1;

        const editButtons = [
          ...document.querySelectorAll("#save_btn"),
          document.querySelector(".create_new_row"),
          document.querySelector("#save_btn_users"),
          document.querySelector("#openDebtModal"),
          document.querySelector("#savePayment"),
          ...document.querySelectorAll(".kassa_button")
        ];

        editButtons.forEach(btn => {
          if (btn) {
            btn.style.display = editable ? "flex" : "none";
          }
        });

        console.log("✅ Access yükləndi:", access);
      })
      .catch(err => {
        console.error("❌ Access alınmadı:", err);
      });
  }

  // 🔓 Çıxış funksiyası
  window.logout = function () {
    localStorage.removeItem("accessTitle");
    window.location.href = "login.html";
  };
});
