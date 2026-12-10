/**
 * Bài viết chuyên đề "Xuân Đinh Mùi 2027".
 * Mọi mốc ngày, Can Chi, hướng Hỷ Thần – Tài Thần, giờ Hoàng Đạo và Phi Tinh được
 * đối chiếu với `shared/src/utils/tetCalendar.mjs` (đọc từ lịch lunar-javascript).
 */
export const TET_CATEGORY = { id: 'tet-2027', label: '🧧 Xuân Đinh Mùi 2027' };

const base = {
  category: TET_CATEGORY.id,
  categoryLabel: 'Xuân Đinh Mùi 2027',
  publishedAt: '2026-12-10',
  season: 'tet-2027',
};

export const TET_ARTICLES = [
  {
    ...base,
    slug: 'tong-quan-nam-dinh-mui-2027-thien-ha-thuy',
    title: 'Tổng Quan Năm Đinh Mùi 2027: Thiên Hà Thủy, Tứ Hóa & Những Điều Cần Biết Trước Tết',
    subtitle: 'Năm Đinh Mùi không có ngày 30 Tết, Lập Xuân đến trước Mùng 1 hai ngày và Cửu Tử nhập trung cung.',
    level: 'Cơ bản',
    readMinutes: 8,
    featured: true,
    accentIcon: '🐐',
    relatedAppId: 'tuvi',
    excerpt:
      'Tết Nguyên Đán Đinh Mùi rơi vào Thứ Bảy 06/02/2027. Năm nay mang Nạp Âm Thiên Hà Thủy (nước mưa trên trời), Tứ Hóa can Đinh gồm Thái Âm Lộc – Thiên Đồng Quyền – Thiên Cơ Khoa – Cự Môn Kỵ, và sao Cửu Tử – vượng khí của Vận 9 – bay vào trung cung.',
    keyTakeaways: [
      'Mùng 1 Tết: Thứ Bảy 06/02/2027. Giao thừa vào tối 29 tháng Chạp (05/02/2027) vì tháng Chạp năm Bính Ngọ chỉ có 29 ngày.',
      'Nạp Âm Thiên Hà Thủy: nước mưa nuôi dưỡng vạn vật — hợp tinh thần gieo hạt, chăm chút, tích lũy hơn là bùng nổ.',
      'Tứ Hóa can Đinh: Thái Âm hóa Lộc, Thiên Đồng hóa Quyền, Thiên Cơ hóa Khoa, Cự Môn hóa Kỵ — năm của sự mềm mỏng, kế hoạch và cẩn trọng lời nói.',
      'Phi Tinh 2027: Cửu Tử nhập trung cung; Ngũ Hoàng ở Chính Bắc, Nhị Hắc ở Chính Tây.',
    ],
    sections: [
      {
        heading: '1. Các mốc thời gian quan trọng mùa Tết 2027',
        paragraphs: [
          'Theo lịch Âm Dương hiện hành, năm Bính Ngọ (2026) kết thúc bằng tháng Chạp thiếu (29 ngày). Vì vậy Tết Đinh Mùi không có ngày "30 Tết": đêm Giao thừa là tối 29 tháng Chạp, tức thứ Sáu 05/02/2027.',
        ],
        bullets: [
          '23 tháng Chạp – tiễn Ông Công Ông Táo: Thứ Bảy 30/01/2027.',
          'Tiết Lập Xuân: Thứ Năm 04/02/2027 (mốc đổi năm của Tứ Trụ và Cửu Tinh).',
          'Giao thừa: tối Thứ Sáu 05/02/2027 (29 tháng Chạp).',
          'Mùng 1 Tết Nguyên Đán: Thứ Bảy 06/02/2027.',
          'Rằm tháng Giêng (Tết Nguyên Tiêu): Thứ Bảy 20/02/2027.',
        ],
      },
      {
        heading: '2. Thiên Hà Thủy — nước mưa trên trời nói gì về khí chất năm mới?',
        paragraphs: [
          'Trong Lục Thập Hoa Giáp, hai năm Bính Ngọ và Đinh Mùi cùng mang Nạp Âm Thiên Hà Thủy. Cổ nhân ví đây là nước mưa, sương móc từ trời rơi xuống: không cuồn cuộn như Đại Hải Thủy, không chảy xiết như Trường Lưu Thủy mà thấm dần, tưới tắm và làm mềm đất.',
          'Dịch sang ngôn ngữ đời sống, đây là năm phù hợp với những kế hoạch bền bỉ, nuôi dưỡng quan hệ, học thêm kỹ năng, chăm sóc sức khỏe và tài chính theo kiểu "mưa dầm thấm lâu". Thiên Can Đinh thuộc Hỏa âm (ngọn nến, ánh đèn) đi cùng Địa Chi Mùi thuộc Thổ: ấm áp, kín đáo và thiên về sự chăm chút.',
        ],
      },
      {
        heading: '3. Tứ Hóa can Đinh làm rung động lá số thế nào?',
        paragraphs: [
          'Tứ Hóa năm (lưu niên Tứ Hóa) phụ thuộc Thiên Can của năm. Với can Đinh, các trường phái Tử Vi đều thống nhất bộ Tứ Hóa sau:',
        ],
        bullets: [
          'Thái Âm hóa Lộc: lợi về tích lũy, nhà cửa, phụ nữ và các công việc cần sự tỉ mỉ, kín đáo.',
          'Thiên Đồng hóa Quyền: quyền chủ động đến từ sự ôn hòa, biết hưởng thụ và chăm sóc tinh thần.',
          'Thiên Cơ hóa Khoa: danh tiếng nhờ mưu lược, lên kế hoạch, học thuật, công nghệ.',
          'Cự Môn hóa Kỵ: dễ phát sinh hiểu lầm, khẩu thiệt; cần rõ ràng trong hợp đồng và lời ăn tiếng nói.',
        ],
        callout:
          'Mở TuViNow → tab "Tử Vi Năm", chọn năm 2027 để xem Lưu Lộc, Lưu Kỵ rơi vào cung nào trên chính lá số của bạn — đó mới là điều quyết định ảnh hưởng thực tế.',
      },
      {
        heading: '4. Phi Tinh năm 2027: Cửu Tử nhập trung cung',
        paragraphs: [
          'Năm 2027 sao Cửu Tử (vượng khí của Hạ Nguyên Vận 9: 2024–2043) bay vào trung cung. Theo thứ tự Lạc Thư, các sao còn lại phân bố: Nhất Bạch – Tây Bắc, Nhị Hắc – Chính Tây, Tam Bích – Đông Bắc, Tứ Lục – Chính Nam, Ngũ Hoàng – Chính Bắc, Lục Bạch – Tây Nam, Thất Xích – Chính Đông, Bát Bạch – Đông Nam.',
          'Thái Tuế năm Đinh Mùi nằm ở cung Mùi (Tây Nam), Tuế Phá ở Sửu (Đông Bắc), Tam Sát ở Chính Tây. Khi dọn nhà đón Tết, bạn chỉ cần nhớ nguyên tắc: phương có sao cát thì giữ sáng sủa, thông thoáng; phương có Ngũ Hoàng, Nhị Hắc thì hạn chế khoan đục, sửa chữa lớn.',
        ],
      },
      {
        heading: '5. Thái độ đúng khi xem vận năm mới',
        paragraphs: [
          'Vận năm chỉ là "thời tiết" chung; còn bạn có mang ô, chọn đường đi hay không mới quyết định kết quả. Hãy dùng các thông tin trên như một tấm bản đồ để lên kế hoạch chủ động thay vì lo lắng. Một năm mềm mỏng như Thiên Hà Thủy rất hợp để vun đắp từng chút một.',
        ],
      },
    ],
  },
  {
    ...base,
    slug: 'chon-tuoi-xong-dat-tet-2027-theo-can-chi-ngu-hanh',
    title: 'Chọn Tuổi Xông Đất Tết Đinh Mùi 2027: Công Thức Can Chi – Ngũ Hành Minh Bạch',
    subtitle: 'Hiểu rõ từng tiêu chí cộng – trừ điểm để tự chọn người xông nhà thay vì tin vào bảng tra không nguồn gốc.',
    level: 'Cơ bản',
    readMinutes: 7,
    featured: true,
    accentIcon: '🧧',
    relatedAppId: 'tuvi',
    excerpt:
      'Tục xông đất dựa trên niềm tin "đầu xuôi đuôi lọt". Thay vì những bảng tra chép lại, bài viết công khai bộ tiêu chí Can Chi – Ngũ Hành phổ biến nhất để bạn tự đối chiếu, kèm công cụ tính tự động trong chuyên mục Tết 2027.',
    keyTakeaways: [
      'Ưu tiên tuổi Tam Hợp (Hợi – Mão – Mùi) hoặc Lục Hợp (Ngọ) với năm Mùi, đồng thời hợp tuổi gia chủ.',
      'Tránh tuổi Sửu (xung Mùi) và người đang năm tuổi Mùi xông đất năm 2027.',
      'Nạp Âm của người xông đất sinh cho mệnh gia chủ là điểm cộng lớn nhất.',
      'Tính cách vui vẻ, sức khỏe tốt, công việc thuận lợi của người xông đất quan trọng không kém con số.',
    ],
    sections: [
      {
        heading: '1. Xông đất là gì và vì sao cần chọn tuổi?',
        paragraphs: [
          'Người xông đất là vị khách đầu tiên bước vào nhà sau thời khắc Giao thừa. Quan niệm dân gian cho rằng khí chất của người này ảnh hưởng tới không khí cả năm của gia đình. Việc chọn tuổi thực chất là tìm người có Can Chi – Ngũ Hành hài hòa với năm mới và với gia chủ.',
        ],
      },
      {
        heading: '2. Bộ tiêu chí chấm điểm (đã công khai trong công cụ)',
        paragraphs: ['HuyenHocApp dùng 5 tiêu chí truyền thống, cộng dồn thành điểm tổng:'],
        bullets: [
          'Địa Chi khách so với năm và với gia chủ: Tam Hợp / Lục Hợp +2; Tương Hình −1; Lục Hại −2; Lục Xung −3.',
          'Khách trùng tuổi năm (năm tuổi): −2.',
          'Thiên Can khách so với năm và gia chủ: Thiên Can hợp (Giáp–Kỷ, Ất–Canh, Bính–Tân, Đinh–Nhâm, Mậu–Quý) +1; Thiên Can xung (Giáp–Canh, Ất–Tân, Bính–Nhâm, Đinh–Quý) −1.',
          'Nạp Âm khách so với gia chủ: khách sinh chủ +2, tương hòa +1, chủ sinh khách 0, chủ khắc khách −1, khách khắc chủ −2.',
          'Nạp Âm khách so với năm Thiên Hà Thủy: tương sinh +1, tương khắc −1.',
        ],
        callout:
          'Vào menu "Tết 2027" → công cụ "Xem tuổi xông đất", nhập năm sinh âm lịch của gia chủ để nhận danh sách tuổi nên mời / nên tránh kèm lý do từng điểm.',
      },
      {
        heading: '3. Những tuổi thuận với năm Đinh Mùi',
        paragraphs: [
          'Xét riêng quan hệ với năm, Địa Chi Hợi, Mão (Tam Hợp Mộc cục) và Ngọ (Lục Hợp) được cộng điểm; Thiên Can Nhâm hợp với Đinh. Các tuổi Sửu (Lục Xung), Tý (Lục Hại) và Tuất (Tương Hình) bị trừ điểm. Tuy nhiên kết quả cuối cùng phải xét thêm tuổi gia chủ, vì một tuổi rất hợp năm nhưng xung gia chủ vẫn không phải lựa chọn tốt nhất.',
        ],
      },
      {
        heading: '4. Đừng quên yếu tố con người',
        paragraphs: [
          'Một người hợp tuổi nhưng đang buồn phiền, có tang hoặc ốm yếu thường không được mời xông đất theo phong tục. Ngược lại, người vui vẻ, nhanh nhẹn, quý mến gia đình bạn chính là "tuổi đẹp" nhất. Hãy dùng con số để tham khảo, còn tình cảm để quyết định.',
        ],
      },
    ],
  },
  {
    ...base,
    slug: 'gio-dep-huong-xuat-hanh-mung-1-den-mung-4-tet-2027',
    title: 'Giờ Hoàng Đạo & Hướng Xuất Hành Mùng 1 – Mùng 4 Tết Đinh Mùi 2027',
    subtitle: 'Hướng Hỷ Thần, Tài Thần và các khung giờ Hoàng Đạo được tra trực tiếp từ lịch Can Chi.',
    level: 'Cơ bản',
    readMinutes: 6,
    featured: false,
    accentIcon: '🧭',
    relatedAppId: 'tuvi',
    excerpt:
      'Xuất hành đầu năm theo hướng Hỷ Thần (niềm vui) hoặc Tài Thần (tài lộc), vào giờ Hoàng Đạo, là phong tục đẹp của người Việt. Dưới đây là lịch chi tiết 4 ngày đầu năm Đinh Mùi.',
    keyTakeaways: [
      'Mùng 1 (06/02/2027, ngày Bính Thìn – Kim Quỹ Hoàng Đạo): Hỷ Thần và Tài Thần cùng ở Tây Nam.',
      'Mùng 2 (07/02/2027, ngày Đinh Tỵ – Thiên Đức Hoàng Đạo): Hỷ Thần Chính Nam, Tài Thần Tây Nam.',
      'Mùng 3 (08/02/2027, ngày Mậu Ngọ – Bạch Hổ Hắc Đạo): nên chọn giờ Hoàng Đạo nếu cần đi xa.',
      'Mùng 4 (09/02/2027, ngày Kỷ Mùi – Ngọc Đường Hoàng Đạo): Hỷ Thần Đông Bắc, Tài Thần Chính Bắc.',
    ],
    sections: [
      {
        heading: '1. Mùng 1 Tết – Thứ Bảy 06/02/2027 (ngày Bính Thìn)',
        paragraphs: ['Ngày Kim Quỹ Hoàng Đạo. Hướng Hỷ Thần: Tây Nam. Hướng Tài Thần: Tây Nam. Ngày xung tuổi Canh Tuất.'],
        bullets: [
          'Giờ Hoàng Đạo: Dần (03:00–04:59), Thìn (07:00–08:59), Tỵ (09:00–10:59), Thân (15:00–16:59), Dậu (17:00–18:59), Hợi (21:00–22:59).',
        ],
      },
      {
        heading: '2. Mùng 2 Tết – Chủ Nhật 07/02/2027 (ngày Đinh Tỵ)',
        paragraphs: ['Ngày Thiên Đức Hoàng Đạo. Hướng Hỷ Thần: Chính Nam. Hướng Tài Thần: Tây Nam. Ngày xung tuổi Tân Hợi.'],
        bullets: [
          'Giờ Hoàng Đạo: Sửu (01:00–02:59), Thìn (07:00–08:59), Ngọ (11:00–12:59), Mùi (13:00–14:59), Tuất (19:00–20:59), Hợi (21:00–22:59).',
        ],
      },
      {
        heading: '3. Mùng 3 Tết – Thứ Hai 08/02/2027 (ngày Mậu Ngọ)',
        paragraphs: ['Ngày Bạch Hổ Hắc Đạo. Hướng Hỷ Thần: Đông Nam. Hướng Tài Thần: Chính Bắc. Ngày xung tuổi Nhâm Tý.'],
        bullets: [
          'Giờ Hoàng Đạo: Tý (23:00–00:59), Sửu (01:00–02:59), Mão (05:00–06:59), Ngọ (11:00–12:59), Thân (15:00–16:59), Dậu (17:00–18:59).',
        ],
      },
      {
        heading: '4. Mùng 4 Tết – Thứ Ba 09/02/2027 (ngày Kỷ Mùi)',
        paragraphs: ['Ngày Ngọc Đường Hoàng Đạo. Hướng Hỷ Thần: Đông Bắc. Hướng Tài Thần: Chính Bắc. Ngày xung tuổi Quý Sửu.'],
        bullets: [
          'Giờ Hoàng Đạo: Dần (03:00–04:59), Mão (05:00–06:59), Tỵ (09:00–10:59), Thân (15:00–16:59), Tuất (19:00–20:59), Hợi (21:00–22:59).',
        ],
        callout:
          'Hướng xuất hành được tính từ nơi bạn đang ở. Chỉ cần đi về hướng đó một đoạn ngắn (đến chùa, nhà người thân, công viên…) rồi tiếp tục lịch trình là đủ ý nghĩa.',
      },
      {
        heading: '5. Hiểu đúng về giờ Hoàng Đạo',
        paragraphs: [
          'Mỗi ngày có 12 canh giờ, luân phiên do 12 vị thần trực (Thanh Long, Minh Đường, Kim Quỹ, Thiên Đức, Ngọc Đường, Tư Mệnh là Hoàng Đạo; Thiên Hình, Chu Tước, Bạch Hổ, Thiên Lao, Huyền Vũ, Câu Trận là Hắc Đạo). Đây là quy ước lịch pháp cổ để chọn thời điểm thuận lợi, không phải lời cấm đoán tuyệt đối.',
        ],
      },
    ],
  },
  {
    ...base,
    slug: 'phi-tinh-2027-don-nha-don-tet-kich-vuong-khi',
    title: 'Phi Tinh Huyền Không 2027: Dọn Nhà Đón Tết, Kích Vượng Khí & Giữ Yên Phương Ngũ Hoàng',
    subtitle: 'Cửu Tử nhập trung cung — trung tâm ngôi nhà chính là nơi nên sáng sủa, ấm áp nhất dịp Tết.',
    level: 'Trung cấp',
    readMinutes: 7,
    featured: false,
    accentIcon: '🏮',
    relatedAppId: 'tuvi',
    excerpt:
      'Mỗi năm 9 sao Huyền Không lại đổi chỗ. Năm 2027, Cửu Tử – sao vượng khí của Vận 9 – nằm ở trung cung, Ngũ Hoàng ở Chính Bắc và Nhị Hắc ở Chính Tây. Đây là hướng dẫn dọn dẹp, bài trí đón Tết thực tế và không mê tín.',
    keyTakeaways: [
      'Trung cung (Cửu Tử): thắp đèn ấm, hoa đỏ, câu đối Tết tại khu vực giữa nhà/phòng khách.',
      'Tây Bắc (Nhất Bạch) và Chính Nam (Tứ Lục): hợp kích hoạt quý nhân và học hành.',
      'Chính Bắc (Ngũ Hoàng) và Chính Tây (Nhị Hắc): giữ yên tĩnh, tránh khoan đục, sửa chữa lớn trong năm.',
      'Tây Nam là phương Thái Tuế: tránh động thổ lớn hướng này.',
    ],
    sections: [
      {
        heading: '1. Bản đồ 9 sao năm Đinh Mùi',
        paragraphs: ['Phi tinh năm đổi tại tiết Lập Xuân (04/02/2027). Thứ tự phân bố theo Lạc Thư:'],
        bullets: [
          'Trung cung: Cửu Tử (vượng khí Vận 9 – hỷ sự, danh tiếng).',
          'Tây Bắc: Nhất Bạch (sinh khí – quý nhân, nhân duyên).',
          'Chính Tây: Nhị Hắc (bệnh phù – dễ mệt mỏi).',
          'Đông Bắc: Tam Bích (thị phi – tranh cãi).',
          'Chính Nam: Tứ Lục (Văn Xương – học hành, sáng tạo).',
          'Chính Bắc: Ngũ Hoàng (đại sát – trở ngại).',
          'Tây Nam: Lục Bạch (quyền lực, chính tài).',
          'Chính Đông: Thất Xích (hao tài, khẩu thiệt).',
          'Đông Nam: Bát Bạch (thoái khí trong Vận 9 nhưng vẫn chủ tích lũy).',
        ],
      },
      {
        heading: '2. Dọn nhà đón Tết theo từng phương',
        paragraphs: [
          'Không cần mua vật phẩm đắt tiền. Nguyên lý Huyền Không chủ yếu là "động – tĩnh": sao tốt thì làm cho phương đó sáng, sạch, có người qua lại; sao xấu thì để yên, gọn gàng, khô ráo.',
        ],
        bullets: [
          'Giữa nhà: lau dọn kỹ, bật đèn vàng ấm, đặt bình hoa đào/mai, mâm ngũ quả.',
          'Góc Chính Nam: hợp đặt bàn học cho con, giá sách, bút lông khai bút đầu năm.',
          'Góc Tây Bắc: hợp đặt bàn làm việc, cây xanh thủy sinh, đón quý nhân.',
          'Góc Chính Bắc & Chính Tây: dọn gọn, không chất đồ cồng kềnh, tránh khoan tường, đục phá trong năm.',
        ],
        callout:
          'TuViNow có trang "Huyền Không" với la bàn và bản đồ mặt bằng: bạn có thể đặt hướng nhà thật để xem phi tinh rơi vào phòng nào.',
      },
      {
        heading: '3. Thái Tuế, Tuế Phá và Tam Sát năm 2027',
        paragraphs: [
          'Thái Tuế năm Đinh Mùi ở cung Mùi (Tây Nam), Tuế Phá ở cung Sửu (Đông Bắc), Tam Sát ở Chính Tây. Truyền thống khuyên không nên khởi công động thổ lớn tại các phương này trong năm. Việc sinh hoạt bình thường, kê lại đồ đạc nhẹ nhàng thì không đáng lo.',
        ],
      },
    ],
  },
  {
    ...base,
    slug: 'tam-tai-thai-tue-2027-hieu-dung-khong-so-giai-han',
    title: 'Tam Tai, Phạm Thái Tuế Năm 2027: Hiểu Đúng Để Không Bị Hù Dọa "Giải Hạn"',
    subtitle: 'Tuổi Hợi – Mão – Mùi bước vào năm cuối Tam Tai; tuổi Mùi, Sửu, Tuất, Tý cần lưu ý Thái Tuế — nhưng chẳng có gì phải sợ.',
    level: 'Cơ bản',
    readMinutes: 6,
    featured: false,
    accentIcon: '🪷',
    relatedAppId: 'tuvi',
    excerpt:
      'Mỗi dịp Tết, cụm từ "Tam Tai", "phạm Thái Tuế" lại khiến nhiều người lo lắng và tốn kém cho các dịch vụ giải hạn. Bài viết giải thích nguồn gốc và cách ứng xử tỉnh táo, tích cực.',
    keyTakeaways: [
      'Năm 2027 (Mùi) là năm Tam Tai thứ ba – năm cuối – của các tuổi Hợi, Mão, Mùi (chu kỳ Tỵ – Ngọ – Mùi).',
      'Phạm Thái Tuế 2027: tuổi Mùi (năm tuổi), Sửu (xung), Tuất (hình), Tý (hại).',
      'Đây là lời nhắc thận trọng, không phải án phạt; cách "hóa giải" tốt nhất là sống điều độ, lên kế hoạch và làm việc thiện.',
    ],
    sections: [
      {
        heading: '1. Tam Tai được tính như thế nào?',
        paragraphs: [
          'Tam Tai xét theo nhóm Tam Hợp: Thân – Tý – Thìn gặp Tam Tai ở các năm Dần, Mão, Thìn; Tỵ – Dậu – Sửu ở Hợi, Tý, Sửu; Dần – Ngọ – Tuất ở Thân, Dậu, Tuất; Hợi – Mão – Mùi ở Tỵ, Ngọ, Mùi. Năm 2025 (Tỵ), 2026 (Ngọ), 2027 (Mùi) là chu kỳ Tam Tai của tuổi Hợi, Mão, Mùi — và 2027 là năm cuối cùng.',
        ],
      },
      {
        heading: '2. Phạm Thái Tuế năm Đinh Mùi',
        paragraphs: ['Thái Tuế là vị thần cai quản năm. Các tuổi được xem là "phạm" khi Địa Chi có quan hệ đặc biệt với Mùi:'],
        bullets: [
          'Tuổi Mùi: trực Thái Tuế (năm tuổi).',
          'Tuổi Sửu: xung Thái Tuế (Sửu – Mùi Lục Xung).',
          'Tuổi Tuất: hình Thái Tuế (Sửu – Tuất – Mùi Tam Hình).',
          'Tuổi Tý: hại Thái Tuế (Tý – Mùi Lục Hại).',
        ],
      },
      {
        heading: '3. Ứng xử tỉnh táo thay vì sợ hãi',
        paragraphs: [
          'Trong Tử Vi, ảnh hưởng thật của một năm phụ thuộc toàn bộ lá số: Đại Hạn, Tiểu Hạn, Lưu Niên Tứ Hóa… chứ không chỉ một con giáp. Vì vậy cùng tuổi Mùi nhưng có người năm 2027 rất thuận lợi.',
        ],
        bullets: [
          'Lên kế hoạch tài chính dự phòng, tránh đầu tư theo cảm hứng.',
          'Khám sức khỏe định kỳ, giữ nhịp sinh hoạt điều độ.',
          'Làm việc thiện, thăm hỏi người thân — vừa tốt cho tâm, vừa tạo quý nhân.',
          'Cẩn trọng khi lái xe, ký kết giấy tờ, giữ lời ăn tiếng nói ôn hòa.',
        ],
        callout:
          'Thay vì chi tiền cho những lễ "giải hạn" mập mờ, hãy mở TuViNow xem điểm 12 tháng năm 2027 trên lá số của chính bạn để biết tháng nào cần giữ nhịp.',
      },
    ],
  },
  {
    ...base,
    slug: 'gieo-que-khai-xuan-va-trai-bai-tarot-4-mua-2027',
    title: 'Gieo Quẻ Khai Xuân & Trải Bài Tarot 4 Mùa: Nghi Thức Đầu Năm Cho Người Hiện Đại',
    subtitle: 'Một câu hỏi rõ ràng, một quẻ Dịch và 5 lá Tarot đủ để vạch kế hoạch cho cả năm Đinh Mùi.',
    level: 'Cơ bản',
    readMinutes: 6,
    featured: false,
    accentIcon: '🎋',
    relatedAppId: 'iching',
    excerpt:
      'Xin quẻ đầu năm là nét văn hóa lâu đời. Bài viết hướng dẫn cách đặt câu hỏi khai xuân cho Kinh Dịch và cách trải bài Tarot 5 lá "Bản đồ năm mới 4 mùa" để chiêm nghiệm suốt 12 tháng.',
    keyTakeaways: [
      'Câu hỏi khai xuân nên mở và hướng hành động: "Năm 2027 tôi nên tập trung điều gì cho công việc?"',
      'Gieo một lần, ghi lại ngày giờ và lưu vào lịch sử để cuối năm đối chiếu nghiệm lý.',
      'Trải bài Tarot 4 Mùa gồm 5 lá: năng lượng chủ đạo + Xuân, Hạ, Thu, Đông.',
    ],
    sections: [
      {
        heading: '1. Chuẩn bị tâm thế trước khi gieo quẻ khai xuân',
        paragraphs: [
          'Chọn thời điểm yên tĩnh trong những ngày đầu năm, tốt nhất vào giờ Hoàng Đạo. Viết câu hỏi ra giấy, hít thở sâu vài nhịp rồi mới gieo. Kinh Dịch không trả lời "có/không" mà cho thấy thế vận động của sự việc — câu hỏi càng cụ thể, quẻ càng dễ đọc.',
        ],
        bullets: [
          'Nên hỏi: "Để công việc năm 2027 phát triển, tôi cần chú ý điều gì?"',
          'Tránh hỏi: "Năm nay tôi có giàu không?" (quá rộng, khó kiểm chứng).',
        ],
        callout:
          'Mở IChingNow, nhập câu hỏi, gieo 3 đồng xu 6 lần. Quẻ được lưu tự động để bạn ghi Nghiệm Lý sau mỗi quý.',
      },
      {
        heading: '2. Trải bài Tarot "Bản đồ năm mới 4 mùa"',
        paragraphs: ['Trải bài 5 lá giúp chia năm thành các giai đoạn rõ ràng:'],
        bullets: [
          'Lá 1 – Năng lượng chủ đạo của năm.',
          'Lá 2 – Mùa Xuân (tháng Giêng – tháng Ba âm lịch): hạt giống cần gieo.',
          'Lá 3 – Mùa Hạ (tháng Tư – tháng Sáu): điều cần đẩy mạnh.',
          'Lá 4 – Mùa Thu (tháng Bảy – tháng Chín): thành quả và điều chỉnh.',
          'Lá 5 – Mùa Đông (tháng Mười – tháng Chạp): điều cần buông bỏ, tổng kết.',
        ],
        callout: 'Trong TarotNow, chọn nhóm "Tết" → trải bài "Bản đồ năm mới 4 mùa" để rút 5 lá theo đúng bố cục này.',
      },
      {
        heading: '3. Giữ lại để đối chiếu cuối năm',
        paragraphs: [
          'Giá trị lớn nhất của quẻ đầu năm nằm ở việc nhìn lại. Hãy lưu kết quả vào NoteNow hoặc Nhật ký chiêm nghiệm, mỗi quý ghi 2–3 dòng về điều đã diễn ra. Đến Tết năm sau, bạn sẽ có một bộ tư liệu sống vô cùng quý.',
        ],
      },
    ],
  },
  {
    ...base,
    slug: 'lap-xuan-hay-mung-1-moc-doi-nam-trong-huyen-hoc',
    title: 'Lập Xuân Hay Mùng 1 Tết? Vì Sao Tử Vi, Tứ Trụ & Phong Thủy Đổi Năm Khác Nhau',
    subtitle: 'Năm 2027, Lập Xuân (04/02) đến trước Mùng 1 (06/02) hai ngày — người sinh trong khoảng này thuộc năm nào?',
    level: 'Trung cấp',
    readMinutes: 6,
    featured: false,
    accentIcon: '🌱',
    relatedAppId: 'tuvi',
    excerpt:
      'Cùng một em bé sinh ngày 05/02/2027 nhưng Tử Vi xếp vào năm Bính Ngọ, còn Tứ Trụ (Bát Tự) và Cửu Tinh lại tính là Đinh Mùi. Nguyên nhân nằm ở hai hệ lịch khác nhau: âm lịch theo Mặt Trăng và tiết khí theo Mặt Trời.',
    keyTakeaways: [
      'Tử Vi Đẩu Số dùng năm âm lịch: đổi năm tại Mùng 1 Tết (06/02/2027).',
      'Tứ Trụ (Bát Tự) và Huyền Không Phi Tinh dùng tiết khí: đổi năm tại Lập Xuân (04/02/2027).',
      'Người sinh 04/02 – 05/02/2027 cần ghi chú rõ hệ lịch khi xem các bộ môn khác nhau.',
    ],
    sections: [
      {
        heading: '1. Hai cách tính năm trong lịch pháp phương Đông',
        paragraphs: [
          'Âm lịch Việt Nam là lịch Âm Dương: tháng tính theo chu kỳ Mặt Trăng, nhưng có tháng nhuận để khớp với Mặt Trời. Song song đó, 24 tiết khí chia quỹ đạo Mặt Trời thành 24 phần đều nhau; Lập Xuân là tiết khí đầu tiên, khi Mặt Trời ở kinh độ hoàng đạo 315°.',
          'Vì Mùng 1 Tết dao động từ khoảng 21/01 đến 20/02 dương lịch, trong khi Lập Xuân gần như cố định quanh 04/02, hai mốc đổi năm này thường lệch nhau vài ngày đến vài tuần.',
        ],
      },
      {
        heading: '2. Mỗi bộ môn dùng mốc nào?',
        paragraphs: [],
        bullets: [
          'Tử Vi Đẩu Số: an sao theo ngày tháng năm âm lịch → đổi năm tại Mùng 1.',
          'Tứ Trụ / Bát Tự: trụ năm và trụ tháng tính theo tiết khí → đổi năm tại Lập Xuân.',
          'Huyền Không Phi Tinh: sao năm đổi tại Lập Xuân.',
          'Lục Hào: Nguyệt kiến (tháng) xét theo tiết khí; IChingNow có tùy chọn "Dùng lịch tiết khí".',
        ],
      },
      {
        heading: '3. Trường hợp đặc biệt của năm 2027',
        paragraphs: [
          'Lập Xuân rơi vào 04/02/2027, còn Mùng 1 Tết là 06/02/2027. Người sinh từ thời khắc Lập Xuân ngày 04/02/2027 đến hết ngày 05/02/2027 sẽ có năm khác nhau tùy bộ môn: theo Tử Vi vẫn là Bính Ngọ (chưa qua Mùng 1), theo Tứ Trụ đã là Đinh Mùi (đã qua Lập Xuân).',
        ],
        callout:
          'Khi nhập ngày sinh vào TuViNow, hệ thống tự quy đổi sang âm lịch chuẩn nên bạn không cần tự tính — chỉ cần nhập đúng ngày giờ dương lịch.',
      },
    ],
  },
];
