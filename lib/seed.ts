import type Database from "better-sqlite3";
import { hashPassword } from "./password";

/* ------------------------------------------------------------------ */
/* Dữ liệu mẫu cho YUKITECH – được nạp tự động khi DB còn trống.       */
/* ------------------------------------------------------------------ */

type SpecDef = {
  key: string;
  label: string;
  group: string;
  unit?: string;
  tooltip?: string;
  type?: "text" | "number";
  filterable?: boolean;
  rule?: "none" | "higher" | "lower";
};

const CATEGORIES = [
  { slug: "chuot", name: "Chuột", icon: "mouse", description: "Chuột gaming siêu nhẹ, chuột công thái học cho văn phòng." },
  { slug: "ban-phim", name: "Bàn phím cơ", icon: "keyboard", description: "Bàn phím cơ custom, gasket mount, hot-swap và switch từ tính." },
  { slug: "tai-nghe", name: "Tai nghe", icon: "headphones", description: "Tai nghe gaming, Hi-Res, chống ồn chủ động." },
  { slug: "man-hinh", name: "Màn hình", icon: "monitor", description: "Màn hình gaming tần số quét cao và màn hình đồ họa chuẩn màu." },
];

const SPECS: Record<string, SpecDef[]> = {
  chuot: [
    { key: "weight", label: "Trọng lượng", group: "Kích thước & Trọng lượng", unit: "g", type: "number", rule: "lower", tooltip: "Chuột dưới 60g giúp vẩy nhanh và giảm mỏi cổ tay khi chơi FPS trong thời gian dài." },
    { key: "dimensions", label: "Kích thước (D × R × C)", group: "Kích thước & Trọng lượng" },
    { key: "shape", label: "Kiểu dáng", group: "Kích thước & Trọng lượng", filterable: true, tooltip: "Đối xứng: dùng được cả hai tay, hợp kiểu cầm claw/fingertip. Công thái học: ôm theo lòng bàn tay phải, hợp kiểu cầm palm." },
    { key: "hand_size", label: "Cỡ tay phù hợp", group: "Kích thước & Trọng lượng", tooltip: "Đo từ cổ tay tới đầu ngón giữa. Chọn đúng cỡ giúp cầm chắc và không mỏi." },
    { key: "sensor", label: "Cảm biến", group: "Cảm biến", tooltip: "Cảm biến quang học quyết định độ chính xác khi di chuyển. Dòng PixArt PAW3395/3950 và HERO 2 đều không có hiện tượng tăng tốc ảo." },
    { key: "dpi", label: "DPI tối đa", group: "Cảm biến", type: "number", rule: "higher", tooltip: "DPI (Dots Per Inch): số điểm con trỏ di chuyển khi chuột đi 1 inch. Game thủ FPS thường chỉ dùng 400–1600 DPI." },
    { key: "polling", label: "Tần số phản hồi (Polling)", group: "Cảm biến", unit: "Hz", type: "number", filterable: true, rule: "higher", tooltip: "Polling rate: số lần chuột báo vị trí về máy tính mỗi giây. 1000Hz = 1ms, 4000Hz = 0,25ms, 8000Hz = 0,125ms độ trễ." },
    { key: "switch", label: "Switch nút bấm", group: "Switch & Kết nối", tooltip: "Switch quang học dùng ánh sáng để nhận lệnh nên không bị lỗi double-click theo thời gian như switch cơ." },
    { key: "connection", label: "Kết nối", group: "Switch & Kết nối", filterable: true },
    { key: "battery", label: "Thời lượng pin", group: "Switch & Kết nối", unit: "giờ", type: "number", rule: "higher" },
  ],
  "ban-phim": [
    { key: "layout", label: "Bố cục (Layout)", group: "Thiết kế", filterable: true, tooltip: "60%: bỏ hàng F và cụm điều hướng. 75%: giữ hàng F, bỏ numpad. TKL: bỏ numpad. Fullsize: đầy đủ phím số." },
    { key: "mount", label: "Cấu trúc Mount", group: "Thiết kế", tooltip: "Gasket mount: plate đặt trên đệm cao su, gõ êm và nảy hơn. Tray mount: bắt vít trực tiếp, cảm giác cứng hơn." },
    { key: "case", label: "Chất liệu vỏ", group: "Thiết kế" },
    { key: "weight", label: "Trọng lượng", group: "Thiết kế", unit: "g", type: "number" },
    { key: "dimensions", label: "Kích thước", group: "Thiết kế" },
    { key: "switch", label: "Switch", group: "Switch", tooltip: "Tên switch đi kèm. Lực nhấn và hành trình quyết định cảm giác gõ." },
    { key: "switch_type", label: "Loại switch", group: "Switch", filterable: true, tooltip: "Linear: trơn mượt từ trên xuống. Tactile: có khấc phản hồi. Clicky: có tiếng click. Magnetic (Hall Effect): chỉnh được điểm nhận phím, hỗ trợ Rapid Trigger." },
    { key: "hotswap", label: "Hot-swap", group: "Switch", filterable: true, tooltip: "Hot-swap: rút và thay switch trực tiếp, không cần hàn mạch." },
    { key: "connection", label: "Kết nối", group: "Kết nối & Pin", filterable: true, tooltip: "Tri-mode: dùng được 2.4GHz, Bluetooth và cáp Type-C." },
    { key: "battery", label: "Dung lượng pin", group: "Kết nối & Pin", unit: "mAh", type: "number", rule: "higher" },
    { key: "software", label: "Phần mềm Keymap", group: "Kết nối & Pin", tooltip: "QMK/VIA: phần mềm mã nguồn mở, cho phép đổi chức năng từng phím trực tiếp trên trình duyệt." },
  ],
  "tai-nghe": [
    { key: "form", label: "Kiểu tai nghe", group: "Thiết kế", filterable: true },
    { key: "weight", label: "Trọng lượng", group: "Thiết kế", unit: "g", type: "number", rule: "lower" },
    { key: "mic", label: "Micro", group: "Thiết kế" },
    { key: "driver", label: "Kích thước driver", group: "Âm thanh", unit: "mm", type: "number", tooltip: "Driver là màng loa. Kích thước lớn chưa chắc hay hơn; chất liệu màng và tinh chỉnh quan trọng hơn." },
    { key: "freq", label: "Dải tần", group: "Âm thanh", tooltip: "Tai người nghe được khoảng 20Hz – 20kHz. Dải tần rộng hơn (40kHz) là yêu cầu của chuẩn Hi-Res Audio." },
    { key: "codec", label: "Codec / Chuẩn kết nối âm thanh", group: "Âm thanh", tooltip: "LDAC truyền tối đa 990kbps, chất lượng gần lossless. AAC tối ưu cho iPhone. 2.4GHz cho độ trễ thấp khi chơi game." },
    { key: "anc", label: "Chống ồn chủ động (ANC)", group: "Âm thanh", filterable: true, tooltip: "ANC dùng micro thu tiếng ồn bên ngoài và phát sóng âm ngược pha để triệt tiêu, hiệu quả với tiếng động cơ, điều hòa." },
    { key: "connection", label: "Kết nối", group: "Kết nối & Pin", filterable: true },
    { key: "battery", label: "Thời lượng pin", group: "Kết nối & Pin", unit: "giờ", type: "number", rule: "higher" },
    { key: "latency", label: "Độ trễ không dây", group: "Kết nối & Pin", unit: "ms", type: "number", rule: "lower", tooltip: "Độ trễ dưới 40ms gần như không cảm nhận được khi chơi game." },
  ],
  "man-hinh": [
    { key: "size", label: "Kích thước", group: "Hiển thị", unit: "inch", type: "number", filterable: true },
    { key: "resolution", label: "Độ phân giải", group: "Hiển thị", filterable: true, tooltip: "Full HD 1920×1080, 2K QHD 2560×1440, 4K UHD 3840×2160. Màn 27 inch nên dùng tối thiểu 2K." },
    { key: "panel", label: "Tấm nền", group: "Hiển thị", filterable: true, tooltip: "IPS: màu chuẩn, góc nhìn rộng. VA: tương phản cao. OLED: màu đen tuyệt đối, phản hồi gần như tức thì." },
    { key: "refresh", label: "Tần số quét", group: "Hiển thị", unit: "Hz", type: "number", filterable: true, rule: "higher", tooltip: "Số khung hình màn hình hiển thị mỗi giây. 144Hz trở lên giúp chuyển động mượt rõ rệt khi chơi game." },
    { key: "response", label: "Thời gian phản hồi (GtG)", group: "Hiển thị", unit: "ms", type: "number", rule: "lower", tooltip: "GtG (Gray-to-Gray): thời gian điểm ảnh đổi màu. Càng thấp càng ít bóng mờ." },
    { key: "color", label: "Độ phủ màu", group: "Hiển thị", tooltip: "DCI-P3 là dải màu điện ảnh, rộng hơn sRGB khoảng 25%. ΔE < 2 nghĩa là sai lệch màu mắt thường khó nhận ra." },
    { key: "hdr", label: "HDR", group: "Hiển thị", tooltip: "Chuẩn VESA DisplayHDR: HDR400 là mức cơ bản, HDR True Black dành cho OLED." },
    { key: "ports", label: "Cổng kết nối", group: "Kết nối & Công thái học" },
    { key: "stand", label: "Chân đế", group: "Kết nối & Công thái học" },
    { key: "vesa", label: "Chuẩn treo VESA", group: "Kết nối & Công thái học" },
  ],
};

