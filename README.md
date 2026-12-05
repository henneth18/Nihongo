# Nihongo Loop v1.2.5 — GitHub Pages

Bản tĩnh cho mục đích tự học cá nhân, chuyển từ v0.9 Cloud (nền v0.6.11 PC). Không cần Render, Python, Node, server hay máy tính luôn bật. Có tích hợp NHK cho Luyện đọc. Voice chỉ dành cho từ vựng, không phát giọng đọc bài văn/hội thoại/câu dịch. Nút Tạm dừng/Tiếp tục học chỉ điều khiển bộ đếm điểm danh, không phải Play/Stop âm thanh.

## 1. Publish website

1. Giải nén `Nihongo_Loop_v1.2.5_GitHub.zip`.
2. Mở https://github.com/new, tạo repository **nihongo-loop** (Public nếu dùng GitHub Free). Nên tạo repo mới, không chuyển repo Cloud có tài liệu cá nhân sang public.
3. Chọn Add file → Upload files; upload các file đã giải nén (index.html, style.css, app.js, demo.js, vocab.js, prompts.js, engine.js, nhk.js, README.md). `index.html` phải ở thư mục gốc. Không upload cả file ZIP. Commit lên main.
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


## 5. Cập nhật v1.1 từ v1.0 (giữ dữ liệu)

Trước khi cập nhật, vào Điểm danh → Xuất tiến độ JSON, và Kho ngữ pháp → Xuất kho học JSON để sao lưu. Nếu đang nhập câu trả lời chưa hoàn thành trên v1.0, sao chép thủ công vì v1.0 chưa lưu nội dung trả lời vào bộ nhớ lâu dài. Chờ nhóm AI đang xử lý hoàn tất nếu có thể. Đóng các tab ứng dụng cũ. Upload các file bản vá vào đúng thư mục gốc repository đang sử dụng, commit và mở lại cùng địa chỉ GitHub Pages sau khi triển khai thành công. Không tạo repo hoặc URL mới nếu muốn tiếp tục dùng dữ liệu cũ. Tải lại trang (Ctrl+F5 trên PC).

- Không đổi namespace localStorage hoặc tên/version IndexedDB từ v1.0. Tiến độ, bài hiện tại, kho học, cấu hình API, bản nháp đọc và các checkpoint đã lưu được giữ nguyên trên cùng trình duyệt và địa chỉ website. Dữ liệu mới được bổ sung trường schemaVersion, studyMode, answers, feedback, savedLessons và studyTopics mà không xóa dữ liệu cũ.
- Từ v1.1, câu trả lời và nhận xét AI của bài hiện tại cũng được lưu. Khi tự chọn đổi kỹ năng, giữ bài đang học trong bộ nhớ tiến độ để quay lại. Không tính thời gian khi đóng tab; bấm Tiếp tục học để chạy lại đồng hồ.
- Theo thứ tự (mặc định): Đọc → Nói → Dịch → Đọc. Sau đủ 5 phút, chọn giữ kỹ năng hoặc chuyển đúng một bước vào ngày học tiếp theo.
- Tự chọn: chọn bất kỳ kỹ năng nào cho hôm nay, kể cả trước khi đủ 5 phút. Tổng thời gian học có focus trong ngày được cộng dồn giữa các kỹ năng. Đủ 5 phút mới mở chọn bất kỳ kỹ năng nào cho ngày học tiếp theo; nếu chưa chọn, ứng dụng hỏi vào ngày học tiếp theo. Nếu chưa đủ 5 phút, ngày mới mặc định giữ kỹ năng cuối cùng (vẫn có thể tự chọn lại trong chế độ này). Lịch điểm danh hiển thị kỹ năng được chọn cuối cùng trong ngày. Có thể đổi chế độ; lựa chọn ngày mai không tương thích với chế độ mới sẽ bị bỏ, không ảnh hưởng điểm danh.
- Tiến độ và kho học không đồng bộ sang thiết bị khác. Xóa dữ liệu website hoặc trình duyệt có thể mất dữ liệu; file tiến độ và file kho học vẫn là hai bản sao lưu riêng, không chứa API key hoặc toàn bộ checkpoint IndexedDB. Việc cập nhật không phục hồi nội dung chưa từng được lưu. Nếu bộ nhớ đầy, ứng dụng hiển thị cảnh báo.
- Kiểm thử v1.1: 93 phép kiểm tra logic với dữ liệu localStorage/DOM mô phỏng, gồm chuyển đổi tiến độ v1.0, giữ API và nháp, lưu câu trả lời, đổi kỹ năng và quy tắc 5 phút. Kiểm tra cú pháp JS, giữ nguyên cấu trúc IndexedDB và khóa checkpoint. Trình duyệt thật bị chặn truy cập localhost trong môi trường kiểm thử; chưa triển khai trực tiếp GitHub hoặc gọi API thực tế.


