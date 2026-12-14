// Companion text is bundled. There is no model, remote service or speech API.
export type Person = '1128' | '1206'
export type Spot = 'hair' | 'left' | 'right' | 'prop' | 'body' | 'foot' | 'dismiss' | 'wake' | 'found'
export type BathTap = 'tub' | 'spray' | 'coax' | 'suds' | 'curtain' | 'leave'
export type Tap = Spot | BathTap
export type Bath = { mode: 'tub' | 'spray', phase: number, shy?: boolean }
type Reaction = { bath?: Bath, frame?: number, text: string, at: number, spot: Spot, streak: number, next: Record<string, number> }
const dialogue: Record<Person, Record<string,string[]>> = {
  "1128": {
    "hair": [
      "欸！才剛弄好欸。",
      "那一撮喔？天生的，壓不下去啦。",
      "早知道請妳弄就好了，還買什麼髮蠟。",
      "怎樣，今天有比較帥齁？",
      "欸，後面那撮留著。那個有弄過。",
      "妳又揉。算了，反正也壓不下去。",
      "我低一點。這樣有沒有比較好摸？",
      "弄亂要負責喔。明天妳來梳。",
      "沒睡著啦。妳手停了我就知道了。",
      "等一下，這邊也要。",
      "妳很忙喔，一撮一撮弄。",
      "好啦，今天給妳當造型師。",
      "好啦，給妳摸。等一下我要綁鞋帶。",
      "妳手放著就好。滿舒服的。",
      "我沒睡。妳繼續啊。"
    ],
    "left": [
      "欸，妳偷襲喔。",
      "這邊要留給熊靠啦。",
      "怎樣？剛剛有酒窩喔？",
      "臉借妳戳一下而已喔。",
      "哈啾！好啦，裝的。",
      "欸，妳手上有薯條的味道。",
      "什麼味道？妳偷吃東西沒揪。",
      "嗯，手怎麼這麼冰？另外一隻也拿來。",
      "就靠一下啦。妳不要偷笑。",
      "好，停這。剛好幫我擋風。"
    ],
    "right": [
      "又這邊。妳是不是特別順手？",
      "我臉上有東西？啊妳直接拿掉啦。",
      "好啦，我有在笑。",
      "欸，這邊也沒按鈕好不好。",
      "欸欸，這是我的臉耶。",
      "妳揉麵糰喔？差不多可以下鍋了。",
      "妳弄完了齁？來，換我。",
      "欸，這邊沒戴耳機。妳講。",
      "我耳朵紅？熱啦。"
    ],
    "prop": [
      "欸，妳又先摸牠。我咧？",
      "借妳抱。欸，沒說可以帶走喔。",
      "妳先跟牠講。牠嘴巴很緊，我也是。",
      "牠有名字啦。怎樣，妳又要幫牠取一個？",
      "手往這邊放，牠爪子會勾到妳袖子。",
      "結果妳是來找牠的。好，知道了。",
      "牠還沒回妳？來，我幫妳問。",
      "我數了喔。妳今天找牠比較多次。",
      "牠剛剛說，換妳摸我啦。",
      "妳摸牠摸那麼久。我咧？",
      "突然對牠這麼好？是不是又想借走。",
      "欸，牠頭都被妳摸扁了。來，我弄一下。",
      "好啦，借妳抱久一點。我坐這等。",
      "牠今天歸妳。明天我自己去拿。",
      "連熊一起抱喔？可以啦，來。",
      "欸，小心爪子。手給我，我看一下。",
      "牠這個比我的 Pick 還尖。",
      "妳跟牠擊掌喔？那我也要。"
    ],
    "body": [
      "欸，襯衫扣子有扣好啦。",
      "欸，妳在幹嘛？我剛練完。",
      "找東西喔？Pick 在口袋。",
      "這件紅的好看齁，妳挑的啊。",
      "噓。妳剛剛聽到的是我肚子在叫。",
      "嗯？要去哪？走啊。",
      "來，擊個掌。",
      "指尖這個喔？練吉他長的繭。",
      "換妳伸手。打勾喔。",
      "過來啦。熊先放旁邊。",
      "好，抱一下。妳要講再講。",
      "可以啊。欸，包包先給我，很重。",
      "好啦，我沒要走。再一下。",
      "喔。那剛好，我也是。",
      "這麼巧？我剛拿起手機。",
      "妳直接講啊。害我剛剛笑一下。",
      "我有空啦，不用每次都先問。",
      "欸，妳在幹嘛？",
      "晚點想吃什麼？",
      "今天過得怎樣？"
    ],
    "foot": [
      "欸！很癢啦。",
      "妳踩到我的拍子了，重來。",
      "這隻腳等一下要踩效果器，先借我一下。",
      "好好好，算妳贏。腳放過我啦。",
      "妳這樣我哪踩得到踏板。",
      "等一下，我先把鞋帶綁緊。",
      "等一下啦！我剛坐好欸。",
      "欸，妳有完沒完。好啦，再一次。",
      "有夠癢。妳笑得很開心齁？"
    ],
    "again": [
      "一、二、三、四！好，換我進吉他。",
      "太快了啦，鼓手要跑掉了。",
      "停。換手。妳那隻手不痠喔？",
      "是要安可幾次？好啦，最後一首。",
      "欸，妳這樣要算拍子喔。來，再一下。",
      "還來啊？妳手指借我一下。",
      "妳是不是覺得我不會戳回去？",
      "好，再一下。說好一下喔。"
    ],
    "wake": [
      "嗯？我沒睡啦。熊睡了。",
      "欸，妳回來啦。幾點了？",
      "我剛夢到安可，妳就把我叫醒。",
      "有聽到啦。再讓我靠五分鐘。",
      "噓，牠還在睡。妳先坐我旁邊。"
    ],
    "found": [
      "欸，才剛躲好耶。",
      "我在看妳有沒有偷偷加班啦。",
      "熊說妳回來了。我就看一下。",
      "妳在幹嘛？我又沒在偷看。",
      "這麼快就找到？換妳躲。"
    ]
  },
  "1206": {
    "hair": [
      "妳是不是在找頭頂那兩根？",
      "今天有乖乖梳頭喔。雖然看不太出來。",
      "欸，妳再摸一下，我看看會不會翹回來。",
      "剛才那是早安的摸摸嗎？",
      "再摸一下好不好？剛剛忘記閉眼睛。",
      "欸，妳的手好暖。我可以借久一點嗎？",
      "我才沒有往妳手心靠。好啦，有一點。",
      "這樣好舒服喔。下一句歌詞要等一下了。",
      "啊，又翹起來了。那要麻煩妳再來一次。",
      "這個服務可以每天預約嗎？",
      "我往前一點。這樣妳比較好摸。",
      "原來我的頭，剛好是妳手心的大小耶。",
      "我可以閉一下眼睛嗎？一下就好。",
      "妳手先不要走，我再靠一下喔。"
    ],
    "left": [
      "這裡有偷偷藏一顆糖。妳怎麼知道？",
      "欸，被妳發現我在偷笑了。",
      "咦，是在叫我嗎？我有聽到喔。",
      "剛剛是誰戳的？我沒有看清楚，再一次。",
      "叮咚。歡迎光臨陳信宏，今天想點什麼？",
      "欸，鼻子怎麼也有開關？",
      "剛剛有一秒，我看得到自己的鼻尖耶。",
      "啊……原來妳是要讓我靠一下喔。",
      "這個枕頭有一點小，可是我很喜歡。",
      "我剛剛本來有話要講。現在想再靠一下。"
    ],
    "right": [
      "這邊笑起來會有一個小洞，妳找到了嗎？",
      "我有忍住喔。好啦，沒有。",
      "咦，我今天臉上也有飯粒嗎？",
      "妳這樣，我就沒辦法假裝很酷了耶。",
      "好啦，先不要揉，我會講不清楚話。",
      "這樣會變成麻糬耶。妳要什麼口味的？",
      "妳有發現嗎？嘴巴被妳揉成貓咪了。",
      "嗯，妳說。我把這邊的耳機拿掉了。",
      "靠這麼近，會聽到我在偷笑喔。",
      "這個祕密我只收一份，不轉寄。"
    ],
    "prop": [
      "試音，試音。第一排的妳好。",
      "喂，喂。聽得到的話，眨一下眼睛。",
      "今天只有一個位子。第一排，給妳。",
      "麥克風換妳拿。我幫妳唱和聲，好嗎？",
      "試音，試音。前面那位聽得到嗎？",
      "再敲兩下，就要請妳幫我數拍子囉。",
      "安可嗎？那我就多留一首。",
      "這個聲音可以留下來當間奏耶。",
      "妳拿著，我把第一句讓給妳。"
    ],
    "body": [
      "妳也喜歡這顆小星星嗎？",
      "妳在忙嗎？我有點想妳了。",
      "這件衣服洗了好多次，星星還在耶。",
      "欸，這裡會癢。我先笑一下。",
      "妳有聽到咚咚咚嗎？好像快了一點。",
      "妳伸手了，那我就當妳答應了喔。",
      "這隻手寫字寫到一半，剛好想休息。",
      "要不要偷偷在妳手心寫一個字？",
      "我先伸小指。妳知道要做什麼吧？",
      "過來一點，我想兩隻手都抱到。",
      "好喔。那我先把麥克風放下來。",
      "今天想安靜一下嗎？那我就這樣陪妳。",
      "真的嗎？那我可以偷偷開心久一點了。",
      "我也有。只是妳比我早一點點說出來。",
      "妳在幹嘛呀？可以分我一點時間嗎？",
      "今天有什麼想跟我說的嗎？",
      "如果現在可以點一首，妳想聽哪一種？",
      "剛才在想，明天要不要早一點起來？"
    ],
    "foot": [
      "欸！腳底是我的弱點耶。",
      "這兩隻小腳已經很努力在跟上妳了。",
      "糟糕，襪子穿反的事被妳發現了。",
      "等一下，讓我先笑完再跟妳講。",
      "可以申請把腳藏起來嗎？",
      "我都縮得這麼小了，妳還找得到喔。",
      "哇，妳還記得這裡會癢！",
      "我往這邊躲……咦，怎麼又遇到妳了？",
      "再一次我就要笑到唱不下去了。"
    ],
    "again": [
      "哎唷，我只有兩邊臉頰，妳要輪流喔。",
      "好嘛好嘛，我把注意力都給妳了。",
      "原來妳要找的是這邊的臉頰喔。",
      "再一下就好。我說我想再一下。"
    ],
    "wake": [
      "咦，妳怎麼從夢裡跑出來了？",
      "妳回來啦。剛才夢裡也有妳。",
      "早安……欸，已經不是早上了嗎？",
      "那一句剛夢到的旋律，妳等我一下。",
      "醒了。第一眼就看到妳耶。"
    ],
    "found": [
      "被發現了。那我可以坐近一點嗎？",
      "我只露出一點點耶。",
      "剛才這裡有一雙眼睛在等妳。",
      "我在等妳看過來。剛好，現在。",
      "噓，這是第一排才看得到的彩蛋。"
    ]
  }
}
// A garment has a separate save slot. It survives naps and reply expiration.
const wardrobe = {
  '1128': [
    ['紅襯衫', '還是這件最像我，齁？', 'Pick 在口袋，熊在旁邊。', '紅的啦，妳挑的那件。'],
    ['海風水手服', '船長，熊也要上船欸。', '這個結妳幫我綁的喔？', '海邊練團？先幫我按住譜啦。'],
    ['閃電棒球外套', '背號喔？十一月二十八啦。', '外套借妳，口袋裡的 Pick 還我。', '穿這件，刷和弦比較有風。'],
    ['小熊背帶褲', '欸，現在有兩隻熊要顧。', '小隻的縫好了，這隻會跑。', '熊有意見。牠也要穿一件。'],
    ['薄荷月亮睡衣', '好啦，練完這一段就睡。', '熊睡中間喔？那我咧？', '袖子很軟。給妳靠一下啦。']
  ],
  '1206': [
    ['星星上衣', '小星星回來值班了。', '找到我的星星了嗎？', '這一顆，留給第一排的妳。'],
    ['晴空水手服', '今天的演唱會，開在海上。', '領結歪了耶。可以請妳幫忙嗎？', '船票只有一張，妳跟我坐。'],
    ['星光棒球外套', '妳一來，我就有主場了。', '今天想聽第幾局的安可？', '這顆星是我的隊徽，妳也有。'],
    ['白雲背帶褲', '口袋裡剛好裝得下一朵雲。', '這朵雲跟妳笑起來好像。', '要不要搭我的雲去兜風？'],
    ['香芋月亮睡衣', '月亮都穿好了，還差一句晚安。', '噓，我在幫妳試唱搖籃曲。', '這件有藏一個很長的好夢。']
  ]
}
const outfitKey = (id: Person) => 'pocket.outfit.v1.' + id
export function outfitOf(id: Person): number {
  const n = Storage.get<number>(outfitKey(id))
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < wardrobe[id].length ? n : 0
}
export function outfitName(id: Person) {
  return wardrobe[id][outfitOf(id)][0]
}

