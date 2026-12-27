'use strict';
// Local reading rules, not a Japanese-Vietnamese dictionary. All repairs preserve the base text.
const FuriRules=(()=>{
 const hana=/[\p{Script=Han}々〆]/u, ruby=/\[([^\[\]|]+)\|([^\[\]]+)\]/g;
 const hira=s=>String(s??'').normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const kana=/^[ぁ-ゖ゙゚ゝゞー]+$/u;
 const strip=s=>String(s??'').replace(ruby,'$1');
 // Joyo kanji appendix (2010), plus common exceptions. Multiple readings are deliberately not forced.
 const official=`明日 あす/あした/みょうにち
小豆 あずき/しょうず
海女 あま
海士 あま
硫黄 いおう
意気地 いくじ/いきじ
田舎 いなか
息吹 いぶき
海原 うなばら
乳母 うば/めのと
浮気 うわき
浮つく うわつく
笑顔 えがお
叔父 おじ
伯父 おじ
大人 おとな/たいじん/だいにん
乙女 おとめ
叔母 おば
伯母 おば
お巡りさん おまわりさん
お神酒 おみき
母屋 おもや/もや
母家 おもや
母さん かあさん
神楽 かぐら
河岸 かし/かわぎし
鍛冶 かじ
固唾 かたず
風邪 かぜ
仮名 かな/かめい
蚊帳 かや
為替 かわせ
河原 かわら
川原 かわら
昨日 きのう/さくじつ
今日 きょう/こんにち/こんじつ
果物 くだもの
玄人 くろうと
今朝 けさ/こんちょう
景色 けしき
心地 ここち
居士 こじ
今年 ことし/こんねん
早乙女 さおとめ
雑魚 ざこ/じゃこ
桟敷 さじき
差し支える さしつかえる
五月 さつき/ごがつ
早苗 さなえ
五月雨 さみだれ
時雨 しぐれ
尻尾 しっぽ
竹刀 しない
老舗 しにせ/ろうほ
芝生 しばふ
清水 しみず/せいすい/きよみず
三味線 しゃみせん
砂利 じゃり
数珠 じゅず
上手 じょうず/うわて/かみて
白髪 しらが/はくはつ
素人 しろうと
師走 しわす
数寄屋 すきや
数奇屋 すきや
相撲 すもう
草履 ぞうり
山車 だし/さんしゃ
太刀 たち
立ち退く たちのく
七夕 たなばた/しちせき
足袋 たび
稚児 ちご/ちじ
一日 ついたち/いちにち
築山 つきやま
梅雨 つゆ/ばいう
凸凹 でこぼこ/とつおう
手伝う てつだう
伝馬船 てんません
投網 とあみ
父さん とうさん
十重二十重 とえはたえ
読経 どきょう/どっきょう
時計 とけい
友達 ともだち
仲人 なこうど
名残 なごり
雪崩 なだれ
兄さん にいさん
姉さん ねえさん
野良 のら
祝詞 のりと/しゅくし
博士 はかせ/はくし
二十 はたち/にじゅう
二十歳 はたち/にじゅっさい/にじっさい
二十日 はつか
波止場 はとば
一人 ひとり/いちにん
日和 ひより
二人 ふたり/ににん
二日 ふつか
吹雪 ふぶき
下手 へた/したて/しもて
部屋 へや
迷子 まいご
真面目 まじめ
真っ赤 まっか
真っ青 まっさお
土産 みやげ/どさん
息子 むすこ
眼鏡 めがね/がんきょう
猛者 もさ/もうじゃ
紅葉 もみじ/こうよう
木綿 もめん/ゆう
最寄り もより
八百長 やおちょう
八百屋 やおや
大和 やまと/だいわ
弥生 やよい
浴衣 ゆかた/よくい
行方 ゆくえ/なめがた
寄席 よせ
若人 わこうど`;
 const extra=`一昨日 おととい/いっさくじつ
一昨年 おととし/いっさくねん
明後日 あさって/みょうごにち
明々後日 しあさって
明明後日 しあさって
一昨々日 さきおととい
今宵 こよい
今シーズン こんしーずん
今大会 こんたいかい
今世紀 こんせいき
子供 こども
子ども こども
お土産 おみやげ
お父さん おとうさん
お母さん おかあさん
お兄さん おにいさん
お姉さん おねえさん
お祖父さん おじいさん
お祖母さん おばあさん
お爺さん おじいさん
お婆さん おばあさん
祖父 そふ/じい
祖母 そぼ/ばば
従兄弟 いとこ
従姉妹 いとこ
従兄 いとこ
従弟 いとこ
従姉 いとこ
従妹 いとこ
兄弟 きょうだい/けいてい
姉妹 しまい
一緒 いっしょ
一人一人 ひとりひとり
一人ひとり ひとりひとり
一人称 いちにんしょう
二人称 ににんしょう
三人称 さんにんしょう
一人前 いちにんまえ/ひとりまえ
二人前 ふたりまえ/ににんまえ
二人三脚 ににんさんきゃく
一日中 いちにちじゅう
一日目 いちにちめ
一日間 いちにちかん
二日酔い ふつかよい
四日市 よっかいち
五十嵐 いがらし
二十歳 はたち/にじゅっさい/にじっさい
大勢 おおぜい/たいせい
大丈夫 だいじょうぶ
大晦日 おおみそか
晦日 みそか/つごもり
元日 がんじつ
元旦 がんたん
正月 しょうがつ
年越し としこし
七五三 しちごさん
一寸 ちょっと/いっすん
一息 ひといき
一言 ひとこと/いちげん/いちごん
一口 ひとくち/いっこう
一目 ひとめ/いちもく
一晩 ひとばん
一時 いちじ/ひととき/いっとき
二言 ふたこと/にごん
二重 ふたえ/にじゅう
三重 みえ/さんじゅう
四方 しほう/よも
八方 はっぽう
十字 じゅうじ
小雨 こさめ
小川 おがわ
小柄 こがら
小舟 こぶね/おぶね
小鳥 ことり
手紙 てがみ
手袋 てぶくろ
手拭い てぬぐい
手首 てくび
足首 あしくび
足音 あしおと
足元 あしもと
真夜中 まよなか
真っ直ぐ まっすぐ
真っ白 まっしろ
真っ黒 まっくろ
真っ暗 まっくら
真ん中 まんなか
真夏 まなつ
真冬 まふゆ
真昼 まひる
真東 まひがし
真西 まにし
白鳥 はくちょう/しらとり
白湯 さゆ/ぱいたん
海苔 のり
海老 えび
海月 くらげ
河豚 ふぐ
鮟鱇 あんこう
秋刀魚 さんま
鰯 いわし
鯵 あじ
鯖 さば
鰹 かつお
鮪 まぐろ
鯉 こい
鰻 うなぎ
鮭 さけ/しゃけ
烏賊 いか
蛸 たこ
牡蠣 かき
浅蜊 あさり
蜆 しじみ
蛤 はまぐり
海鼠 なまこ
海胆 うに
山葵 わさび
胡瓜 きゅうり
西瓜 すいか
南瓜 かぼちゃ
茄子 なす/なすび
大根 だいこん
蕎麦 そば
饂飩 うどん
味噌 みそ
納豆 なっとう
蒲鉾 かまぼこ
団子 だんご
蜜柑 みかん
林檎 りんご
葡萄 ぶどう
苺 いちご
無花果 いちじく
柚子 ゆず
檸檬 れもん
珈琲 こーひー
煙草 たばこ
羊羹 ようかん
土筆 つくし
土竜 もぐら
蝙蝠 こうもり
百足 むかで
蜻蛉 とんぼ/かげろう
蝸牛 かたつむり
蝉 せみ
蛍 ほたる
兎 うさぎ
鼠 ねずみ
梟 ふくろう
鴉 からす
燕 つばめ
雀 すずめ
鶯 うぐいす
雲雀 ひばり
孔雀 くじゃく
麒麟 きりん
向日葵 ひまわり
紫陽花 あじさい
蒲公英 たんぽぽ
菖蒲 しょうぶ/あやめ
躑躅 つつじ
山茶花 さざんか
朝顔 あさがお
百合 ゆり
彼岸花 ひがんばな
金木犀 きんもくせい
椿 つばき
銀杏 いちょう/ぎんなん
木瓜 ぼけ/もっか
山芋 やまいも
蕗 ふき
筍 たけのこ
茗荷 みょうが
土砂降り どしゃぶり
時々 ときどき
人々 ひとびと
日々 ひび/にちにち
様々 さまざま
色々 いろいろ
各々 おのおの
我々 われわれ
方々 かたがた/ほうぼう
益々 ますます
早々 そうそう/はやばや
家々 いえいえ
山々 やまやま
国々 くにぐに
所々 ところどころ
木々 きぎ
村々 むらむら
久々 ひさびさ
少々 しょうしょう
度々 たびたび
別々 べつべつ
次々 つぎつぎ
偶々 たまたま
態々 わざわざ
徐々 じょじょ
段々 だんだん
益々 ますます
流石 さすが
何故 なぜ/なにゆえ
何処 どこ/いずこ
何時 いつ/なんじ
何方 どちら/どなた/どっち/いずかた
如何 いかが/どう/いかん
如何に いかに
何卒 なにとぞ
何れ いずれ/どれ
何気ない なにげない
兎に角 とにかく
有難う ありがとう
有り難う ありがとう
御馳走 ごちそう
お早う おはよう
御免 ごめん
御覧 ごらん
御飯 ごはん
御茶 おちゃ
御酒 おさけ/みき
御神輿 おみこし
神輿 みこし
御守り おまもり
お陰 おかげ
お蔭 おかげ
お互い おたがい
お世話 おせわ
お祖父 おじい
お祖母 おばあ
大人気 おとなげ/だいにんき
市場 いちば/しじょう
人気 にんき/ひとけ/じんき
生物 せいぶつ/なまもの
生地 きじ/せいち
生物学 せいぶつがく
生年月日 せいねんがっぴ
生憎 あいにく
相応しい ふさわしい
可愛い かわいい
可笑しい おかしい
面白い おもしろい
美味しい おいしい
不味い まずい
美味い うまい
上手い うまい
旨い うまい
辛い つらい/からい
苦手 にがて
得意 とくい
人間 にんげん/じんかん
人柄 ひとがら
人手 ひとで
人形 にんぎょう/ひとがた
人通り ひとどおり
仲良し なかよし
幼馴染 おさななじみ
馴染み なじみ
目眩 めまい
眩暈 めまい
風邪薬 かぜぐすり
目薬 めぐすり
頭痛 ずつう
腹痛 ふくつう
発熱 はつねつ
怪我 けが
火傷 やけど/かしょう
病気 びょうき
病床 びょうしょう
足掻く あがく
躊躇 ちゅうちょ
躊躇う ためらう
躓く つまずく
呟く つぶやく
囁く ささやく
欠伸 あくび
吃逆 しゃっくり
吃驚 びっくり
迂闊 うかつ
出鱈目 でたらめ
滅茶苦茶 めちゃくちゃ
無茶苦茶 むちゃくちゃ
丁度 ちょうど
沢山 たくさん
殆ど ほとんど
暫く しばらく
直ぐ すぐ
直に じかに/すぐに/じきに
既に すでに
漸く ようやく
予め あらかじめ
寧ろ むしろ
唯 ただ/ゆい
只 ただ
所謂 いわゆる
所詮 しょせん
勿論 もちろん
尤も もっとも
成程 なるほど
大凡 おおよそ
凡そ およそ
凡ゆる あらゆる
有らゆる あらゆる
是非 ぜひ
尚更 なおさら
尚且つ なおかつ
何時も いつも
何時か いつか
何時でも いつでも
何時の間にか いつのまにか
出来る できる
出来事 できごと
出来上がる できあがる
行く いく/ゆく
行う おこなう
行なう おこなう
行き先 いきさき/ゆきさき
行き来 いきき/ゆきき
入口 いりぐち
入り口 いりぐち
出口 でぐち
出入口 でいりぐち
出入り口 でいりぐち
受付 うけつけ
受け付け うけつけ
売り場 うりば
乗り場 のりば
乗り換え のりかえ
見本 みほん
見積もり みつもり
見積り みつもり
見所 みどころ/けんしょ
見どころ みどころ
見通し みとおし
見舞い みまい
読み仮名 よみがな
振り仮名 ふりがな
送り仮名 おくりがな
仮名遣い かなづかい
片仮名 かたかな
平仮名 ひらがな
漢字 かんじ
日本 にほん/にっぽん
日本人 にほんじん/にっぽんじん
日本語 にほんご
米国 べいこく
英国 えいこく
中国 ちゅうごく
東京 とうきょう
大阪 おおさか
北海道 ほっかいどう
京都 きょうと
神戸 こうべ/かんべ/ごうど
名古屋 なごや
沖縄 おきなわ
札幌 さっぽろ
横浜 よこはま`;
 const words=new Map();for(const line of (official+'\n'+extra).split('\n')){const [w,r]=line.split(' ');if(w&&r)words.set(w,r.split('/'));}
 const digits=['れい','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];
 const native=['','ひとつ','ふたつ','みっつ','よっつ','いつつ','むっつ','ななつ','やっつ','ここのつ','とお'];
 const dates={2:'ふつか',3:'みっか',4:'よっか',5:'いつか',6:'むいか',7:'なのか',8:'ようか',9:'ここのか',10:'とおか',14:'じゅうよっか',20:'はつか',24:'にじゅうよっか'};
 const groups={
  plain:{枚:'まい',台:'だい',名:'めい',番:'ばん',番目:'ばんめ',円:'えん',ドル:'どる',秒:'びょう',年:'ねん',年度:'ねんど',年間:'ねんかん',度:'ど',割:'わり',倍:'ばい',羽:'わ',輪:'りん',両:'りょう',面:'めん',段:'だん',文字:'もじ',文字目:'もじめ',種:'しゅ',種類:'しゅるい',例:'れい',組:'くみ',号:'ごう',号車:'ごうしゃ',号室:'ごうしつ',ページ:'ぺーじ',メートル:'めーとる',キロ:'きろ',キログラム:'きろぐらむ',グラム:'ぐらむ',リットル:'りっとる',ミリ:'みり',センチ:'せんち',トン:'とん',ポイント:'ぽいんと',パーセント:'ぱーせんと',歳児:'さいじ',年生:'ねんせい',人目:'にんめ',日付:'ひづけ'},
  k:{個:'こ',回:'かい',回目:'かいめ',件:'けん',曲:'きょく',局:'きょく',級:'きゅう',球:'きゅう',脚:'きゃく',巻:'かん',貫:'かん',缶:'かん',箱:'はこ',ヶ所:'かしょ',か所:'かしょ',箇所:'かしょ',カ所:'かしょ',ヵ所:'かしょ',ヶ月:'かげつ',か月:'かげつ',箇月:'かげつ',カ月:'かげつ',ヵ月:'かげつ',ケ月:'かげつ',ケ所:'かしょ',ヶ国:'かこく',か国:'かこく',箇国:'かこく',カ国:'かこく',ヵ国:'かこく',校:'こう',口:'くち',項:'こう',項目:'こうもく'},
  s:{冊:'さつ',歳:'さい',才:'さい',席:'せき',隻:'せき',週間:'しゅうかん',週:'しゅう',周:'しゅう',章:'しょう',勝:'しょう',種目:'しゅもく',社:'しゃ',室:'しつ',式:'しき',節:'せつ',升:'しょう',石:'せき',首:'しゅ',戦:'せん',層:'そう',束:'そく'},
  t:{通:'つう',通り:'とおり',着:'ちゃく',頭:'とう',点:'てん',丁:'ちょう',棟:'とう',袋:'たい',対:'つい',滴:'てき',票:'ひょう',試合:'しあい'},
  h:{本:'ほん',匹:'ひき',杯:'はい',拍:'はく',泊:'はく',発:'はつ',版:'はん',歩:'ほ',片:'へん'},
  special:{人:'にん',日:'にち',日間:'にちかん',日目:'にちめ',月:'がつ',時:'じ',時間:'じかん',分:'ふん',分間:'ふんかん',階:'かい',軒:'けん',足:'そく',つ:'つ'}
 };
 // Remove entries for which the general group would be misleading (e.g. 一箱 hitohako, 一口 hitokuchi).
 for(const k of ['箱','口','項目','項'])delete groups.k[k];for(const k of ['束','石','升','節','首','層','室','式'])delete groups.s[k];for(const k of ['組','種','種類','日付'])delete groups.plain[k];Object.assign(groups.s,{種:'しゅ',種類:'しゅるい'});for(const k of ['袋','通り','票','試合','滴','丁','棟','対'])delete groups.t[k];for(const k of ['版','片','歩','泊','拍','発'])delete groups.h[k];
 // Explicit h-counters without /b/ at 3, and separate voiced groups.
 const hNoB={泊:'はく',拍:'はく',発:'はつ',版:'はん',歩:'ほ',敗:'はい',篇:'へん',編:'へん'}; Object.assign(groups.h,hNoB,{票:"ひょう",俵:"ひょう"});
 const counters=new Map();for(const [g,entries] of Object.entries(groups))for(const [k,v] of Object.entries(entries))counters.set(k,{g,r:v});
 const ns='0-9０-９〇零一二三四五六七八九十百千万億兆';
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const numRe=new RegExp('(['+ns+']+)('+[...counters.keys()].sort((a,b)=>b.length-a.length).map(esc).join('|')+')','gu');
 const numMap=Object.fromEntries([..."〇一二三四五六七八九"].map((x,i)=>[x,i]));numMap.零=0;
 function number(x){x=x.normalize('NFKC');if(/^\d+$/.test(x))return x.length<=15?Number(x):null;if([...x].every(c=>c in numMap)){if(x.length>15)return null;return Number([...x].map(c=>numMap[c]).join(''));}let n=0,part=0,d=null,small=10000,big=1e16;for(const c of x){if(c in numMap){if(d!==null)return null;d=numMap[c];continue;}const u={十:10,百:100,千:1000}[c];if(u){if(u>=small||d===0)return null;part+=(d??1)*u;d=null;small=u;continue;}const b={万:1e4,億:1e8,兆:1e12}[c];if(!b||b>=big||!(part+(d??0)))return null;n+=(part+(d??0))*b;part=0;d=null;small=10000;big=b;}n+=part+(d??0);return Number.isSafeInteger(n)&&n<=999999999999999?n:null;}
 function small(n){let out='',d=Math.floor(n/1000);if(d)out+=d===1?'せん':d===3?'さんぜん':d===8?'はっせん':digits[d]+'せん';d=Math.floor(n/100)%10;if(d)out+=d===1?'ひゃく':d===3?'さんびゃく':d===6?'ろっぴゃく':d===8?'はっぴゃく':digits[d]+'ひゃく';d=Math.floor(n/10)%10;if(d)out+=(d===1?'':digits[d])+'じゅう';if(n%10)out+=digits[n%10];return out;}
 function cardinal(n){if(!n)return 'れい';let out='',i=0;while(n){let d=n%10000;if(d)out=small(d)+['','まん','おく','ちょう'][i]+out;n=Math.floor(n/10000);i++;}return out;}
 function replaceEnd(a,b,c){return a.endsWith(b)?a.slice(0,-b.length)+c:a;}
 function counter(n,k,context='',after=''){if(n===null||!counters.has(k))return [];let {g,r}=counters.get(k),a=cardinal(n),last=n%10,ten=n!==0&&n%10===0&&n%100!==0, hundred=n!==0&&n%100===0&&n%1000!==0,thousand=n!==0&&n%1000===0&&n%10000!==0,man=n!==0&&n%10000===0&&a.endsWith('まん');
  if(k==='つ')return n>=1&&n<=9?[native[n]]:[];
  if(k==='羽'){if(n===3)return ['さんわ','さんば'];if(n===6)return ['ろくわ','ろっぱ'];if(n===8)return ['はちわ','はっぱ'];if(n===10)return ['じゅうわ','じゅっぱ','じっぱ'];return [a+'わ'];}
  if(k==='人'&&n===1)return ['ひとり'];if(k==='人'&&n===2)return ['ふたり'];if((k==='人'||k==='人目')&&last===4)a=replaceEnd(a,'よん','よ');
  if(k==='人目'&&n<=2)return n===1?['ひとりめ']:n===2?['ふたりめ']:[];
  if(k==='歳'||k==='才'||k==='歳児'){if(n===20&&k!=='歳児')return ['はたち','にじゅっさい','にじっさい'];if(k==='歳児'){r='さいじ';g='s';}}
  if(k==='月'){if(n<1||n>12)return [];if(n===4)a='し';if(n===7)a='しち';if(n===9)a='く';return [a+r];}
  if(k==='日'||k==='日間'||k==='日目'){let ext=k.slice(1)==='間'?'かん':k.slice(1)==='目'?'め':'';if(n===1){if(ext||/^(?:中|目|間|当たり|あたり|ごと|おき|かけて|休む|休ん|働く|働い|過ご|に一回)/.test(after))return ['いちにち'+ext];if(/月\s*$/.test(context))return ['ついたち'];return ['ついたち','いちにち'];}if(dates[n])return [dates[n]+ext];if(n<1)return [];return [a+'にち'+ext];}
  if(['年','年度','年間','年生','年目'].includes(k)&&last===4)a=replaceEnd(a,'よん','よ');
  if(k==='時'||k==='時間'){if(last===4)a=replaceEnd(a,'よん','よ');if(last===7)a=replaceEnd(a,'なな','しち');if(last===9)a=replaceEnd(a,'きゅう','く');}
  if(k==='階'||k==='軒'){g='k';if(last===3)return k==='階'?[a+'がい',a+r]:[a+'げん'];}
  if(k==='足'){g='s';if(last===3)return [a+'ぞく'];}
  if(k==='分'||k==='分間'){
   if(k==='分'&&/^の[0-9０-９一二三四五六七八九十百]/.test(after))return [a+'ぶん'];
   if(k==='分'&&/^(?:割|相当|ずつ|け|担|類|析|配|離|野|量)/.test(after))return [];
   if(k==='分'&&!/(?:時(?:間)?|約|残り|あと)\s*$/.test(context)&&!/^(?:間|以内|後|前|ほど|程度|ごろ|半|経過|待|で終了)/.test(after))return []; // Ambiguous: portion/degree/minutes.
   let ext=k==='分間'?'かん':'';if(last===1||last===6||last===8||ten||hundred){const end=ten?'じゅう':hundred?'ひゃく':digits[last],v=({いち:'いっ',ろく:'ろっ',はち:'はっ',じゅう:'じゅっ',ひゃく:'ひゃっ'})[end];const q=replaceEnd(a,end,v)+'ぷん'+ext;return ten?[q,replaceEnd(a,end,'じっ')+'ぷん'+ext]:[q];}return [a+([3,4].includes(last)||thousand||man?'ぷん':'ふん')+ext];
  }
  if(g==='k'||g==='s'||g==='t'||g==='h'){
   let gem=last===1||last===8||ten||((g==='k'||g==='h')&&(last===6||hundred));
   if(g==='t'&&last===8)gem=true;
   if(gem){let end=ten?'じゅう':hundred?'ひゃく':digits[last],v=({いち:'いっ',ろく:'ろっ',はち:'はっ',じゅう:'じゅっ',ひゃく:'ひゃっ'})[end];let rr=g==='h'?r.replace(/^[はひふへほ]/,c=>({は:'ぱ',ひ:'ぴ',ふ:'ぷ',へ:'ぺ',ほ:'ぽ'})[c]):r;let q=replaceEnd(a,end,v)+rr;return ten?[q,replaceEnd(a,end,'じっ')+rr]:[q];}
   if(g==='h'&&(last===3||thousand||man)){let rr=r.replace(/^[はひふへほ]/,c=>hNoB[k]?({は:'ぱ',ひ:'ぴ',ふ:'ぷ',へ:'ぺ',ほ:'ぽ'})[c]:({は:'ば',ひ:'び',ふ:'ぶ',へ:'べ',ほ:'ぼ'})[c]);return [a+rr];}
  }
  return [a+r];
 }
 function parse(s){let text='',spans=[],pos=0;for(const m of String(s??'').matchAll(ruby)){text+=s.slice(pos,m.index);let a=text.length;text+=m[1];spans.push({a,b:text.length,r:hira(m[2]),raw:m[0]});pos=m.index+m[0].length;}return {text:text+String(s??'').slice(pos),spans};}
 function existing(p,a,b){let r='',pos=a;for(const t of p.spans){if(t.b<=a||t.a>=b)continue;if(t.a<a||t.b>b)return null;const gap=hira(p.text.slice(pos,t.a));if(gap&&!kana.test(gap)||!kana.test(t.r))return '';r+=gap+t.r;pos=t.b;}const gap=hira(p.text.slice(pos,b));return gap&&!kana.test(gap)?'':r+gap;}
 const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'word'}):null;
 const wordsByFirst=new Map();for(const w of words.keys()){if(!wordsByFirst.has(w[0]))wordsByFirst.set(w[0],[]);wordsByFirst.get(w[0]).push(w);}for(const v of wordsByFirst.values())v.sort((a,b)=>b.length-a.length);
 // [先生|せん|せい] → [先生|せんせい]
 const join=s=>typeof s==='string'&&s.includes('|')?s.replace(/\[([^\[\]|]+)((?:\|[^\[\]|]*){2,})\]/g,(_,b,r)=>'['+b+'|'+r.split('|').join('')+']'):s;
 function correct(s){s=join(s);if(typeof s!=='string'||!s||!/[\p{Script=Han}々〆0-9０-９]/u.test(s))return s;const p=parse(s),t=p.text;if(t.length>50000)return s;const candidates=[];let boundaries=new Set([0,t.length]);if(seg)for(const x of seg.segment(t)){boundaries.add(x.index);boundaries.add(x.index+x.segment.length);}
  function put(a,b,rs,kind){if(!rs?.length)return;const old=existing(p,a,b);if(old===null)return;if(rs.length>1&&old&&rs.includes(old))return;if(kind==='number'&&old&&rs.some(r=>r.replace(/はっ([こかきけこう])/g,'はち$1').replace(/はっぽん/g,'はちほん').replace(/はっぴき/g,'はちひき')===old||(!/(?:つ$|日|月)/.test(t.slice(a,b))&&r.replace(/なな/g,'しち')===old)))return; // Preserve accepted alternate readings.
   if(kind==='word'&&rs.length>1)return; // Unknown context: do not guess.
   if(kind==='number'&&rs.length>1&&['ついたち','いちにち'].every(x=>rs.includes(x)))return;
   if(old===rs[0])return; // Existing correct segmentation stays untouched.
   candidates.push({a,b,r:rs[0]});}
  for(const m of t.matchAll(numRe)){const a=m.index,b=a+m[0].length,k=m[2],n=number(m[1]),pre=t.slice(Math.max(0,a-15),a),post=t.slice(b,b+15);
   if(/[0-9０-９一二三四五六七八九十][.,，．点]$/.test(pre))continue;
   if(seg&&(!boundaries.has(a)||!boundaries.has(b)))continue;if(!seg&&(/\p{Script=Han}$/u.test(pre)||/^\p{Script=Han}/u.test(post)))continue;
   if(k==='人'&&/^(?:称|前|三脚|組|種|格|工|口|材)/.test(post))continue;
   if(k==='通'&&/^り/.test(post)||k==='足'&&m[1]==='百'||k==='本'&&/^(?:人|部|社|店|体|来|文|日|番|書|国)/.test(post)||k==='年'&&/^(?:金|齢|代|間)/.test(post))continue;
   if(k==='月'&&n===5&&existing(p,a,b)==='さつき'&&!/[0-9０-９一二三四五六七八九十]日/.test(post))continue;
   if(k==='月'&&existing(p,a,b)==='ひとつき'&&n===1||k==='月'&&existing(p,a,b)==='ふたつき'&&n===2)continue;
   if(k==='月'&&/^(?:間|分|期|刊|曜|面|光)/.test(post))continue;
   if(k==='日'&&/^(?:本|常|光|誌|記|報|程|刊|曜|付)/.test(post))continue;
   if(k==='つ'&&/^(?:め|目)/.test(post)){} // Native counter may be followed by ordinal.
   if(/^(?:つ|人|日|日間|日目|月)$/.test(k)||hana.test(k)||existing(p,a,b))put(a,b,counter(n,k,k==='分'&&/(?:ふん|ぷん)$/.test(existing(p,a,b)||'')?pre+'約':pre,post),'number');
  }
  for(const m of t.matchAll(/[一二三四五六七八九十百千万億兆]+/gu)){let a=m.index,b=a+m[0].length,n=number(m[0]);if(n===null||n<11||!/[百千万億兆]/.test(m[0])||!boundaries.has(a)||!boundaries.has(b)||candidates.some(c=>a<c.b&&b>c.a)||/^[\p{Script=Han}々ぁ-ゖァ-ヶ]/u.test(t.slice(b))&&!/^(?:が|を|は|に|で|と|も|の|から|まで|です|だ)/.test(t.slice(b))||words.has(m[0])||[...counters.keys()].some(k=>t.startsWith(k,b)))continue;put(a,b,[cardinal(n)],'number');}
  for(const m of t.matchAll(/何分(?![間\p{Script=Han}])/gu)){let a=m.index,b=a+2;if((/(?:ふん|ぷん)$/.test(existing(p,a,b)||'')||/^(?:後|前|以内|ほど|かか)/.test(t.slice(b)))&&boundaries.has(a)&&boundaries.has(b))put(a,b,['なんぷん'],'number');}
  for(const m of t.matchAll(/何(?:本|匹|杯|分間|冊|個|回|階|軒|足|時間|月|日|歳|才|枚|台|つ|件|週間|年|秒|円|名)(?![\p{Script=Han}々])/gu)){let w=m[0],k=w.slice(1),a=m.index,b=a+w.length,rd={本:'なんぼん',匹:'なんびき',杯:'なんばい',分間:'なんぷんかん',階:'なんがい',軒:'なんげん',足:'なんぞく',つ:'いくつ'}[k]||'なん'+counters.get(k)?.r;if(!rd.includes('undefined')&&boundaries.has(a)&&boundaries.has(b))put(a,b,[rd],'number');}
  for(let a=0;a<t.length;a++)for(const w of wordsByFirst.get(t[a])||[]){if(!t.startsWith(w,a))continue;const b=a+w.length;if(!(boundaries.has(a)&&boundaries.has(b)))continue;if(w.length===1||/^(?:五十嵐|早乙女|弥生|大和|神戸|清水|小川|白鳥|早苗|四日市|東京|大阪|北海道|京都|名古屋|沖縄|札幌|横浜)$/.test(w))continue;if(w==='二十'||w==='一日'||w==='一人'||w==='二人'||w==='二日'||w==='二十日'||w==='二十歳'||w==='五月')continue;
   if(candidates.some(c=>a<c.b&&b>c.a))continue;
   // Never override a name/homograph with unknown context, or the interior of a bigger word.
   let rr=words.get(w),pre=t.slice(Math.max(0,a-12),a),post=t.slice(b,b+12);if(/^(?:氏|選手|監督|社長|容疑者|議員|さん|様)/.test(post)&&!/(?:父|母|兄|姉|祖父|祖母)$/.test(w))continue;if(w==='日々'&&/^(?:の|を|が|に|努力|変化|増加|減少)/.test(post))rr=['ひび'];if(w==='大人'&&/^(?:になる|になった|の人|と子|になれ|になり)/.test(post))rr=['おとな'];if(w==='今日'&&/^(?:の天気|の朝|中|午後|午前)/.test(post))rr=['きょう'];if(w==='市場'&&/(?:金融|株式|為替|証券|不動産|労働|世界|国内|海外|資本)$/.test(pre))rr=['しじょう'];if(w==='市場'&&/(?:魚|青果|卸売)$/.test(pre))rr=['いちば'];if(w==='人気'&&/^(?:がある|が高|を集め|商品|ランキング)/.test(post))rr=['にんき'];if(w==='人気'&&/^(?:のない|がない|がなく)/.test(post))rr=['ひとけ','にんき'];if(w==='上手'&&/^な/.test(post))rr=['じょうず'];if(w==='下手'&&/^な/.test(post))rr=['へた'];put(a,b,rr,'word');break;}
  if(!candidates.length)return s;const patches=[...p.spans.filter(x=>!candidates.some(c=>x.a<c.b&&x.b>c.a)).map(x=>({...x,raw:x.raw})),...candidates.map(c=>({...c,raw:'['+t.slice(c.a,c.b)+'|'+c.r+']'}))].sort((a,b)=>a.a-b.a);let out='',pos=0;for(const x of patches){if(x.a<pos)return s;out+=t.slice(pos,x.a)+x.raw;pos=x.b;}out+=t.slice(pos);return strip(out)===t?out:s;
 }
 function reading(word,current=''){const s=correct(current&&kana.test(hira(current))?'['+word+'|'+current+']':word);const p=parse(s);return existing(p,0,p.text.length)||current;}
 return {correct,join,reading,number,cardinal,counter,words,counters,official,extra};
})();

