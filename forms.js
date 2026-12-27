'use strict';
// Bảng các thể (活用形) của động từ / tính từ tiếng Nhật. Dữ liệu tĩnh, không gọi AI, không đổi tiến độ học.
// Quy ước: [漢字|かな] là Furigana, {…} là phần được tô đậm (đuôi chia hoặc thể đang học).
const VERB_FORMS=(()=>{
 const R=(group,rule,examples)=>({group,rule,examples});
 const U=(pattern,meaning,usage)=>({pattern,meaning,usage});
 // Câu ví dụ hiện ngay dưới mẫu có cùng pattern trong phần Cấu trúc sử dụng.
 const S=(pattern,ja,vi)=>({pattern,ja,vi});
 return [
 {id:'masu',name:'Thể ます',jp:'ます形',summary:'Thể lịch sự, dùng khi nói với người trên, người lạ hoặc trong văn phong trang trọng. Phần đứng trước ます (gọi là "gốc ます", 連用形) còn dùng để ghép với rất nhiều cấu trúc khác.',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột い, thêm ます',[['[書|か]く','[書|か]{きます}'],['[飲|の]む','[飲|の]{みます}'],['[話|はな]す','[話|はな]{します}'],['[待|ま]つ','[待|ま]{ちます}'],['[買|か]う','[買|か]{います}']]),
   R('Nhóm 2','Bỏ る, thêm ます',[['[食|た]べる','[食|た]べ{ます}'],['[見|み]る','[見|み]{ます}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{します}'],['[来|く]る','{[来|き]ます}'],['[勉強|べんきょう]する','[勉強|べんきょう]{します}']])
  ],
  uses:[
   U('Vます','Làm (hiện tại / tương lai, lịch sự)','Khẳng định lịch sự cho thói quen, sự thật hoặc việc sẽ làm.'),
   U('Vません','Không làm','Phủ định lịch sự ở hiện tại / tương lai.'),
   U('Vました','Đã làm','Quá khứ lịch sự.'),
   U('Vませんでした','Đã không làm','Phủ định quá khứ lịch sự.'),
   U('Vましょう','Cùng làm… nào','Rủ rê, kêu gọi cùng làm.'),
   U('Vましょうか','Để tôi làm… nhé? / Chúng ta làm… nhé?','Đề nghị giúp đỡ hoặc đề xuất cùng làm.'),
   U('Vませんか','Anh/chị có… cùng không?','Mời một cách lịch sự, nhẹ nhàng.'),
   U('Vたい','Muốn làm','Gốc ます + たい. Nói mong muốn của bản thân; chia như tính từ い.'),
   U('Vに[行|い]く','Đi để làm','Gốc ます + に + 行く/来る/帰る, chỉ mục đích di chuyển.'),
   U('Vながら','Vừa… vừa…','Hai hành động diễn ra cùng lúc; hành động chính ở vế sau.'),
   U('Vやすい / Vにくい','Dễ… / Khó…','Gốc ます + やすい/にくい, đánh giá mức độ dễ hay khó làm.'),
   U('Vすぎる','… quá mức','Gốc ます + すぎる, làm quá mức cần thiết.'),
   U('Vなさい','Hãy làm…','Mệnh lệnh nhẹ, cha mẹ nói với con, thầy cô nói với học sinh, đề thi.')
  ],
  sentences:[
   S('Vます','[毎朝|まいあさ]、コーヒーを{[飲|の]みます}。','Mỗi sáng tôi uống cà phê.'),
   S('Vません','[私|わたし]はお[酒|さけ]を{[飲|の]みません}。','Tôi không uống rượu.'),
   S('Vました','[昨日|きのう]、[友達|ともだち]と[映画|えいが]を{[見|み]ました}。','Hôm qua tôi đã xem phim với bạn.'),
   S('Vませんでした','[忙|いそが]しくて、[昼|ひる]ご[飯|はん]を{[食|た]べませんでした}。','Bận quá nên tôi đã không ăn trưa.'),
   S('Vましょう','[少|すこ]し{[休|やす]みましょう}。','Chúng ta nghỉ một chút nào.'),
   S('Vましょうか','[荷物|にもつ]を{[持|も]ちましょうか}。','Để tôi cầm hành lý giúp nhé?'),
   S('Vませんか','[週末|しゅうまつ]、いっしょに[海|うみ]へ{[行|い]きませんか}。','Cuối tuần đi biển cùng tôi không?'),
   S('Vたい','いつか[日本|にほん]で{[働|はたら]きたい}です。','Một ngày nào đó tôi muốn làm việc ở Nhật.'),
   S('Vに[行|い]く','スーパーへ[牛乳|ぎゅうにゅう]を{[買|か]いに[行|い]きます}。','Tôi đi siêu thị mua sữa.'),
   S('Vながら','[音楽|おんがく]を{[聞|き]きながら}[勉強|べんきょう]します。','Tôi vừa nghe nhạc vừa học.'),
   S('Vやすい / Vにくい','この[本|ほん]は[字|じ]が[大|おお]きくて{[読|よ]みやすい}です。','Cuốn sách này chữ to nên dễ đọc.'),
   S('Vすぎる','[昨夜|ゆうべ]、{[食|た]べすぎて}おなかが[痛|いた]いです。','Tối qua ăn nhiều quá nên giờ đau bụng.'),
   S('Vなさい','[早|はや]く{[寝|ね]なさい}。','Đi ngủ sớm đi.')
  ]},

 {id:'jisho',name:'Thể từ điển',jp:'辞書形',summary:'Dạng gốc của động từ, là dạng tra trong từ điển. Đây là thể thông thường (ngang hàng, thân mật) của Vます và đứng trước rất nhiều mẫu ngữ pháp.',
  rules:[
   R('Nhóm 1','Từ thể ます: đổi cột い → cột う, bỏ ます',[['[書|か]きます','[書|か]{く}'],['[飲|の]みます','[飲|の]{む}'],['[会|あ]います','[会|あ]{う}'],['[急|いそ]ぎます','[急|いそ]{ぐ}']]),
   R('Nhóm 2','Bỏ ます, thêm る',[['[食|た]べます','[食|た]べ{る}'],['[起|お]きます','[起|お]き{る}']]),
   R('Nhóm 3','Bất quy tắc',[['します','{する}'],['[来|き]ます','{[来|く]る}']])
  ],
  uses:[
   U('Vる','Làm (thể thông thường)','Dùng với bạn bè, người thân, trong văn viết, nhật ký.'),
   U('Vることができる','Có thể làm','Diễn tả năng lực hoặc khả năng do hoàn cảnh cho phép.'),
   U('[趣味|しゅみ]はVることです','Sở thích là…','Danh từ hóa động từ bằng こと để nói sở thích.'),
   U('Vまえに','Trước khi làm','Hành động ở vế sau xảy ra trước hành động V.'),
   U('Vつもりだ','Định làm','Dự định đã suy nghĩ từ trước.'),
   U('Vことにする','Quyết định làm','Quyết định của chính người nói.'),
   U('Vことになる','Được quyết định là…','Quyết định khách quan, do người khác hoặc tổ chức đưa ra.'),
   U('Vようにする','Cố gắng làm (thành thói quen)','Nỗ lực duy trì một việc.'),
   U('Vために','Để làm','Chỉ mục đích có chủ ý, cùng chủ ngữ hai vế.'),
   U('Vと','Hễ… thì…','Điều kiện tất yếu: sự việc trước xảy ra thì sự việc sau tự nhiên xảy ra.'),
   U('Vところだ','Sắp làm','Ngay trước thời điểm bắt đầu hành động.'),
   U('Vかもしれない','Có lẽ sẽ…','Phỏng đoán với mức độ chắc chắn thấp.'),
   U('Vはずだ','Chắc chắn là…','Suy luận có căn cứ.')
  ],
  sentences:[
   S('Vる','[明日|あした]、[学校|がっこう]へ{[行|い]く}。','Mai tớ đi học.'),
   S('Vることができる','[妹|いもうと]は[英語|えいご]を{[話|はな]すことができます}。','Em gái tôi có thể nói tiếng Anh.'),
   S('[趣味|しゅみ]はVることです','[私|わたし]の[趣味|しゅみ]は[写真|しゃしん]を{[撮|と]ること}です。','Sở thích của tôi là chụp ảnh.'),
   S('Vまえに','{[寝|ね]るまえに}、[歯|は]を[磨|みが]きます。','Trước khi ngủ, tôi đánh răng.'),
   S('Vつもりだ','[夏休|なつやす]みに[国|くに]へ{[帰|かえ]るつもり}です。','Kỳ nghỉ hè tôi định về nước.'),
   S('Vことにする','[健康|けんこう]のために、たばこを{[辞|や]めることにしました}。','Vì sức khỏe, tôi đã quyết định bỏ thuốc lá.'),
   S('Vことになる','[来月|らいげつ]から[大阪|おおさか]に{[転勤|てんきん]することになりました}。','Từ tháng sau tôi sẽ chuyển công tác đến Osaka.'),
   S('Vようにする','[毎日|まいにち]、[野菜|やさい]を{[食|た]べるようにしています}。','Tôi cố gắng ăn rau mỗi ngày.'),
   S('Vために','[試験|しけん]に{[合格|ごうかく]するために}、[毎晩|まいばん][勉強|べんきょう]しています。','Để thi đỗ, tối nào tôi cũng học.'),
   S('Vと','このボタンを{[押|お]すと}、お[釣|つ]りが[出|で]ます。','Hễ bấm nút này thì tiền thừa sẽ ra.'),
   S('Vところだ','これから[昼|ひる]ご[飯|はん]を{[食|た]べるところ}です。','Bây giờ tôi sắp ăn trưa.'),
   S('Vかもしれない','[午後|ごご]から[雨|あめ]が{[降|ふ]るかもしれません}。','Có lẽ từ chiều trời sẽ mưa.'),
   S('Vはずだ','[田中|たなか]さんはもうすぐ{[来|く]るはず}です。','Chắc chắn anh Tanaka sắp đến rồi.')
  ]},

 {id:'nai',name:'Thể ない',jp:'ない形',summary:'Thể phủ định thông thường ("không làm"). Bản thân ない chia như tính từ い (なかった, なくて, なければ…).',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột あ, thêm ない. Đuôi う đổi thành わ',[['[書|か]く','[書|か]{かない}'],['[飲|の]む','[飲|の]{まない}'],['[待|ま]つ','[待|ま]{たない}'],['[買|か]う','[買|か]{わない}']]),
   R('Nhóm 1 · ngoại lệ','ある → ない (không dùng あらない)',[['ある','{ない}']]),
   R('Nhóm 2','Bỏ る, thêm ない',[['[食|た]べる','[食|た]べ{ない}'],['[見|み]る','[見|み]{ない}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{しない}'],['[来|く]る','{[来|こ]ない}']]),
   R('Tính từ い','Bỏ い, thêm くない. いい → よくない',[['[高|たか]い','[高|たか]{くない}'],['いい','{よくない}']]),
   R('Tính từ な / Danh từ','Thêm じゃない (văn viết: ではない)',[['[静|しず]か','[静|しず]か{じゃない}'],['[学生|がくせい]','[学生|がくせい]{じゃない}']])
  ],
  uses:[
   U('Vない','Không làm (thông thường)','Phủ định thân mật; quá khứ là Vなかった.'),
   U('Vないでください','Xin đừng làm','Yêu cầu, nhắc nhở lịch sự không làm việc gì.'),
   U('Vなければならない','Phải làm','Nghĩa vụ, bắt buộc. Hội thoại: なきゃ / なくちゃ.'),
   U('Vなくてもいい','Không cần làm cũng được','Không có nghĩa vụ phải làm.'),
   U('Vないほうがいい','Không nên làm','Lời khuyên tránh làm việc gì.'),
   U('Vないで、V2','Không làm… mà (làm V2)','Làm V2 trong trạng thái không làm V.'),
   U('Vずに','Không làm… mà (văn viết)','Giống ないで nhưng trang trọng hơn. する → せずに.'),
   U('Vなくて','Vì không… nên…','Nguyên nhân phủ định, vế sau thường là cảm xúc.'),
   U('Vないうちに','Trong lúc chưa…, trước khi…','Làm trước khi một trạng thái thay đổi.'),
   U('Vないことにする','Quyết định không làm','Quyết định của bản thân theo hướng phủ định.')
  ],
  sentences:[
   S('Vない','[今日|きょう]は[雨|あめ]だから、どこにも{[行|い]かない}。','Hôm nay mưa nên tớ không đi đâu cả.'),
   S('Vないでください','[美術館|びじゅつかん]の[絵|え]に{[触|さわ]らないでください}。','Xin đừng chạm vào tranh trong bảo tàng.'),
   S('Vなければならない','[明日|あした]までにレポートを{[出|だ]さなければなりません}。','Tôi phải nộp báo cáo trước ngày mai.'),
   S('Vなくてもいい','[明日|あした]は[休|やす]みだから、[会社|かいしゃ]に{[来|こ]なくてもいい}ですよ。','Mai nghỉ nên không cần đến công ty cũng được.'),
   S('Vないほうがいい','[熱|ねつ]があるなら、[無理|むり]{しないほうがいい}ですよ。','Nếu bị sốt thì không nên cố quá đâu.'),
   S('Vないで、V2','[今朝|けさ]は[朝|あさ]ご[飯|はん]を{[食|た]べないで}[家|いえ]を[出|で]ました。','Sáng nay tôi ra khỏi nhà mà không ăn sáng.'),
   S('Vずに','[辞書|じしょ]を{[使|つか]わずに}[新聞|しんぶん]を[読|よ]めるようになりたい。','Tôi muốn đọc được báo mà không cần dùng từ điển.'),
   S('Vなくて','[友達|ともだち]に{[会|あ]えなくて}、[寂|さび]しかったです。','Vì không gặp được bạn nên tôi thấy buồn.'),
   S('Vないうちに','[暗|くら]く{ならないうちに}、[帰|かえ]りましょう。','Mình về trước khi trời tối nhé.'),
   S('Vないことにする','[夜|よる]10[時|じ][以降|いこう]は[何|なに]も{[食|た]べないことにしました}。','Tôi đã quyết định không ăn gì sau 10 giờ tối.')
  ]},

 {id:'ta',name:'Thể た',jp:'た形',summary:'Thể quá khứ thông thường ("đã làm"). Cách chia giống hệt thể て, chỉ thay て → た, で → だ.',
  rules:[
   R('Nhóm 1 · う・つ・る','→ った',[['[買|か]う','[買|か]{った}'],['[待|ま]つ','[待|ま]{った}'],['[帰|かえ]る','[帰|かえ]{った}']]),
   R('Nhóm 1 · む・ぶ・ぬ','→ んだ',[['[飲|の]む','[飲|の]{んだ}'],['[遊|あそ]ぶ','[遊|あそ]{んだ}'],['[死|し]ぬ','[死|し]{んだ}']]),
   R('Nhóm 1 · く・ぐ','く → いた, ぐ → いだ. Ngoại lệ: 行く → 行った',[['[書|か]く','[書|か]{いた}'],['[泳|およ]ぐ','[泳|およ]{いだ}'],['[行|い]く','[行|い]{った}']]),
   R('Nhóm 1 · す','→ した',[['[話|はな]す','[話|はな]{した}']]),
   R('Nhóm 2','Bỏ る, thêm た',[['[食|た]べる','[食|た]べ{た}'],['[見|み]る','[見|み]{た}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{した}'],['[来|く]る','{[来|き]た}']]),
   R('Tính từ い','Bỏ い, thêm かった. いい → よかった',[['[高|たか]い','[高|たか]{かった}'],['いい','{よかった}']]),
   R('Tính từ な / Danh từ','Thêm だった',[['[静|しず]か','[静|しず]か{だった}'],['[雨|あめ]','[雨|あめ]{だった}']])
  ],
  uses:[
   U('Vた','Đã làm (thông thường)','Quá khứ thân mật.'),
   U('Vたことがある','Đã từng làm','Kinh nghiệm trong quá khứ.'),
   U('Vたほうがいい','Nên làm','Lời khuyên.'),
   U('Vたり Vたりする','Lúc thì… lúc thì…, nào là…','Liệt kê vài hành động tiêu biểu, không theo thứ tự.'),
   U('Vたあとで','Sau khi làm','Trình tự thời gian; nhấn mạnh việc sau.'),
   U('Vたばかりだ','Vừa mới làm','Cảm giác của người nói là việc mới xảy ra chưa lâu.'),
   U('Vたところだ','Vừa làm xong','Ngay sau khi hành động kết thúc.'),
   U('Vたまま','Để nguyên trạng thái…','Giữ nguyên trạng thái sau hành động, thường là điều không bình thường.'),
   U('Vたら','Nếu / Khi…','Xem chi tiết ở "Thể たら".')
  ],
  sentences:[
   S('Vた','[昨日|きのう]、[新|あたら]しい[映画|えいが]を{[見|み]た}。','Hôm qua tớ đã xem phim mới.'),
   S('Vたことがある','[富士山|ふじさん]に{[登|のぼ]ったことがあります}か。','Bạn đã từng leo núi Phú Sĩ chưa?'),
   S('Vたほうがいい','[顔色|かおいろ]が[悪|わる]いですね。[早|はや]く{[帰|かえ]ったほうがいい}ですよ。','Sắc mặt bạn kém quá. Bạn nên về sớm đi.'),
   S('Vたり Vたりする','[休|やす]みの[日|ひ]は[本|ほん]を{[読|よ]んだり}、[掃除|そうじ]を{したり}します。','Ngày nghỉ tôi đọc sách, dọn dẹp các thứ.'),
   S('Vたあとで','[晩|ばん]ご[飯|はん]を{[食|た]べたあとで}、[散歩|さんぽ]します。','Sau khi ăn tối, tôi đi dạo.'),
   S('Vたばかりだ','[日本|にほん]に{[来|き]たばかり}なので、まだ[日本語|にほんご]が[下手|へた]です。','Tôi mới đến Nhật nên tiếng Nhật còn kém.'),
   S('Vたところだ','[今|いま]、[駅|えき]に{[着|つ]いたところ}です。','Tôi vừa đến ga xong.'),
   S('Vたまま','テレビを{つけたまま}[寝|ね]てしまいました。','Tôi lỡ ngủ quên mà vẫn để tivi bật.'),
   S('Vたら','[駅|えき]に{[着|つ]いたら}、[電話|でんわ]してください。','Khi đến ga thì gọi điện cho tôi nhé.')
  ]},

 {id:'te',name:'Thể て',jp:'て形',summary:'Thể dùng để nối câu và ghép với rất nhiều trợ động từ (ください, いる, みる, しまう…). Đây là một trong những thể quan trọng nhất.',
  rules:[
   R('Nhóm 1 · う・つ・る','Đuôi う, つ, る → って',[['[買|か]う','[買|か]{って}'],['[待|ま]つ','[待|ま]{って}'],['[帰|かえ]る','[帰|かえ]{って}']]),
   R('Nhóm 1 · む・ぶ・ぬ','Đuôi む, ぶ, ぬ → んで',[['[飲|の]む','[飲|の]{んで}'],['[遊|あそ]ぶ','[遊|あそ]{んで}'],['[死|し]ぬ','[死|し]{んで}']]),
   R('Nhóm 1 · く','Đuôi く → いて. Ngoại lệ: 行く → 行って',[['[書|か]く','[書|か]{いて}'],['[聞|き]く','[聞|き]{いて}'],['[行|い]く','[行|い]{って}']]),
   R('Nhóm 1 · ぐ','Đuôi ぐ → いで',[['[泳|およ]ぐ','[泳|およ]{いで}'],['[急|いそ]ぐ','[急|いそ]{いで}']]),
   R('Nhóm 1 · す','Đuôi す → して',[['[話|はな]す','[話|はな]{して}'],['[貸|か]す','[貸|か]{して}']]),
   R('Nhóm 2','Bỏ る, thêm て',[['[食|た]べる','[食|た]べ{て}'],['[見|み]る','[見|み]{て}'],['[起|お]きる','[起|お]き{て}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{して}'],['[来|く]る','{[来|き]て}'],['[勉強|べんきょう]する','[勉強|べんきょう]{して}']]),
   R('Tính từ い','Bỏ い, thêm くて. いい → よくて',[['[高|たか]い','[高|たか]{くて}'],['いい','{よくて}']]),
   R('Tính từ な / Danh từ','Thêm で',[['[静|しず]か','[静|しず]か{で}'],['[学生|がくせい]','[学生|がくせい]{で}']])
  ],
  uses:[
   U('Vてください','Hãy làm… / Xin hãy…','Nhờ vả, yêu cầu, chỉ dẫn một cách lịch sự.'),
   U('Vている','Đang làm / Đang ở trạng thái…','① Hành động đang diễn ra. ② Trạng thái kết quả còn lưu lại (結婚している). ③ Thói quen, nghề nghiệp.'),
   U('Vてもいい','Làm… cũng được','Xin phép hoặc cho phép.'),
   U('Vてはいけない','Không được làm','Cấm đoán, quy định. Hội thoại: ちゃだめ.'),
   U('Vてから','Sau khi làm… thì…','Nhấn mạnh thứ tự: xong V rồi mới làm việc sau.'),
   U('V1て、V2','Làm V1 rồi làm V2','Nối các hành động theo trình tự thời gian.'),
   U('Vて (nguyên nhân)','Vì… nên…','Nguyên nhân dẫn tới cảm xúc, trạng thái; vế sau không phải ý chí, mệnh lệnh.'),
   U('Vてみる','Thử làm','Làm thử để biết kết quả.'),
   U('Vてしまう','Làm xong hết / Lỡ làm mất','① Hoàn thành trọn vẹn. ② Tiếc nuối, lỡ làm. Hội thoại: ちゃう / じゃう.'),
   U('Vておく','Làm sẵn, làm trước','Chuẩn bị trước cho mục đích sau, hoặc để nguyên. Hội thoại: とく.'),
   U('Vてある','Đã được làm sẵn (còn nguyên)','Tha động từ + てある: trạng thái do ai đó cố ý tạo ra. Chủ thể là đồ vật + が.'),
   U('Vていく / Vてくる','Đi… / … dần lên; … đến nay','① Hướng di chuyển (rời xa / tiến lại). ② Thay đổi tiếp diễn về tương lai (いく) hoặc từ quá khứ đến nay (くる).'),
   U('Vてあげる','Làm cho (người khác)','Mình làm việc gì đó cho người khác.'),
   U('Vてくれる','(Ai đó) làm cho mình','Người khác làm cho mình hoặc người phía mình; thể hiện biết ơn.'),
   U('Vてもらう','Được (ai đó) làm cho','Mình nhận hành động từ người khác: AにVてもらう.'),
   U('Vてほしい','Muốn (ai đó) làm','Mong muốn người khác làm gì: AにVてほしい.'),
   U('Vても','Dù có… cũng…','Điều kiện ngược: dù V xảy ra thì kết quả cũng không thay đổi.'),
   U('Adj くて / で','Vừa… vừa… / Vì… nên…','Nối tính từ, danh từ hoặc chỉ lý do.')
  ],
  sentences:[
   S('Vてください','すみません、ちょっと{[待|ま]ってください}。','Xin lỗi, xin chờ một chút.'),
   S('Vている','[父|ちち]は[今|いま]、[新聞|しんぶん]を{[読|よ]んでいます}。','Bố tôi bây giờ đang đọc báo.'),
   S('Vている','[姉|あね]は[結婚|けっこん]{しています}。','Chị tôi đã kết hôn rồi (trạng thái).'),
   S('Vてもいい','ここに{[座|すわ]ってもいい}ですか。','Tôi ngồi đây được không?'),
   S('Vてはいけない','[病院|びょういん]でたばこを{[吸|す]ってはいけません}。','Không được hút thuốc trong bệnh viện.'),
   S('Vてから','[手|て]を{[洗|あら]ってから}、ご[飯|はん]を[食|た]べましょう。','Rửa tay xong rồi mình ăn cơm nhé.'),
   S('V1て、V2','[朝|あさ]6[時|じ]に{[起|お]きて}、ジョギングを{して}、シャワーを[浴|あ]びます。','Sáng tôi dậy lúc 6 giờ, chạy bộ rồi tắm.'),
   S('Vて (nguyên nhân)','そのニュースを{[聞|き]いて}、びっくりしました。','Nghe tin đó, tôi đã rất ngạc nhiên.'),
   S('Vてみる','この[服|ふく]を{[着|き]てみても}いいですか。','Tôi mặc thử bộ đồ này được không?'),
   S('Vてしまう','[電車|でんしゃ]に[傘|かさ]を{[忘|わす]れてしまいました}。','Tôi lỡ để quên ô trên tàu mất rồi.'),
   S('Vておく','[旅行|りょこう]の[前|まえ]に、ホテルを{[予約|よやく]しておきます}。','Trước chuyến đi, tôi đặt khách sạn sẵn.'),
   S('Vてある','[黒板|こくばん]に[明日|あした]の[予定|よてい]が{[書|か]いてあります}。','Trên bảng có ghi sẵn lịch ngày mai.'),
   S('Vていく / Vてくる','これから[外国人|がいこくじん]の[観光客|かんこうきゃく]はもっと{[増|ふ]えていく}でしょう。','Từ nay khách du lịch nước ngoài chắc sẽ còn tăng thêm.'),
   S('Vていく / Vてくる','だんだん[寒|さむ]く{なってきました}。','Trời đã dần lạnh lên.'),
   S('Vてあげる','[弟|おとうと]に[数学|すうがく]を{[教|おし]えてあげました}。','Tôi đã dạy toán cho em trai.'),
   S('Vてくれる','[友達|ともだち]が[引|ひ]っ[越|こ]しを{[手伝|てつだ]ってくれました}。','Bạn tôi đã giúp tôi chuyển nhà.'),
   S('Vてもらう','[父|ちち]に[自転車|じてんしゃ]を{[直|なお]してもらいました}。','Tôi được bố sửa xe đạp cho.'),
   S('Vてほしい','[母|はは]にもっと[長|なが]く{[生|い]きてほしい}です。','Tôi mong mẹ sống lâu hơn nữa.'),
   S('Vても','[何度|なんど]{[読|よ]んでも}、この[文|ぶん]の[意味|いみ]がわかりません。','Dù đọc bao nhiêu lần tôi cũng không hiểu nghĩa câu này.'),
   S('Adj くて / で','この[店|みせ]は{[安|やす]くて}おいしいです。','Quán này vừa rẻ vừa ngon.'),
   S('Adj くて / で','この[町|まち]は{[静|しず]かで}、[住|す]みやすいです。','Thị trấn này yên tĩnh nên dễ sống.')
  ]},

 {id:'ishi',name:'Thể ý chí',jp:'意向形',summary:'Thể thông thường của Vましょう: rủ rê thân mật hoặc diễn tả ý định của người nói.',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột お, thêm う',[['[書|か]く','[書|か]{こう}'],['[飲|の]む','[飲|の]{もう}'],['[行|い]く','[行|い]{こう}'],['[買|か]う','[買|か]{おう}'],['[帰|かえ]る','[帰|かえ]{ろう}']]),
   R('Nhóm 2','Bỏ る, thêm よう',[['[食|た]べる','[食|た]べ{よう}'],['[見|み]る','[見|み]{よう}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{しよう}'],['[来|く]る','{[来|こ]よう}']])
  ],
  uses:[
   U('Vよう','Cùng làm… nào (thân mật)','Rủ rê bạn bè, người thân.'),
   U('Vようか','Làm… nhé?','Đề nghị, hoặc tự hỏi bản thân.'),
   U('Vようと[思|おも]う','Định làm','Ý định của người nói. Vようと思っている: ý định đã có từ trước và vẫn tiếp tục.'),
   U('Vようとする','Định làm thì… / Cố gắng làm','Ngay trước lúc bắt đầu hành động, hoặc nỗ lực làm việc gì.'),
   U('Vようとしない','Không chịu làm','Người khác không có ý định làm, dù nên làm.')
  ],
  sentences:[
   S('Vよう','もう[遅|おそ]いから、[帰|かえ]{ろう}。','Muộn rồi, về thôi.'),
   S('Vようか','[重|おも]そうだね。[持|も]{とうか}。','Trông nặng nhỉ. Để tớ cầm cho nhé?'),
   S('Vようと[思|おも]う','[来年|らいねん]からピアノを{[習|なら]おうと[思|おも]っています}。','Tôi định học piano từ năm sau.'),
   S('Vようとする','[家|いえ]を{[出|で]ようとした}とき、[雨|あめ]が[降|ふ]り[出|だ]した。','Lúc tôi định ra khỏi nhà thì trời đổ mưa.'),
   S('Vようとしない','[弟|おとうと]は[私|わたし]の[話|はなし]を{[聞|き]こうとしない}。','Em trai tôi không chịu nghe tôi nói.')
  ]},

 {id:'kanou',name:'Thể khả năng',jp:'可能形',summary:'Diễn tả năng lực hoặc khả năng ("có thể làm"). Sau khi chia, động từ trở thành động từ nhóm 2 và đối tượng thường đổi を → が.',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột え, thêm る',[['[書|か]く','[書|か]{ける}'],['[飲|の]む','[飲|の]{める}'],['[話|はな]す','[話|はな]{せる}'],['[買|か]う','[買|か]{える}'],['[泳|およ]ぐ','[泳|およ]{げる}']]),
   R('Nhóm 2','Bỏ る, thêm られる. Hội thoại hay rút gọn thành れる (ら抜き)',[['[食|た]べる','[食|た]べ{られる}'],['[見|み]る','[見|み]{られる}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{できる}'],['[来|く]る','{[来|こ]られる}'],['[運転|うんてん]する','[運転|うんてん]{できる}']])
  ],
  uses:[
   U('Nが V(khả năng)','Có thể làm…','Năng lực của người hoặc khả năng do điều kiện cho phép.'),
   U('V(khả năng)ようになる','Trở nên có thể…','Thay đổi từ không làm được sang làm được.'),
   U('V(khả năng)ように','Để có thể…','Mục đích là một trạng thái hoặc khả năng (không có chủ ý trực tiếp).'),
   U('V(khả năng, phủ định)','Không thể làm','Chia như nhóm 2: 書けない, 食べられない.'),
   U('[見|み]える / [聞|き]こえる','Nhìn thấy / Nghe thấy (tự nhiên)','Khác 見られる / 聞ける (có cơ hội, điều kiện để xem / nghe).')
  ],
  sentences:[
   S('Nが V(khả năng)','[私|わたし]は[日本語|にほんご]の[新聞|しんぶん]が{[読|よ]めます}。','Tôi có thể đọc báo tiếng Nhật.'),
   S('V(khả năng)ようになる','[毎日|まいにち][練習|れんしゅう]して、[泳|およ]{げるようになりました}。','Luyện tập mỗi ngày, tôi đã bơi được rồi.'),
   S('V(khả năng)ように','[後|うし]ろの[人|ひと]にも{[聞|き]こえるように}、[大|おお]きい[声|こえ]で[話|はな]してください。','Hãy nói to để cả người phía sau cũng nghe thấy.'),
   S('V(khả năng, phủ định)','[辛|から]い[料理|りょうり]は{[食|た]べられません}。','Tôi không ăn được món cay.'),
   S('[見|み]える / [聞|き]こえる','[晴|は]れた[日|ひ]には、ここから[富士山|ふじさん]が{[見|み]えます}。','Ngày trời quang có thể nhìn thấy núi Phú Sĩ từ đây.')
  ]},

 {id:'ukemi',name:'Thể bị động',jp:'受身形',summary:'Diễn tả chủ ngữ chịu tác động của hành động do người khác thực hiện ("bị / được"). Sau khi chia, động từ trở thành động từ nhóm 2.',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột あ, thêm れる. Đuôi う → われる',[['[書|か]く','[書|か]{かれる}'],['[読|よ]む','[読|よ]{まれる}'],['[叱|しか]る','[叱|しか]{られる}'],['[言|い]う','[言|い]{われる}']]),
   R('Nhóm 2','Bỏ る, thêm られる (trùng hình thức với thể khả năng)',[['[食|た]べる','[食|た]べ{られる}'],['[見|み]る','[見|み]{られる}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{される}'],['[来|く]る','{[来|こ]られる}'],['[招待|しょうたい]する','[招待|しょうたい]{される}']])
  ],
  uses:[
   U('N1はN2にVられる','N1 bị / được N2 làm','Bị động trực tiếp: N1 là người nhận hành động.'),
   U('N1はN2にN3をVられる','N1 bị N2 làm gì đó với N3 (của N1)','N3 là đồ vật, bộ phận cơ thể thuộc về N1.'),
   U('Bị động gián tiếp (迷惑)','Bị phiền vì…','Dùng cả với nội động từ; chủ ngữ chịu ảnh hưởng xấu.'),
   U('NはN(người)によってVられる','… được (ai) tạo ra / phát minh','Sự thật khách quan, tác phẩm, phát minh, công trình.'),
   U('Nが/はVられる (khách quan)','… được làm (không nêu chủ thể)','Thông báo, sự kiện, tin tức; không cần nói ai làm.'),
   U('Vられる (tôn kính)','(Người trên) làm…','Cùng hình thức bị động nhưng dùng để tôn kính hành động của người trên.')
  ],
  sentences:[
   S('N1はN2にVられる','[私|わたし]は[先生|せんせい]に{[褒|ほ]められました}。','Tôi được thầy giáo khen.'),
   S('N1はN2にN3をVられる','[電車|でんしゃ]で[隣|となり]の[人|ひと]に[足|あし]を{[踏|ふ]まれました}。','Trên tàu tôi bị người bên cạnh giẫm vào chân.'),
   S('Bị động gián tiếp (迷惑)','[帰|かえ]りに[雨|あめ]に{[降|ふ]られて}、びしょびしょになった。','Trên đường về bị mưa nên ướt sũng.'),
   S('NはN(người)によってVられる','『[坊|ぼ]っちゃん』は[夏目漱石|なつめそうせき]によって{[書|か]かれました}。','"Botchan" được Natsume Soseki viết.'),
   S('Nが/はVられる (khách quan)','[来年|らいねん]、この[町|まち]でオリンピックが{[開|ひら]かれます}。','Năm sau Thế vận hội sẽ được tổ chức ở thành phố này.'),
   S('Nが/はVられる (khách quan)','この[寺|てら]は800[年前|ねんまえ]に{[建|た]てられました}。','Ngôi chùa này được xây cách đây 800 năm.'),
   S('Vられる (tôn kính)','[社長|しゃちょう]は[明日|あした][大阪|おおさか]へ{[行|い]かれます}。','Ngày mai giám đốc sẽ đi Osaka.')
  ]},

 {id:'shieki',name:'Thể sai khiến',jp:'使役形',summary:'Diễn tả việc bắt, cho phép hoặc làm cho ai đó làm gì. Sau khi chia, động từ trở thành động từ nhóm 2.',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột あ, thêm せる. Đuôi う → わせる',[['[書|か]く','[書|か]{かせる}'],['[行|い]く','[行|い]{かせる}'],['[待|ま]つ','[待|ま]{たせる}'],['[買|か]う','[買|か]{わせる}']]),
   R('Nhóm 2','Bỏ る, thêm させる',[['[食|た]べる','[食|た]べ{させる}'],['[見|み]る','[見|み]{させる}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{させる}'],['[来|く]る','{[来|こ]させる}'],['[心配|しんぱい]する','[心配|しんぱい]{させる}']])
  ],
  uses:[
   U('N1はN2をVさせる (nội động từ)','N1 bắt / cho N2 làm','Với nội động từ (行く, 走る…), người bị sai khiến đi với を.'),
   U('N1はN2にN3をVさせる (tha động từ)','N1 bắt / cho N2 làm N3','Với tha động từ, người bị sai khiến đi với に vì を đã dùng cho tân ngữ.'),
   U('Vさせる (cảm xúc)','Làm cho (ai) cảm thấy…','Với động từ cảm xúc: 心配させる, 笑わせる, 泣かせる.'),
   U('Vさせてください','Xin hãy cho tôi làm','Xin phép làm việc gì một cách lịch sự.'),
   U('Vさせていただけませんか','Cho phép tôi làm… được không ạ?','Xin phép rất lịch sự với người trên.')
  ],
  sentences:[
   S('N1はN2をVさせる (nội động từ)','コーチは[選手|せんしゅ]を[毎日|まいにち]10キロ{[走|はし]らせます}。','Huấn luyện viên bắt các cầu thủ chạy 10 km mỗi ngày.'),
   S('N1はN2にN3をVさせる (tha động từ)','[母|はは]は[弟|おとうと]に[部屋|へや]の[掃除|そうじ]を{させました}。','Mẹ bắt em trai dọn phòng.'),
   S('Vさせる (cảm xúc)','[両親|りょうしん]を{[心配|しんぱい]させない}ように、[毎週|まいしゅう][電話|でんわ]しています。','Để bố mẹ không lo lắng, tuần nào tôi cũng gọi điện.'),
   S('Vさせてください','[熱|ねつ]があるので、[今日|きょう]は{[休|やす]ませてください}。','Tôi bị sốt nên xin cho tôi nghỉ hôm nay.'),
   S('Vさせていただけませんか','[用事|ようじ]があるので、[今日|きょう]は[早|はや]く{[帰|かえ]らせていただけませんか}。','Tôi có việc bận, hôm nay cho phép tôi về sớm được không ạ?')
  ]},

 {id:'shiekiukemi',name:'Thể sai khiến bị động',jp:'使役受身形',summary:'Diễn tả việc bị (ai đó) bắt phải làm một việc mình không muốn.',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột あ, thêm せられる. Thường rút gọn thành される (trừ đuôi す)',[['[書|か]く','[書|か]{かされる}／[書|か]{かせられる}'],['[飲|の]む','[飲|の]{まされる}'],['[待|ま]つ','[待|ま]{たされる}'],['[話|はな]す','[話|はな]{させられる}']]),
   R('Nhóm 2','Bỏ る, thêm させられる',[['[食|た]べる','[食|た]べ{させられる}'],['[覚|おぼ]える','[覚|おぼ]え{させられる}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{させられる}'],['[来|く]る','{[来|こ]させられる}']])
  ],
  uses:[
   U('N1はN2にVさせられる','N1 bị N2 bắt phải làm','Người nói làm việc đó không phải theo ý mình, thường kèm cảm giác khó chịu.')
  ],
  sentences:[
   S('N1はN2にVさせられる','[子供|こども]のころ、[母|はは]に[嫌|きら]いな[野菜|やさい]を{[食|た]べさせられました}。','Hồi nhỏ tôi bị mẹ bắt ăn rau mình ghét.'),
   S('N1はN2にVさせられる','[駅|えき]で[友達|ともだち]に1[時間|じかん]も{[待|ま]たされました}。','Tôi bị bạn bắt chờ ở ga tận một tiếng.'),
   S('N1はN2にVさせられる','[部長|ぶちょう]にお[酒|さけ]を{[飲|の]まされて}、[頭|あたま]が[痛|いた]い。','Bị trưởng phòng ép uống rượu nên giờ đau đầu.')
  ]},

 {id:'ba',name:'Thể điều kiện ば',jp:'仮定形',summary:'Diễn tả điều kiện giả định ("nếu… thì…"), nhấn mạnh vế điều kiện.',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột え, thêm ば',[['[書|か]く','[書|か]{けば}'],['[行|い]く','[行|い]{けば}'],['[買|か]う','[買|か]{えば}'],['[読|よ]む','[読|よ]{めば}']]),
   R('Nhóm 2','Bỏ る, thêm れば',[['[食|た]べる','[食|た]べ{れば}'],['[見|み]る','[見|み]{れば}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{すれば}'],['[来|く]る','{[来|く]れば}']]),
   R('Phủ định','ない → なければ',[['[行|い]かない','[行|い]か{なければ}']]),
   R('Tính từ い','Bỏ い, thêm ければ. いい → よければ',[['[安|やす]い','[安|やす]{ければ}'],['いい','{よければ}']]),
   R('Tính từ な / Danh từ','Thêm なら(ば)',[['[暇|ひま]','[暇|ひま]{なら}'],['[雨|あめ]','[雨|あめ]{なら}']])
  ],
  uses:[
   U('Vば、…','Nếu… thì…','Điều kiện giả định; vế sau thường là kết quả, không phải ý chí khi vế trước là động từ hành động.'),
   U('Vば Vるほど','Càng… càng…','Mức độ thay đổi tương ứng.'),
   U('Vばいい','Chỉ cần… là được / Nên…','Hỏi hoặc khuyên cách làm: どうすればいいですか.'),
   U('Adj ければ / Nなら','Nếu (tính chất) …','Điều kiện với tính từ, danh từ.')
  ],
  sentences:[
   S('Vば、…','[今|いま]{[急|いそ]げば}、[終電|しゅうでん]に[間|ま]に[合|あ]います。','Nếu bây giờ khẩn trương thì sẽ kịp chuyến tàu cuối.'),
   S('Vば Vるほど','[日本語|にほんご]は{[勉強|べんきょう]すれば}{するほど}[面白|おもしろ]くなります。','Tiếng Nhật càng học càng thấy thú vị.'),
   S('Vばいい','この[漢字|かんじ]の[読|よ]み[方|かた]がわからないとき、どう{すればいい}ですか。','Khi không biết cách đọc chữ Hán này thì nên làm thế nào?'),
   S('Adj ければ / Nなら','もう[少|すこ]し{[安|やす]ければ}、[買|か]います。','Nếu rẻ hơn chút nữa thì tôi mua.'),
   S('Adj ければ / Nなら','[明日|あした]、{[暇|ひま]なら}いっしょに[映画|えいが]を[見|み]ませんか。','Mai nếu rảnh thì đi xem phim cùng tôi không?')
  ]},

 {id:'tara',name:'Thể điều kiện たら',jp:'たら形',summary:'Điều kiện "nếu / khi… thì…" dùng rộng rãi nhất trong hội thoại. Vế sau có thể là ý chí, nhờ vả, mệnh lệnh.',
  rules:[
   R('Động từ','Thể た + ら',[['[書|か]く','[書|か]{いたら}'],['[飲|の]む','[飲|の]{んだら}'],['[食|た]べる','[食|た]べ{たら}'],['する','{したら}'],['[来|く]る','{[来|き]たら}']]),
   R('Phủ định','なかった + ら',[['[行|い]かない','[行|い]か{なかったら}']]),
   R('Tính từ い','Bỏ い, thêm かったら',[['[高|たか]い','[高|たか]{かったら}'],['いい','{よかったら}']]),
   R('Tính từ な / Danh từ','Thêm だったら',[['[暇|ひま]','[暇|ひま]{だったら}'],['[雨|あめ]','[雨|あめ]{だったら}']])
  ],
  uses:[
   U('Vたら (giả định)','Nếu… thì…','Giả định một việc có thể xảy ra hoặc không.'),
   U('Vたら (khi đã chắc chắn)','Khi… xong thì…','Việc chắc chắn sẽ xảy ra; vế sau làm sau khi vế trước hoàn tất.'),
   U('Vたら、… た (phát hiện)','Khi… thì (phát hiện ra)…','Vế sau ở quá khứ, là điều bất ngờ phát hiện ra.'),
   U('Vたらどうですか','Thử… xem sao?','Khuyên nhủ, gợi ý nhẹ nhàng.'),
   U('よかったら','Nếu được thì…','Mời mọc, đề nghị lịch sự.')
  ],
  sentences:[
   S('Vたら (giả định)','[宝|たから]くじが{[当|あ]たったら}、[世界|せかい][旅行|りょこう]をしたいです。','Nếu trúng xổ số, tôi muốn đi du lịch vòng quanh thế giới.'),
   S('Vたら (khi đã chắc chắn)','[仕事|しごと]が{[終|お]わったら}、[飲|の]みに[行|い]きましょう。','Xong việc thì đi uống chút nhé.'),
   S('Vたら、… た (phát hiện)','[窓|まど]を{[開|あ]けたら}、[雪|ゆき]が[降|ふ]っていました。','Khi mở cửa sổ thì thấy tuyết đang rơi.'),
   S('Vたらどうですか','わからなければ、[先生|せんせい]に{[聞|き]いたらどうですか}。','Nếu không hiểu thì thử hỏi thầy giáo xem sao?'),
   S('よかったら','{よかったら}、このお[菓子|かし]をどうぞ。','Nếu được thì mời bạn ăn bánh này.')
  ]},

 {id:'meirei',name:'Thể mệnh lệnh',jp:'命令形',summary:'Ra lệnh trực tiếp, mạnh. Thường do nam giới dùng với người dưới, trong biển báo, khẩu hiệu, cổ vũ thể thao hoặc khi trích dẫn mệnh lệnh.',
  rules:[
   R('Nhóm 1','Đổi đuôi cột う → cột え',[['[書|か]く','[書|か]{け}'],['[行|い]く','[行|い]{け}'],['[急|いそ]ぐ','[急|いそ]{げ}'],['[止|と]まる','[止|と]ま{れ}']]),
   R('Nhóm 2','Bỏ る, thêm ろ (văn viết: よ)',[['[食|た]べる','[食|た]べ{ろ}'],['[見|み]る','[見|み]{ろ}']]),
   R('Nhóm 3','Bất quy tắc',[['する','{しろ}／{せよ}'],['[来|く]る','{[来|こ]い}']])
  ],
  uses:[
   U('V(mệnh lệnh)','Làm đi! / Hãy…!','Ra lệnh mạnh, khẩn cấp, biển báo giao thông, cổ vũ.'),
   U('V(mệnh lệnh)と[言|い]う','Nói / bảo là hãy…','Trích dẫn gián tiếp mệnh lệnh, không mang sắc thái thô lỗ.'),
   U('Vなさい','Hãy… (nhẹ hơn)','Gốc ます + なさい; xem thêm ở "Thể ます".')
  ],
  sentences:[
   S('V(mệnh lệnh)','[危|あぶ]ない!{[逃|に]げろ}!','Nguy hiểm! Chạy đi!'),
   S('V(mệnh lệnh)','[頑張|がんば]{れ}!あと[少|すこ]しだ!','Cố lên! Còn một chút nữa thôi!'),
   S('V(mệnh lệnh)と[言|い]う','[部長|ぶちょう]にすぐ[会議室|かいぎしつ]へ{[来|こ]いと[言|い]われました}。','Tôi bị trưởng phòng bảo phải đến phòng họp ngay.'),
   S('Vなさい','[問題|もんだい]をよく[読|よ]んで、[答|こた]えを{[書|か]きなさい}。','Hãy đọc kỹ đề bài và viết câu trả lời.')
  ]},

 {id:'kinshi',name:'Thể cấm chỉ',jp:'禁止形',summary:'Cấm đoán mạnh ("cấm làm", "đừng làm!"). Dùng với người dưới, biển báo hoặc khi trích dẫn.',
  rules:[
   R('Mọi nhóm','Thể từ điển + な',[['[書|か]く','[書|か]く{な}'],['[食|た]べる','[食|た]べる{な}'],['する','する{な}'],['[来|く]る','[来|く]る{な}']])
  ],
  uses:[
   U('Vるな','Cấm làm! / Đừng làm!','Cấm đoán trực tiếp, mạnh.'),
   U('Vるなと[言|い]う','Bảo là đừng…','Trích dẫn lời cấm đoán.'),
   U('Vないで','Đừng… (mềm hơn)','Cách nói thân mật, nhẹ nhàng hơn Vるな.')
  ],
  sentences:[
   S('Vるな','ここに[入|はい]る{な}。','Cấm vào đây.'),
   S('Vるな','[芝生|しばふ]に[入|はい]る{な}。','Cấm giẫm lên bãi cỏ.'),
   S('Vるなと[言|い]う','[先生|せんせい]に[二度|にど]と[遅刻|ちこく]する{なと[言|い]われました}。','Tôi bị thầy giáo bảo không được đi muộn lần nào nữa.'),
   S('Vないで','そんなに{[泣|な]かないで}。','Đừng khóc nhiều như thế.')
  ]}
 ];
})();

