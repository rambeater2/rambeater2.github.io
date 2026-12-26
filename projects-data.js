/**
 * ============================================================================
 * FILE DỮ LIỆU PORTFOLIO SHOWCASE — DỄ TỰ SỬA (KHÔNG CẦN BIẾT CODE)
 * ============================================================================
 * HƯỚNG DẪN NHANH:
 * 1. Thay ảnh dự án:
 *    - Chép file ảnh (.jpg, .png, .webp hoặc .svg) vào thư mục `images/`
 *    - Sau đó đổi tên file ở dòng `images: [ "./images/..." ]` bên dưới.
 *    - Ảnh ĐẦU TIÊN trong mảng `images` sẽ tự động làm ảnh đại diện trên thẻ dự án.
 *
 * 2. Sửa thông tin liên hệ:
 *    - Chỉnh trong khối `PROFILE_DATA` ngay bên dưới (email, Zalo, Facebook, Behance).
 *
 * 3. Thêm dự án mới:
 *    - Sao chép 1 khối `{ ... }` trong `PROJECTS_DATA`, dán xuống dưới cùng
 *      và đổi `id`, `code`, `category`, `title`, `summary`, `description`, `tags`, `images`.
 *
 * 4. Luôn dùng đường dẫn tương đối bắt đầu bằng `./images/` để chạy mượt trên
 *    GitHub Pages, Vercel và Cloudflare Pages.
 * ============================================================================
 */

const PROFILE_DATA = {
  // Tên hiển thị trên Header & Footer
  name: "QUÁCH KHẢI TRUNG",
  roleTag: "AI PREPRESS & PACKAGING",
  location: "TP.HCM",

  // Email dùng cho nút "Sao chép Email" ở Footer
  email: "quachkhaitrung.print@gmail.com",

  // Link liên hệ nhanh (thay bằng link thật của bạn)
  zaloUrl: "https://zalo.me/0900000000",
  zaloLabel: "Nhắn Zalo",
  facebookUrl: "https://facebook.com/",
  behanceUrl: "https://behance.net/",
};

/**
 * DANH SÁCH 6 DỰ ÁN MẪU (THUẦN SHOWCASE HÌNH ẢNH)
 * -----------------------------------------------
 * Giá trị `category` hợp lệ (khớp với thanh lọc):
 *   - "packaging" : Túi giấy & Bao bì
 *   - "decal"     : Decal & Tem nhãn
 *   - "ai"        : Xử lý AI & Chế bản
 *
 * Mỗi dự án chỉ cần:
 *   - id          : mã định danh duy nhất (không dấu, không khoảng trắng)
 *   - code        : nhãn ngắn trên góc thẻ (ví dụ "01 / PACKAGING")
 *   - category    : danh mục lọc ("packaging" | "decal" | "ai")
 *   - title       : tên dự án
 *   - summary     : 1 dòng tóm tắt ngắn hiển thị dưới tên dự án
 *   - description : vài dòng mô tả hiển thị trong cửa sổ xem ảnh lớn (Lightbox)
 *   - tags        : 2–3 nhãn ngắn (mảng chữ)
 *   - images      : danh sách đường dẫn ảnh (ảnh đầu tiên là ảnh bìa)
 */