const BRANDS = [
  ["yukitech", "YUKITECH", "Việt Nam"],
  ["logitech", "Logitech", "Thụy Sĩ"],
  ["razer", "Razer", "Singapore"],
  ["lamzu", "Lamzu", "Trung Quốc"],
  ["keychron", "Keychron", "Hồng Kông"],
  ["wooting", "Wooting", "Hà Lan"],
  ["akko", "Akko", "Trung Quốc"],
  ["wobkey", "Wobkey", "Trung Quốc"],
  ["sony", "Sony", "Nhật Bản"],
  ["steelseries", "SteelSeries", "Đan Mạch"],
  ["hyperx", "HyperX", "Mỹ"],
  ["asus", "ASUS", "Đài Loan"],
  ["lg", "LG", "Hàn Quốc"],
  ["dell", "Dell", "Mỹ"],
  ["samsung", "Samsung", "Hàn Quốc"],
] as const;

type SeedProduct = {
  slug: string;
  name: string;
  cat: string;
  brand: string;
  model: string;
  short: string;
  price: number;
  cmp?: number;
  stock: number;
  image: string;
  badge?: string;
  featured?: boolean;
  specs: Record<string, string | number>;
  tags: string[];
  pros: string[];
  cons: string[];
};

const P = "/images/products/";