## v1.2 — Đồng hồ học theo ngày trên thiết bị
- Cộng dồn thời gian học có focus qua nhiều phiên trong cùng ngày, kể cả đóng/mở tab hoặc trình duyệt. Sau khi mở lại bài đã lưu, bấm Tiếp tục học để đếm tiếp.
- Giữ dữ liệu v1.1: khóa localStorage, IndexedDB, API, kho học, nháp, bài học và lịch điểm danh không đổi. Nâng cấp số giây đã lưu sang thời gian tính theo mili giây, vẫn giữ trường seconds tương thích bản cũ.
- Ngày được xác định bằng ngày/giờ địa phương của thiết bị (không dùng UTC). Khi sang ngày mới, bộ đếm bắt đầu 00:00; ngày cũ giữ nguyên trong lịch sử. Phiên học được tạm dừng để bắt đầu ngày mới; chọn kỹ năng nếu cần và bấm Tiếp tục học. Nếu thiết bị quay lại một ngày từng học, lịch sử của ngày đó được giữ.
- Kiểm tra ngày ở mỗi nhịp đếm, lúc đổi focus, đổi trạng thái hiển thị và pageshow. Không đếm khi tab ẩn, mất focus, tạm dừng, đóng hoặc bị treo/ngủ. Khoảng thời gian không quan sát được không được cộng. Nếu có học liên tục qua nửa đêm và hai mẫu thời gian liên tiếp hợp lệ, chỉ phần trước nửa đêm được cộng vào ngày cũ, không chuyển sang ngày mới.
- Chỉ đủ 5 phút trong cùng ngày mới được điểm danh và mở chọn kỹ năng tiếp theo. Không cộng dồn sang ngày khác. Tiếp tục dùng một tab học trên cùng trình duyệt để tránh ghi đè tiến độ giữa nhiều tab.
- Cập nhật từ v1.1: sao lưu tiến độ và kho học, đóng các tab cũ, ghi đè file trong bản vá lên repository hiện tại, chờ GitHub Pages triển khai và mở lại cùng URL. Không xóa dữ liệu website.

Kiểm thử v1.2: 58 phép kiểm tra logic đồng hồ và khôi phục dữ liệu với DOM, đồng hồ và localStorage mô phỏng, chạy thành công ở cả Asia/Bangkok và America/New_York. Chưa kiểm thử trực tiếp trên GitHub Pages hoặc thiết bị thực tế.

## v1.2.1 — Ngữ pháp trọng tâm mỗi ngày
- Chọn tối đa 5 mục từ kho ngữ pháp theo ngày địa phương của thiết bị. Ưu tiên không lặp nhóm gần nhất đã chọn, sau đó ưu tiên số lần đã gặp thấp; xáo trộn ngẫu nhiên các mục đồng hạng. Nếu kho đủ ít nhất 10 mục, nhóm mới không trùng nhóm ngày trước. Kho nhỏ hơn có thể phải dùng lại một số mục.
- Lưu ID của nhóm trong `days[ngày].dailyFocus` trong tiến độ hiện có. Không đổi nhóm khi reload, đóng/mở trang, tạo bài khác hoặc đổi kỹ năng. Bỏ nút Đổi nhóm để giữ đúng quy tắc một nhóm/ngày. Nếu nhập kho mới, giữ các ID còn hợp lệ và chỉ bổ sung chỗ trống; kho rỗng chưa chọn gì.
- Khi sang ngày mới, ứng dụng tự chọn nhóm mới thông qua cơ chế reset ngày v1.2, kể cả khi tab đang mở. Nhóm áp dụng cho yêu cầu tạo bài mới; không sửa bài đang học, không bỏ các checkpoint đọc, không tự gọi AI.
- Cập nhật cùng URL từ v1.2: sao lưu tiến độ và kho học, đóng tab, ghi đè các file bản vá, commit rồi mở lại sau khi Pages triển khai. Giữ nguyên khóa lưu trữ, API, tài liệu và cơ chế điểm danh. Bản này chỉ sửa chọn ngữ pháp; chưa bao gồm tối ưu tốc độ AI hay thay đổi quy tắc đổi kỹ năng.
- Kiểm thử: 88 phép kiểm tra logic chọn/lưu nhóm trên kho gốc 159 mục (gồm 30 ngày liên tiếp, reload, nhập bổ sung, kho nhỏ, giữ bài đang học). Kiểm tra cú pháp JS và ID giao diện. Chưa chạy trên GitHub Pages thực tế.


