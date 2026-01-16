# Shop Quần Áo (demo)

Web bán quần áo demo theo mô hình client (HTML/CSS/JS) + server Node.js (Express) lưu dữ liệu bằng file JSON.

## Tính năng chính

Khách hàng
- Xem danh sách sản phẩm
- Xem chi tiết sản phẩm
- Chọn size (S/M/L) và màu (đen/trắng) khi thêm vào giỏ
- Giỏ hàng: tăng/giảm/xóa sản phẩm theo từng biến thể size+màu
- Thanh toán: nhập họ tên, số điện thoại (10 chữ số), địa chỉ
- Tạo đơn hàng, sinh mã đơn 6 chữ số
- Tra cứu đơn theo mã 6 chữ số

Admin
- Đăng nhập tài khoản admin để truy cập trang quản trị
- Quản lý sản phẩm (thêm/sửa/xóa)
- Quản lý đơn hàng: xem danh sách, đổi trạng thái (new/shipping/done/cancel)
- Dashboard: thống kê đơn theo trạng thái, doanh thu đơn hoàn thành, top sản phẩm bán chạy
- Reset demo (xóa đơn hàng, giữ sản phẩm)

## Công nghệ sử dụng

- Frontend: HTML, CSS, JavaScript (vanilla)
- Backend: Node.js, Express
- Lưu trữ: file server/data.json
- Session đăng nhập: express-session (cookie)

## Cấu trúc thư mục

- client/
  - index.html: trang chủ
  - product.html + product.js: trang chi tiết sản phẩm
  - cart.html + cart.js: giỏ hàng
  - checkout.html + checkout.js: thanh toán
  - track.html (hoặc trang tra cứu) + file JS tương ứng: tra cứu đơn
  - admin.html: quản lý sản phẩm
  - admin-orders.html + admin-orders.js: quản lý đơn hàng
  - admin-dashboard.html + admin-dashboard.js: dashboard
  - styles.css: giao diện
  - cart-lib.js: thư viện giỏ hàng (localStorage)
  - login.html/register.html + login.js/register.js: đăng nhập/đăng ký
- server/
  - index.js: server Express
  - data.json: dữ liệu (products, orders, users)

## Yêu cầu môi trường

- Node.js (khuyến nghị LTS)
- npm (đi kèm Node)
- Git (nếu muốn push lên GitHub)

Kiểm tra:
- node -v
- npm -v
- git --version

## Cài đặt và chạy dự án

Bước 1: cài dependencies cho server
- Mở terminal tại thư mục server/:

Windows (PowerShell)
- cd "C:\Users\Admin\Desktop\shop qao\server"
- npm install

macOS (Terminal)
- cd ~/Desktop/shop-qao/server
- npm install

Bước 2: chạy server
- node index.js

Bước 3: mở trình duyệt
- Trang shop: http://localhost:3000/
- Đăng nhập: http://localhost:3000/login.html

## Tài khoản admin mặc định

- username: admin
- password: admin123

Nếu đã từng có admin cũ trong server/data.json thì mật khẩu có thể khác. Có thể xóa user admin trong data.json để server tự tạo lại admin mặc định (khi restart).

## Luồng đặt hàng nhanh để test

1) Đăng nhập bằng tài khoản khách (hoặc đăng ký)
2) Vào trang chủ -> chọn sản phẩm -> vào chi tiết sản phẩm
3) Chọn size + màu -> Thêm vào giỏ
4) Vào giỏ hàng -> Thanh toán -> nhập thông tin
5) Đặt hàng -> nhận mã đơn 6 chữ số
6) Vào admin để kiểm tra đơn và đổi trạng thái

## Trạng thái đơn hàng

- new: Mới
- shipping: Đang giao
- done: Hoàn thành
- cancel: Hủy

Dashboard tính doanh thu theo các đơn có trạng thái done.

## Dữ liệu size/màu trong đơn hàng

Trong server/data.json, mỗi item của đơn sẽ có:
- product_id, name, price, qty
- size: S/M/L
- color: black/white

## API (tham khảo)

Auth
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET  /api/auth/me

Products
- GET  /api/products
- GET  /api/products/:id
- POST /api/products (admin)
- PUT  /api/products/:id (admin)
- DELETE /api/products/:id (admin)

Orders
- POST /api/orders (khách)
- GET  /api/orders/:id (tra cứu theo mã đơn)
- GET  /api/orders (admin)
- PUT  /api/orders/:id/status (admin)

Stats (admin)
- GET /api/stats
- POST /api/reset-demo