const minute = 60000
// Some visits lead to an early peek. This idle timer is independent of speech.
const firstPeekAfter = 5 * minute
export function bubbleDuration(line: string) {
  return line.length <= 11 ? 4000 : 6000
}
export const peekAfter = 12 * minute
export const sleepAfter = 30 * minute
const key = (id: Person) => 'pocket.reaction.v1.' + id

// Bathing is a short interaction, independent for each member of the pair.
// -3 is the picker, -2 and -1 are optional negotiations. 0–3 are the wash.
const bathIdle = 4 * minute
const bathButtons: string[] = ['tub','spray','coax','suds','curtain','leave']
export function bathAction(id: Person, bath: Bath) {
  const bear = id === '1128'
  switch (bath.phase) {
    case -2: return bear ? '說好洗快點' : '先拉好簾子'
    case -1: return bear ? '讓他自己洗' : '答應在外面等'
    case 0: return bath.mode === 'tub' ? '拍拍水' : '關水洗頭'
    case 1: return bath.mode === 'tub' ? '堆泡泡帽' : '開水沖洗'
    case 2: return bath.mode === 'tub' ? '起身擦乾' : '關水擦乾'
    case 3: return '穿好衣服'
    default: return '選一下'
  }
}

function currentBath(prev: Reaction | null | undefined, now: number) {
  const b = prev?.bath
  if (!prev || !b || !Number.isFinite(prev.at) || now < prev.at || now - prev.at >= bathIdle) return null
  if ((b.mode !== 'tub' && b.mode !== 'spray') || !Number.isInteger(b.phase) || b.phase < -3 || b.phase > 3) return null
  return b
}