## v1.2.2 — Phát âm riêng cho từ vựng
- Nút loa cạnh từ trong thẻ từ mới của bài học và Sổ từ mới (kể cả các từ đã bỏ qua). Nhấn để nghe từ, nhấn lại để dừng; mỗi lần chỉ một từ. Không đọc câu gốc, nghĩa tiếng Việt, đoạn văn, hội thoại, bài dịch hoặc mẫu ngữ pháp. Không tự phát.
- Sử dụng Web Speech API của trình duyệt, ưu tiên giọng Nhật cục bộ khi có. Đọc theo kana đã lưu nếu hợp lệ; nếu chưa có cách đọc, dùng dạng viết của từ (có thể đọc sai Kanji đa âm). Không gọi Gemini, không thêm API key hoặc lượt sử dụng Gemini. Chất lượng, pitch accent, khả năng hoạt động offline và giọng có sẵn tùy trình duyệt/thiết bị; một số giọng có thể dùng dịch vụ trực tuyến của trình duyệt.
- Nếu không có giọng Nhật, ứng dụng báo lỗi. Thêm giọng Japanese (ja-JP) trên thiết bị hoặc thử trình duyệt khác.
- Bản vá từ v1.2.1: upload 6 file ở thư mục gốc repository hiện tại. Giữ URL và dữ liệu trình duyệt; không đổi localStorage, IndexedDB hoặc cấu trúc kho học. Không thay đổi luật học, đồng hồ, ngữ pháp trọng tâm hoặc tạo bài AI.
- Kiểm thử v1.2.2: 42 phép kiểm tra logic phát âm với Web Speech API mô phỏng; kiểm tra cú pháp JavaScript. Chưa kiểm tra âm thanh thực tế trên thiết bị.

## v1.2.3 — Sửa Furigana thiếu ở bài đọc dài

- Giữ nguyên phân tích tuần tự tối đa 4 câu/750 ký tự theo cơ chế cũ; không thay đổi tốc độ, quota fallback, lịch học, voice hoặc bản PC.
- Không bỏ cả phần ruby chỉ vì AI lệch khoảng trắng hoặc thay đổi một phần câu. Giữ nguyên chữ gốc, phục hồi các ruby có vị trí xác định được và không ghi đè cách đọc đã hợp lệ.
- Khi tạo bài đọc mới, kiểm tra tất cả câu; nếu còn Kanji chưa có Furigana, bổ sung riêng sau khi hiển thị bài. Với bài đang lưu từ phiên bản trước, bấm **Bổ sung Furigana còn thiếu** ngay dưới bài đọc. Tận dụng dữ liệu đã lưu và kho từ vựng trước khi gọi Gemini. Không tạo lại bản dịch hay ngữ pháp.
- Nếu API lỗi, không xác định được cách đọc hoặc hết quota, phần đã sửa vẫn lưu; nút cho phép thử lại. Có thể phát sinh lượt API bổ sung, không tự chuyển sang trả phí. Không đảm bảo AI phát âm mọi tên riêng đúng tuyệt đối.
- Kana đã nằm trong văn bản gốc khi sao chép từ website vẫn được giữ nguyên, không tự xóa vì có thể là chữ cần thiết. Nút chỉ sửa Furigana hiển thị.
- Cập nhật từ v1.2.2: sao lưu tiến độ và kho học, đóng các tab cũ, giải nén bản vá gồm index.html, engine.js, app.js, prompts.js, README.md vào repository hiện tại, commit và Ctrl+F5. Không đổi đường dẫn hay khóa lưu trữ.
- Kiểm thử: 39 phép kiểm tra mô phỏng engine, gồm 21 câu, nhóm sửa riêng, cache, bảo toàn câu gốc và lỗi mạng.

