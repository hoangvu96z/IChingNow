export const APPS_CATALOG = [
  {
    id: 'tuvi',
    name: 'TuViNow',
    category: 'Đông Phương Mệnh Lý',
    icon: '🔮',
    path: '/tuvi/',
    tagline: 'Lập Lá Số Tử Vi, Vận Hạn 12 Tháng & Hợp Hôn',
    description:
      'An sao 14 Chính Tinh, 100+ Phụ Tinh, vòng Tứ Hóa (Lộc – Quyền – Khoa – Kỵ), biểu đồ vận trình 12 tháng âm lịch và luận giải Hợp Hôn chuyên sâu.',
    highlights: ['An lá số trọn đời', 'Biểu đồ 12 tháng', 'Hợp Hôn & Huyền Không'],
    ctaLabel: 'Mở TuViNow',
  },
  {
    id: 'iching',
    name: 'IChingNow',
    category: 'Chu Dịch & Chiêm Bốc',
    icon: '☯️',
    path: '/kinhdich/',
    tagline: 'Gieo Quẻ Kinh Dịch 64 Quẻ & Lục Hào Nạp Giáp',
    description:
      'Gieo quẻ 3 đồng xu, mai hoa dịch số hoặc nhập quẻ thủ công với đầy đủ Thế – Ứng, Lục Thân, Lục Thú, quẻ Biến và xuất dữ liệu phân tích AI.',
    highlights: ['Gieo 3 đồng xu', 'Lục Hào & Mai Hoa', 'Lưu lịch sử đồng bộ'],
    ctaLabel: 'Gieo Quẻ Kinh Dịch',
  },
  {
    id: 'tarot',
    name: 'TarotNow',
    category: 'Tây Phương Trực Giác',
    icon: '🃏',
    path: '/tarot/',
    tagline: 'Rút Bài Tarot 78 Lá, Trải Bài Đa Dạng & Hỏi Đáp AI',
    description:
      'Thực hành 78 lá bài Tarot (Rider-Waite chuẩn), từ rút 1 lá thông điệp ngày mới đến trải bài Tình Cảm, Sự Nghiệp 3–10 lá với phân tích ngữ cảnh.',
    highlights: ['78 lá xuôi & ngược', 'Nhiều kiểu trải bài', 'Luận giải theo câu hỏi'],
    ctaLabel: 'Rút Bài TarotNow',
  },
  {
    id: 'spiritnow',
    name: 'SpiritNow',
    category: 'Tổng Quan & Nhịp Sống',
    icon: '✨',
    path: '/spiritnow/',
    tagline: 'Bảng Tin Năng Lượng Hằng Ngày & Theo Dõi Chuỗi Thực Hành',
    description:
      'Tổng hợp quẻ ngày mới, thông điệp Tarot, nhịp Tử Vi và theo dõi chuỗi ngày chiêm nghiệm (Streak) đồng bộ qua tài khoản SSO duy nhất.',
    highlights: ['Điểm chạm mỗi sáng', 'Theo dõi Streak', 'Nhật ký liên ứng dụng'],
    ctaLabel: 'Xem SpiritNow',
  },
  {
    id: 'notenow',
    name: 'NoteNow',
    category: 'Tri Thức & Ghi Chép',
    icon: '📝',
    path: '/note/',
    tagline: 'Sổ Tay Ghi Chú Định Dạng Đẹp Cho Chiêm Nghiệm & Học Tập',
    description:
      'Lưu lại luận giải quẻ Kinh Dịch, ghi chú lá số Tử Vi hay checklist từng tháng từ TuViNow sang ghi chú có màu sắc, checklist và chia sẻ an toàn.',
    highlights: ['Nhận dữ liệu từ TuVi/Dịch', 'Trình soạn Rich-text', 'Checklist & gắn thẻ'],
    ctaLabel: 'Mở NoteNow',
  },
  {
    id: 'talkwithme',
    name: 'TalkWithMe',
    category: 'Cộng Đồng & Phản Hồi',
    icon: '💬',
    path: '/talk/',
    tagline: 'Hòm Thư Góp Ý, Báo Lỗi & Trao Đổi Trực Tiếp Với Đội Ngũ',
    description:
      'Gửi góp ý tính năng huyền học, báo sai lệch thuật toán an sao hay đề xuất chủ đề blog mới cực nhanh mà không cần thao tác rườm rà.',
    highlights: ['Gửi góp ý nhanh', 'Đính kèm ảnh minh họa', 'Phản hồi trực tiếp'],
    ctaLabel: 'Gửi Tin Nhắn',
  },
];

export const APPS_BY_ID = Object.fromEntries(APPS_CATALOG.map((app) => [app.id, app]));