'use strict';
// Derive readings only from the annotated occurrence in this sentence.
const ContextRuby=(()=>{
 const han=/[\p{Script=Han}々〆]/u, kana=/^[ぁ-ゖ゙゚ゝゞァ-ヺーヽヾ]+$/u;
 const str=x=>typeof x==='string'?x:'', hira=x=>str(x).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const plain=x=>str(x).replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');
 function parse(x){let text='',spans=[],pos=0;x=str(x);for(const m of x.matchAll(/\[([^\[\]|]+)\|([^\[\]]+)\]/g)){text+=x.slice(pos,m.index);let start=text.length;text+=m[1];if((han.test(m[1])||/[0-9０-９]/.test(m[1]))&&kana.test(m[2]))spans.push({start,end:text.length,base:m[1],reading:hira(m[2])});pos=m.index+m[0].length;}return {text:text+x.slice(pos),spans};}
 function at(p,start,end){let pos=start,reading='',ja='';for(const s of p.spans){if(s.end<=start||s.start>=end)continue;if(s.start<start||s.end>end)return null;const gap=p.text.slice(pos,s.start);if(gap&&!kana.test(gap))return null;reading+=hira(gap)+s.reading;ja+=gap+'['+s.base+'|'+s.reading+']';pos=s.end;}const tail=p.text.slice(pos,end);if(tail&&!kana.test(tail))return null;reading+=hira(tail);ja+=tail;return kana.test(reading)?{ja,reading}:null;}
 function lookup(p,word){if(!word||!han.test(word)&&!/[0-9０-９]/.test(word))return null;let found=null;for(let i=p.text.indexOf(word);i>=0;i=p.text.indexOf(word,i+1)){const r=at(p,i,i+word.length);if(!r||found&&found.reading!==r.reading)return null;found=r;}return found;}
 function sync(s){if(!s)return false;let changed=false;const fix=(obj,k)=>{if(typeof obj?.[k]==='string'){const v=FuriRules.correct(obj[k]);if(v!==obj[k]){obj[k]=v;changed=true;}}};fix(s,'ja');for(const g of s.grammar||[])fix(g,'example');for(const v of s.vocab||[]){fix(v,'ja');if(v&&typeof v.ja==='string'){const word=plain(v.ja),r=FuriRules.reading(word,v.reading||'');if(r&&r!==v.reading){v.reading=r;changed=true;}}}if(!Array.isArray(s.vocab))return changed;const p=parse(s.ja);for(const v of s.vocab){if(!v||typeof v.ja!=='string')continue;const word=plain(v.ja),surface=plain(v.surface)||word,r=lookup(p,surface);if(!r)continue;const set=(k,val)=>{if(v[k]!==val){v[k]=val;changed=true;}};set('surfaceReading',r.reading);if(word===surface){set('ja',r.ja);set('reading',r.reading);}}
 return changed;}
 function lesson(l){let changed=false;for(const s of l?.sentences||[])if(sync(s))changed=true;for(const e of l?.exercises||[])for(const k of ['prompt','answer','explanation'])if(typeof e?.[k]==='string'){const v=FuriRules.correct(e[k]);if(v!==e[k]){e[k]=v;changed=true;}}return changed;}
 return {parse,at,lookup,sync,lesson};
})();