function washStep(id: Person, prev: Reaction | null | undefined, now: number, action: BathTap | 'start', expected: number) {
  const b = currentBath(prev, now)
  const bear = id === '1128'
  const next: Record<string, number> = { ...prev?.next }
  // Never advance two steps from the same iOS snapshot.
  if (action !== 'start' && (!b || !prev || expected !== prev.at)) return
  if (prev && now <= prev.at && action !== 'start') return
  function say(bath: Bath | undefined, text: string, frame: number) {
    next.visits = (next.visits ?? 0) + 1
    const out: Reaction = { at: now, text, frame, spot: 'dismiss', streak: 0, next }
    if (bath) out.bath = bath
    Storage.set(key(id), out)
  }
  function line(items: string[], slot: string) {
    const n = next[slot] ?? 0
    next[slot] = (n + 1) % items.length
    return items[n % items.length]
  }
  if (action === 'start') {
    if (!b) say({phase:-3, mode:'tub'}, bear ? '等一下，誰說我今天要洗？' : '要洗澡喔？那個……', bear ? 8 : 2)
    return
  }
  if (!b) return
  if (action === 'leave') {
    if (b.phase < 0) say(undefined, bear ? '好。那這件事明天再討論。' : '那……等一下再叫我喔。', 0)
    else say(undefined, bear ? '擦好了。我自己會穿啦。' : '好了，可以轉過來了。', 7)
    return
  }
  if (action === 'curtain') {
    if (b.phase < 0 || b.phase > 2) return
    const quip = bear
      ? line(['不給看啦！我自己會洗。','人在洗了，不用監工啦。','我有洗耳朵後面。兩邊都有。','講好洗一下，一下到了沒？'], 'bathPrivacy')
      : line(['不給看啦……我會害羞。','等我說好了才可以喔。','妳在外面就好。也別走太遠喔。','噓，這場演唱會不開放入場。'], 'bathPrivacy')
    say({ ...b, shy:true }, quip, 8)
    return
  }
  let phase = b.phase
  let mode = b.mode
  if (phase === -3) {
    if (action !== 'tub' && action !== 'spray') return
    mode = action
    const visits = next.bathVisits ?? 0
    next.bathVisits = visits + 1
    // First meeting shows their personalities. Later visits sometimes skip bargaining.
    phase = visits === 0 || Math.random() < (bear ? 0.73 : 0.59) ? -2 : 0
  } else if (phase < 0) {
    if (action !== 'coax') return
    phase = phase === -2 && Math.random() < (bear ? 0.52 : 0.38) ? -1 : 0
  } else {
    if (action !== 'suds') return
    phase++
  }
  const step = { phase, mode }
  if (phase === -2) {
    const words = bear
      ? ['我昨天洗過了。妳查一下。','我評估過，今天沒有流汗。','先講好，洗頭跟洗澡算兩件事。','我是說可以放水，沒說我要洗。']
      : ['簾子……可以先拉好嗎？','等一下，那邊還有一條縫耶。','耳朵紅是因為水太熱了啦。','小聲一點，被大家聽到了耶。']
    say(step, line(words, 'bathProtest'), bear ? 8 : 2)
  } else if (phase === -1) {
    say(step, bear ? '我自己來。計時從水碰到才算。' : '那妳在外面等我，好不好？', bear ? 5 : 8)
  } else if (phase === 0) {
    const words = mode === 'tub'
      ? (bear ? '我就坐一下。一下喔。' : '好暖喔……簾子有拉好吧？')
      : (bear ? '水開小一點。我有在洗啦。' : '水聲這麼大，妳還聽得到我嗎？')
    say(step, words, 5)
  } else if (phase === 1) {
    const words = mode === 'tub'
      ? (bear ? '地板怎麼濕了？剛剛是鴨子拍的。' : '噗通！小鴨飛起來了耶！')
      : (bear ? '水先關好。洗髮精一下就夠了。' : '先關水喔。泡泡要跑到鼻子了。')
    say(step, words, mode === 'tub' ? 4 : 5)
  } else if (phase === 2) {
    const words = mode === 'tub'
      ? (bear ? '這頂帽子太高了。鴨子倒是很滿意。' : '頭上這朵雲，住了一隻小鴨。')
      : (bear ? '好了，泡泡數量是零。可以了吧？' : '沖好了……浴巾可以掛門邊嗎？')
    say(step, words, mode === 'tub' ? 0 : 4)
  } else if (phase === 3) {
    say(step, bear ? '我自己包的。很整齊吧。' : '現在是……一顆熱呼呼的麻糬。', 0)
  } else {
    next.bathDone = (next.bathDone ?? 0) + 1
    say(undefined, bear
      ? line(['香是滿香的。明天再說。','洗完了。這樣可以去玩了吧？','先說喔，我還是不喜歡洗澡。'], 'bathClean')
      : line(['我好了。第一個給妳聞，香嗎？','剛才在裡面唱的，妳有聽到嗎？','頭髮吹好了，妳可以摸一下。'], 'bathClean'), 7)
  }
}