const VERB_GROUPS=[
 {name:'Nhóm 1 (五段動詞)',desc:'Động từ có đuôi thuộc cột う: う・く・ぐ・す・つ・ぬ・ぶ・む・る. Với đuôi る, nếu âm đứng trước る thuộc cột あ・う・お thì là nhóm 1.',examples:['[書|か]く','[飲|の]む','[話|はな]す','[待|ま]つ','[買|か]う','[帰|かえ]る'],note:'Một số động từ trông giống nhóm 2 (いる / える) nhưng là nhóm 1: [帰|かえ]る, [入|はい]る, [走|はし]る, [知|し]る, [切|き]る, [要|い]る, [減|へ]る, [喋|しゃべ]る.'},
 {name:'Nhóm 2 (一段動詞)',desc:'Động từ kết thúc bằng る, âm đứng trước る thuộc cột い (いる) hoặc cột え (える).',examples:['[食|た]べる','[見|み]る','[起|お]きる','[寝|ね]る','[教|おし]える'],note:'Một vài động từ chỉ có một âm trước る cũng thuộc nhóm 2: [見|み]る, [着|き]る, [寝|ね]る, [出|で]る, [居|い]る.'},
 {name:'Nhóm 3 (不規則動詞)',desc:'Hai động từ bất quy tắc する và [来|く]る, cùng các động từ dạng "danh từ + する".',examples:['する','[来|く]る','[勉強|べんきょう]する','[運転|うんてん]する'],note:'Cần học thuộc cách chia riêng của する và 来る ở từng thể.'}
];

