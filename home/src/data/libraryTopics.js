export const LIBRARY_TABS = [
  {
    id: 'tuvi',
    label: 'Tử Vi Đẩu Số',
    icon: '🔮',
    appId: 'tuvi',
    subcategories: [
      {
        id: 'chinh-tinh',
        label: '14 Chính Tinh',
        topics: [
          {
            id: 'tu-vi-tinh',
            name: 'Tử Vi Tinh',
            badge: 'Đế Tinh · Âm Thổ',
            summary:
              'Chủ về tôn quý, năng lực điều phối và cốt cách lãnh đạo; ưa gặp Tả Hữu, Khôi Việt, Xương Khúc để thành cách "Quân Thần Khánh Hội".',
            points: ['Khí chất đĩnh đạc, tự trọng cao', 'Dễ cô độc nếu thiếu cát tinh phò tá (Tại Dã Cô Quân)'],
            blogSlug: 'nhap-mon-12-cung-vi-tam-hop-tu-vi',
          },
          {
            id: 'thien-co',
            name: 'Thiên Cơ',
            badge: 'Mưu Lược · Âm Mộc',
            summary:
              'Chủ trí tuệ nhạy bén, khả năng phân tích, xoay xở linh hoạt và thiên hướng chuyên môn – tham mưu.',
            points: ['Nhanh nhạy chiến lược, hợp công nghệ & nghiên cứu', 'Dễ lao tâm hoặc đổi hướng nếu gặp Kỵ, Sát'],
            blogSlug: 'nhap-mon-12-cung-vi-tam-hop-tu-vi',
          },
          {
            id: 'thai-duong',
            name: 'Thái Dương',
            badge: 'Quang Minh · Dương Hỏa',
            summary:
              'Biểu trưng cho ánh sáng, danh tiếng, sự cống hiến và phụ thân/trượng phu; phân hóa rất mạnh giữa Miếu (ban ngày) và Hãm (ban đêm).',
            points: ['Hào sảng, nặng trách nhiệm xã hội', 'Cần soi Hóa Khoa, Hóa Lộc để bền lực'],
            blogSlug: 'vong-tu-hoa-va-bieu-do-van-trinh-12-thang',
          },
          {
            id: 'vu-khuc',
            name: 'Vũ Khúc',
            badge: 'Tài Tinh · Âm Kim',
            summary:
              'Ngôi sao thực thi kỷ luật, tài chính và nghị lực bền bỉ; hành động dứt khoát và trọng kết quả đo lường được.',
            points: ['Mạnh về quản trị tài chính, kỹ thuật, kinh doanh', 'Cần mềm hóa giao tiếp với người thân'],
            blogSlug: 'doc-hop-hon-tu-vi-khong-chi-nhin-cung-phu-the',
          },
          {
            id: 'thien-dong',
            name: 'Thiên Đồng',
            badge: 'Phúc Tinh · Dương Thủy',
            summary:
              'Chủ hưởng thụ lành mạnh, tâm hồn nghệ thuật, khả năng tái khởi động và dung hòa con người.',
            points: ['Khả năng hồi phục tinh thần nhanh', 'Cần kỷ luật để tránh an phận hoặc chần chừ'],
            blogSlug: 'nhap-mon-12-cung-vi-tam-hop-tu-vi',
          },
          {
            id: 'liem-trinh',
            name: 'Liêm Trinh',
            badge: 'Chính Khí · Âm Hỏa',
            summary:
              'Vừa là sao nguyên tắc – ngoại giao – pháp quy, vừa mang sắc thái Thứ Đào Hoa đầy nhiệt huyết và cảm xúc.',
            points: ['Sắc sảo trong quy tắc, thẩm mỹ, quản trị', 'Kỵ gặp Hình Kỵ hội tụ gây căng thẳng nội tâm'],
            blogSlug: 'vong-tu-hoa-va-bieu-do-van-trinh-12-thang',
          },
        ],
      },
      {
        id: 'tu-hoa',
        label: 'Bộ Tứ Hóa',
        topics: [
          {
            id: 'hoa-loc',
            name: 'Hóa Lộc',
            badge: 'Khởi Lộc · Hành Mộc',
            summary: 'Mở ra cơ hội tự nhiên, duyên giao tiếp, tài lộc lưu thông và cảm giác hứng khởi làm việc.',
            points: ['Mạnh nhất khi ở Mệnh, Tài, Quan hoặc hội Song Lộc', 'Nhắc tận dụng cơ hội mà vẫn giữ kế hoạch'],
            blogSlug: 'vong-tu-hoa-va-bieu-do-van-trinh-12-thang',
          },
          {
            id: 'hoa-quyen',
            name: 'Hóa Quyền',
            badge: 'Chủ Quyền · Hành Mộc/Hỏa',
            summary: 'Gia tăng trọng lượng tiếng nói, năng lực kiểm soát tiến độ và tinh thần tự chủ trước thử thách.',
            points: ['Tốt cho quản lý, đàm phán, bảo vệ quan điểm', 'Tránh áp đặt cứng nhắc khi đóng cung Nhân Sự'],
            blogSlug: 'vong-tu-hoa-va-bieu-do-van-trinh-12-thang',
          },
          {
            id: 'hoa-khoa',
            name: 'Hóa Khoa',
            badge: 'Quý Nhân · Hành Thủy/Mộc',
            summary: 'Ngôi sao của học vấn, chữ tín, chuyên môn và năng lực giải trừ hung hiểm nhẹ nhàng.',
            points: ['Hóa giải phần nào Kình Đà và Hóa Kỵ', 'Thuận lợi cho thi cử, chứng chỉ và xây thương hiệu'],
            blogSlug: 'vong-tu-hoa-va-bieu-do-van-trinh-12-thang',
          },
          {
            id: 'hoa-ky',
            name: 'Hóa Kỵ',
            badge: 'Chuyển Hóa · Hành Thủy',
            summary: 'Điểm hội tụ áp lực, sự cầu toàn hoặc điều cần rà soát kỹ; không đơn thuần là hung tinh.',
            points: ['Thúc đẩy tập trung sâu nhưng dễ gây vướng mắc giao tiếp', 'Là tín hiệu để phòng thủ và kiểm tra chi tiết'],
            blogSlug: 'vong-tu-hoa-va-bieu-do-van-trinh-12-thang',
          },
        ],
      },
      {
        id: 'cung-vi',
        label: 'Cung Vị & Cách Cục',
        topics: [
          {
            id: 'menh-than',
            name: 'Mệnh – Thân',
            badge: 'Trục Tiên & Hậu Thiên',
            summary: 'Cung Mệnh chỉ cốt lõi bản chất; cung Thân phản ánh môi trường thực thi mạnh dần theo tuổi đời.',
            points: ['Thân cư Quan: trọng sự nghiệp', 'Thân cư Tài: nhạy bén kinh tế', 'Thân cư Di: hướng ngoại'],
            blogSlug: 'nhap-mon-12-cung-vi-tam-hop-tu-vi',
          },
          {
            id: 'tam-phuong-tu-chinh',
            name: 'Tam Phương Tứ Chính',
            badge: 'Nguyên tắc đọc lưới',
            summary: 'Đánh giá đồng bộ Bản cung + 2 cung Tam Hợp + 1 cung Xung Chiếu để xác định lực sao thực tế.',
            points: ['Không kết luận vội chỉ vì 1 cung Vô Chính Diệu', 'Luôn kiểm tra Tuần, Triệt và 2 cung Giáp'],
            blogSlug: 'nhap-mon-12-cung-vi-tam-hop-tu-vi',
          },
          {
            id: 'hop-hon-chuyen-sau',
            name: 'Hợp Hôn 4 Trụ Cột',
            badge: 'Phu Thê & Tương Tác',
            summary: 'Kết hợp Nạp Âm, Địa Chi, Phi Tinh Tứ Hóa giữa hai lá số và tương thích tính cách thực tế.',
            points: ['Tránh mê tín tách cặp chỉ vì cung Phu Thê có Sát tinh', 'Xem thêm Phúc Đức và Tử Tức'],
            blogSlug: 'doc-hop-hon-tu-vi-khong-chi-nhin-cung-phu-the',
          },
        ],
      },
    ],
  },
  {
    id: 'iching',
    label: 'Kinh Dịch · Lục Hào',
    icon: '☯️',
    appId: 'iching',
    subcategories: [
      {
        id: 'nguyen-ly-que',
        label: 'Quẻ Chủ & Quẻ Biến',
        topics: [
          {
            id: 'bat-quai-don',
            name: 'Bát Quái Tiên/Hậu Thiên',
            badge: '8 Hình Tượng Cốt Lõi',
            summary: 'Càn (Trời), Đoài (Đầm), Ly (Lửa), Chấn (Sấm), Tốn (Gió), Khảm (Nước), Cấn (Núi), Khôn (Đất).',
            points: ['Mỗi quái đơn mang hành Ngũ Hành riêng', 'Xếp 2 quái thành 64 quẻ hoàn chỉnh'],
            blogSlug: 'kinh-dich-luc-hao-64-que-va-hao-dong',
          },
          {
            id: 'hao-dong-the-ung',
            name: 'Hào Động & Thế – Ứng',
            badge: 'Điểm Chuyển Dịch',
            summary: 'Hào Động chỉ nơi sự việc biến chuyển; Thế là chủ thể người hỏi, Ứng là đối tượng/hoàn cảnh.',
            points: ['1 hào động dễ đọc nhất, tâm ý tập trung', 'Nhiều hào động cần xét tổng lực Dụng Thần'],
            blogSlug: 'gieo-que-3-dong-xu-va-doc-que-bien',
          },
          {
            id: 'tuan-khong-nguyet-pha',
            name: 'Tuần Không & Nhật Nguyệt',
            badge: 'Thước Đo Vượng Suy',
            summary: 'Nhật kiến và Nguyệt kiến quyết định hào Dụng Thần đang có lực hành động hay rơi vào trạng thái rỗng chờ thời.',
            points: ['Tuần Không xuất tuần là thực ứng thời điểm', 'Nguyệt Phá cần nhật sinh hoặc qua tháng hợp'],
            blogSlug: 'luc-than-luc-thu-tim-dung-than-luc-hao',
          },
        ],
      },
      {
        id: 'luc-than-thu',
        label: 'Lục Thân & Lục Thú',
        topics: [
          {
            id: 'dung-than-luc-than',
            name: 'Chọn Hào Dụng Thần',
            badge: '5 Quan Hệ Lục Thân',
            summary: 'Ánh xạ câu hỏi sang Thê Tài, Quan Quỷ, Phụ Mẫu, Tử Tôn hoặc Huynh Đệ dựa trên quan hệ sinh khắc với cung quẻ.',
            points: ['Tài chính → Thê Tài', 'Công việc/Danh vị → Quan Quỷ', 'Hợp đồng/Thi cử → Phụ Mẫu'],
            blogSlug: 'luc-than-luc-thu-tim-dung-than-luc-hao',
          },
          {
            id: 'luc-thu-sac-thai',
            name: '6 Thú (Thanh Long → Huyền Vũ)',
            badge: 'Sắc Thái Biểu Hiện',
            summary: 'Mô tả tính cách tình huống của hào đó: minh bạch (Thanh Long), tranh luận (Chu Tước), ẩn giấu (Huyền Vũ)...',
            points: ['Chỉ dùng bổ sung chi tiết sau sinh khắc Ngũ Hành', 'Giúp nhận diện động cơ hoặc hình thái sự kiện'],
            blogSlug: 'luc-than-luc-thu-tim-dung-than-luc-hao',
          },
        ],
      },
    ],
  },
  {
    id: 'tarot',
    label: 'Tarot 78 Lá',
    icon: '🃏',
    appId: 'tarot',
    subcategories: [
      {
        id: 'bo-an-chinh',
        label: '22 Lá Ẩn Chính',
        topics: [
          {
            id: 'the-fool-journey',
            name: 'The Fool → The World',
            badge: 'Hành Trình Trưởng Thành',
            summary: 'Ba chặng tiến hóa từ khám phá ý chí (1–7), làm chủ nội tâm (8–14) đến khai mở trí tuệ toàn phần (15–21).',
            points: ['Xuất hiện nhiều Ẩn Chính báo hiệu bài học lớn', 'Giúp định vị giai đoạn tâm lý hiện tại'],
            blogSlug: 'bo-an-chinh-major-arcana-hanh-trinh-tarot',
          },
          {
            id: 'inverted-cards',
            name: 'Đọc Lá Bài Ngược',
            badge: 'Năng Lượng Nội Tại',
            summary: 'Lá ngược cho thấy nguồn lực đang bị tắc, trì hoãn, hoặc cần điều hướng vào bên trong trước khi biểu lộ.',
            points: ['Không đồng nghĩa xui xẻo', 'Luôn đọc kèm vị trí xung quanh trong trải bài'],
            blogSlug: 'bo-an-chinh-major-arcana-hanh-trinh-tarot',
          },
        ],
      },
      {
        id: 'bo-an-phu',
        label: '56 Lá Ẩn Phụ & Trải Bài',
        topics: [
          {
            id: 'four-suits',
            name: 'Wands · Cups · Swords · Pentacles',
            badge: '4 Nguyên Tố Đời Sống',
            summary: 'Gậy (Lửa/Hành động), Cốc (Nước/Cảm xúc), Kiếm (Khí/Tư duy), Tiền (Đất/Vật chất & Công việc).',
            points: ['Quan sát bộ nào chiếm đa số trong trải bài', 'Cân bằng 4 yếu tố tạo cuộc sống hài hòa'],
            blogSlug: 'nghe-thuat-dat-cau-hoi-mo-trong-tarot',
          },
          {
            id: 'open-question-spread',
            name: 'Đặt Câu Hỏi Mở',
            badge: 'Kỹ Thuật Trải Bài',
            summary: 'Thiết kế câu hỏi tập trung vào góc nhìn mới, nguồn lực bị ẩn và hành động cụ thể thay vì chờ phán quyết.',
            points: ['Áp dụng ngay trên TarotNow 1–3–10 lá', 'Ghi chép lại sau 7 ngày để kiểm chứng'],
            blogSlug: 'nghe-thuat-dat-cau-hoi-mo-trong-tarot',
          },
        ],
      },
    ],
  },
  {
    id: 'yinyang',
    label: 'Âm Dương · Ngũ Hành',
    icon: '🧭',
    appId: 'spiritnow',
    subcategories: [
      {
        id: 'nen-tang-co-ban',
        label: 'Can Chi & Ngũ Hành',
        topics: [
          {
            id: 'can-chi-60',
            name: '10 Thiên Can · 12 Địa Chi',
            badge: '60 Hoa Giáp',
            summary: 'Hệ tọa độ thời gian dùng chung cho lịch âm, Tử Vi, Lục Hào và tính toán ngày/tháng tốt xấu.',
            points: ['Xung – Hợp Địa Chi tác động mạnh cung vị', 'Thiên Can kích hoạt vòng Tứ Hóa'],
            blogSlug: 'thien-can-dia-chi-va-nap-am-60-hoa-giap',
          },
          {
            id: 'sinh-khac-thong-quan',
            name: 'Sinh Khắc & Thông Quan',
            badge: 'Điều Tiết Cân Bằng',
            summary: 'Nguyên tắc lấy hành trung gian để hóa giải thế đối đầu giữa hai hành xung khắc trong đời sống và lá số.',
            points: ['Không cực đoan gán Sinh=tốt, Khắc=xấu', 'Dùng bộ 3 hài hòa (ví dụ Thủy – Mộc – Hỏa)'],
            blogSlug: 'ngu-hanh-sinh-khac-che-hoa-can-bang-van-khi',
          },
          {
            id: 'nhat-ky-tich-luy',
            name: 'Thực Hành Ghi Chép Hằng Ngày',
            badge: 'SpiritNow + NoteNow',
            summary: 'Kết hợp theo dõi nhịp mỗi ngày ở SpiritNow và lưu bài học chiêm nghiệm trong NoteNow để tiến bộ bền vững.',
            points: ['Duy trì Streak 5 phút mỗi sáng', 'Kiểm chứng sau chu kỳ 1 tháng âm lịch'],
            blogSlug: 'luu-tru-chiêm-nghiem-va-quan-ly-chu-ky-voi-notenow',
          },
        ],
      },
    ],
  },
];