// Frames 0–8 are pet, left wink, right wink, accessory, laugh, kick, yawn, wave and pout.
function responseFrame(id: Person, spot: Spot, streak: number, last: number) {
  const choices = {
    hair: [0, 4, 0, 7],
    left: [1, 4, 8],
    right: [2, 0, 8],
    prop: id === '1128' ? [3, 8, 3, 0] : [3, 7, 3, 2],
    body: [4, 8, 7],
    foot: [5, 4, 5, 8],
    wake: [6],
    found: [7],
    dismiss: [-1]
  }[spot]
  const n = (streak - 1) % choices.length
  return choices[n] === last ? choices[(n + 1) % choices.length] : choices[n]
}

// This only knows when someone last tapped THIS character. It has no device usage data.
export function scene(id: Person, now: number) {
  let current = Storage.get<Reaction>(key(id))
  if (!current || !Number.isFinite(current.at) || current.at > now) {
    current = { at: now, text: '', spot: 'dismiss', streak: 0, next: {} }
    Storage.set(key(id), current)
  }
  const elapsed = now - current.at
  const asleep = elapsed >= sleepAfter
  const expiresAt = current.at + bubbleDuration(current.text)
  const text = current.text && now < expiresAt ? current.text : ''
  const count = current.next.visits || 0
  const phase = count + (elapsed >= peekAfter ? 1 : 0) + (id === '1206' ? 1 : 0)
  const firstPeek = count > 0 && count % 4 !== 0 ? firstPeekAfter : peekAfter
  const hide = !asleep && elapsed >= firstPeek
  const pose = asleep ? 'sleep' : hide ? ['left','right','bottom'][phase % 3] : 'front'
  const idleDeadline = current.at + (elapsed < firstPeek ? firstPeek : elapsed < peekAfter ? peekAfter : sleepAfter)
  const bath = currentBath(current, now)
  const deadline = bath ? (text ? expiresAt : current.at + bathIdle) : asleep ? null : text ? expiresAt : idleDeadline
  // Old installations retain their timers and can display the current reply after updating.
  const frame = text ? current.frame ?? responseFrame(id, current.spot, 1, -1) : -1
  return { pose, text, deadline, frame, expiresAt, bath, stepAt: current.at }
}

