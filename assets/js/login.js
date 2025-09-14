document.addEventListener("DOMContentLoaded", () => {
  const titleSelect = document.getElementById("title");
  const loginForm = document.getElementById("loginForm");

  // 📡 Title-ləri yüklə
  fetch("http://72.60.37.53:9110/access-titles")
    .then(res => res.json())
    .then(titles => {
      titles.forEach(title => {
        const opt = document.createElement("option");
        opt.value = title;
        opt.textContent = title;
        titleSelect.appendChild(opt);
      });
    })
    .catch(err => {
      console.error("❌ Title-lər yüklənmədi:", err);
    });

  // 🔐 Form submit
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = titleSelect.value;
    const password = document.getElementById("password").value;

    if (!title || !password) {
      return;
    }

    try {
      const res = await fetch("http://72.60.37.53:9110/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, password }),
      });

      const result = await res.json();

      if (!res.ok) {
        return;
      }

      const access = result.access;

      // ✅ LocalStorage-a saxla
      localStorage.setItem("accessTitle", title);
      localStorage.setItem("maxDiscount", access.endirim_meblegi || 100);

      // 🧠 Əgər istifadəçinin yalnız `kassa` üçün icazəsi varsa
      const moduleKeys = [
        "products", "customers", "accounting", "containers",
        "new-container", "container-expenses", "audit", "edit-enabled", "endrim"
      ];

      const otherModulesHaveAccess = moduleKeys.some(key => access[key] === 1);

      if (access.kassa === 1 && !otherModulesHaveAccess) {
        console.log("➡️ Sadəcə Kassa icazəsi var. Redirect to kassa.html");
        window.location.href = "kassa.html";
      } else {
        window.location.href = "index.html"; // 👈 Dashboard və ya əsas panel
      }

    } catch (err) {
      console.error("❌ Login sorğusu uğursuz oldu:", err);
    }
  });
});