(()=>{
 const root=document.getElementById('forms');if(!root)return;
 const KEY=(typeof SCOPE==='string'?SCOPE:'nihongo-pages-v1:')+'forms-selected';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // Deterministic rendering: explicit readings only, no automatic correction.
 const jp=s=>esc(s).replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g,'<ruby>$1<rt>$2</rt></ruby>').replace(/\{/g,'<mark class="form-hl">').replace(/\}/g,'</mark>');
 const spoken=s=>String(s??'').replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1').replace(/[{}]/g,'').replace(/／.*$/,'');
 const icon=typeof vocabSpeakerIcon==='string'?vocabSpeakerIcon:'🔊';
 const voice=s=>{const t=spoken(s).trim();return t?`<button type="button" class="secondary vocab-voice" data-vocab-voice="${esc(t)}" aria-label="Nghe: ${esc(t)}" aria-pressed="false" title="Nghe phát âm">${icon}</button><span class="vocab-voice-status" role="status" aria-live="polite"></span>`:'';};
 const tabs=document.getElementById('formsTabs'),detail=document.getElementById('formsDetail'),groups=document.getElementById('formsGroups');
 let selected='te';try{const v=localStorage.getItem(KEY);if(VERB_FORMS.some(f=>f.id===v))selected=v;}catch{}
 groups.innerHTML=VERB_GROUPS.map(g=>`<div class="form-group-card"><strong>${esc(g.name)}</strong><p class="muted">${jp(g.desc)}</p><div class="form-words" lang="ja">${g.examples.map(w=>`<span class="jp form-word">${jp(w)}</span>`).join('')}</div><p class="muted form-note">${jp(g.note)}</p></div>`).join('');
 function renderTabs(){tabs.innerHTML=VERB_FORMS.map(f=>`<button type="button" class="form-tab ${f.id===selected?'primary':'secondary'}" data-form="${f.id}" aria-pressed="${f.id===selected}">${esc(f.name)}<small lang="ja">${esc(f.jp)}</small></button>`).join('');tabs.querySelectorAll('[data-form]').forEach(b=>b.onclick=()=>{select(b.dataset.form,true);});}
 function render(){const f=VERB_FORMS.find(x=>x.id===selected)||VERB_FORMS[0];
  const rules=f.rules.map(r=>`<div class="form-rule"><div class="form-rule-head"><span class="chip">${esc(r.group)}</span><span>${jp(r.rule)}</span></div><div class="form-conj">${r.examples.map(([a,b])=>`<div class="form-pair" lang="ja"><span class="jp">${jp(a)}</span><span class="form-arrow" aria-hidden="true">→</span><span class="jp">${jp(b)}</span>${voice(b)}</div>`).join('')}</div></div>`).join('');
  const sentence=x=>`<div class="form-sentence"><div class="form-sentence-line"><span class="jp" lang="ja">${jp(x.ja)}</span>${voice(x.ja)}</div><p class="translation">${esc(x.vi)}</p></div>`;
  const examples=p=>{const list=f.sentences.filter(x=>x.pattern===p);return list.length?`<div class="form-examples"><span class="muted">Ví dụ:</span><div>${list.map(sentence).join('')}</div></div>`:'';};
  const uses=f.uses.map((u,i)=>`<div class="form-use"><div class="form-use-head"><span class="form-num">${i+1}</span><strong class="jp form-pattern" lang="ja">${GrammarLink.name(u.pattern,'',jp(u.pattern))}</strong><span class="form-meaning">${esc(u.meaning)}</span></div><p class="muted">${jp(u.usage)}</p>${examples(u.pattern)}</div>`).join('');
  detail.innerHTML=`<div class="panel"><span class="eyebrow">${esc(f.jp)}</span><h3>${esc(f.name)}</h3><p class="muted">${jp(f.summary)}</p></div>
  <div class="panel"><span class="eyebrow">01 / CÁCH CHIA</span><h3>Cấu trúc chuyển sang ${esc(f.name)}</h3>${rules}</div>
  <div class="panel"><span class="eyebrow">02 / CẤU TRÚC SỬ DỤNG</span><h3>Các mẫu dùng ${esc(f.name)}</h3>${uses}</div>`;
  if(typeof wireVocab==='function')wireVocab(detail);}
 function select(id,scroll){if(typeof stopVocabVoice==='function')stopVocabVoice();selected=id;try{localStorage.setItem(KEY,id);}catch{}renderTabs();render();if(scroll)detail.scrollIntoView({behavior:'smooth',block:'start'});}
 renderTabs();render();if(typeof wireVocab==='function')wireVocab(groups);
})();