export function react(id: Person, target: Tap, expectedExpiry = 0) {
  const now = Date.now()
  const prev = Storage.get<Reaction>(key(id))
  if (bathButtons.includes(target)) {
    washStep(id, prev, now, target as BathTap, expectedExpiry)
    return
  }
  const spot = target as Spot
  // WidgetKit may deliver a button action from an older snapshot.
  if (spot === 'dismiss') {
    if (!prev?.text) return
    const expiresAt = prev.at + bubbleDuration(prev.text)
    if (now >= expiresAt || (expectedExpiry && expectedExpiry !== expiresAt)) return
    // Dismissing speech ends the pose without restarting the idle clock.
    Storage.set(key(id), { ...prev, text: '', frame: -1, spot, streak: 0 })
    return
  }
  if (currentBath(prev, now)) return
  const next = prev?.next ?? {}
  const active = prev && prev.text && now >= prev.at && now < prev.at + bubbleDuration(prev.text) ? prev : null
  if (spot === 'foot' && active?.spot === 'foot') {
    washStep(id, prev, now, 'start', 0)
    return
  }
  const streak = active && active.spot === spot ? active.streak + 1 : 1
  const group = streak % 3 === 0 && (spot === 'left' || spot === 'right') ? 'again' : spot
  // A second shirt tap within the visible bubble cycles the wardrobe.
  // Use the reply's clock so a delayed widget snapshot can't trigger a stale change.
  const wearing = outfitOf(id)
  const change = spot === 'body' && active?.spot === 'body'
  const look = change ? (wearing + 1) % wardrobe[id].length : wearing
  if (change) Storage.set(outfitKey(id), look)
  const dressed = spot === 'body' && look !== 0
  const pool = change ? [wardrobe[id][look][1]]
    : dressed ? [...wardrobe[id][look].slice(2), ...dialogue[id].body.slice(id === '1128' ? 4 : 3)]
    : dialogue[id][group]
  const counter = change ? '' : dressed ? 'shirt' + look : group
  let index = (next[counter] ?? 0) % pool.length
  if (prev?.text === pool[index]) index = (index + 1) % pool.length
  const text = pool[index]
  if (counter) next[counter] = (index + 1) % pool.length
  next.visits = (next.visits ?? 0) + 1
  const frame = change ? (active?.frame === 7 ? 0 : 7) : responseFrame(id, spot, streak, active?.frame ?? -1)
  Storage.set(key(id), { text, at: now, spot, streak, next, frame })
}

// Opt-in shortcut in the setup screen. Preserve the character's reply counters.
export function bedtime(id: Person) {
  const old = Storage.get<Reaction>(key(id))
  Storage.set(key(id), { at: Date.now() - sleepAfter, text: '', spot: 'dismiss', streak: 0, next: old?.next ?? {} })
}
