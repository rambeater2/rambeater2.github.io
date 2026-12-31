/**
 * ============================================================================
 * DỮ LIỆU PORTFOLIO — DỄ TỰ SỬA (KHÔNG CẦN BIẾT CODE)
 * ============================================================================
 * CÁCH THAY ẢNH: chép file ảnh (.jpg .png .webp .svg) vào thư mục `images/`,
 * rồi đổi tên file trong đường dẫn `"./images/ten-file.jpg"` ở dự án tương ứng.
 * Luôn dùng đường dẫn tương đối bắt đầu bằng `./images/`.
 *
 * THÊM DỰ ÁN MỚI: sao chép 1 khối `{ ... }` bên dưới, dán xuống cuối danh sách
 * và đổi nội dung. Mỗi dự án có `viewerType` quyết định trình xem khi bấm vào:
 *
 * ┌─ viewerType: "flipbook"  → MENU & CATALOGUE NHIỀU TRANG (category: "menu")
 * │    pages: [ "./images/trang-1.jpg", "./images/trang-2.jpg", ... ]
 * │      - Thứ tự: trang 1 = bìa trước, trang cuối = bìa sau.
 * │    pageWidthCm: 21   // (tùy chọn) bề rộng khổ thiết kế 1 trang, mặc định 21 cm; gáy ốc/còng/lò xo tự chừa thêm 2.5 / 3 / 1.5 cm bên cạnh khổ này
 * │    binding: "glue" | "screw" | "ring" | "coil"   // (tùy chọn) kiểu gáy mặc định: gáy keo, gáy ốc, gáy còng, gáy lò xo (nhỏ); người xem đổi được ngay trong khung xem
 * │    HOẶC dùng 1 file PDF thay cho `pages` (web tự tách từng trang, cần có mạng):
 * │      pdf: "./images/menu.pdf"   (chỉ dùng khi mở qua https hoặc http, không dùng khi mở file trực tiếp)
 * │      - MỌI KÍCH THƯỚC đều được: đứng, ngang, vuông. Tỉ lệ sách tự lấy theo ảnh bìa.
 * │      - Trang khác tỉ lệ bìa vẫn hiện trọn, phần dư là nền giấy (không méo, không cắt).
 * │      - Ảnh trang đôi (rộng gấp đôi bìa) tự tách thành 2 trang trái, phải.
 * │      - Nên để cạnh dài 1600–2500 px, hệ màu RGB.
 * │
 * ├─ viewerType: "3d-packaging" → TÚI GIẤY & HỘP 3D (category: "3d")
 * │    model: {
 * │      shape: "bag" | "box",       // "bag" = túi giấy có quai; "box" = hộp
 * │      size: [rộng, cao, sâu],     // kích thước thật, đơn vị cm
 * │      color: "#E6D9BC",           // màu giấy các mặt không có ảnh (đáy, trong túi)
 * │      faces: {
 * │        front: "./images/..",     // mặt trước  (tỉ lệ rộng : cao)
 * │        back:  "./images/..",     // mặt sau
 * │        side:  "./images/..",     // mặt hông (dùng cho cả 2 hông; tỉ lệ sâu : cao)
 * │        top:   "./images/..",     // nắp trên (chỉ dùng với "box"; tỉ lệ rộng : sâu)
 * │        bottom: "./images/..",   // (tùy chọn) mặt đáy (tỉ lệ rộng : sâu)
 * │      },
 * │      handleColor: "#2E4A27", ribbonColor: "#89B068",  // (túi, tùy chọn) màu quai dây / quai ruy băng
 * │      handleType: "cord" | "ribbon",   // (túi) quai mặc định khi mở; khung xem có nút đổi giữa "cord" = quai dây luồn mắt cáo và "ribbon" = quai ruy băng dẹt 2 cm luồn khe
 * │      boxType: "folding-eflute" | "rigid-two-piece" | "magnetic-flip" | "sleeve-tray" | "nested-set" | "tuck-end",
 * │        // (hộp) quy cách — có thanh trượt mở khổ trải 0–100%. folding-eflute = hộp xếp sóng E (dày 1.5mm);
 * │        // rigid-two-piece = âm dương (nắp + đáy rời); magnetic-flip = nam châm, nắp liền lật qua gáy, có lưỡi gà;
 * │        // sleeve-tray = có áo trượt + khay; nested-set = hộp mẹ + hộp con; tuck-end = giấy mềm nắp gài;
 * │        // crash-lock-bottom = đáy khóa 4 cánh (mở khóa đáy theo thứ tự); double-door-rigid = hộp cứng 2 cánh mở đối xứng
 * │      gsm: 1200,                  // (hộp, tùy chọn) định lượng bìa carton, mặc định 1200gsm ≈ dày 2 mm; xem có thể đổi ngay trong khung xem
 * │      inner: "#EDE5D2", edge: "#8d8a80",  // (hộp, tùy chọn) màu mặt trong và màu mép bìa
 * │      variants: [ { boxType, label, size, color, inner, edge }, ... ]  // (tùy chọn) hiện bộ chọn quy cách để đổi nhanh trong modal
 * │    }
 * │    Ảnh nên cùng tỉ lệ với kích thước thật để không bị méo.
 * │
 * ├─ viewerType: "flat-interactive" → BANNER, POSTER, THIẾT KẾ PHẲNG (category: "banner")
 * │    image: "./images/banner.jpg"  // mọi kích thước, tỉ lệ; nên RGB, cạnh dài 2000–4000 px
 * │    (tùy chọn) sizeLabel: "120 x 60 cm"
 * │
 * └─ viewerType: "hashtag-scale" → HASHTAG CẦM TAY (category: "hashtag")
 *      image: "./images/hashtag.png"  // PNG TÁCH NỀN (nền trong suốt)
 *      imageBack: "./images/sau.png"  // (tùy chọn) ảnh mặt sau; bỏ trống = mặt sau trắng
 *      widthCm: 40, heightCm: 20      // kích thước THẬT của cả file thiết kế, gồm cả cán cầm (cm)
 *      handleCm: 18                   // (tùy chọn) chiều dài phần cán cầm nằm sẵn trong file, dùng đặt bàn tay
 *      thicknessMm: 5                 // độ dày Formex (mm)
 *
 * CÁC TRƯỜNG CHUNG: id (duy nhất), code (mã hiển thị), category, title, summary
 * (mô tả ngắn trên thẻ), description (mô tả trong cửa sổ chi tiết), tags,
 * badge (nhãn trong cửa sổ chi tiết), cover (ảnh trên trang chủ,
 * giữ nguyên tỉ lệ thật của ảnh). Tùy chọn cho ảnh thiết kế phẳng: coverBg (màu nền bao quanh)
 * và coverRatio (rộng/cao của ô). Ảnh mockup hoàn chỉnh thì bỏ 2 dòng này để ảnh phủ kín ô.
 * ============================================================================
 */

