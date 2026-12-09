# YUKITECH – Website TMĐT thiết bị ngoại vi máy tính

Website bán chuột, bàn phím cơ, tai nghe và màn hình, kèm **công cụ so sánh thông số** và **trợ lý tư vấn SmartChoice**.
Giao diện dựng theo bộ thiết kế Figma của dự án, chức năng bám theo Function List F01–F24.

- **Next.js 16** (App Router, Server Components, Server Actions) + **React 19** + **Tailwind CSS 4**
- **SQLite** (better-sqlite3) chạy cùng web: không cần cài DB server. File DB tự tạo và tự nạp dữ liệu mẫu ở lần chạy đầu tiên.

## Chạy dự án

Yêu cầu **Node.js 22 LTS** (kèm npm), xem file `.nvmrc`. Không cần cài thêm hệ quản trị CSDL.

> Nên dùng đúng Node 22 LTS. Với Node quá mới (ví dụ 26), `better-sqlite3` có thể chưa có bản dựng sẵn, nên `npm install` sẽ phải tự biên dịch.
> Khi đó máy cần Python 3 và Visual Studio Build Tools (Windows), nếu thiếu sẽ báo lỗi `gyp ERR! find Python`.

```bash
npm install
npm run dev          # http://localhost:3000
```

Bản production:

```bash
npm run build
npm start            # http://localhost:3000
```

| Lệnh | Tác dụng |
| --- | --- |
| `npm run db:reset` | Xóa `data/yukitech.db` để tạo lại dữ liệu mẫu ở lần khởi động sau (dừng server trước) |
| `npm run db:reset -- --all` | Xóa cả DB và ảnh người dùng đã tải lên (`data/uploads`) |
| `npm run typecheck` | Kiểm tra TypeScript |

## Tài khoản demo

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản trị viên | `admin@yukitech.vn` | `Admin@123` |
| Khách hàng | `khach@yukitech.vn` | `Khach@123` |

Trang quản trị: `/admin` (đăng nhập tại `/admin/dang-nhap`). Có thêm 7 tài khoản khách mẫu, cùng mật khẩu `Khach@123`.

## Dữ liệu mẫu

- 4 danh mục, 15 thương hiệu, 24 sản phẩm có đủ thông số kỹ thuật theo từng nhóm thiết bị
- 56 đơn hàng trải trong 60 ngày (để dashboard có số liệu), đánh giá có cả trạng thái đã duyệt và chờ duyệt
- Kịch bản tư vấn 4 bước với trọng số tiêu chí cho từng loại thiết bị

## Cấu hình (tùy chọn)

Sao chép `.env.example` thành `.env.local` để đổi:

- `DATABASE_PATH`: vị trí file SQLite
- `BANK_BIN`, `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER`: tài khoản nhận chuyển khoản dùng để sinh mã VietQR
- `INSECURE_COOKIES=1`: khi chạy `npm start` qua HTTP trên địa chỉ khác `localhost`

## Đối chiếu Function List

| Mã | Chức năng | Đường dẫn |
| --- | --- | --- |
| F01 | Đăng ký | `/dang-ky` |
| F02 | Đăng nhập / đăng xuất, phân quyền | `/dang-nhap`, `/admin/dang-nhap` |
| F03 | Hồ sơ cá nhân, đổi mật khẩu | `/tai-khoan` |
| F04 | Quản lý người dùng (khóa / mở khóa, vai trò) | `/admin/nguoi-dung` |
| F05 | Duyệt danh mục | `/danh-muc/[slug]`, `/san-pham` |
| F06 | Quản lý danh mục & thương hiệu | `/admin/danh-muc` |
| F07 | Quản lý sản phẩm (ảnh, giá, tồn kho) | `/admin/san-pham` |
| F08 | Cấu hình cấu trúc thông số theo nhóm thiết bị | `/admin/thong-so` |
| F09 | Tìm kiếm từ khóa (gợi ý tức thì, phím tắt ⌘K) | ô tìm kiếm trên header, `/san-pham?q=` |
| F10 | Lọc đa tiêu chí (giá, hãng, thông số riêng) | trang danh mục |
| F11 | Bảng thông số + tooltip giải thích thuật ngữ | `/san-pham/[slug]` |
| F12 | Thêm/bớt so sánh 2–4 sản phẩm cùng loại, thanh nổi | nút so sánh trên thẻ sản phẩm |
| F13 | Bảng so sánh, tiêu đề cố định khi cuộn | `/so-sanh` |
| F14 | Tô sáng điểm khác, lọc “chỉ điểm khác nhau” | `/so-sanh?diff=1` |
| F15 | Wizard tư vấn 4 bước | `/tu-van/bat-dau` |
| F16 | Chấm điểm theo trọng số, Top 3 kèm lý do và lưu ý | `/tu-van/ket-qua` |
| F17 | Quản lý kịch bản tư vấn | `/admin/tu-van` |
| F18 | Tổng quan đánh giá (điểm TB, phân bố, ưu/nhược) | tab đánh giá trên trang sản phẩm |
| F19 | Lọc/sắp xếp đánh giá (sao, có ảnh, hữu ích) | tab đánh giá trên trang sản phẩm |
| F20 | Viết đánh giá kèm ảnh | `/san-pham/[slug]/danh-gia/viet` |
| F21 | Kiểm duyệt đánh giá (duyệt / ẩn / phản hồi) | `/admin/danh-gia` |
| F22 | Giỏ hàng | `/gio-hang` |
| F23 | Thanh toán (địa chỉ, COD / chuyển khoản VietQR) | `/thanh-toan` |
| F24 | Quản lý đơn hàng, cập nhật trạng thái | `/admin/don-hang` |

Ngoài ra: dashboard quản trị (`/admin`), lịch sử đơn và hủy đơn của khách (`/tai-khoan/don-hang`), tra cứu đơn không cần đăng nhập (`/tra-cuu-don-hang`), trang hỗ trợ (`/ho-tro`).

## Cấu trúc thư mục

```
app/(shop)/        Các trang khách hàng
app/admin/         Trang quản trị (nhóm (panel) được bảo vệ bằng quyền admin)
app/actions/       Server Actions: auth, shop (giỏ, so sánh, đặt hàng, đánh giá), admin
components/        Component giao diện dùng chung
lib/db.ts          Kết nối SQLite + lược đồ bảng
lib/seed.ts        Dữ liệu mẫu
lib/catalog.ts     Truy vấn sản phẩm, bộ lọc, đánh giá
lib/advisor.ts     Thuật toán tư vấn SmartChoice
data/              File DB và ảnh tải lên (không đưa lên git)
```

## Thuật toán SmartChoice

Mỗi lựa chọn trong wizard mang bộ tiêu chí dạng `tag:trọng_số` (ví dụ `gaming:3, lightweight:2`). Mỗi sản phẩm được gắn các tag.

**Điểm phù hợp = 65% mức khớp tiêu chí (mục đích + tối đa 3 ưu tiên) + 35% mức khớp ngân sách.**

Hệ thống chỉ đề xuất sản phẩm đạt từ 70% trở lên, lấy Top 3 kèm lý do và lưu ý. Nếu không có sản phẩm nào đạt ngưỡng, hệ thống hiển thị 3 sản phẩm gần nhất kèm gợi ý điều chỉnh tiêu chí.
