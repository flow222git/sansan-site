// 映照（決策 P13、P14）：另一家怎麼說同一件事。規則見 docs/MIRRORED_READING.md。
// 白話、像與不像、提問都是參參寫的草稿；quote 是原文，逐字對過 sourceUrl 那一頁（單一版本的這一段；引號層級照本站統一）。
// relation：direct＝作者真的在談禪或佛；parallel＝參參放在一起讀，不表示誰影響誰。
// 幽默從原文來，照實講，不加原文沒有的情節。
const checked = { checkedAt: '2027-01-01', verificationScope: 'selected_passage_text_only' };

export const SCHOOLS = { chan: '禪', buddhist: '佛', dao: '道', ru: '儒' };
export const RELATIONS = {
  direct: '作者直接談到禪或佛',
  parallel: '參參放在一起讀，不表示誰影響誰',
};

export const mirrors = [
  {
    id: 'lost-heart',
    targets: { work: ['work-15-oxherding-seeking'], card: ['poem-oxherding-search'] },
    lead: '雞跑了會去追，心跑了呢？',
    relation: 'parallel',
    voices: [
      {
        school: 'ru',
        who: '孟子',
        plain: [
          '孟子說，家裡的雞和狗跑出去了，大家都知道要去找。',
          '心跑出去了，卻沒想到要找。',
          '他說做學問沒有別的，就是把跑掉的心找回來。',
        ],
        quote: '人有雞犬放，則知求之；有放心，而不知求。學問之道無他，求其放心而已矣。',
        origin: '《孟子・告子上》',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/孟子/告子上',
        note: '「放心」在這裡是跑掉的心，跟我們說的「你放心」不一樣。',
        ...checked,
      },
    ],
    alike: '都有東西走失了，都得有人去找。',
    differs: '孟子要找回的是仁義的心，找到了就好好守著。十牛圖還沒完，走到第八幅，牛不見了，連找牛的人也不見了。',
    question: '讀到這裡，你的心有沒有先跑出去過？',
    reviewStatus: 'draft',
  },
  {
    id: 'pulling-sprouts',
    targets: { work: ['work-05-polishing-tile'], card: ['koan-polishing-tile'], path: ['polishing-tile'] },
    lead: '有個人，好心幫苗長高',
    relation: 'parallel',
    voices: [
      {
        school: 'ru',
        who: '孟子',
        plain: [
          '宋國有個人，嫌田裡的苗長得慢，就把苗往上拔。',
          '拔完回到家，累壞了，跟家人說，今天可把我累死了，我幫苗長高了。',
          '兒子趕緊跑去看。苗都枯了。',
        ],
        quote: '必有事焉而勿正，心勿忘，勿助長也。無若宋人然。宋人有閔其苗之不長而揠之者，芒芒然歸，謂其人曰：「今日病矣！予助苗長矣！」其子趨而往視之，苗則槁矣！',
        origin: '《孟子・公孫丑上》',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/孟子/公孫丑上',
        note: '「揠」念作「訝」，就是往上拔。「病」在這裡是累壞了。',
        ...checked,
      },
    ],
    alike: '一塊磚、一株苗，都很賣力，也都沒得到想要的。',
    differs: '孟子接著說，也別因為這樣就不管田了。功夫天天要做，只是別急著要它長。懷讓問得更根本：把坐當成做佛的辦法，這個想法本身對嗎？',
    question: '你最近有沒有在幫哪株苗長高？',
    reviewStatus: 'draft',
  },
  {
    id: 'where-is-the-way',
    targets: {
      work: ['work-01-zhaozhou-tea', 'work-13-ordinary-mind', 'work-18-zhaozhou-bowl'],
      card: ['koan-zhaozhou-tea', 'koan-ordinary-mind'],
      path: ['a-cup-of-tea', 'path-ordinary-mind'],
    },
    lead: '有人追著莊子問，道在哪裡',
    relation: 'parallel',
    voices: [
      {
        school: 'dao',
        who: '莊子',
        plain: [
          '道在哪裡？莊子說，到處都是。',
          '東郭子要他說個地方才行。莊子說，在螞蟻那裡。',
          '怎麼這麼低？在雜草裡。',
          '怎麼更低了？在磚瓦裡。',
          '怎麼越說越過分？在屎尿裡。',
          '東郭子不出聲了。',
        ],
        quote: '東郭子問於莊子曰：「所謂道，惡乎在？」莊子曰：「无所不在。」東郭子曰：「期而後可。」莊子曰：「在螻蟻。」曰：「何其下邪？」曰：「在稊稗。」曰：「何其愈下邪？」曰：「在瓦甓。」曰：「何其愈甚邪？」曰：「在屎溺。」東郭子不應。',
        origin: '《莊子・知北遊》',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/莊子/知北遊',
        note: '「惡乎在」就是「在哪裡」。「稊稗」是長在田裡的雜草。',
        ...checked,
      },
      {
        school: 'ru',
        who: '《中庸》',
        plain: ['《中庸》說得短。人人都吃飯喝水，很少有人真的知道味道。'],
        quote: '人莫不飲食也，鮮能知味也。',
        origin: '《禮記・中庸》',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/禮記/中庸',
        ...checked,
      },
    ],
    alike: '道不在很遠的地方，就在每天碰得到的東西裡。',
    differs: '莊子是說，沒有一樣東西離得開道。《中庸》是惋惜，人不是做過頭就是做不夠，才錯過了。禪門的南泉多提醒一句：刻意朝它走，就走偏了。',
    question: '今天吃的第一口，是什麼味道？',
    reviewStatus: 'draft',
  },
  {
    id: 'tilting-vessel',
    targets: { page: ['one-drop'] },
    lead: '有一只器皿，倒滿就翻',
    relation: 'parallel',
    voices: [
      {
        school: 'ru',
        who: '荀子',
        plain: [
          '《荀子》記了一個故事。孔子到魯桓公的廟裡，看見一只歪歪的器皿。',
          '他聽說過這東西，空著會歪，裝到一半就正，裝滿就翻。',
          '聽說歸聽說，他還是叫學生倒水試試。',
          '一半，正了。滿了，翻了。空了，又歪了。',
          '孔子嘆了一口氣，哪有滿了還不翻的呢？',
        ],
        quote: '孔子曰：「吾聞宥坐之器者，虛則欹，中則正，滿則覆。」孔子顧謂弟子曰：「注水焉！」弟子挹水而注之，中而正，滿而覆，虛而欹。孔子喟然而歎曰：「吁！惡有滿而不覆者哉！」',
        origin: '《荀子・宥坐》',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/荀子/宥坐篇',
        note: '「欹」念作「七」，就是歪。「宥坐」是放在座位旁邊，提醒自己。原文中間夾的注解沒有列出。',
        ...checked,
      },
    ],
    alike: '三段都在談「滿」這件事。',
    differs: '《法句經》說善事不嫌小，一點一點會積滿。老子說，守著道的人不求滿。孔子這一只，空著也站不穩。學生接著問，滿了有沒有辦法守住？孔子說，越是聰明、有功勞、有力氣、有錢，越要退一步。',
    question: '你手上這一只，現在是太空、剛好，還是太滿？',
    reviewStatus: 'draft',
  },
  {
    id: 'original-face-liangzhi',
    targets: { work: ['work-12-original-face'], path: ['who'] },
    lead: '兔子都到手了，還回去守樹樁',
    relation: 'direct',
    voices: [
      {
        school: 'ru',
        who: '王陽明',
        plain: [
          '學生寫信問王陽明，佛家要人不想善、不想惡，去認本來面目，跟儒家的功夫是不是不同？',
          '王陽明回信說，本來面目，就是我們說的良知。功夫大致差不多。',
          '不過，他還是念了佛家一句，說他們有個自私自利的心。',
        ],
        quote: '本來面目則吾聖門所謂良知，今既認得良知明白，即已不消如此說矣。「隨物而格」是致知之功，即佛氏之「常惺惺」，亦是常存他本來面目耳。體段工夫大略相似，但佛氏有個自私自利之心，所以便有不同耳。',
        origin: '《傳習錄》卷中〈答陸原靜書〉',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/傳習錄/卷中',
        ...checked,
      },
      {
        school: 'ru',
        who: '王陽明',
        plain: [
          '學生又說，只有剛睡醒、還沒開始想事情的那一下，心最乾淨，可惜一轉眼就沒了。',
          '王陽明說，你都認得良知了，還去守那一下。這就像兔子都到手了，不好好看著，又跑回去守樹樁。',
          '兔子可要溜了。',
        ],
        quote: '今已知得良知明白，常用致知之功，即已不消說「夜氣」。卻是得兔後不知守兔，而仍去守株，兔將復先之矣。',
        origin: '《傳習錄》卷中〈答陸原靜書〉',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/傳習錄/卷中',
        note: '「夜氣」是孟子的詞，學生拿來說剛睡醒時那顆清明的心。「株」就是守株待兔的那截樹樁。',
        ...checked,
      },
    ],
    alike: '都要人認出自己本來就有的那一樣。',
    differs: '惠能請惠明先把善惡放下。王陽明說，良知自己就分得出善惡，用不著先放下。「自私自利」是他對佛家的批評，禪門未必同意。',
    question: '剛睡醒、還沒想起今天要做什麼的那一下，你記得嗎？',
    reviewStatus: 'draft',
  },
  {
    id: 'one-moon-many-basins',
    targets: { work: ['work-32-thousand-rivers-moon'], path: ['moon-in-water'] },
    lead: '同一個月亮，朱熹想到幾碗水',
    relation: 'direct',
    voices: [
      {
        school: 'chan',
        who: '《永嘉證道歌》',
        plain: ['一個月亮，映在所有的水裡。所有水裡的月亮，又都收在那一個月亮裡。'],
        quote: '一性圓通一切性。一法遍含一切法。一月普現一切水。一切水月一月攝。',
        origin: '《永嘉證道歌》',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/永嘉證道歌',
        ...checked,
      },
      {
        school: 'ru',
        who: '朱熹',
        plain: [
          '朱熹跟學生說，就像擺了幾碗水。這碗是水，那碗也是水，各自都滿，誰也不用跟誰借。',
          '把碗打破，倒在一起，還是水。',
          '說到這裡，他引了那兩句月亮的話。朱熹常批評佛家，這回倒說，這道理他們也瞧見了。',
        ],
        quote: '如排數器水相似；這盂也是這樣水，那盂也是這樣水，各各滿足，不待求假於外。然打破放裏，卻也只是箇水。此所以可推而無不通也。所以謂格得多後自能貫通者，只為是一理。釋氏云：「一月普現一切水，一切水月一月攝。」這是那釋氏也窺見得這些道理。',
        origin: '《朱子語類》卷十八',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/朱子語類/018',
        note: '「盂」是裝水的器皿，像碗。「格」是把一件事的道理弄明白。',
        ...checked,
      },
    ],
    alike: '散在各處的，說到底是同一個。',
    differs: '朱熹說的是道理，一草一木各有各的理，又出自同一個理。所以要一樣一樣去弄明白，弄多了就會通。《證道歌》說的是本性，一個裡面就有全部，沒有叫人一片水一片水去查。',
    question: '要是你，會一碗一碗去看，還是抬頭看月亮？',
    reviewStatus: 'draft',
  },
  {
    id: 'eating-and-sleeping',
    targets: { work: ['work-54-tenzo'], card: ['practice', 'concept-ordinary-mind'] },
    lead: '吃飯睡覺也算用功，那誰不會？',
    relation: 'direct',
    voices: [
      {
        school: 'chan',
        who: '大珠慧海',
        plain: [
          '有位律師問大珠和尚，修道還用功嗎？用功。怎麼用功？餓了吃飯，累了睡覺。',
          '律師說，大家都這樣啊，那都跟你一樣用功嗎？不一樣。',
          '哪裡不一樣？他們吃飯的時候不肯好好吃飯，要這要那。睡覺的時候不肯好好睡，盤算個沒完。',
          '律師閉上了嘴。',
        ],
        quote: '有源律師來問。和尚修道還用功否。師曰。用功。曰如何用功。師曰。饑來喫飯困來即眠。曰一切人總如是同師用功否。師曰。不同。曰何故不同。師曰。他喫飯時不肯喫飯。百種須索。睡時不肯睡。千般計校。所以不同也。律師杜口。',
        origin: '《景德傳燈錄》卷六〈大珠慧海〉，T51 p.247c',
        sourceUrl: 'https://cbetaonline.dila.edu.tw/T2076_006',
        note: '這裡的「律師」是精通戒律的出家人，不是打官司的那種。',
        ...checked,
      },
      {
        school: 'ru',
        who: '朱熹',
        plain: [
          '佛家有個說法，手會拿東西，這就是本性。朱熹問，那拿刀亂殺人，也算本性嗎？',
          '他說，有位前輩拿龐居士的「運水搬柴」來講道理，也犯了一樣的毛病。',
        ],
        quote: '且如手執捉，若執刀胡亂殺人，亦可為性乎！龜山舉龐居士云「神通妙用，運水搬柴」，以比「徐行後長」，亦坐此病。',
        origin: '《朱子語類》卷一百二十六〈釋氏〉',
        sourceUrl: 'https://zh.wikisource.org/zh-hant/朱子語類/126',
        note: '「龜山」是朱熹的前輩楊時。「徐行後長」是走慢一點，讓長輩先走。大珠比朱熹早三百多年，不是在回答他。',
        ...checked,
      },
    ],
    alike: '都不讓人用一句「日常就是道」混過去。',
    differs: '大珠看的是人在不在，吃飯就吃飯，睡覺就睡覺。朱熹看的是對不對，手拿什麼、拿去做什麼，總得有個道理。他認為佛家少了這一步，禪門未必同意。',
    question: '剛才那頓飯，你有好好吃嗎？',
    reviewStatus: 'draft',
  },
];

/** 這一頁有哪些映照。kind 為 work、card、path 或 page（單獨的作品頁）。 */
export const mirrorsFor = (kind, id) => mirrors.filter((m) => m.targets[kind]?.includes(id));