const PROJECTS_DATA = [
  {
    id: "moc-an-bag",
    code: "01 / PACKAGING",
    category: "packaging",
    title: "Túi Giấy Thời Trang Mộc An Atelier",
    summary: "Ivory 300gsm • Ép kim vàng mờ • Dây dù cotton",
    description:
      "Thiết kế cấu trúc và nhận diện túi giấy cho dòng thời trang linen cao cấp Mộc An Atelier. Bề mặt cán mờ kết hợp mực xanh rêu sâu và ép kim vàng mờ sắc nét, tạo cảm giác sang trọng và đồng bộ cùng thẻ tag treo sản phẩm.",
    tags: ["Ivory 300gsm", "Ép kim vàng mờ", "Cán màng mờ"],
    images: [
      "./images/01-moc-an-01.svg",
      "./images/01-moc-an-02.svg",
      "./images/01-moc-an-03.svg",
    ],
  },
  {
    id: "dalat-roastery",
    code: "02 / PACKAGING",
    category: "packaging",
    title: "Bộ Túi & Hộp Quà Cà Phê Đà Lạt Roastery",
    summary: "Kraft Nhật 280gsm • Hệ màu pha Pantone • Quai ruy-băng",
    description:
      "Hệ bao bì quà tặng và hộp cứng cà phê rang xay đặc sản in trên nền giấy Kraft không tráng phủ. Sử dụng 2 màu pha Pantone độ bám cao để chữ và biểu trưng luôn rõ nét, mang tinh thần thủ công mộc mạc của vùng cao nguyên.",
    tags: ["Kraft 280gsm", "Pantone 5545 U", "Bao bì quà tặng"],
    images: [
      "./images/02-dalat-01.svg",
      "./images/02-dalat-02.svg",
      "./images/02-dalat-03.svg",
    ],
  },
  {
    id: "tiem-tra-la-decal",
    code: "03 / DECAL",
    category: "decal",
    title: "Bộ Tem Nhãn Decal Chống Thấm Tiệm Trà Lá",
    summary: "Decal nhựa PVC mờ • Kháng nước 100% • Bế demi A3+",
    description:
      "Thiết kế đồng bộ 3 quy cách tem dán hũ trà gồm tem chính dạng vòm, tem niêm phong nắp tròn Ø45mm và tem thông tin lô sản xuất. Chất liệu decal nhựa PVC cán mờ giúp tem kháng nước, không bong mép khi bảo quản lạnh.",
    tags: ["Decal PVC mờ", "Kháng nước", "Tem hũ trà"],
    images: [
      "./images/03-tea-01.svg",
      "./images/03-tea-02.svg",
      "./images/03-tea-03.svg",
    ],
  },
  {
    id: "lam-thao-serum",
    code: "04 / DECAL",
    category: "decal",
    title: "Nhãn Cuộn Chai Serum Mỹ Phẩm Lâm Thảo",
    summary: "Decal xi bạc mờ • In Flexo UV • Lõi cuộn Ø76mm",
    description:
      "Nhãn quấn tròn cho chai serum thủy tinh hổ phách 30ml với bề mặt xi bạc mờ chống dầu tinh chất. Xử lý lớp mực trắng lót (Spot White) chuẩn xác giúp các chi tiết chữ thành phần siêu nhỏ vẫn sắc nét khi in Flexo UV.",
    tags: ["Decal xi bạc", "Flexo UV", "Spot White"],
    images: [
      "./images/04-serum-01.svg",
      "./images/04-serum-02.svg",
      "./images/04-serum-03.svg",
    ],
  },
  {
    id: "ai-logo-restore",
    code: "05 / AI PREPRESS",
    category: "ai",
    title: "Phục Chế & Vector Hóa Logo Chuẩn Ép Kim",
    summary: "AI Upscale 4× • Đồ nét Bezier • Xuất khuôn CNC",
    description:
      "Từ file ảnh JPEG nén độ phân giải thấp, ứng dụng công cụ AI nâng nét kết hợp vẽ lại toàn bộ đường cong Bezier sạch sẽ. Kết quả đạt độ sắc nét vô cực, sẵn sàng xuất khuôn kẽm CNC ép kim, dập chìm và in lụa.",
    tags: ["AI Upscale 4×", "Vector Bezier", "Chuẩn ép kim"],
    images: [
      "./images/05-ai-logo-01.svg",
      "./images/05-ai-logo-02.svg",
      "./images/05-ai-logo-03.svg",
    ],
  },
  {
    id: "ai-bleed-outpaint",
    code: "06 / AI PREPRESS",
    category: "ai",
    title: "Mở Rộng Tràn Lề & Chuẩn Hóa Màu Bằng AI",
    summary: "AI Expand +3mm • Lọc moiré FFT • ISO FOGRA39",
    description:
      "Tối ưu ấn phẩm poster và bìa catalog bị cắt sát viền bằng AI Generative Expand để bù tràn lề +3mm liền mạch cả 4 cạnh. Đồng thời khử sọc moiré và cân chỉnh hệ màu CMYK chuẩn ISO Coated FOGRA39 (300 DPI).",
    tags: ["AI Expand", "FOGRA39", "300 DPI CMYK"],
    images: [
      "./images/06-ai-expand-01.svg",
      "./images/06-ai-expand-02.svg",
      "./images/06-ai-expand-03.svg",
    ],
  },
];
