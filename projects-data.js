/**
 * ============================================================================
 * FILE DỮ LIỆU PORTFOLIO — DỄ TỰ CHỈNH SỬA (KHÔNG CẦN BIẾT CODE)
 * ============================================================================
 * Hướng dẫn nhanh:
 * 1. Để thay ảnh dự án: bỏ file ảnh (.jpg, .png, .webp hoặc .svg) vào thư mục `images/`
 *    rồi sửa tên file ở các dòng bắt đầu bằng `./images/...` bên dưới.
 * 2. Để sửa thông tin cá nhân & link liên hệ: chỉnh trong phần `PROFILE_DATA`.
 * 3. Để thêm dự án mới: sao chép 1 khối `{ ... }` trong `PROJECTS_DATA`, dán xuống dưới
 *    và đổi `id`, `code`, `title`, đường dẫn ảnh cùng bảng thông số in ấn.
 * 4. Luôn giữ đường dẫn tương đối bắt đầu bằng `./images/` để không bị lỗi khi đưa lên
 *    GitHub Pages / Vercel / Cloudflare Pages.
 * ============================================================================
 */

const PROFILE_DATA = {
  // Tên hiển thị trên Header & Footer
  name: "QUÁCH KHẢI TRUNG",
  roleTag: "PREPRESS & PACKAGING",
  location: "TP.HCM",

  // Email dùng cho nút "Sao chép Email" ở Footer
  email: "quachkhaitrung.print@gmail.com",

  // Đường dẫn liên hệ cá nhân (thay bằng link thật của bạn)
  zaloUrl: "https://zalo.me/0900000000",
  zaloLabel: "Zalo: 0900 000 000",
  facebookUrl: "https://facebook.com/",
  behanceUrl: "https://behance.net/",

  // Mã màu nhận diện thương hiệu ngành in
  accentHex: "#354F3B",
  accentCmyk: "C72 M38 Y78 K32",
};

/**
 * DANH SÁCH 6 DỰ ÁN MẪU
 * ----------------------
 * Các giá trị hợp lệ của `category` (dùng cho thanh lọc):
 *   - "packaging" : Túi giấy & Bao bì
 *   - "decal"     : Decal & Tem nhãn
 *   - "ai"        : Xử lý AI & Chế bản
 *
 * Các kiểu hiển thị đặc biệt trong cửa sổ xem chi tiết (Modal):
 *   - `mode: "dieline"` -> Hiện nút chuyển [Thành phẩm / Mockup] và [Khuôn bế / Dieline]
 *   - `mode: "compare"` -> Hiện thanh kéo trượt Before / After so sánh ảnh gốc và sau xử lý AI
 *   - `mode: "gallery"` -> Hiển thị ảnh lớn và dãy ảnh phụ bên dưới
 */