// Grammar evidence is a literal span of the original Japanese sentence.
// Local checks are conservative, not a complete Japanese parser.
const GrammarGuard=(()=>{
 const str=x=>typeof x==='string'?x:'', plain=x=>str(x).replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');
 const terms=[['volitional','ý chí'],['potential','khả năng'],['passive','bị động'],['causative','sai khiến'],['imperative','mệnh lệnh'],['conditional','điều kiện'],['dictionary','từ điển'],['plain','thông thường'],['negative','phủ định'],['polite','lịch sự']].map(([en,v])=>[new RegExp('(?:thể\\s+)?\\b'+en+'(?:\\s+form)?\\b','gi'),'thể '+v]);
 function vi(x){let t=str(x);for(const [re,v] of terms)t=t.replace(re,v);return t;}
 function applicable(pattern,text){const p=plain(pattern).normalize('NFKC').replace(/\s+/g,'');
   // Require the named predicate, including common conjugated forms, not just ～ようと.
   if(/(?:と|って)(?:思う|思い|思っ|思わ|思え|思お|おもう|おもい|おもっ|おもわ|おもえ|おもお)/.test(p)&&!/(?:と|って)\s*(?:は\s*|も\s*|だけ\s*)?(?:思[ういっわえお]|おも[ういっわえお])/.test(text))return false;
   return true;
 }
 function sync(s,strict=false,source){if(!s||!Array.isArray(s.grammar))return false;const text=typeof source==='string'?source:typeof s.original==='string'?s.original:plain(s.ja);let changed=false,removed=0;const kept=[];
   for(const g of s.grammar){if(!g||typeof g.pattern!=='string'){removed++;continue;}const ev=plain(g.evidence).trim();if((strict||g.evidence!==undefined)&&(!ev||!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(ev)||!text.includes(ev))||!applicable(g.pattern,ev||text)){removed++;continue;}
     for(const k of ['structure','meaning','usage','pattern'])if(typeof g[k]==='string'){const t=vi(g[k]);if(t!==g[k]){g[k]=t;changed=true;}}
     if(ev&&g.evidence!==ev){g.evidence=ev;changed=true;}kept.push(g);
   }
   if(removed){s.grammar=kept;s.grammarOmitted=(Number.isInteger(s.grammarOmitted)?s.grammarOmitted:0)+removed;changed=true;}return changed;
 }
 function lesson(l,strict=false){let changed=false;const rejected=new Set(),kept=new Set();for(const s of l?.sentences||[]){const before=(s.grammar||[]).map(g=>g?.source);if(sync(s,strict))changed=true;const after=new Set((s.grammar||[]).map(g=>g.source));for(const id of before)if(!after.has(id))rejected.add(id);for(const id of after)kept.add(id);}if(Array.isArray(l?.focusUsed)){const f=l.focusUsed.filter(id=>!rejected.has(id)||kept.has(id));if(f.length!==l.focusUsed.length){l.focusUsed=f;changed=true;}}return changed;}
 return {vi,sync,lesson,applicable};
})();