const PRODUCTS: SeedProduct[] = [
  // ---------------------------------------------------------------- Chuột
  {
    slug: "yukitech-apex-wireless-4k", name: "Chuột YUKITECH Apex Wireless 4K", cat: "chuot", brand: "yukitech", model: "Apex 4K Frost White",
    short: "Cảm biến PixArt PAW3395, 49g siêu nhẹ, polling 4000Hz kèm dongle, switch quang học chống double-click.",
    price: 1490000, cmp: 1890000, stock: 42, image: P + "apex-wireless-4k.png", badge: "Bán chạy", featured: true,
    specs: { weight: 49, dimensions: "118.5 × 61 × 38 mm", shape: "Đối xứng", hand_size: "17 – 19 cm", sensor: "PixArt PAW3395", dpi: 26000, polling: 4000, switch: "Optical Omron Gen 3", connection: "Không dây", battery: 90 },
    tags: ["gaming", "fps", "wireless", "lightweight", "claw", "medium_hand", "small_hand"],
    pros: ["Trọng lượng 49g đứng đầu phân khúc dưới 1,5 triệu", "Polling 4000Hz kèm sẵn dongle, không cần mua thêm", "Switch quang học không lo double-click"],
    cons: ["Pin 90 giờ ở 1000Hz, giảm còn khoảng 25 giờ khi bật 4000Hz", "Bàn tay trên 19cm cầm palm sẽ hơi nhỏ"],
  },
  {
    slug: "logitech-g-pro-x-superlight-2", name: "Chuột Logitech G Pro X Superlight 2", cat: "chuot", brand: "logitech", model: "910-006630",
    short: "Huyền thoại eSports thế hệ 2: cảm biến HERO 2 32K, 60g, polling 8000Hz, switch hybrid LIGHTFORCE.",
    price: 3290000, cmp: 3690000, stock: 18, image: P + "mouse-black.svg", badge: "Pro Choice",
    specs: { weight: 60, dimensions: "125 × 63.5 × 40 mm", shape: "Đối xứng", hand_size: "18 – 20 cm", sensor: "HERO 2", dpi: 32000, polling: 8000, switch: "LIGHTFORCE hybrid", connection: "Không dây", battery: 95 },
    tags: ["gaming", "fps", "wireless", "lightweight", "premium", "large_hand", "medium_hand", "long_battery"],
    pros: ["Form đối xứng an toàn, hợp hầu hết cỡ tay", "Pin 95 giờ rất bền", "Phần mềm G HUB ổn định"],
    cons: ["Giá cao", "Feet chuột mặc định hơi chậm trên pad speed"],
  },
  {
    slug: "razer-viper-v3-pro", name: "Chuột Razer Viper V3 Pro", cat: "chuot", brand: "razer", model: "RZ01-05120100",
    short: "Chuột đối xứng 54g của các tuyển thủ Valorant/CS2, cảm biến Focus Pro 35K Gen-2, 8000Hz.",
    price: 3990000, cmp: 4290000, stock: 9, image: P + "mouse-green.svg",
    specs: { weight: 54, dimensions: "127.1 × 63.9 × 39.9 mm", shape: "Đối xứng", hand_size: "18 – 21 cm", sensor: "Focus Pro 35K Gen-2", dpi: 35000, polling: 8000, switch: "Optical Gen-3", connection: "Không dây", battery: 95 },
    tags: ["gaming", "fps", "wireless", "lightweight", "premium", "large_hand", "long_battery"],
    pros: ["Cảm biến hàng đầu, bám mặt pad rất tốt", "Thân dài hợp tay lớn", "Pin 95 giờ"],
    cons: ["Giá cao nhất phân khúc", "Tay dưới 17cm sẽ khó với nút bên"],
  },
  {
    slug: "lamzu-maya-4k", name: "Chuột Lamzu Maya 4K", cat: "chuot", brand: "lamzu", model: "Maya 4K Charcoal",
    short: "Chuột 45g dành cho tay nhỏ và kiểu cầm claw, cảm biến PAW3950, polling 4000Hz.",
    price: 2450000, stock: 14, image: P + "mouse-pink.svg",
    specs: { weight: 45, dimensions: "119 × 62 × 38 mm", shape: "Đối xứng", hand_size: "16.5 – 18.5 cm", sensor: "PixArt PAW3950", dpi: 30000, polling: 4000, switch: "Huano Blue Shell Pink Dot", connection: "Không dây", battery: 80 },
    tags: ["gaming", "fps", "wireless", "lightweight", "small_hand", "claw"],
    pros: ["Rất nhẹ chỉ 45g", "Form gù sau hợp claw grip", "Chất lượng hoàn thiện tốt"],
    cons: ["Switch cơ, có thể double-click sau thời gian dài", "Không hợp tay lớn"],
  },
  {
    slug: "logitech-mx-master-3s", name: "Chuột Logitech MX Master 3S", cat: "chuot", brand: "logitech", model: "910-006561",
    short: "Chuột công thái học cho dân văn phòng và đồ họa: click êm, cuộn MagSpeed, kết nối 3 thiết bị.",
    price: 2290000, cmp: 2590000, stock: 30, image: P + "mouse-grey.svg", badge: "Văn phòng",
    specs: { weight: 141, dimensions: "124.9 × 84.3 × 51 mm", shape: "Công thái học", hand_size: "18 – 21 cm", sensor: "Darkfield 8K", dpi: 8000, polling: 125, switch: "Quiet Click", connection: "Không dây", battery: 1680 },
    tags: ["office", "design", "wireless", "ergonomic", "quiet", "multi_device", "long_battery", "large_hand"],
    pros: ["Click gần như không tiếng", "Con lăn MagSpeed cuộn 1.000 dòng/giây", "Pin khoảng 70 ngày"],
    cons: ["Nặng, không phù hợp chơi game", "Chỉ dành cho tay phải"],
  },
  {
    slug: "yukitech-air-mesh-58", name: "Chuột YUKITECH Air Mesh 58 (Có dây)", cat: "chuot", brand: "yukitech", model: "AM58 White",
    short: "Chuột gaming có dây giá tốt, vỏ tổ ong 58g, cảm biến PAW3311, LED RGB.",
    price: 490000, cmp: 650000, stock: 120, image: P + "mesh-white-mouse.png", badge: "Giá tốt",
    specs: { weight: 58, dimensions: "120 × 63 × 37 mm", shape: "Đối xứng", hand_size: "16 – 19 cm", sensor: "PixArt PAW3311", dpi: 12000, polling: 1000, switch: "Huano 20M", connection: "Có dây" },
    tags: ["gaming", "study", "budget", "lightweight", "rgb", "medium_hand", "small_hand"],
    pros: ["Giá dưới 500 nghìn", "Cáp paracord mềm", "Nhẹ, dễ làm quen"],
    cons: ["Vỏ lỗ dễ bám bụi", "Không có kết nối không dây"],
  },
  // ---------------------------------------------------------------- Bàn phím
  {
    slug: "yukitech-flow75-gasket", name: "Bàn phím cơ YUKITECH Flow75 Gasket Mount", cat: "ban-phim", brand: "yukitech", model: "Flow75 Aluminum",
    short: "Bàn phím 75% gasket mount, foam 5 lớp, switch Silent Peach gõ êm, kết nối Tri-mode, pin 4000mAh.",
    price: 2150000, cmp: 2490000, stock: 35, image: P + "keyboard-white.svg", badge: "Best Value", featured: true,
    specs: { layout: "75%", mount: "Gasket Mount", case: "Nhôm CNC + nhựa ABS", weight: 1650, dimensions: "328 × 142 × 38 mm", switch: "Outemu Silent Peach v3", switch_type: "Linear", hotswap: "Có", connection: "Tri-mode (2.4G / BT 5.1 / Type-C)", battery: 4000, software: "YUKITECH Hub" },
    tags: ["office", "gaming", "quiet", "hotswap", "wireless", "multi_device", "typing", "study"],
    pros: ["Gõ siêu êm, hợp văn phòng", "Giá tốt nhất phân khúc gasket 75%", "Hot-swap 5 pin"],
    cons: ["Vỏ đáy bằng nhựa ABS", "Phần mềm chưa hỗ trợ macOS đầy đủ"],
  },
  {
    slug: "keychron-q1-pro", name: "Bàn phím cơ Keychron Q1 Pro QMK/VIA", cat: "ban-phim", brand: "keychron", model: "Q1 Pro Carbon Black",
    short: "Vỏ nhôm CNC nguyên khối, double-gasket, núm xoay, hỗ trợ QMK/VIA không dây.",
    price: 4490000, stock: 11, image: P + "keyboard-grey.svg",
    specs: { layout: "75%", mount: "Double-Gasket", case: "Nhôm CNC nguyên khối", weight: 1730, dimensions: "327.5 × 145 × 35.8 mm", switch: "Keychron K Pro Banana", switch_type: "Tactile", hotswap: "Có", connection: "Bluetooth 5.1 / Type-C", battery: 4000, software: "QMK / VIA" },
    tags: ["office", "design", "typing", "premium", "hotswap", "wireless", "multi_device"],
    pros: ["Khung nhôm chắc chắn, gõ đầm tay", "QMK/VIA tùy biến sâu", "Có núm xoay âm lượng"],
    cons: ["Nặng 1,73kg", "Không có kết nối 2.4GHz"],
  },
  {
    slug: "wooting-60he-plus", name: "Bàn phím Wooting 60HE+ Hall Effect", cat: "ban-phim", brand: "wooting", model: "60HE+ Module",
    short: "Switch từ tính Lekker, Rapid Trigger chỉnh điểm nhận phím 0.1mm, vũ khí của game thủ FPS.",
    price: 4890000, stock: 7, image: P + "keyboard-black.svg", badge: "eSports",
    specs: { layout: "60%", mount: "Tray mount", case: "Nhựa ABS", weight: 605, dimensions: "302 × 105 × 37 mm", switch: "Lekker L60 V2 (Hall Effect)", switch_type: "Magnetic", hotswap: "Có", connection: "Có dây (Type-C)", software: "Wootility" },
    tags: ["gaming", "fps", "rapid_trigger", "premium", "portable", "rgb", "hotswap"],
    pros: ["Rapid Trigger nhạy nhất thị trường", "Gọn nhẹ, nhiều chỗ để vẩy chuột", "Phần mềm Wootility rất mạnh"],
    cons: ["Chỉ có dây", "Thiếu hàng F, không tiện làm việc"],
  },
  {
    slug: "akko-5075b-plus", name: "Bàn phím cơ Akko 5075B Plus", cat: "ban-phim", brand: "akko", model: "5075B Plus Retro",
    short: "Bàn phím 75% gasket giá mềm, switch Cream Yellow, Tri-mode, núm xoay đa năng.",
    price: 1690000, cmp: 1890000, stock: 46, image: P + "keyboard-retro.svg",
    specs: { layout: "75%", mount: "Gasket Mount", case: "Nhựa ABS", weight: 1100, dimensions: "330 × 140 × 40 mm", switch: "Akko V3 Cream Yellow Pro", switch_type: "Linear", hotswap: "Có", connection: "Tri-mode (2.4G / BT 5.0 / Type-C)", battery: 3600, software: "Akko Cloud" },
    tags: ["office", "study", "budget", "hotswap", "wireless", "rgb", "typing", "multi_device"],
    pros: ["Giá dễ tiếp cận", "Keycap PBT phối màu retro đẹp", "Đủ Tri-mode"],
    cons: ["Phần mềm Akko Cloud khá rối", "Vỏ nhựa"],
  },
  {
    slug: "wobkey-rainy75-pro", name: "Bàn phím cơ Wobkey Rainy75 Pro Full Nhôm", cat: "ban-phim", brand: "wobkey", model: "Rainy75 Pro",
    short: "Vỏ nhôm CNC, pin 7000mAh, switch HMX Violet, âm gõ “marbly” cực nịnh tai.",
    price: 2650000, stock: 20, image: P + "keyboard-blue.svg", badge: "Bán chạy",
    specs: { layout: "75%", mount: "Gasket Mount", case: "Nhôm CNC", weight: 2000, dimensions: "320 × 135 × 34 mm", switch: "HMX Violet Linear", switch_type: "Linear", hotswap: "Có", connection: "Tri-mode (2.4G / BT 5.1 / Type-C)", battery: 7000, software: "VIA Web Configurator" },
    tags: ["office", "typing", "premium", "hotswap", "wireless", "long_battery", "quiet", "multi_device"],
    pros: ["Âm gõ hay, đầm tay", "Pin 7000mAh dùng nhiều tuần", "Vỏ nhôm trong tầm giá"],
    cons: ["Không có núm xoay", "Khá nặng"],
  },
  {
    slug: "logitech-mx-mechanical-mini", name: "Bàn phím Logitech MX Mechanical Mini", cat: "ban-phim", brand: "logitech", model: "920-010782",
    short: "Bàn phím cơ low-profile cho dân văn phòng, Tactile Quiet, kết nối 3 thiết bị qua Bluetooth/Logi Bolt.",
    price: 1990000, cmp: 2490000, stock: 25, image: P + "keyboard-grey.svg",
    specs: { layout: "75%", mount: "Tray mount", case: "Nhôm + nhựa tái chế", weight: 612, dimensions: "312.6 × 131.6 × 26.1 mm", switch: "Tactile Quiet (low-profile)", switch_type: "Tactile", hotswap: "Không", connection: "Bluetooth / Logi Bolt", battery: 1500, software: "Logi Options+" },
    tags: ["office", "quiet", "wireless", "multi_device", "low_profile", "portable", "typing"],
    pros: ["Mỏng, gõ êm", "Chuyển 3 thiết bị bằng 1 phím", "Đèn nền thông minh tự bật"],
    cons: ["Không thay được switch", "Không hợp chơi game"],
  },
  // ---------------------------------------------------------------- Tai nghe
  {
    slug: "yukitech-soundnova-hi-res", name: "Tai nghe YUKITECH SoundNova Hi-Res", cat: "tai-nghe", brand: "yukitech", model: "SoundNova Silver",
    short: "Driver Titanium 40mm, chống ồn Hybrid ANC -40dB, LDAC Hi-Res, micro boom tháo rời, pin 60 giờ.",
    price: 1790000, cmp: 2190000, stock: 28, image: P + "headset-silver.svg", badge: "Mới", featured: true,
    specs: { form: "Over-ear", weight: 265, mic: "Micro boom tháo rời + ENC", driver: 40, freq: "10Hz – 40kHz", codec: "LDAC / AAC / SBC", anc: "Có", connection: "Không dây", battery: 60, latency: 45 },
    tags: ["music", "hifi", "anc", "wireless", "mic", "office", "comfort", "multi_device", "gaming", "study"],
    pros: ["Chống ồn tốt trong tầm giá", "Hỗ trợ LDAC Hi-Res", "Pin 60 giờ, sạc 10 phút dùng 5 giờ"],
    cons: ["Độ trễ Bluetooth 45ms chưa tối ưu cho FPS", "Hộp đựng là túi vải mềm"],
  },
  {
    slug: "sony-wh-1000xm5", name: "Tai nghe Sony WH-1000XM5", cat: "tai-nghe", brand: "sony", model: "WH-1000XM5/B",
    short: "Chuẩn mực chống ồn với 8 micro, bộ xử lý QN1 + V1, âm thanh LDAC, đeo cực nhẹ.",
    price: 7490000, cmp: 8490000, stock: 12, image: P + "headset-black.svg",
    specs: { form: "Over-ear", weight: 250, mic: "8 micro beamforming", driver: 30, freq: "4Hz – 40kHz", codec: "LDAC / AAC / SBC", anc: "Có", connection: "Không dây", battery: 30, latency: 200 },
    tags: ["music", "hifi", "anc", "wireless", "office", "travel", "premium", "comfort", "mic", "multi_device"],
    pros: ["Chống ồn hàng đầu", "Đàm thoại rõ ngay cả nơi đông người", "Đeo lâu không đau tai"],
    cons: ["Không gập gọn được", "Độ trễ cao, không hợp chơi game"],
  },
  {
    slug: "steelseries-arctis-nova-pro-wireless", name: "Tai nghe SteelSeries Arctis Nova Pro Wireless", cat: "tai-nghe", brand: "steelseries", model: "61520",
    short: "Tai nghe gaming đầu bảng: hai viên pin thay nóng, base station DAC, ANC, kết nối song song 2.4G + BT.",
    price: 8990000, stock: 6, image: P + "headset-white.svg",
    specs: { form: "Over-ear", weight: 338, mic: "ClearCast Gen 2 thu gọn", driver: 40, freq: "10Hz – 22kHz", codec: "2.4GHz lossless / Bluetooth", anc: "Có", connection: "Không dây", battery: 44, latency: 20 },
    tags: ["gaming", "anc", "wireless", "mic", "premium", "surround", "multi_device", "comfort"],
    pros: ["Pin thay nóng, không bao giờ hết pin", "Âm thanh vòm 360° Spatial", "Dùng song song PC + điện thoại"],
    cons: ["Giá rất cao", "Hơi nặng"],
  },
  {
    slug: "hyperx-cloud-iii", name: "Tai nghe HyperX Cloud III", cat: "tai-nghe", brand: "hyperx", model: "727A8AA",
    short: "Tai nghe gaming có dây bền bỉ, đệm memory foam, driver 53mm, micro khử ồn tháo rời.",
    price: 1990000, stock: 40, image: P + "headset-red.svg",
    specs: { form: "Over-ear", weight: 310, mic: "Micro tháo rời khử ồn", driver: 53, freq: "10Hz – 21kHz", codec: "USB-C / 3.5mm", anc: "Không", connection: "Có dây" },
    tags: ["gaming", "fps", "mic", "comfort", "surround", "budget", "study"],
    pros: ["Đeo cả ngày vẫn thoải mái", "Micro rõ, giá tốt", "Khung nhôm bền"],
    cons: ["Chỉ có dây", "Âm trầm hơi mỏng"],
  },
  {
    slug: "razer-blackshark-v2-pro", name: "Tai nghe Razer BlackShark V2 Pro (2023)", cat: "tai-nghe", brand: "razer", model: "RZ04-04530100",
    short: "Tai nghe eSports không dây, driver TriForce Titanium 50mm, micro HyperClear băng thông siêu rộng, pin 70 giờ.",
    price: 4290000, cmp: 4690000, stock: 15, image: P + "headset-black.svg", badge: "eSports",
    specs: { form: "Over-ear", weight: 320, mic: "HyperClear Super Wideband", driver: 50, freq: "12Hz – 28kHz", codec: "2.4GHz HyperSpeed / BT 5.2", anc: "Không", connection: "Không dây", battery: 70, latency: 20 },
    tags: ["gaming", "fps", "wireless", "mic", "long_battery", "comfort"],
    pros: ["Nghe tiếng bước chân rất rõ", "Pin 70 giờ", "Micro chất lượng như micro rời"],
    cons: ["Không có ANC", "Thiết kế đơn giản"],
  },
  {
    slug: "sony-wh-ch720n", name: "Tai nghe Sony WH-CH720N", cat: "tai-nghe", brand: "sony", model: "WH-CH720N/W",
    short: "Tai nghe chống ồn nhẹ nhất của Sony (192g), pin 35 giờ, giá dễ tiếp cận cho học sinh, sinh viên.",
    price: 2490000, cmp: 2990000, stock: 33, image: P + "headset-white.svg",
    specs: { form: "Over-ear", weight: 192, mic: "Micro beamforming", driver: 30, freq: "7Hz – 20kHz", codec: "AAC / SBC", anc: "Có", connection: "Không dây", battery: 35, latency: 220 },
    tags: ["study", "office", "anc", "wireless", "budget", "travel", "music", "comfort"],
    pros: ["Rất nhẹ, đeo lâu thoải mái", "Có ANC trong tầm giá", "Kết nối đa điểm"],
    cons: ["Không hỗ trợ LDAC", "Vỏ nhựa"],
  },
  // ---------------------------------------------------------------- Màn hình
  {
    slug: "yukitech-visionpro-27-4k", name: "Màn hình YUKITECH VisionPro 27\" 4K IPS 144Hz", cat: "man-hinh", brand: "yukitech", model: "VP27U144",
    short: "4K 144Hz IPS, 98% DCI-P3, ΔE<2 hiệu chuẩn sẵn, USB-C 90W, chân đế kim loại xoay đa hướng.",
    price: 7890000, cmp: 9490000, stock: 16, image: P + "monitor-blue.svg", badge: "Top 1 đồ họa", featured: true,
    specs: { size: 27, resolution: "4K UHD", panel: "IPS", refresh: 144, response: 1, color: "98% DCI-P3 · ΔE < 2", hdr: "DisplayHDR 400", ports: "HDMI 2.1 ×2, DP 1.4, USB-C 90W", stand: "Nâng hạ, xoay, pivot", vesa: "100 × 100" },
    tags: ["design", "gaming", "color_accurate", "4k", "high_refresh", "usb_c", "office", "eye_care"],
    pros: ["4K 144Hz trong tầm giá 8 triệu", "Hiệu chuẩn màu sẵn từ nhà máy", "USB-C 90W sạc laptop"],
    cons: ["HDR400 chỉ ở mức cơ bản", "Loa tích hợp nhỏ"],
  },
  {
    slug: "asus-rog-swift-oled-pg27aqdm", name: "Màn hình ASUS ROG Swift OLED PG27AQDM", cat: "man-hinh", brand: "asus", model: "PG27AQDM",
    short: "OLED 27\" 2K 240Hz, phản hồi 0.03ms, màu đen tuyệt đối, tản nhiệt tùy chỉnh chống burn-in.",
    price: 18990000, stock: 5, image: P + "monitor-purple.svg", badge: "Cao cấp",
    specs: { size: 27, resolution: "2K QHD", panel: "OLED", refresh: 240, response: 0.03, color: "99% DCI-P3", hdr: "DisplayHDR True Black 400", ports: "HDMI 2.0 ×2, DP 1.4, USB hub", stand: "Nâng hạ, xoay, pivot", vesa: "100 × 100" },
    tags: ["gaming", "fps", "high_refresh", "premium", "oled", "color_accurate"],
    pros: ["Chuyển động sắc nét nhất", "Màu đen sâu, tương phản vô hạn", "Chống chói tốt"],
    cons: ["Giá cao", "Cần chú ý burn-in với ảnh tĩnh"],
  },
  {
    slug: "lg-ultragear-27gp850-b", name: "Màn hình LG UltraGear 27GP850-B", cat: "man-hinh", brand: "lg", model: "27GP850-B",
    short: "Nano IPS 2K 180Hz (OC), 1ms GtG, 98% DCI-P3, lựa chọn cân bằng cho game thủ.",
    price: 8490000, cmp: 9290000, stock: 21, image: P + "monitor-orange.svg",
    specs: { size: 27, resolution: "2K QHD", panel: "IPS", refresh: 180, response: 1, color: "98% DCI-P3", hdr: "DisplayHDR 400", ports: "HDMI ×2, DP 1.4, USB hub", stand: "Nâng hạ, pivot", vesa: "100 × 100" },
    tags: ["gaming", "high_refresh", "fps", "design", "color_accurate"],
    pros: ["2K 180Hz màu đẹp", "Phản hồi nhanh, ít bóng mờ", "Chân đế chắc chắn"],
    cons: ["Độ tương phản IPS ở mức 1000:1", "Không có USB-C"],
  },
  {
    slug: "dell-ultrasharp-u2723qe", name: "Màn hình Dell UltraSharp U2723QE", cat: "man-hinh", brand: "dell", model: "U2723QE",
    short: "4K IPS Black tương phản 2000:1, USB-C hub 90W + RJ45, màn hình làm việc chuẩn mực.",
    price: 13990000, stock: 9, image: P + "monitor-white.svg",
    specs: { size: 27, resolution: "4K UHD", panel: "IPS", refresh: 60, response: 5, color: "98% DCI-P3 · 100% sRGB", hdr: "DisplayHDR 400", ports: "USB-C 90W hub, HDMI, DP, RJ45", stand: "Nâng hạ, xoay, pivot", vesa: "100 × 100" },
    tags: ["office", "design", "color_accurate", "4k", "usb_c", "premium", "eye_care"],
    pros: ["Một dây USB-C cho cả hình, sạc, mạng", "IPS Black tương phản tốt", "Bảo hành Premium Panel"],
    cons: ["Chỉ 60Hz", "Giá cao"],
  },
  {
    slug: "samsung-odyssey-g5-32", name: "Màn hình cong Samsung Odyssey G5 32\"", cat: "man-hinh", brand: "samsung", model: "LC32G55TQBEXXV",
    short: "Màn cong 1000R 32 inch 2K 165Hz, tấm nền VA tương phản cao, nhập vai tốt với giá dễ chịu.",
    price: 6290000, cmp: 7490000, stock: 19, image: P + "monitor-teal.svg",
    specs: { size: 32, resolution: "2K QHD", panel: "VA", refresh: 165, response: 1, color: "125% sRGB", hdr: "HDR10", ports: "HDMI, DP", stand: "Nghiêng", vesa: "75 × 75" },
    tags: ["gaming", "budget", "high_refresh", "immersive"],
    pros: ["32 inch cong nhập vai", "Giá tốt cho 2K 165Hz", "Tương phản 2500:1"],
    cons: ["Chân đế chỉ nghiêng", "VA có bóng mờ ở cảnh tối"],
  },
  {
    slug: "yukitech-clearview-24-fhd", name: "Màn hình YUKITECH ClearView 24\" FHD 100Hz", cat: "man-hinh", brand: "yukitech", model: "CV24F100",
    short: "IPS 24 inch 100Hz, 99% sRGB, chống chớp và lọc ánh sáng xanh, lựa chọn kinh tế cho học tập.",
    price: 2490000, cmp: 2990000, stock: 64, image: P + "monitor-blue.svg", badge: "Giá tốt",
    specs: { size: 24, resolution: "Full HD", panel: "IPS", refresh: 100, response: 5, color: "99% sRGB", hdr: "Không", ports: "HDMI, DP, VGA", stand: "Nghiêng", vesa: "75 × 75" },
    tags: ["office", "study", "budget", "eye_care"],
    pros: ["Giá dưới 2,5 triệu", "Chống chớp, bảo vệ mắt", "Viền mỏng 3 cạnh"],
    cons: ["Độ phân giải Full HD", "Chân đế đơn giản"],
  },
];