const PROJECTS_DATA = [
  {
    id: "moc-an-bag",
    code: "01 / PACKAGING",
    category: "packaging",
    categoryLabel: "Túi giấy & Bao bì",
    mode: "dieline",
    title: "Túi Giấy Thời Trang Mộc An Atelier",
    summary: "Ivory 300gsm • Ép kim vàng mờ • Dán máy",
    thumbnail: "./images/01-bag-mockup.svg",

    // Hai chế độ chính cho dự án túi giấy
    mockupImage: "./images/01-bag-mockup.svg",
    dielineImage: "./images/01-bag-dieline.svg",

    // Các ảnh phụ khác (hiển thị dạng thumbnail bên dưới ảnh chính)
    gallery: [
      {
        src: "./images/01-bag-mockup.svg",
        label: "Mockup thành phẩm",
        type: "mockup",
      },
      {
        src: "./images/01-bag-dieline.svg",
        label: "Khuôn bế (Dieline)",
        type: "dieline",
      },
      {
        src: "./images/01-bag-detail.svg",
        label: "Chi tiết giấy & ép kim",
        type: "detail",
      },
    ],

    description:
      "Thiết kế cấu trúc và dàn bình khuôn bế túi giấy dòng thời trang linen cao cấp. Bố trí tai dán 18mm nằm bên trái để chạy máy dán keo tự động không bị lem mực, chừa khoảng thở chuẩn cho khuôn ép kim vàng mờ và khoen xỏ dây dù.",

    specs: [
      { label: "Kích thước", value: "240 × 320 × 100 mm (Khổ trải: 698 × 435 mm)" },
      { label: "Chất liệu", value: "Giấy Ivory 300gsm, quai dây dù dệt Ø5mm" },
      { label: "Hệ màu", value: "CMYK + Xanh Rêu (C72 M38 Y78 K32)" },
      { label: "Gia công sau in", value: "Cán màng mờ 1 mặt, ép kim vàng mờ, bế dán máy" },
      { label: "Công cụ / Kỹ thuật", value: "Adobe Illustrator, PDF/X-4, Bleed +3mm" },
    ],
  },

  {
    id: "dalat-roastery",
    code: "02 / PACKAGING",
    category: "packaging",
    categoryLabel: "Túi giấy & Bao bì",
    mode: "dieline",
    title: "Bộ Túi & Hộp Quà Cà Phê Đà Lạt Roastery",
    summary: "Kraft Nhật 280gsm • 2 màu pha Pantone • Bế rãnh dây",
    thumbnail: "./images/02-coffee-mockup.svg",

    mockupImage: "./images/02-coffee-mockup.svg",
    dielineImage: "./images/02-coffee-dieline.svg",

    gallery: [
      {
        src: "./images/02-coffee-mockup.svg",
        label: "Mockup thành phẩm",
        type: "mockup",
      },
      {
        src: "./images/02-coffee-dieline.svg",
        label: "Khuôn bế (Dieline)",
        type: "dieline",
      },
      {
        src: "./images/02-coffee-detail.svg",
        label: "Bảng màu pha & giấy",
        type: "detail",
      },
    ],

    description:
      "Bộ túi quà tặng và hộp cứng cà phê rang xay đặc sản in trên nền giấy Kraft không tráng phủ. Sử dụng màu pha Pantone 5545 U tăng độ phủ mực và thiết lập Overprint Black cho chữ nhỏ dưới 8pt nhằm tránh lệch chồng màu khi in offset tốc độ cao.",

    specs: [
      { label: "Kích thước", value: "200 × 280 × 90 mm (Khổ trải: 595 × 385 mm)" },
      { label: "Chất liệu", value: "Kraft Nhật nâu 280gsm, quai ruy-băng cotton" },
      { label: "Hệ màu", value: "2 màu pha Pantone 5545 U + K100 Overprint" },
      { label: "Gia công sau in", value: "Bế rãnh xỏ dây 20×3mm, gấp dán máy, tai dán trái 15mm" },
      { label: "Công cụ / Kỹ thuật", value: "Illustrator, InDesign, Tách bản pha Pantone" },
    ],
  },

  {
    id: "tiem-tra-la-decal",
    code: "03 / DECAL",
    category: "decal",
    categoryLabel: "Decal & Tem nhãn",
    mode: "gallery",
    title: "Bộ Tem Nhãn Decal Chống Thấm Tiệm Trà Lá",
    summary: "Decal nhựa PVC mờ • Bế demi A3+ • 24 tem/tờ",
    thumbnail: "./images/03-tea-decal-main.svg",

    gallery: [
      {
        src: "./images/03-tea-decal-main.svg",
        label: "Bộ tem thành phẩm",
      },
      {
        src: "./images/03-tea-decal-sheet.svg",
        label: "Dàn bình bài bế A3+",
      },
    ],

    description:
      "Thiết kế đồng bộ 3 quy cách tem dán hũ trà (tem chính dạng vòm, tem niêm phong tròn Ø45mm và tem lô sản xuất bo góc). Dàn bình chung trên khổ A3+ (320×450mm) gắn sẵn 4 bo-mắt đọc quang học cho máy bế Graphtec, tối ưu 88% diện tích giấy.",

    specs: [
      { label: "Kích thước", value: "Tem chính 68×108mm • Tròn Ø45mm • Lô 75×32mm" },
      { label: "Chất liệu", value: "Decal nhựa PVC trắng mờ kháng nước" },
      { label: "Hệ màu", value: "CMYK (Mực Eco-Solvent / UV)" },
      { label: "Gia công sau in", value: "Cán màng mờ, bế demi Spot CutContour" },
      { label: "Công cụ / Kỹ thuật", value: "Illustrator, Cutting Master, Optical Mark" },
    ],
  },

  {
    id: "lam-thao-serum",
    code: "04 / DECAL",
    category: "decal",
    categoryLabel: "Decal & Tem nhãn",
    mode: "gallery",
    title: "Nhãn Cuộn Chai Serum Mỹ Phẩm Lâm Thảo",
    summary: "Decal xi bạc mờ • In Flexo UV • Lõi Ø76mm",
    thumbnail: "./images/04-serum-label-main.svg",

    gallery: [
      {
        src: "./images/04-serum-label-main.svg",
        label: "Phối cảnh & trải phẳng",
      },
      {
        src: "./images/04-serum-label-roll.svg",
        label: "Sơ đồ xả cuộn #3",
      },
    ],

    description:
      "Thiết kế nhãn quấn tròn cho chai serum thủy tinh hổ phách 30ml. Xử lý lưới chữ thành phần siêu nhỏ 4.5pt sắc nét trên nền decal xi bạc có lót trắng (White Ink), đồng thời bàn giao sơ đồ chiều xả cuộn #3 khớp với dây chuyền dán nhãn tự động của xưởng.",

    specs: [
      { label: "Kích thước", value: "98 × 46 mm (Bo góc R2, Step 50mm, Gap 4mm)" },
      { label: "Chất liệu", value: "Decal nhựa xi bạc mờ chống dầu & tinh chất" },
      { label: "Hệ màu", value: "CMYK + 1 lớp mực trắng lót (Spot White)" },
      { label: "Gia công sau in", value: "In Flexo UV, bế cuộn lõi Ø76mm, chiều ra #3" },
      { label: "Công cụ / Kỹ thuật", value: "Illustrator, Kiểm tra Barcode EAN-13" },
    ],
  },

  {
    id: "ai-logo-restore",
    code: "05 / AI PREPRESS",
    category: "ai",
    categoryLabel: "Xử lý AI & Chế bản",
    mode: "compare",
    title: "Phục Chế & Vector Hóa Logo Khách Hàng Vỡ Nét",
    summary: "AI Upscale 4× • Vẽ lại Vector • Chuẩn ép kim",
    thumbnail: "./images/05-ai-logo-after.svg",

    // Hai ảnh dùng cho thanh trượt Before / After
    beforeImage: "./images/05-ai-logo-before.svg",
    afterImage: "./images/05-ai-logo-after.svg",
    beforeLabel: "Trước: 72 DPI / Vỡ nét",
    afterLabel: "Sau: Vector / 300 DPI",

    description:
      "Khách hàng chỉ còn ảnh chụp logo JPEG nén kích thước nhỏ (320×240px) bị dính nền xám và răng cưa không thể làm khuôn ép kim. Kết hợp AI khử nhiễu, nâng độ phân giải 4× để làm rõ cấu trúc nét, sau đó đồ lại hoàn toàn bằng Vector Bezier sắc nét.",

    specs: [
      { label: "Kích thước", value: "Đầu vào 320×240px → Vector vô cực" },
      { label: "Chất liệu", value: "Xuất file cho túi giấy, hộp cứng & danh thiếp" },
      { label: "Hệ màu", value: "RGB (Gốc) → CMYK + Spot Foil Vàng mờ" },
      { label: "Gia công sau in", value: "Đủ độ sắc nét xuất khuôn kẽm CNC ép kim" },
      { label: "Công cụ / Kỹ thuật", value: "AI Super-Resolution, Illustrator Pen Tool" },
    ],
  },

  {
    id: "ai-bleed-outpaint",
    code: "06 / AI PREPRESS",
    category: "ai",
    categoryLabel: "Xử lý AI & Chế bản",
    mode: "compare",
    title: "Mở Rộng Tràn Lề (Bleed) & Khử Moiré Bằng AI",
    summary: "AI Generative Expand • +3mm Bleed • FOGRA39",
    thumbnail: "./images/06-ai-bleed-after.svg",

    beforeImage: "./images/06-ai-bleed-before.svg",
    afterImage: "./images/06-ai-bleed-after.svg",
    beforeLabel: "Trước: Thiếu Bleed / Moiré",
    afterLabel: "Sau: +3mm Bleed / CMYK",

    description:
      "File ấn phẩm khách gửi bị cắt sát viền (0mm bleed) dễ lộ mép trắng khi dao xén lệch và dính sọc moiré do chụp lại từ ấn phẩm cũ. Ứng dụng AI Generative Expand để bù tràn lề +3mm liền mạch cả 4 cạnh, lọc moiré tần số FFT và cân màu chuẩn ISO Coated FOGRA39.",

    specs: [
      { label: "Kích thước", value: "Thành phẩm 210×297mm (+3mm Bleed mỗi cạnh)" },
      { label: "Chất liệu", value: "Poster / Bìa catalog giấy Couche 250gsm" },
      { label: "Hệ màu", value: "RGB → CMYK Coated FOGRA39 (300 DPI)" },
      { label: "Gia công sau in", value: "Gắn dấu xén Crop Marks, sẵn sàng bình bản" },
      { label: "Công cụ / Kỹ thuật", value: "Photoshop AI Expand, FFT Descreen, Preflight" },
    ],
  },
];
