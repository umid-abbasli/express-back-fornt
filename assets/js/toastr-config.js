// Toastr конфигурация для всего проекта
if (typeof toastr !== 'undefined') {
  toastr.options = {
    "closeButton": true,
    "debug": false,
    "newestOnTop": true,
    "progressBar": true,
    "positionClass": "toast-top-right",
    "preventDuplicates": false,
    "onclick": null,
    "showDuration": "300",
    "hideDuration": "1000",
    "timeOut": "5000",
    "extendedTimeOut": "1000",
    "showEasing": "swing",
    "hideEasing": "linear",
    "showMethod": "fadeIn",
    "hideMethod": "fadeOut"
  };
}

// Функции-помощники для toastr
function showSuccess(message, title = '') {
  if (typeof toastr !== 'undefined') {
    toastr.success(message, title);
  } else {
    alert('✅ ' + message);
  }
}

function showError(message, title = '') {
  if (typeof toastr !== 'undefined') {
    toastr.error(message, title);
  } else {
    alert('❌ ' + message);
  }
}

function showWarning(message, title = '') {
  if (typeof toastr !== 'undefined') {
    toastr.warning(message, title);
  } else {
    alert('⚠️ ' + message);
  }
}

function showInfo(message, title = '') {
  if (typeof toastr !== 'undefined') {
    toastr.info(message, title);
  } else {
    alert('ℹ️ ' + message);
  }
}
