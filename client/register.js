function normalizePhone(p) {
  return String(p || "").replace(/\D/g, "");
}

async function register() {
  const msg = document.getElementById("msg");
  msg.textContent = "";

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  const phone = normalizePhone(document.getElementById("phone").value);

  if (!username || !password || !phone) {
    msg.textContent = "Nhập đủ username, password, số điện thoại.";
    return;
  }

  if (!/^\d{10}$/.test(phone)) {
    msg.textContent = "Số điện thoại không hợp lệ (phải đúng 10 chữ số).";
    return;
  }

  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, phone })
  });

  const data = await res.json();
  if (!res.ok) {
    msg.textContent = data.message || "Đăng ký thất bại";
    return;
  }

  alert("Đăng ký thành công! Mời đăng nhập.");
  window.location.href = "/login.html";
}

document.getElementById("btnRegister").addEventListener("click", register);