## v1.2.4 — NHK trong Luyện đọc

- Bấm **NHK · Tin ngẫu nhiên** để thử lấy một tin từ RSS chính thức, rồi thử tải thân bài. Hoặc dán URL bài cụ thể và bấm **Lấy nội dung**. Các yêu cầu NHK không dùng API key, cookie đăng nhập hay proxy. Không tự dùng tóm tắt RSS thay cho toàn văn.
- Nếu NHK từ chối CORS, cần xác nhận NHK ONE, hoặc HTML không có thân bài rõ ràng: bấm **Mở bài gốc**, tự đọc/xác nhận trên NHK nếu cần, sao chép phần nội dung bài viết, dán vào ô văn bản và bấm **Gắn nguồn cho văn bản đã dán**. Sau đó bấm **Tạo bài với AI** như trước. Nếu danh sách RSS không tải được, dùng link NHK NEWS WEB hoặc やさしい日本語 để chọn tin thủ công.
- Nếu clipboard chứa HTML ruby, khi đang nhập URL NHK, app bỏ các phần rt/rp (cách đọc nhúng), giữ chữ gốc; văn bản thuần không bị tự suy đoán và xóa kana. Hãy kiểm tra toàn văn trước khi tạo bài. Đường dẫn NHK đã gắn được lưu theo bản nháp và bài học. Nếu sửa/dán lại nội dung, bấm Gắn nguồn lại. Không đọc voice cho bài, chỉ nút loa từ vựng cũ.
- Cập nhật từ v1.2.3: giải nén bản vá, ghi đè app.js, index.html, style.css, README.md và thêm nhk.js. Giữ URL Pages, trình duyệt và dữ liệu website. Không thay đổi engine, prompts, vocab, khóa lưu trữ, timer hoặc kích thước nhóm AI.

### Tùy chọn: GitHub Actions cho danh sách tin ngẫu nhiên

Nếu RSS không đọc trực tiếp được trên trình duyệt, có thể dùng gói riêng `Nihongo_Loop_v1.2.4_NHK_Actions.zip`. Nó chỉ chứa `.github/workflows/nhk-pages.yml` và `tools/build_nhk_index.py`. Không cần cài Python trên PC. GitHub runner lấy RSS công khai và chỉ đưa tiêu đề, ngày và URL vào `nhk-index.json` trong bản triển khai Pages. Không commit bài báo hoặc nội dung cá nhân.

1. Cập nhật web v1.2.4 trước. Trong Settings → Pages, đổi Source thành **GitHub Actions** (giữ nguyên URL).
2. Giải nén gói Actions. Upload đúng hai đường dẫn trên repo main (nếu giao diện upload bỏ thư mục ẩn `.github`, dùng Add file → Create new file, nhập đầy đủ đường dẫn `.github/workflows/nhk-pages.yml`, dán nội dung, commit; tương tự `tools/build_nhk_index.py`).
3. Actions → Deploy Nihongo Loop with NHK link index → Run workflow → main. Nếu GitHub yêu cầu enable workflow/Actions hoặc phê duyệt deployment, thực hiện trong giao diện repo.
4. Workflow tự build lại khi push main, theo lịch hai lần/ngày UTC (có thể trễ), hoặc khi Run workflow. Nếu RSS phía runner không truy cập được, web vẫn deploy nhưng danh sách có thể trống; vẫn dùng mở link và dán thủ công. GitHub có thể tắt workflow theo lịch ở repo public không hoạt động 60 ngày.
5. Workflow chỉ xuất 8 file web và nhk-index.json, không xuất tài liệu cá nhân. Không yêu cầu secrets bổ sung. Nếu repo dùng branch khác main, chỉnh branches trong YAML và chạy trên branch mặc định phù hợp. Nếu không muốn dùng Actions nữa, disable workflow rồi đổi Pages về Deploy from a branch → main / (root).

