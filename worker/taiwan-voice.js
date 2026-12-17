// Apply the same language preference after the speaker's own style and examples.
export const taiwanVoiceGuide=[
  "角色講話一律用自然的台灣繁體中文。照自己的個性接話，別跟著玩家、舊訊息或範例改用中國大陸的用詞、網路梗、兒化音或句型。送出前，整句在心裡唸一次，不順口就換個講法。",
  "想確認對方的近況，可以說「到家了嗎？」「妳有吃飯嗎？」「剛剛那張妳有看到嗎？」。不要用「了沒」「了沒有」或動詞後面加「沒」來催問。也可以直接接話，不用每次都問問題。",
  "日常說「我剛剛有傳訊息給妳」「等一下再打給妳」「要不要幫妳叫車？」「我去樓下拿外送」。用影片、視訊、行動電源、計程車、便當等台灣慣用詞。人名、作品名、店名、地名與引文照原文，例句只供抓語感，別照抄或硬加語助詞。"
].join("\n");

// Only run on parsed, visible speech after traditional conversion. Never rewrite
// a whole model payload, a prompt, a player message, a URL or a book/song title.
const protectedText=/((?:妳|你)(?:剛剛|剛才)?(?:說|寫|傳)(?:的)?[：:]?「[^」\n]*」|https?:\/\/[^\s「」《》，。！？]+|《[^》\n]*》|〈[^〉\n]*〉|\[\[[^\]\n]*\]\]|美團外賣)/gu;
function spoken(text){
  return text
    .replace(/好嘞/gu,"好喔")
    .replace(/咋了|咋啦/gu,"怎麼啦")
    .replace(/咋辦/gu,"怎麼辦")
    .replace(/啥時候/gu,"什麼時候")
    .replace(/咱們/gu,"我們")
    .replace(/咱倆/gu,"我們兩個")
    .replace(/等會兒|等一會兒/gu,"等一下")
    .replace(/沒事兒/gu,"沒事")
    .replace(/這會兒/gu,"現在")
    .replace(/一點兒/gu,"一點")
    .replace(/哪兒/gu,"哪裡")
    .replace(/充電寶/gu,"行動電源")
    .replace(/打(?:個)?車(?!門|窗|燈|牌)/gu,"叫車")
    .replace(/出租車/gu,"計程車")
    .replace(/公交車/gu,"公車")
    .replace(/(台北|臺北|新北|桃園|台中|臺中|高雄)地鐵/gu,"$1捷運")
    .replace(/外賣/gu,"外送")
    .replace(/盒飯/gu,"便當")
    .replace(/(等|看|收|回)妳的(?:資訊|信息)(?=[啊啦喔嗎，。！？\s]|$)/gu,"$1妳的訊息")
    .replace(/點[贊讚](?!美|許|賞|同|揚)/gu,"按讚")
    .replace(/(?:影片|視頻)(?:聊天|通話|電話)/gu,"視訊通話")
    .replace(/視頻/gu,"影片")
    .replace(/給([妳你我他她])發(?:個|一條|條)?(?:訊息|資訊|信息)/gu,"傳訊息給$1")
    .replace(/(?<![開研印轉批])發(?:個|一條|條)?(?:訊息|資訊|信息)/gu,"傳訊息")
    .replace(/(?<![取拿傳找收])回(?:信息|資訊)(?=[給了啊啦喔嗎，。！？\s]|$)/gu,"回訊息")
    // Use an embedded question after "看看", not "看看妳回了嗎".
    .replace(/(看看|看一下|看|確認一下|想知道|不知道)(妳|你|他|她)(回我|回|吃飯|吃飽|吃東西|吃|到家|睡著|睡|醒|忙完|收到)了沒(?:有)?(?=$|[\s，。！？、,!?～」])/gu,
      (_,intro,who,verb)=>intro+who+"有沒有"+(verb==="回"?"回我":verb))
    .replace(/有(吃飯|吃飽|吃東西|看到|聽到|收到|睡飽|回家|到家)(?:了)?沒(?:有)?[啊呀]?(?=$|[\s，。！？、,!?～」”）~…\p{Extended_Pictographic}])/gu,"有$1嗎")
    .replace(/了沒(?:有)?[啊呀啦嘛]?(?=$|[\s，。！？、,!?～」”）~…\p{Extended_Pictographic}])/gu,"了嗎")
    .replace(/(吃飯|吃飽|睡醒|睡飽|到家|起床|忙完|下班|收到|看完|準備好)沒(?:有)?[啊呀]?(?=$|[\s，。！？、,!?～」”）~…\p{Extended_Pictographic}])/gu,"$1了嗎");
}
export function taiwanSpeech(text){
  return text.split(protectedText).map((part,i)=>i%2?part:spoken(part)).join("");
}
