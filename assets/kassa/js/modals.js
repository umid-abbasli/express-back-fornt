// modals.js
export function openContactModal(data) {
    document.getElementById("contactName").textContent = data.istifadeci_adi || "–";
    document.getElementById("contactPhone").textContent = data.telefon || "–";
    document.getElementById("contactPhone1").textContent = data.telefon_1 || "–";
    document.getElementById("contactPhone2").textContent = data.telefon_2 || "–";
    document.getElementById("contactHome").textContent = data.ev_telefonu || "–";
  
    document.getElementById("contactModal").style.display = "block";
  }
  
  export function closeContactModal() {
    document.getElementById("contactModal").style.display = "none";
  }
      