type SeedQuestion = {
  step: number;
  title: string;
  help: string;
  category?: string;
  multi?: boolean;
  options: { label: string; description?: string; value?: string; min?: number; max?: number; criteria?: Record<string, number> }[];
};

const ADVISOR: SeedQuestion[] = [
  {
    step: 1, title: "Bạn đang tìm loại thiết bị nào?", help: "Chọn một nhóm thiết bị để SmartChoice tải bộ câu hỏi phù hợp.",
    options: [
      { label: "Chuột", description: "Gaming, văn phòng, công thái học", value: "chuot" },
      { label: "Bàn phím", description: "Bàn phím cơ, low-profile, Hall Effect", value: "ban-phim" },
      { label: "Tai nghe", description: "Gaming, chống ồn, Hi-Res", value: "tai-nghe" },
      { label: "Màn hình", description: "Gaming tần số cao, đồ họa chuẩn màu", value: "man-hinh" },
    ],
  },
  {
    step: 2, title: "Mục đích sử dụng chính của bạn?", help: "Mục đích quyết định 70% trọng số khi so khớp sản phẩm.",
    options: [
      { label: "Gaming thi đấu", description: "FPS, MOBA, cần phản hồi nhanh", criteria: { gaming: 3, fps: 2, high_refresh: 2 } },
      { label: "Văn phòng & làm việc", description: "Gõ nhiều, họp online, đa thiết bị", criteria: { office: 3, quiet: 1, ergonomic: 1, multi_device: 1 } },
      { label: "Đồ họa & sáng tạo", description: "Thiết kế, dựng video, chỉnh ảnh", criteria: { design: 3, color_accurate: 3 } },
      { label: "Học tập & giải trí", description: "Học online, xem phim, nghe nhạc", criteria: { study: 3, budget: 2, music: 1 } },
    ],
  },
  {
    step: 3, category: "chuot", title: "Ngân sách cho chuột?", help: "4 khoảng giá phổ biến theo khảo sát người dùng.",
    options: [
      { label: "Dưới 1 triệu", min: 0, max: 1000000 },
      { label: "1 – 2,5 triệu", min: 1000000, max: 2500000 },
      { label: "2,5 – 4 triệu", min: 2500000, max: 4000000 },
      { label: "Trên 4 triệu", min: 4000000 },
    ],
  },
  {
    step: 3, category: "ban-phim", title: "Ngân sách cho bàn phím?", help: "4 khoảng giá phổ biến theo khảo sát người dùng.",
    options: [
      { label: "Dưới 1,5 triệu", min: 0, max: 1500000 },
      { label: "1,5 – 3 triệu", min: 1500000, max: 3000000 },
      { label: "3 – 5 triệu", min: 3000000, max: 5000000 },
      { label: "Trên 5 triệu", min: 5000000 },
    ],
  },
  {
    step: 3, category: "tai-nghe", title: "Ngân sách cho tai nghe?", help: "4 khoảng giá phổ biến theo khảo sát người dùng.",
    options: [
      { label: "Dưới 2 triệu", min: 0, max: 2000000 },
      { label: "2 – 5 triệu", min: 2000000, max: 5000000 },
      { label: "5 – 8 triệu", min: 5000000, max: 8000000 },
      { label: "Trên 8 triệu", min: 8000000 },
    ],
  },
  {
    step: 3, category: "man-hinh", title: "Ngân sách cho màn hình?", help: "4 khoảng giá phổ biến theo khảo sát người dùng.",
    options: [
      { label: "Dưới 5 triệu", min: 0, max: 5000000 },
      { label: "5 – 10 triệu", min: 5000000, max: 10000000 },
      { label: "10 – 15 triệu", min: 10000000, max: 15000000 },
      { label: "Trên 15 triệu", min: 15000000 },
    ],
  },
  {
    step: 4, category: "chuot", multi: true, title: "Bạn ưu tiên điều gì ở chuột?", help: "Chọn tối đa 3 ưu tiên.",
    options: [
      { label: "Siêu nhẹ (< 60g)", criteria: { lightweight: 3 } },
      { label: "Không dây", criteria: { wireless: 3 } },
      { label: "Cầm thoải mái cả ngày", criteria: { ergonomic: 3 } },
      { label: "Tay nhỏ (< 18 cm)", criteria: { small_hand: 2 } },
      { label: "Tay lớn (> 19 cm)", criteria: { large_hand: 2 } },
      { label: "Pin dùng lâu", criteria: { long_battery: 2 } },
    ],
  },
  {
    step: 4, category: "ban-phim", multi: true, title: "Bạn ưu tiên điều gì ở bàn phím?", help: "Chọn tối đa 3 ưu tiên.",
    options: [
      { label: "Gõ êm, ít ồn", criteria: { quiet: 3, typing: 1 } },
      { label: "Hot-swap thay switch", criteria: { hotswap: 3 } },
      { label: "Không dây đa thiết bị", criteria: { wireless: 2, multi_device: 2 } },
      { label: "Rapid Trigger cho FPS", criteria: { rapid_trigger: 3 } },
      { label: "Pin dùng lâu", criteria: { long_battery: 2 } },
      { label: "Gọn nhẹ mang đi", criteria: { portable: 2 } },
    ],
  },
  {
    step: 4, category: "tai-nghe", multi: true, title: "Bạn ưu tiên điều gì ở tai nghe?", help: "Chọn tối đa 3 ưu tiên.",
    options: [
      { label: "Chống ồn ANC", criteria: { anc: 3 } },
      { label: "Micro call / stream rõ", criteria: { mic: 3 } },
      { label: "Không dây", criteria: { wireless: 3 } },
      { label: "Âm thanh Hi-Res", criteria: { hifi: 3 } },
      { label: "Đeo lâu thoải mái", criteria: { comfort: 2 } },
      { label: "Âm thanh vòm", criteria: { surround: 2 } },
    ],
  },
  {
    step: 4, category: "man-hinh", multi: true, title: "Bạn ưu tiên điều gì ở màn hình?", help: "Chọn tối đa 3 ưu tiên.",
    options: [
      { label: "Tần số quét cao", criteria: { high_refresh: 3 } },
      { label: "Màu sắc chuẩn", criteria: { color_accurate: 3 } },
      { label: "Sắc nét 4K", criteria: { "4k": 3 } },
      { label: "USB-C một dây", criteria: { usb_c: 2 } },
      { label: "Bảo vệ mắt", criteria: { eye_care: 2 } },
      { label: "Tấm nền OLED", criteria: { oled: 3 } },
    ],
  },
];