const PROFILE_DATA = {
  name: "QUÁCH KHẢI TRUNG",
  roleTag: "GRAPHIC & PACKAGING DESIGNER",
  location: "TP.HCM",
  email: "qktrung095@gmail.com",
  zaloUrl: "https://zalo.me/0973691686",
  // editHash: "",  // (tùy chọn) ghim mã chỉnh sửa cho mọi trình duyệt: dán mã băm SHA-256 của "portfolio:" + mã của bạn
  facebookUrl: "https://www.facebook.com/rambeater/",
};

// 4 nhóm lọc (cộng thêm "Tất cả"). Đổi chữ ở `label` nếu muốn.
const CATEGORIES = [
  { id: "menu", label: "Menu & Catalogue" },
  { id: "3d", label: "Túi giấy & Hộp 3D" },
  { id: "banner", label: "Banner & Poster" },
  { id: "hashtag", label: "Hashtag cầm tay" },
];

const PROJECTS_DATA = [
  {
    id: "moc-an-menu",
    code: "01",
    category: "menu",
    viewerType: "flipbook",
    badge: "FLIPBOOK",
    title: "Menu Mộc Ẩn Kitchen",
    summary: "Menu 8 trang cho nhà hàng chay — lật như sách thật.",
    description:
      "Thực đơn 8 trang in offset trên giấy mỹ thuật. Bố cục thoáng, tông kem & rêu, minh họa lá vẽ vector. Lật trang, phóng to để đọc chi tiết từng món.",
    tags: ["Menu", "In offset", "Giấy mỹ thuật"],
    binding: "glue",
    screwStyle: "leather",   // (gáy ốc) "leather" = ốc trong ngoài, bìa da + gỗ; "board" = ốc ngoài bìa bồi
    pageWidthCm: 21,   // bề rộng khổ thiết kế 1 trang (cm), dùng để quy đổi phần gáy chừa thêm: ốc 2.5 cm, còng 3 cm, lò xo 1.5 cm
    cover: "./images/menu-01.svg",
    coverBg: "#8FB56D",
    coverRatio: 4 / 5,
    pages: [
      "./images/menu-01.svg", "./images/menu-02.svg", "./images/menu-03.svg", "./images/menu-04.svg",
      "./images/menu-05.svg", "./images/menu-06.svg", "./images/menu-07.svg", "./images/menu-08.svg",
    ],
  },
  {
    id: "tra-son-bag",
    code: "02",
    category: "3d",
    viewerType: "3d-packaging",
    badge: "3D 360°",
    title: "Túi giấy Trà Sơn",
    summary: "Túi giấy cán mờ — đổi qua lại quai dây mắt cáo hoặc quai ruy băng, xoay 360°.",
    description:
      "Túi giấy 24 × 32 × 10 cm, giấy mỹ thuật cán mờ. Chọn quai dây luồn mắt cáo hoặc quai ruy băng satin bản 2 cm luồn khe (có thể tải texture riêng cho ruy băng). Kéo để xoay, đổi ánh sáng để xem khối và nếp gấp hông túi.",
    tags: ["Túi giấy", "Quai dây / ruy băng", "24×32×10 cm"],
    cover: "./images/bag-front.svg",
    coverBg: "#B4472F",
    coverRatio: 3 / 4,
    model: {
      shape: "bag",
      size: [24, 32, 10],
      color: "#E6D9BC",
      handleColor: "#2E4A27",   // màu quai dây
      ribbonColor: "#89B068",   // màu quai ruy băng
      handleType: "cord",       // quai mặc định khi mở: "cord" | "ribbon" (người xem đổi được trong khung xem)
      faces: { front: "./images/bag-front.svg", back: "./images/bag-back.svg", side: "./images/bag-side.svg" },
    },
  },
  {
    id: "lumina-box",
    code: "03",
    category: "3d",
    viewerType: "3d-packaging",
    badge: "3D 360°",
    title: "Hộp Serum Lumina",
    summary: "Hộp giấy mỹ phẩm 16×22×8 cm — xoay để xem 4 mặt.",
    description:
      "Hộp serum cao cấp, nền đen ánh rêu, ép kim xanh rêu sáng. Xoay 360° kiểm tra mặt trước, mặt sau (thành phần), hông và nắp.",
    tags: ["Hộp giấy", "Ép kim", "16×22×8 cm"],
    cover: "./images/box-front.svg",
    coverBg: "#D8CDB4",
    coverRatio: 4 / 5,
    model: {
      shape: "box",
      boxType: "tuck-end",
      size: [16, 22, 8],
      color: "#0C100C",
      inner: "#151A14",
      faces: { front: "./images/box-front.svg", back: "./images/box-back.svg", side: "./images/box-side.svg", top: "./images/box-top.svg" },
    },
  },
  {
    id: "box-specs",
    code: "04",
    category: "3d",
    viewerType: "3d-packaging",
    badge: "3D 360°",
    title: "Hộp đa quy cách",
    summary: "8 quy cách hộp — kéo thanh trượt để mở ra khổ trải phẳng.",
    description:
      "Bộ mẫu 8 quy cách hộp: sóng E, âm dương, nam châm, có áo, hộp lồng, nắp gài, đáy khóa 4 cánh và hộp cứng 2 cánh. Chọn quy cách ở thanh công cụ, kéo thanh trượt từ thành phẩm đến khổ trải phẳng và ngược lại.",
    tags: ["Hộp giấy", "8 quy cách", "Khổ trải"],
    cover: "./images/box-front.svg",
    model: {
      shape: "box",
      boxType: "folding-eflute",
      size: [16, 6, 12],
      color: "#C69C6D",
      inner: "#E5D3B3",
      variants: [
        { boxType: "folding-eflute", label: "Hộp sóng E", size: [16, 6, 12], color: "#C69C6D", inner: "#E5D3B3" },
        { boxType: "rigid-two-piece", label: "Âm dương", size: [14, 8, 14], color: "#1F3A1C", inner: "#EFE8D8", edge: "#6b6b60" },
        { boxType: "magnetic-flip", label: "Nam châm", size: [16, 6, 12], color: "#14201A", inner: "#EFE8D8", edge: "#6b6b60" },
        { boxType: "sleeve-tray", label: "Có áo", size: [18, 6, 12], color: "#E6D9BC", inner: "#D9CDB2", edge: "#B7AA8A" },
        { boxType: "nested-set", label: "Hộp lồng", size: [18, 8, 12], color: "#22361E", inner: "#EFE8D8", edge: "#6b6b60" },
        { boxType: "tuck-end", label: "Nắp gài", size: [7, 12, 7], color: "#D9D2BE", inner: "#F2EEE2" },
        { boxType: "crash-lock-bottom", label: "Đáy khóa 4 cánh", size: [8, 14, 6], color: "#2E4A27", inner: "#EFE8D8", edge: "#B7AA8A" },
        { boxType: "double-door-rigid", label: "Hộp 2 cánh", size: [16, 8, 12], color: "#1F2F1D", inner: "#EFE8D8", edge: "#6b6b60" },
      ],
    },
  },
  {
    id: "xanh-hon-banner",
    code: "05",
    category: "banner",
    viewerType: "flat-interactive",
    badge: "INTERACTIVE",
    title: "Banner Grand Opening",
    summary: "Banner ngang 2:1 — thử cán mờ, cán bóng, hộp đèn.",
    description:
      "Banner khai trương in bạt 120 × 60 cm. Nghiêng chuột để xem bắt sáng, đổi bề mặt gia công và bối cảnh trưng bày.",
    tags: ["Banner", "In bạt", "120×60 cm"],
    cover: "./images/banner-01.svg",
    image: "./images/banner-01.svg",
    sizeLabel: "120 × 60 cm",
  },
  {
    id: "moss-fest-poster",
    code: "06",
    category: "banner",
    viewerType: "flat-interactive",
    badge: "SCALE MOCKUP",
    title: "Poster Moss Fest",
    summary: "Poster A1 lễ hội âm nhạc — mockup khung tường.",
    description:
      "Poster A1 (59.4 × 84.1 cm) in couche cán màng. Xem phẳng, trong hộp đèn hoặc treo khung tường có bóng đổ.",
    tags: ["Poster", "A1", "Couche"],
    cover: "./images/poster-01.svg",
    coverBg: "#E0A04A",
    coverRatio: 3 / 4,
    image: "./images/poster-01.svg",
    sizeLabel: "A1 · 59.4 × 84.1 cm",
  },
  {
    id: "tiec-2026-hashtag",
    code: "07",
    category: "hashtag",
    viewerType: "hashtag-scale",
    badge: "SCALE MOCKUP",
    title: "Hashtag Tiệc 2026",
    summary: "Hashtag Formex 5mm cầm tay — xem kích thước thật.",
    description:
      "Hashtag cầm tay cắt CNC trên tấm Formex dày 5 mm, in UV trực tiếp. Bật thước đo, đặt cạnh khổ A4 hoặc bóng người cầm để hình dung độ to nhỏ.",
    tags: ["Formex 5mm", "In UV", "40×20 cm"],
    cover: "./images/hashtag-01.svg",
    coverBg: "#E9E3D3",
    coverRatio: 5 / 4,
    image: "./images/hashtag-01.svg",
    imageBack: "./images/hashtag-01.svg",
    widthCm: 40,
    heightCm: 20,
    handleCm: 9,
    thicknessMm: 5,
  },
];
