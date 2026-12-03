# Nihongo Loop v1.0 — GitHub Pages

Bản tĩnh cho mục đích tự học cá nhân, chuyển từ v0.9 Cloud (nền v0.6.11 PC). Không cần Render, Python, Node, server hay máy tính luôn bật. Không có chức năng NHK hoặc phát giọng đọc tự động. Nút Tạm dừng/Tiếp tục học chỉ điều khiển bộ đếm điểm danh, không phải Play/Stop âm thanh.

## 1. Publish website

1. Giải nén `Nihongo_Loop_v1.0_GitHub.zip`.
2. Mở https://github.com/new, tạo repository **nihongo-loop** (Public nếu dùng GitHub Free). Nên tạo repo mới, không chuyển repo Cloud có tài liệu cá nhân sang public.
3. Chọn Add file → Upload files; upload các file đã giải nén (index.html, style.css, app.js, demo.js, vocab.js, prompts.js, engine.js, README.md). `index.html` phải ở thư mục gốc. Không upload cả file ZIP. Commit lên main.
4. Settings → Pages → Build and deployment → Source: Deploy from a branch → main → / (root) → Save.
5. Khi deployment hoàn thành, vào Settings → Pages → Visit site. URL dự kiến `https://TEN_GITHUB.github.io/nihongo-loop/`. Truy cập bằng HTTPS; có thể mở từ PC và điện thoại. Không cần chạy bất cứ phần mềm nào tại nhà.

Hướng dẫn chính thức: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 2. Thiết lập từng trình duyệt

- Cài đặt AI: Google Gemini, chọn một model trong danh sách; nhập API key của **dự án Free Tier chưa bật thanh toán**. Bật tự chuyển model rồi bấm Lưu cấu hình AI. Không tự chuyển nhà cung cấp hoặc model ngoài danh sách. Các model dự phòng có thể không có quota ở một số dự án; xem https://aistudio.google.com/rate-limit và https://ai.google.dev/gemini-api/docs/pricing.
- Kho ngữ pháp → Nhập kho học cá nhân: chọn file `Nihongo_Loop_Kho_hoc_ca_nhan.json` tải riêng trong cuộc trò chuyện. File gồm 159 mục ngữ pháp, 3705 dòng từ vựng và danh mục 26 tài liệu đã lập chỉ mục. **KHÔNG UPLOAD FILE NÀY LÊN GITHUB**. Chỉ nhập trong giao diện sau khi website đã mở. Kho nhập thêm được lưu bằng IndexedDB. Có thể Xuất kho học JSON để chuyển sang thiết bị khác.
- Bài học hôm nay: dán văn bản hoặc bấm icon upload TXT/DOCX. Tạo bài với AI. Bài dài tối đa 15.000 ký tự, chia nhóm câu; nếu lỗi, dùng Tiếp tục phân tích để tận dụng phần đã lưu. Không tự nối dòng hay viết lại nội dung nguồn.
- Điểm danh: đủ 5 phút học có focus thì được chọn giữ kỹ năng hoặc chuyển đúng một bước vào ngày học tiếp theo. Đọc → Nói → Dịch → Đọc. Nút Tạm dừng dừng bộ đếm thời gian.
- Điểm danh → Xuất tiến độ JSON trên bản PC hoặc Cloud cũ; trên website mới chọn Khôi phục tiến độ. API key và kho học không nằm trong file tiến độ. Kho học phải nhập riêng. Dữ liệu riêng theo trình duyệt và địa chỉ web; không tự đồng bộ; định kỳ sao lưu cả tiến độ và kho học. Không cần nhập API lại khi mở lại cùng trình duyệt, trừ khi xóa dữ liệu, dùng ẩn danh, đổi địa chỉ hoặc đổi trình duyệt.

## 3. Khác biệt kỹ thuật và giới hạn

- GitHub Pages chỉ lưu và phục vụ file tĩnh. Không có server Python, cơ chế đăng nhập/mật khẩu Cloud hoặc LibreOffice. Hỗ trợ TXT (UTF-8, UTF-16 có BOM, Shift-JIS) và DOCX (đoạn văn, bảng, ngắt dòng; không OCR). DOC cũ chuyển thành DOCX. Tài liệu bổ sung nhập dạng TXT/TSV/CSV/JSON/MD; PDF/XLSX mới cần xuất chữ trước. Kho N3 cũ đã được lập chỉ mục, không cần nhập lại PDF.
- Janome không chạy trên trình duyệt: bản này dùng Intl.Segmenter, danh sách từ gốc và thông tin dạng từ điển/cách đọc do AI trả về. Tách từ và biến đổi từ có thể kém chính xác hơn bản PC. Furigana ưu tiên annotation của AI theo ngữ cảnh, bổ sung từ dữ liệu từ vựng nếu cách đọc không mâu thuẫn; từ chưa nhận diện được vẫn có thể thiếu furigana. Có thể kiểm tra lại bằng OJAD; OJAD mở trang ngoài, không có biểu đồ nhúng.
- Micro phụ thuộc trình duyệt và dịch vụ nhận dạng; có thể không hỗ trợ trên một số thiết bị. Dùng Edge/Chrome mới để hỗ trợ DOCX, lưu trữ và micro.
- Gemini API gọi trực tiếp qua HTTPS từ trình duyệt, có thể gặp CORS, quota, model bị ngừng hoặc chính sách nhà cung cấp thay đổi. Không cam kết mọi model khả dụng. Không kiểm tra được trạng thái billing; không bật billing nếu muốn chỉ sử dụng miễn phí. Không tự tạo key hoặc tự gửi key đến dịch vụ khác. Không dùng API key quan trọng/production: localStorage không mã hóa, JavaScript/extension trên cùng origin có thể truy cập. Chỉ dùng trang và thiết bị tin cậy, key riêng có giới hạn API/ứng dụng nếu được nhà cung cấp hỗ trợ. Google khuyến nghị giữ key ở backend; bản GitHub-only này không bảo mật key như bản server. Nếu cần đăng nhập riêng hoặc bảo vệ API key, chọn bản Cloud/server.
- Website trên GitHub Pages công khai; bất kỳ ai cũng có thể mở trang nhưng không được tự cấp key của bạn. Không upload tài liệu riêng, file sao lưu hay API key lên repository. Dữ liệu bài học và các phần kho học cần thiết có thể được gửi tới Gemini khi tạo bài. Đừng đưa tài liệu nhạy cảm vào API.

## 4. Kiểm thử

16 phép kiểm tra engine với fetch và IndexedDB mô phỏng: nhập kho gốc, bảo toàn văn bản, checkpoint, chuyển model, furigana có sẵn, nhận diện từ, TXT và giải nén phần XML DOCX. 39 phép kiểm tra logic chu kỳ. Kiểm tra cú pháp JS. Chưa chạy được giao diện trình duyệt hoặc API thật trong môi trường kiểm thử (truy cập trình duyệt bị chặn). Chưa triển khai GitHub thực tế.