const CUSTOMERS = [
  ["khach@yukitech.vn", "Nguyễn Minh Khoa", "0912345678", "12 Nguyễn Trãi, Thanh Xuân, Hà Nội"],
  ["long.le@example.com", "Lê Hoàng Long", "0987111222", "45 Lê Lợi, Quận 1, TP.HCM"],
  ["an.tran@example.com", "Trần Thúy An", "0903555666", "8 Trần Phú, Hải Châu, Đà Nẵng"],
  ["tuan.dang@example.com", "Đặng Quốc Tuấn", "0977888999", "102 Cầu Giấy, Hà Nội"],
  ["anh.pham@example.com", "Phạm Mai Anh", "0938222333", "33 Võ Văn Tần, Quận 3, TP.HCM"],
  ["quan.hoang@example.com", "Hoàng Minh Quân", "0961444555", "21 Lạch Tray, Ngô Quyền, Hải Phòng"],
  ["ha.vu@example.com", "Vũ Thu Hà", "0359666777", "5 Hùng Vương, Ninh Kiều, Cần Thơ"],
  ["ducanh.bui@example.com", "Bùi Đức Anh", "0328999000", "77 Xuân Thủy, Cầu Giấy, Hà Nội"],
] as const;

const REVIEW_BANK: Record<string, { rating: number; title: string; content: string; pros: string; cons: string; usage: string }[]> = {
  chuot: [
    { rating: 5, title: "Nhẹ và bám tay cực tốt", content: "Chơi Valorant mỗi ngày 3–4 tiếng, flick mượt hơn hẳn con chuột cũ 80g. Cảm biến không bị nhảy, feet trượt êm trên pad vải.", pros: "Nhẹ\nCảm biến ổn định", cons: "Pin tụt nhanh khi bật polling cao", usage: "2 tháng" },
    { rating: 5, title: "Đáng tiền", content: "Form cầm vừa tay 18cm của mình, claw grip rất chắc. Đóng gói cẩn thận, giao 2 giờ ở Hà Nội.", pros: "Form đẹp\nGiao nhanh", cons: "", usage: "3 tuần" },
    { rating: 4, title: "Tốt nhưng cần làm quen", content: "Lúc đầu thấy hơi nhẹ quá nên aim bị trượt, sau một tuần thì quen. Click giòn, không bị ọp ẹp.", pros: "Click giòn", cons: "Cần thời gian làm quen", usage: "1 tháng" },
    { rating: 4, title: "Dùng văn phòng cũng ổn", content: "Mình dùng cả làm việc lẫn chơi game, chuyển DPI nhanh. Phần mềm hơi đơn giản nhưng đủ dùng.", pros: "Đa dụng", cons: "Phần mềm đơn giản", usage: "6 tháng" },
    { rating: 3, title: "Hơi nhỏ với tay mình", content: "Tay mình 20cm nên cầm palm bị mỏi sau 2 tiếng, chuyển sang claw thì ổn hơn. Chất lượng hoàn thiện tốt.", pros: "Hoàn thiện tốt", cons: "Nhỏ với tay lớn", usage: "2 tuần" },
  ],
  "ban-phim": [
    { rating: 5, title: "Gõ êm như ru", content: "Dùng ở văn phòng mở mà đồng nghiệp không phàn nàn tiếng ồn. Foam dày, âm gõ trầm và đầm.", pros: "Gõ êm\nÂm gõ hay", cons: "", usage: "1 tháng" },
    { rating: 5, title: "Tri-mode tiện lợi", content: "Kết nối cùng lúc laptop công ty và PC ở nhà, chuyển bằng tổ hợp phím rất nhanh. Pin dùng gần 3 tuần mới sạc.", pros: "Đa thiết bị\nPin lâu", cons: "", usage: "2 tháng" },
    { rating: 4, title: "Build chắc chắn", content: "Không có tiếng lọc xọc ở phím space. Keycap PBT không bị bóng sau vài tháng.", pros: "Keycap PBT", cons: "Hơi nặng khi mang đi", usage: "4 tháng" },
    { rating: 4, title: "Ổn trong tầm giá", content: "Thay switch dễ dàng nhờ hot-swap, mình đã thử 3 loại switch khác nhau. Phần mềm cần cải thiện.", pros: "Hot-swap", cons: "Phần mềm", usage: "3 tháng" },
    { rating: 3, title: "Đèn LED hơi yếu", content: "Gõ tốt nhưng đèn nền khá mờ do keycap dày, ban đêm hơi khó nhìn ký tự.", pros: "Gõ tốt", cons: "Đèn mờ", usage: "1 tháng" },
  ],
  "tai-nghe": [
    { rating: 5, title: "Chống ồn rất ấn tượng", content: "Đi xe buýt và ngồi quán cà phê vẫn tập trung được. Âm thanh chi tiết, bass chắc.", pros: "ANC tốt\nBass chắc", cons: "", usage: "2 tháng" },
    { rating: 5, title: "Đeo cả ngày không đau tai", content: "Đệm tai mềm, lực kẹp vừa phải. Họp online đồng nghiệp nói nghe rất rõ tiếng.", pros: "Thoải mái\nMic rõ", cons: "", usage: "5 tháng" },
    { rating: 4, title: "Chơi game nghe bước chân rõ", content: "Định vị âm thanh tốt trong PUBG, micro lọc tiếng quạt máy khá ổn.", pros: "Định vị tốt", cons: "Hơi nóng tai mùa hè", usage: "3 tháng" },
    { rating: 4, title: "Pin trâu", content: "Một tuần mới sạc một lần. Kết nối đa điểm với điện thoại và laptop ổn định.", pros: "Pin lâu", cons: "Ứng dụng đôi khi mất kết nối", usage: "1 tháng" },
    { rating: 3, title: "Âm thanh hơi tối", content: "Nghe nhạc acoustic thấy dải cao hơi thiếu, phải chỉnh EQ trong app mới ưng.", pros: "Có EQ", cons: "Âm cao hơi tối", usage: "3 tuần" },
  ],
  "man-hinh": [
    { rating: 5, title: "Màu sắc tuyệt vời", content: "Làm thiết kế in ấn, màu ra máy in khớp gần như hoàn toàn. Không có điểm chết, hở sáng rất ít.", pros: "Màu chuẩn\nKhông điểm chết", cons: "", usage: "2 tháng" },
    { rating: 5, title: "Mượt mà khi chơi game", content: "Chuyển từ 60Hz lên đúng là khác biệt rõ rệt, kéo chuột trên desktop cũng thấy mượt.", pros: "Tần số quét cao", cons: "", usage: "1 tháng" },
    { rating: 4, title: "Chân đế linh hoạt", content: "Xoay dọc để đọc code rất tiện. Menu OSD hơi khó dùng lúc đầu.", pros: "Chân đế tốt", cons: "OSD khó dùng", usage: "4 tháng" },
    { rating: 4, title: "Đáng tiền", content: "Chất lượng hiển thị so với giá là rất tốt, giao hàng đóng gói kỹ, có cả cáp DP.", pros: "Giá tốt", cons: "Loa nhỏ", usage: "6 tháng" },
    { rating: 3, title: "Hơi hở sáng góc", content: "Màn đẹp nhưng góc dưới bên trái hở sáng nhẹ khi xem nền đen trong phòng tối.", pros: "Màu đẹp", cons: "Hở sáng nhẹ", usage: "2 tuần" },
  ],
};