Giới hạn: GitHub Pages không có backend/Playwright như PC. Không cam kết tự tải toàn văn NHK; không vượt qua xác nhận, hạn chế truy cập hoặc CORS. Chỉ sử dụng nội dung người dùng được quyền truy cập cho học cá nhân. Không gửi API key cho NHK hoặc GitHub Actions.


## v1.2.5 — Dấu trang Copy NHK (Bookmarklet)

Bản vá từ v1.2.4 gồm 5 file: app.js, nhk.js, index.html, style.css, README.md. Giữ nguyên .github/workflows/nhk-pages.yml và tools/build_nhk_index.py đã cài; workflow hiện tại đã copy đủ các file web. Không đổi nguồn Pages hoặc URL. Không đổi API, prompt, engine, Voice từ vựng, timer hay các khóa lưu trữ. Sao lưu tiến độ và kho học trước khi cập nhật; ghi đè file trùng tên, commit main, kiểm tra Actions deploy thành công rồi Ctrl+F5.

**Cài một lần trong Chrome/Edge:**
1. Mở Luyện đọc → phần NHK → Cài dấu trang Copy NHK. Bấm Sao chép mã dấu trang. Nếu clipboard bị chặn, chọn mã trong ô rồi Ctrl+C.
2. Bấm Ctrl+D tạo dấu trang bất kỳ, đặt tên Copy NHK. Mở trình quản lý dấu trang (Chrome Ctrl+Shift+O; Edge Ctrl+Shift+O), tìm Copy NHK → Edit/Chỉnh sửa. Thay toàn bộ trường URL bằng mã `javascript:...` vừa sao chép, lưu. Có thể bật thanh dấu trang Ctrl+Shift+B trên Chrome/Edge. Không dán mã vào thanh địa chỉ của NHK; dùng trường URL của dấu trang.
3. Chọn NHK · Tin ngẫu nhiên hoặc nhập link NHK; nếu tải trực tiếp thất bại, bấm Mở bài gốc. Hoàn tất xác nhận NHK ONE trên chính NHK nếu cần.
4. Khi bài báo hiển thị, bấm dấu trang Copy NHK. Nó đọc phần thân bài nhìn thấy được, bỏ ruby rt/rp, menu và các phần phụ được nhận diện. Nếu không tìm được thân bài, bôi đen đoạn muốn học rồi bấm lại. Không tự lấy nội dung bị khóa hoặc gọi mạng. Nếu clipboard không được cấp phép, sao chép dữ liệu trong hộp thoại hiện ra.
5. Quay về Nihongo Loop → Nhập bài đã copy NHK, hoặc Ctrl+V vào ô Văn bản tiếng Nhật. App kiểm tra định dạng, tự điền nội dung, link và tiêu đề; nếu đang có bản nháp khác sẽ hỏi trước khi thay thế. Bài đang học không bị thay thế. Kiểm tra văn bản với bài gốc rồi Tạo bài với AI. Bản nháp và nguồn được lưu như v1.2.4.

Không chạy bookmarklet trên trang khác NHK; không cần extension, server, proxy, key hay gửi dữ liệu ra ngoài. Chỉ dùng cho bài được phép đọc và học cá nhân. Chất lượng trích xuất phụ thuộc cấu trúc trang NHK, có thể cần chọn đoạn bằng tay. Không đảm bảo lấy toàn văn nếu NHK chỉ hiển thị một phần, và không vượt qua xác nhận hoặc giới hạn truy cập. Trên điện thoại tùy trình duyệt hỗ trợ javascript: bookmark; nếu không chạy, vẫn dùng cách sao chép/dán thủ công + Gắn nguồn. Clipboard API tùy quyền trình duyệt; nếu nút nhập không hoạt động, dán vào ô văn bản. Giới hạn mỗi bài 15.000 ký tự; chọn một phần nếu dài hơn. Không thêm Voice cho bài đọc.
