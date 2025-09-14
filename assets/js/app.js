document.addEventListener("DOMContentLoaded", async function () {
    const productContainer = document.querySelector(".main_col_body");
    const productsCountSpan = document.querySelector(".products_count");

    async function fetchProducts() {
        try {
            const response = await fetch("http://72.60.37.53:9110/get-products");
            if (!response.ok) throw new Error("Failed to fetch products");
            const products = await response.json();
            displayProducts(products);
            // Məhsulların sayını span-ə yazırıq
            productsCountSpan.textContent = products.length;
        } catch (error) {
            console.error("❌ Error loading products:", error);
            productContainer.innerHTML = `<p style="color: red; text-align: center;">Error loading products!</p>`;
        }
    }

    function displayProducts(products) {
        productContainer.innerHTML = ""; // Əvvəlki məzmunu təmizləyirik
        products.forEach(product => {
            const productRow = document.createElement("div");
            productRow.classList.add("main_col_body_row");
            productRow.innerHTML = `
          <div class="main_col_body_row_left">
            <div class="main_col_body_row_circle">
              <span>UP</span>
            </div>
            <div class="main_col_body_row_text">
              <h3>${product.product_name} - ${product.product_count} ədəd</h3>
              <p>${product.product_owner_name} / müştəri kodu: #${product.product_owner_code}</p>
            </div>
          </div>
        `;
            productContainer.appendChild(productRow);
        });
    }

    fetchProducts();
});

document.addEventListener("DOMContentLoaded", async function () {
    const customerContainer = document.querySelector(".main_col_body_customers");
    const customersCountSpan = document.querySelector(".customers_count");

    async function fetchCustomers() {
        try {
            const response = await fetch("http://72.60.37.53:9110/get-customers");
            if (!response.ok) throw new Error("Failed to fetch customers");
            const customers = await response.json();
            displayCustomers(customers);
            // Müştərilərin sayını span-ə yazırıq
            customersCountSpan.textContent = customers.length;
        } catch (error) {
            console.error("❌ Error loading customers:", error);
            customerContainer.innerHTML = `<p style="color: red; text-align: center;">Error loading customers!</p>`;
        }
    }

    function displayCustomers(customers) {
        customerContainer.innerHTML = "";
        customers.forEach(customer => {
            const customerRow = document.createElement("div");
            customerRow.classList.add("main_col_body_row");
            customerRow.innerHTML = `
            <div class="main_col_body_row_left">
              <div class="main_col_body_row_circle">
                <span>UN</span>
              </div>
              <div class="main_col_body_row_text">
                <h3>${customer.istifadeci_adi || "No Product"} - ${customer.kod || "Unknown"}</h3>
                <p>
                <span>Nömrəsi (1): ${customer.nomre || "0"}</span>
                <span>Nömrəsi (2): ${customer.nomre2 || "No Name"}</span>
              </div>
            </div>
          `;
            customerContainer.appendChild(customerRow);
        });
    }


    fetchCustomers();
});


document.addEventListener("DOMContentLoaded", async function () {
    // HTML-dəki kontainer elementlərini seçirik
    const containerWrapper = document.querySelector(".main_col_body_containers");
    const containersCountSpan = document.querySelector(".containers_count");

    // Kontainerləri serverdən gətiririk
    async function fetchContainers() {
        try {
            const response = await fetch("http://72.60.37.53:9110/get-containers");
            if (!response.ok) throw new Error("Failed to fetch containers");
            const containers = await response.json();
            displayContainers(containers);
            // Kontainerlərin sayını span-ə yazırıq
            containersCountSpan.textContent = containers.length;
        } catch (error) {
            console.error("❌ Error loading containers:", error);
            containerWrapper.innerHTML = `<p style="color: red; text-align: center;">Error loading containers!</p>`;
        }
    }

    // Kontainer məlumatlarını HTML-də göstəririk
    function displayContainers(containers) {
        containerWrapper.innerHTML = "";
        containers.forEach(container => {
            // products_in_container dəyərini ul içində li-lərə çeviririk
            let productsHTML = "0";
            if (container.products_in_container) {
                const products = container.products_in_container
                    .split(',')
                    .map(item => item.trim())
                    .filter(item => item.length > 0);
                if (products.length > 0) {
                    productsHTML = "<ul>";
                    products.forEach(product => {
                        productsHTML += `<li>${product}</li>`;
                    });
                    productsHTML += "</ul>";
                }
            }

            const containerRow = document.createElement("div");
            containerRow.classList.add("main_col_body_row");
            containerRow.innerHTML = `
          <div class="main_col_body_row_left">
            <div class="main_col_body_row_circle">
              <span>K</span>
            </div>
            <div class="main_col_body_row_text">
              <h3>Konteyner nömrəsi: ${container.container_number || "No Product"} <br/> Gəldiyi şəhər: ${container.origin || "Unknown"}</h3>
              <div class="containers_product_list">${productsHTML}</div>
            </div>
          </div>
        `;
            containerWrapper.appendChild(containerRow);
        });
    }

    // Funksiyanı işə salırıq
    fetchContainers();
});




document.addEventListener("DOMContentLoaded", function () {
    const containerButton = document.querySelector(".konterner_button");
    const containerMenu = containerButton.nextElementSibling; // `.konterner_button`-ın içindəki `ul`

    // İlk olaraq menyunu gizlədək
    containerMenu.style.display = "none";

    containerButton.addEventListener("click", function () {
        if (containerMenu.style.display === "none") {
            containerMenu.style.display = "block";
        } else {
            containerMenu.style.display = "none";
        }
    });
});






// 🟢 **Modal Mesaj Göstərmək üçün Funksiya**
function showModalMessage(message) {
    const modal = document.getElementById("errorModal");
    const messageBox = document.getElementById("modal-message");
    messageBox.innerText = message;
    modal.style.display = "block";

    document.querySelector(".close-modal").onclick = function () {
        modal.style.display = "none";
    };

    window.onclick = function (event) {
        if (event.target == modal) {
            modal.style.display = "none";
        }
    };
}