/** PRNG có seed để dữ liệu mẫu luôn giống nhau giữa các lần nạp. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function sqlDate(d: Date) {
  return d.toISOString().slice(0, 19).replace("T", " ");
}

export function seedDatabase(db: Database.Database) {
  const rand = rng(2908);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];

  db.transaction(() => {
    // Danh mục & thông số
    const catIds: Record<string, number> = {};
    const specIds: Record<string, Record<string, number>> = {};
    const insCat = db.prepare("INSERT INTO categories (slug, name, description, icon, sort) VALUES (?, ?, ?, ?, ?)");
    const insSpec = db.prepare(
      "INSERT INTO spec_definitions (category_id, group_name, key, label, unit, tooltip, data_type, filterable, compare_rule, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    CATEGORIES.forEach((c, i) => {
      catIds[c.slug] = Number(insCat.run(c.slug, c.name, c.description, c.icon, i).lastInsertRowid);
      specIds[c.slug] = {};
      SPECS[c.slug].forEach((s, j) => {
        specIds[c.slug][s.key] = Number(
          insSpec.run(catIds[c.slug], s.group, s.key, s.label, s.unit ?? null, s.tooltip ?? null, s.type ?? "text", s.filterable ? 1 : 0, s.rule ?? "none", j).lastInsertRowid,
        );
      });
    });

    // Thương hiệu
    const brandIds: Record<string, number> = {};
    const insBrand = db.prepare("INSERT INTO brands (slug, name, country) VALUES (?, ?, ?)");
    for (const [slug, name, country] of BRANDS) brandIds[slug] = Number(insBrand.run(slug, name, country).lastInsertRowid);

    // Sản phẩm
    const productIds: Record<string, number> = {};
    const productPrice: Record<number, { price: number; name: string; image: string; cat: string }> = {};
    const insProduct = db.prepare(`INSERT INTO products
      (slug, name, category_id, brand_id, model, short_desc, description, price, compare_price, stock, image, gallery, pros, cons, badge, is_featured, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const insPS = db.prepare("INSERT INTO product_specs (product_id, spec_id, value) VALUES (?, ?, ?)");
    const insTag = db.prepare("INSERT INTO product_tags (product_id, tag) VALUES (?, ?)");
    PRODUCTS.forEach((p, i) => {
      const description =
        `${p.short}\n\n${p.name} thuộc nhóm ${CATEGORIES.find((c) => c.slug === p.cat)!.name.toLowerCase()} được đội ngũ YUKITECH Lab kiểm thử thực tế trước khi lên kệ. ` +
        `Mọi thông số trên trang được đo lại tại phòng lab, kèm giải thích thuật ngữ để bạn dễ so sánh và chọn đúng thiết bị.\n\n` +
        `Sản phẩm chính hãng, bảo hành 24 tháng, đổi mới trong 30 ngày nếu có lỗi từ nhà sản xuất.`;
      const created = new Date(Date.now() - (PRODUCTS.length - i) * 86400000 * 3);
      const id = Number(
        insProduct.run(
          p.slug, p.name, catIds[p.cat], brandIds[p.brand], p.model, p.short, description, p.price, p.cmp ?? null, p.stock, p.image, "[]",
          p.pros.join("\n"), p.cons.join("\n"), p.badge ?? null, p.featured ? 1 : 0, sqlDate(created),
        ).lastInsertRowid,
      );
      productIds[p.slug] = id;
      productPrice[id] = { price: p.price, name: p.name, image: p.image, cat: p.cat };
      for (const [k, v] of Object.entries(p.specs)) insPS.run(id, specIds[p.cat][k], String(v));
      for (const t of p.tags) insTag.run(id, t);
    });

    // Người dùng
    const insUser = db.prepare("INSERT INTO users (email, password_hash, full_name, phone, address, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
    insUser.run("admin@yukitech.vn", hashPassword("Admin@123"), "Trần Minh Quân", "0901000999", "YUKITECH HQ, Hà Nội", "admin", sqlDate(new Date(Date.now() - 120 * 86400000)));
    const customerHash = hashPassword("Khach@123");
    const customerIds: number[] = CUSTOMERS.map(([email, name, phone, address], i) =>
      Number(insUser.run(email, customerHash, name, phone, address, "customer", sqlDate(new Date(Date.now() - (90 - i * 7) * 86400000))).lastInsertRowid),
    );

    // Đơn hàng mẫu (60 ngày gần nhất)
    const insOrder = db.prepare(`INSERT INTO orders (code, user_id, full_name, phone, email, address, shipping_method, shipping_fee, payment_method, payment_status, status, subtotal, total, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const insItem = db.prepare("INSERT INTO order_items (order_id, product_id, name, image, price, qty) VALUES (?, ?, ?, ?, ?, ?)");
    const insHist = db.prepare("INSERT INTO order_history (order_id, status, note, created_at) VALUES (?, ?, ?, ?)");
    const flow = ["pending", "confirmed", "packing", "shipping", "delivered"];
    const allIds = Object.values(productIds);
    const sold: Record<number, number> = {};
    const purchased: Record<number, Set<number>> = {};
    for (let i = 0; i < 56; i++) {
      const daysAgo = Math.floor((56 - i) * 1.05) + (rand() < 0.5 ? 0 : 1);
      const created = new Date(Date.now() - daysAgo * 86400000 - Math.floor(rand() * 36000000));
      const ci = i % 9 === 0 ? 0 : Math.floor(rand() * CUSTOMERS.length);
      const [email, name, phone, address] = CUSTOMERS[ci];
      const nItems = rand() < 0.65 ? 1 : 2;
      const items: { id: number; qty: number }[] = [];
      while (items.length < nItems) {
        const id = pick(allIds);
        if (!items.find((x) => x.id === id)) items.push({ id, qty: rand() < 0.85 ? 1 : 2 });
      }
      const subtotal = items.reduce((s, it) => s + productPrice[it.id].price * it.qty, 0);
      const fee = subtotal >= 2000000 ? 0 : 30000;
      let status: string;
      if (daysAgo > 6) status = rand() < 0.1 ? "cancelled" : "delivered";
      else if (i >= 53) status = "pending"; // vài đơn mới nhất chờ xác nhận để demo quy trình xử lý
      else status = pick(["pending", "confirmed", "packing", "shipping", "delivered"]);
      const payment = rand() < 0.55 ? "bank" : "cod";
      const paid = status === "delivered" || (payment === "bank" && status !== "pending" && status !== "cancelled") ? "paid" : "unpaid";
      const code = `YK${String(240000 + i * 37).padStart(6, "0")}`;
      const oid = Number(
        insOrder.run(code, customerIds[ci], name, phone, email, address, "standard", fee, payment, paid, status, subtotal, subtotal + fee, sqlDate(created), sqlDate(created)).lastInsertRowid,
      );
      for (const it of items) {
        const pp = productPrice[it.id];
        insItem.run(oid, it.id, pp.name, pp.image, pp.price, it.qty);
        if (status !== "cancelled") sold[it.id] = (sold[it.id] ?? 0) + it.qty;
        if (status === "delivered") (purchased[customerIds[ci]] ??= new Set()).add(it.id);
      }
      const steps = status === "cancelled" ? ["pending", "cancelled"] : flow.slice(0, flow.indexOf(status) + 1);
      steps.forEach((st, k) => insHist.run(oid, st, st === "cancelled" ? "Khách hủy đơn trước khi giao" : null, sqlDate(new Date(created.getTime() + k * 6 * 3600000))));
    }
    const updSold = db.prepare("UPDATE products SET sold_count = ? WHERE id = ?");
    for (const id of allIds) updSold.run((sold[id] ?? 0) + Math.floor(rand() * 180) + 20, id);

    // Đánh giá
    const insReview = db.prepare(`INSERT INTO reviews (product_id, user_id, rating, title, content, pros, cons, usage_time, status, admin_reply, helpful_count, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const p of PRODUCTS) {
      const pid = productIds[p.slug];
      const bank = REVIEW_BANK[p.cat];
      const n = 3 + Math.floor(rand() * 3);
      const used = new Set<number>();
      for (let k = 0; k < n; k++) {
        let ui = Math.floor(rand() * customerIds.length);
        while (used.has(ui)) ui = (ui + 1) % customerIds.length;
        used.add(ui);
        const r = bank[(k + Math.floor(rand() * 2)) % bank.length];
        const status = k === n - 1 && rand() < 0.35 ? "pending" : "approved";
        const reply = status === "approved" && rand() < 0.3 ? "Cảm ơn bạn đã tin tưởng YUKITECH! Nếu cần hỗ trợ cấu hình, bạn cứ nhắn hotline 1900 8899 nhé." : null;
        insReview.run(pid, customerIds[ui], r.rating, r.title, r.content, r.pros, r.cons, r.usage, status, reply, Math.floor(rand() * 40),
          sqlDate(new Date(Date.now() - Math.floor(rand() * 50 + 1) * 86400000)));
      }
    }

    // Kịch bản tư vấn
    const insQ = db.prepare("INSERT INTO advisor_questions (step, title, help, category_id, multi, sort) VALUES (?, ?, ?, ?, ?, ?)");
    const insO = db.prepare("INSERT INTO advisor_options (question_id, label, description, value, min_price, max_price, criteria, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    ADVISOR.forEach((q, i) => {
      const qid = Number(insQ.run(q.step, q.title, q.help, q.category ? catIds[q.category] : null, q.multi ? 1 : 0, i).lastInsertRowid);
      q.options.forEach((o, j) => insO.run(qid, o.label, o.description ?? null, o.value ?? null, o.min ?? null, o.max ?? null, JSON.stringify(o.criteria ?? {}), j));
    });
  })();
}
