import "../assets/line-moments.js";

// Only individual, reviewed public previews. No post pages, profile feeds,
// client-provided URLs, accounts or redirects to arbitrary hosts.
const reviewed=new Map([
  ["blue",["https://www.instagram.com/p/DaS0yZBsCBx/media/?size=m","80db63f49679de395cc2595aa28e30bcad7e70e9cbb984fc48bd7d7fd3fa5d7f"]],
  ["lamp",["https://www.instagram.com/p/DPB2O6wkxj7/media/?size=m","757ab13a7736e1d5c23270ff9f382d99eefbd3462f27f85d1eec94daaf6c4ca8"]],
  ["moon",["https://www.instagram.com/p/DPB2O6dE4-t/media/?size=m","84425b7f403cfe6ed2fb7ebfd66ed5f7a5fbba75ebb82bfa90f96427c09fd417"]],
  ["cloud",["https://www.instagram.com/p/DPB2O6dE3hV/media/?size=m","a5ec7a299cb5f6e3e537f993726c5c671a5a60bf43e158b6aca24409ad4aa012"]],
  ["bridge",["https://www.instagram.com/p/DPB2O6zk7Wv/media/?size=m","5923cdd472ece9616f0556f37e95abedfcd455f3d6b6d9d208c92673b9f207a0"]],
  // https://news.nextapple.com/entertainment/20231128/93F04E987FA637147867C4D6B65E7110
  ["room",["https://static-cdn.nextapple.tw/prod/2023-11/93F04E987FA637147867C4D6B65E7110/cf7e96bed7489eaf7e06db1924282a1c_512.webp","e1d6ec6e7c9041288c16980776c4178d1280bee06dd51685d3870c872dfd479c"]],
  // https://star.ettoday.net/news/320176
  ["closeup",["https://cdn2.ettoday.net/images/512/d512656.jpg","ca4afcca0fc55d51cfe65bf30cf8aaa483c7402f7f97129c01362d24f4c863c3"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1679761680.A.28F
  ["pedals",["https://i.imgur.com/gIlzs6x.jpg","b3e88cb9c2011b1401b1584a5a48a3ba589be0fa7b747517122c13588e7dc81c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1473524877.A.D75
  ["banana",["https://i.imgur.com/IIDC03m.jpg","f15c7d366caeed802ae14910bb3d611504bf398a8ef00c1dac955be9e499084a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1541974382.A.3F1
  ["sea",["https://i.imgur.com/ycHZM8P.jpg","5ac71ebaf289c5a74c320f25c83f902bd764744ba74b2edb2f667e4d7855e3a6"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1480347265.A.35F
  ["rainbow",["https://i.imgur.com/z110UgK.jpg","b6f316fe8778a5ebc0782b694fa6b0dc5a2b12193fe21ad704ca58af3211b71a"]],
  // https://star.ettoday.net/news/154816
  ["cats",["https://cdn2.ettoday.net/images/237/d237791.jpg","6fe660845797a1fad4f761cbb9cf1a56de329d18c7a644aa8fa050e0deb13fce"]],
  // https://star.ettoday.net/news/154816
  ["lap",["https://cdn2.ettoday.net/images/237/d237793.jpg","3cf4fa8a704342148214fbabd6e7b62cd0c49f8fa76a5ccafe68d00127525641"]],
  // https://star.ettoday.net/news/154816
  ["paw",["https://cdn2.ettoday.net/images/237/d237790.jpg","ffe2a77cd55ea8c2295f4f758a9cdd86f7c2aa38a60c4be47f10b513c03a1f94"]],
  // https://star.ettoday.net/news/741262
  ["red",["https://cdn2.ettoday.net/images/1927/d1927004.jpg","f8551a834f37b3d9e73ba645eaceb27a2cc26857b1ab419a303e72a974defbc3"]],
  // https://star.ettoday.net/news/16283
  ["fingers",["https://cdn2.ettoday.net/images/26/d26916.jpg","fd73f1f67b4eeeb71384b83de8ed7ec0895c4fbe9f258f6ff5ae76cf7b407cf6"]],
  // https://star.ettoday.net/news/16283
  ["tape",["https://cdn2.ettoday.net/images/26/d26917.jpg","f112608784ee22bceeb093f144b37049d6e304ed4ea5beb3b1c8f0d77c454cdb"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1616337907.A.3BD
  ["jacket",["https://i.imgur.com/r2XBuOF.jpg","ff955f3134a907bc6a7ad6db58f2984d08b57e35c99332db9a2a4cf71c95f868"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1616231207.A.7FA
  ["pick",["https://i.imgur.com/twU8fAi.jpg","43f7938e11d7309f38597a7d8993df63de17e326809cd5130bcbd9596296a02c"]],
  // https://m.weibo.cn/status/4150611424846783
  ["write",["https://wx1.sinaimg.cn/large/64cf9bdcgy1fjf06eo8n4j21400qon2n.jpg","e472ac5afa8608d2d1aaeb564cbda7e76c3526897cb7db59aca5c3382f43bf00"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1283802903.A.94F
  ["kibble",["https://ss8.sinaimg.cn/orignal/64cf9bdcg8f9c91cd99b7&690","f2cc0f32ea6bd21d4eaa2c62b614f816b41eee326a4942f65ea2ee1706b43aef"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1366469671.A.D7B
  ["dusk",["https://ww3.sinaimg.cn/large/64cf9bdcgw1e3wgkbittqj216o1kwe2l.jpg","f98364de9e068931e8c86f9a45b63f7b6b43176109cf12caab21eed755be6c0e"]],
  // https://www.sina.cn/news/detail/4578145183997313.html
  ["bowl",["https://wx3.sinaimg.cn/middle/001nBTAIgy1glaxr7so55j60zo0zoavc02.jpg","e0b24ef6bf4ffe20c3eea6dffd087b2bca68f4a059256b81f5d95190a063c614"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1542127769.A.B1B
  ["score",["https://i.imgur.com/ATfnHtV.jpg","bf842bf95d016b541c3422db890ecc49f82ef74f0cad08bdd6a81c6975889e6a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1537704237.A.821
  ["market",["https://i.imgur.com/bdl3ASR.jpg","b6da13b632aa2a2eaa3e0fde5e69cb13351b9ef7a966af7fa6953abc0aae3366"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1537704237.A.821
  ["fruit",["https://i.imgur.com/QwKfF1S.jpg","a34cf588e19dd680e82172b86df71cc54e3ed99ee4f6722ddcd8cf2eb6f5f044"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1536502133.A.6C6
  ["soup",["https://i.imgur.com/vXsfYA4.jpg","a520bbefd8fa7630b4178af7bb823fcee2343f6ab1dfb4317b27dae47d657f34"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1527758948.A.CF5
  ["coffee",["https://i.imgur.com/4ioKzhk.jpg","d406d7951a220445f61d38c0907978db2be22807b6b836cab960dda056f54a06"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1495803366.A.150
  ["gold",["https://i.imgur.com/IcjWz1J.jpg","46f62d7c57e3c2a3581cf36fbcd24295235b1b2a506304656c2c93038462ae10"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1326100998.A.D19
  ["coat",["https://ww3.sinaimg.cn/large/64cf9bdcjw1dowax5xvy0j.jpg","9b17e799addd806048050a10092f448b584d36b4d3a19beb6fe3ad9ee1054d80"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1316103654.A.BBD
  ["hotpot",["https://ww2.sinaimg.cn/large/64cf9bdcgw1dl6ikqgocrj.jpg","95ae3c69aa2aee6f08a10ac676a24058bdbaabb095bcb6bc1ef6afb476124f73"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1293631211.A.C63
  ["nap",["https://ww1.sinaimg.cn/bmiddle/64cf9bdcjw6dcttw8bvwrj.jpg","b3e25f5062d65b08511b0abbfd445d9c35e54680e5326d196442a3ff8a690fcf"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1334837055.A.5CE
  ["wall",["https://ww3.sinaimg.cn/large/64cf9bdcgw1ds571c1w14j.jpg","005c36f248f080323ae3ccad3f946f1009df43baed92fc728ae76cae60f281f0"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1349250588.A.9C6
  ["sleep",["https://ww2.sinaimg.cn/large/64cf9bdcjw1dxi224328oj.jpg","69230769c65c88600ac62f4d71a34f52273c1bef3908fbf5b613399ab6187ebc"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1340541724.A.230
  ["airport",["https://ww1.sinaimg.cn/large/64cf9bdcjw1du9j25vm6ij.jpg","b3e4166a9391f1c116e878d2e6a3e4bf0e7d46ad6e057db430862302706f9560"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1559745914.A.4BE
  ["hide",["https://i.imgur.com/V2Jiodt.jpg","492e77407f3b318336905a958a3710037e9216b809488807dbf1ca9aa742321a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1554736337.A.EB5
  ["blossom",["https://i.imgur.com/pdk43cG.jpg","379860eb99459bb1d4dcc0c602ec8174d3057c8458a270b50991c928e72ae2f4"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1550143326.A.006
  ["plant",["https://i.imgur.com/3pRY1Dw.jpg","06cb27bcf1a7f47c1744e4e50e9b8635b370cc557483e2f6ac103fb11ebcdd5c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1546519940.A.BF1
  ["walk",["https://i.imgur.com/6z6N1BA.jpg","0fc60feeef16753b14650485d9b5de0b4a1162aa2bf0a8400ed69fd5acfcca92"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1543419324.A.9AB
  ["cook",["https://i.imgur.com/RvjUAHY.jpg","bf11b9cf0c2b289fbd338061d946172328d6042ae94c1e21e8cb4c379b388a24"]],
  // https://www.instagram.com/p/BoPEHAsHnBJ/
  ["shop",["https://i.imgur.com/NKjsfTN.jpg","e0d43a3fc6d474364d3793c12dfdaff22f7eb586bd468557f683c5e80d4add0a"]],
  // https://www.instagram.com/p/BoPEHAsHnBJ/
  ["duck",["https://i.imgur.com/y264JZS.jpg","160264ede19d2d9c181140c80ca6aebed9a452deb9fac8e1e3f76a55070eb7d5"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1537620632.A.6A6
  ["night",["https://i.imgur.com/LY6fv2t.jpg","9a2b5fa29152974ac245f49302928622cf0a6e2aa6d08df71ad57479dced83e9"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1537543448.A.864
  ["oyster",["https://i.imgur.com/GCiwgt2.jpg","0cb92731804f673db14450e786959fea4dcc6929dbf5d36c57e9376f82367a21"]],
  // https://www.facebook.com/279055845446523/posts/2236525989699489/
  ["floor",["https://i.imgur.com/kjoGw5n.jpg","9f6c55b185fa6e7f16b4fc17f3226a361961a4fbadfb41fb0c62879c50550854"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1544896606.A.ACB
  ["stool",["https://i.imgur.com/bbI00x4.jpg","d310332f06348a32d9f808fa61269d58a8a742798dfbc9bb74ed4750e35345b2"]],
  // https://star.ettoday.net/news/3089220
  ["noodles",["https://cdn2.ettoday.net/images/8551/e8551129.jpg","9161895ff658aca227c02db3d8c4714ca7db0902e4031ef5233e7dadc8a55e2f"]],
  // https://www.ettoday.net/news/20191006/1551076.htm
  ["sketch",["https://cdn2.ettoday.net/images/4420/d4420441.jpg","4dc56dccffb3120c0a9e9e070d125cb34171d04050733378a77be4a222bcdee0"]],
  // https://star.ettoday.net/news/636593
  ["snow",["https://cdn2.ettoday.net/images/1568/d1568932.jpg","a4329547bebb16388ae5e5cea78e84e54885180b8c2dbd7cce6cc83902ba20f6"]],
  // https://star.ettoday.net/news/1868823
  ["slurp",["https://cdn2.ettoday.net/images/5312/5312688.jpg","0bc8ff1c5c2562e4d22b528ba496ae9283124766fccfa8d9067a6ec54829be4a"]],
  // https://star.ettoday.net/news/1868823
  ["chopsticks",["https://cdn2.ettoday.net/images/5312/5312687.jpg","bf7148721bf59984b6cc0215f6fe0dec7f06a28d541789bb72ae7d81258e6ce9"]],
  // https://star.ettoday.net/news/1868823
  ["grin",["https://cdn2.ettoday.net/images/5312/5312686.jpg","ddcda3eda3f5985bc2214ff6432e1910323e3a16319cb0a37a01d6d52ed7ea51"]],
  // https://star.ettoday.net/news/1482282
  ["window",["https://cdn2.ettoday.net/images/4212/d4212168.jpg","26026b0777357029c39aacf41d2786303747b0d78b0063492d6e307aa4d378dc"]],
  // https://star.ettoday.net/news/1427274
  ["glance",["https://cdn2.ettoday.net/images/4040/d4040731.jpg","63ba2e552a07bc24abe886d3c7857d9697ed74bbb1282aed201e9392c50adef6"]],
  // https://star.ettoday.net/news/1232477
  ["chair",["https://cdn2.ettoday.net/images/3476/d3476372.jpg","7544bcd4b0535ee6ce5c64375a65e1177715cf5d36f938836ae79178bdaf43df"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1546989520.A.41D
  ["toast",["https://i.imgur.com/2EBxdS0.jpg","17235bd257f463fe65bcb56933e23cc2806573ae94269065e47033b5b30412bb"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1462030472.A.4C7
  ["nightwalk",["https://i.imgur.com/EzXcNMr.png","c376c13293968844b49550cf599cd65554a02b98f3830ba5f160cbd282cb83d5"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1616739706.A.C49
  ["table",["https://i.imgur.com/mxbze6y.jpg","695b55b4938cb82a4a7d3b7e0b813dbe1fdaf92a29c31a34174bf25ea84087dc"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1616739706.A.C49
  ["dessert",["https://i.imgur.com/QrLb3OC.jpg","39bd2370f1aeafd1daa5b28745412c55a3e4e90fdfbee727847e20ead1a2b212"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1616879680.A.A75
  ["crescent",["https://i.imgur.com/JRFruoi.jpg","b1b90938e4171eea2e3560dc542eacc80a4e253ec508a88231fab2bdef4f9237"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1576623217.A.B00
  ["fog101",["https://i.imgur.com/axS9GyA.jpg","dc47e21df718af051456fcfb3324206aa6f2623436e437badbbb59a9fea2379b"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1576530752.A.B07
  ["snowcity",["https://i.imgur.com/vdDXGra.jpg","174f850f0bd152f6198d4d4d76ba81d533b9ce5266d09b78688d76840b084108"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1570154153.A.9C2
  ["dawn",["https://i.imgur.com/B1iLXrG.jpg","fe4e87f17d199beeabf26ca3575dd479494db3c6e357dbef33891b2fa7befb17"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1570105046.A.4D7
  ["sunset",["https://i.imgur.com/y3zaWIN.jpg","6ff2273b5993a05404d6314b6e43e0cca818d6265224efe8328666e7e3cae366"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1560049499.A.675
  ["palm",["https://i.imgur.com/fdqdk4W.jpg","d442c09d741e22b25a14401600659a6dc9583e2631f48c93d8d9f672d7110ee1"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1559655757.A.7E8
  ["sun101",["https://i.imgur.com/dj9yk1G.jpg","f699ec21887cdbbdf8a652c3100f62c807e518d93709cd6bb2c33bdf9b1272f2"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1559481802.A.43E
  ["street101",["https://i.imgur.com/QQJIOGA.jpg","37fca58168b7b01ce774b5927c564d277888973f5d78c52518534a68b3b9b747"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1540202255.A.4DF
  ["snowfield",["https://i.imgur.com/DeD2Vi9.jpg","2833deaea085c88e5ec386b1818650bf6b60e385b86cf61c4003a480bdf418d0"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1540144896.A.4F2
  ["summit",["https://i.imgur.com/JN6ZbKu.jpg","bfa19f49ab0bc0b88ab6db65010105aee0e84922953d1c0255164503e2b9507c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1540020404.A.37E
  ["waterside",["https://i.imgur.com/eHrbYfP.jpg","d8744786438b07866a2752590f5592a357c28a62b93ae1a99533d323b0f794e6"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1535430728.A.D2B
  ["jar",["https://i.imgur.com/ZJu2w9p.jpg","e026d75c4c2129dbc7a55fa20989eb7d6b93ec7972fc8e75d4758ca8bf1aecbb"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1495978769.A.FD4
  ["wing",["https://i.imgur.com/S5TZqJH.jpg","eefcde6512d1209802f042357eaa6be1985a3d60e6297e70ce4a35bdd0263b0c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1495978769.A.FD4
  ["rose",["https://i.imgur.com/Pqmutgl.jpg","ea3f694402ddba3db5509f87bd8078f519740c1732d1044f62e445da9bf4aa33"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1495978769.A.FD4
  ["plane",["https://i.imgur.com/Ws3TbKg.jpg","e5f423977234a16acdd398a3ae096718988fe8d05f0946a85480f2f0a0d5af43"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1495978769.A.FD4
  ["avenue",["https://i.imgur.com/L5cBnQD.jpg","89cac8b3a4d52df4dce0041d0e4582159ee207992f9e3f8d3ac56a92b9fa081b"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1495978769.A.FD4
  ["arch",["https://i.imgur.com/Vct6BnP.jpg","491bdc8ae63815b19670a8a626fa31d281301b585369901c3d9bd018f9450842"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1612955080.A.94F
  ["plush",["https://i.imgur.com/kYmcBHg.jpg","dc8527682be90a81021a56f5314047d86e64d82a6c3d86f64d1cec1521c6c254"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1607673167.A.1C5
  ["pastry",["https://i.imgur.com/7ZXjNbZ.jpg","016969d1bd06ebd02910306fd6ff74d4ed1108cdf92add989ee48f3dad817c11"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1620279814.A.3F3
  ["book",["https://i.imgur.com/YGcUrUx.jpg","9aa3538c6c32ff608c2d3ad553fb7be14a82725c49ccaee4441ac618eabf5de0"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1689669759.A.BFC
  ["runway",["https://i.imgur.com/HCvjX6w.jpg","918d6d685a2df1f622aea9da43c6e6d243af37f8a58c96642194ce50e7e39422"]],
  // https://star.ettoday.net/news/1318283
  ["yellow",["https://cdn2.ettoday.net/images/3727/d3727100.jpg","7dd1f487567139effb76ec1141083bdbfc62786df7a9c1545084b87e4577a4c1"]],
  // https://star.ettoday.net/news/1318283
  ["robot",["https://cdn2.ettoday.net/images/3727/d3727099.jpg","19738eb4c2930f73ea7b3a0818384c872bd629b250abfa3321378d3029865d8c"]],
  // https://star.ettoday.net/news/69168
  ["mirror",["https://cdn2.ettoday.net/images/113/d113512.jpg","5952851994fdd6fbffed62e37e9632714c1682578c7cd098d30078cbeab766cc"]],
  // https://star.ettoday.net/news/1868823
  ["dumpling",["https://cdn2.ettoday.net/images/5312/5312692.jpg","7c9ad3aa27d6dc87cbac29b4580edda778c1879a13ce3cbf0d557cdf19e78705"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1330933324.A.9F4
  ["thumb",["https://ww2.sinaimg.cn/bmiddle/4b66ade8jw1dqoyohxsahj.jpg","db991108ce50faae2b6ed4d11c7c7cc13a08d2d4f93c52defb333f9e6a7bb7d7"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1366440091.A.C15
  ["suncloud",["https://ppt.cc/-hvM@.jpg","37e2f5c91998c01d7b4e031ac510a5ed1ec658d0963fe524865fc6634e07f36a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1334921289.A.C19
  ["map",["https://ww4.sinaimg.cn/large/4b66ade8jw1ds6b3fejm6j.jpg","cc0f7542500fd817706facc1ab47e183e6c1241b5eb03ed1093279e4cfb17f6b"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1337873708.A.5C3
  ["headphones",["https://ww4.sinaimg.cn/large/4b66ade8jw1dt9ty0t4adj.jpg","27abbd9493fd5fc89e5f0cd28f613b168731a46e5a2dc11c6512a15f653794ae"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1332967067.A.62A
  ["london",["https://ppt.cc/xkwZ@.jpg","9aaa1dd4b2a91816f86e4b0c35503b4cc885f4387d7da7178d4ce2a2b6f57092"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1541775976.A.F37
  ["mono",["https://i.imgur.com/oEVtMty.jpg","15b99ca64d11d58d2881140db5a1d49952c181773cf00a19abf9d6ec558ea3af"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1570070549.A.CA6
  ["autumn",["https://i.imgur.com/GW8urHs.jpg","212d0d7bff8c655b192d3871e36b352a23d110601b0c3c24cdea057e0ee614e8"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1709734961.A.72F
  ["typewriter",["https://i.imgur.com/phVulEo.jpg","233a7389a1037e0cb5ef247d7c8143ec1714cc61f5549f0bcddd48c24b330c6d"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1709734961.A.72F
  ["globe",["https://i.imgur.com/By3s610.jpg","6c56ea04cc57c16fe10c877013c6106893352b545540be58ca335e17add82a95"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1709734961.A.72F
  ["tower",["https://i.imgur.com/1Kd2Ei4.jpg","901c7d48cdacbac77682271e9dfbef029468ff44c3d6b88e3ac499bf3972adf0"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1583389357.A.7D3
  ["car",["https://i.imgur.com/YLEw2Ik.jpg","93cfcade9cb49396a02f09058548851ffb1e33a7f2d74be2f3687119823e37a0"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1310866525.A.E26
  ["kittens",["https://ww3.sinaimg.cn/bmiddle/64cf9bdcgw1dj8g59f5gwj.jpg","dc8af34dffc032b3eaf8f0ee04daa942a4b877eed59af448955130491500145e"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1543419013.A.20A
  ["shore",["https://i.imgur.com/WZuZe6O.jpg","fab704eb5326e1ab10110abd8925f571d1a6951f94dafd2f1540d6ada361b580"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1542300327.A.700
  ["helmet",["https://i.imgur.com/mZlYvbd.jpg","4dc28c7961a1f75ffc56f8f80cad606b021ce5e5ead97f79439b747633dd2e6a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1448726511.A.081
  ["vase",["https://i.imgur.com/M81yhDc.jpg","2103c8ad7d06b962cfdf3e0a6e89a4abb01ecccd5961d548ae45ef40c18ff946"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1388899373.A.54E
  ["rock",["https://i.imgur.com/mpatqSG.jpg","40d8447f90099a56d6a8da26acc2c7d824288aa785bd925f782de40474c1a683"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1336327682.A.AEE
  ["mooncity",["https://ppt.cc/vCpR@.jpg","ccef67211789befb053c5b9415aa3c5295ab14fdcc05d1959c21a2021a90fb1b"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1335278228.A.0FE
  ["train",["https://ppt.cc/Lc8g@.jpg","e8bd7fc8f0fcc71cc744bcd2ade7d7a4f672846644e21f2b5c10b49a54b365c5"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1350945140.A.008
  ["river",["https://ppt.cc/mep_@.jpg","e39bb3e4de4d9f83be51abf860e875d4c1975bfd0f8470d08ddc99014d8324d4"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1371774375.A.C51
  ["smile",["https://ppt.cc/soTa@.jpg","3fc52c464a864469308c966a90d097bea683921d4efad50d0347ec4340e50436"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1542026601.A.2C1
  ["cases",["https://i.imgur.com/l1fssaL.jpg","96383ffccc925c4405f54a422a696692e522f06e46f62a922862a98c0fb1ed76"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1523198871.A.C5C
  ["frog",["https://i.imgur.com/M5Bchjq.jpg","674cfe7470845e48c3dcb08e1a29225b059889b285188bfd4401eb4bb7d94b3f"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1598538740.A.9D5
  ["sofa",["https://i.imgur.com/RUS3bbe.jpg","c9fde027cc6803e328717b4e6a2292f2e1378c7b6e576fb38efe9726219edb66"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1485489847.A.8B9
  ["eve",["https://i.imgur.com/TnAoM3U.jpg","d7ecda8e2f3de85abf1f2ecb9ff5a7616ccac4b4473dbf8d77e96758c0180d2a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1423435649.A.F49
  ["tree",["https://i.imgur.com/cSBQXPo.jpg","71930bf6de43fdbd5a1ca84d635119976b41cba252adcd208cd285633cfa105a"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1681012275.A.A04
  ["bunny",["https://i.imgur.com/v8qjXwy.jpg","30812b0238ccf4a0306f2556bcd3637cb79d2120f2e039a792a445125642a577"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1607782928.A.5AE
  ["trio",["https://i.imgur.com/OtpMuj1.jpg","37d696397e3135b53782d0a35fb52577745401fbdbdb5c7130495ae1cc2f81d8"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1586674775.A.6B7
  ["mixer",["https://i.imgur.com/7RzeDNi.jpg","00ac748fd2d7e509b10b4ebb248e3b4c68420c8a2ebcec2a3f59e28714e4057c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1442146003.A.812
  ["board",["https://i.imgur.com/p4rWbbb.jpg","abb0e65ecd091979a912e82c9a308fc0597ec051ab3a72a113c80d9db3f54ad0"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1442146003.A.812
  ["mics",["https://i.imgur.com/dG9Ow1t.jpg","591759ed787d59b4488a691268692f3a5d8b708f1554892a16535de3778b093c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1575167259.A.5FC
  ["chairs",["https://i.imgur.com/0tzWwIe.jpg","bbcccf230c610fe436213dcb14c7962486ab0c1604e96a363373ed8e48888848"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1335434040.A.1FC
  ["plaid",["https://ww2.sinaimg.cn/large/4b66ade8jw1dsd68oilxyj.jpg","b51cf93220a5789720e96c4932e25e72a4732c345d489f3fea200399c2fefbbe"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1541775976.A.F37
  ["grassapple",["https://i.imgur.com/LQ3uAR9.jpg","8ab06745d6c1937ea674c87f364bc18b95d81de3227759a2d99e592388b86883"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1533401940.A.CFA
  ["bags",["https://i.imgur.com/TgT2GeU.jpg","c095a81125d1e2c27db66fda0c24f14e3951f80ec5d5b60563cc70edc2db9c0c"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1526197365.A.A1D
  ["acoustic",["https://i.imgur.com/UHY5Xbb.jpg","026406d9b2864064f30cd546b38eddcabb8210bb072f55d00a178e61b66c1a98"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1546519940.A.BF1
  ["plaza",["https://i.imgur.com/r1NSrBk.jpg","f3ae3dd1a4ebb3f296379b852edb29c72d78a73deb6641f24ff271d53665ea02"]],
  // https://star.ettoday.net/news/1868823
  ["yellowtee",["https://cdn2.ettoday.net/images/5312/5312690.jpg","bb4208b5ec122ca32976a756a7efa9bae7240cec7014586cd72e2af0271b7e54"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1626324924.A.FC2
  ["stoolseat",["https://i.imgur.com/rdroJoU.jpg","6ce5fb70de644bdabfeffecba1f9e6798bf2306d9b8fa54eb2d0f9f8b4f62c38"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1709902629.A.4EE
  ["brickcity",["https://i.imgur.com/w634vvU.jpg","f309095dcac0781baa6460940e8d8b858ff9b2bc170f5eae4501eceeafcc5d25"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1709902629.A.4EE
  ["brickbridge",["https://i.imgur.com/o7TmKcF.jpg","dc949ceb74168c290a3c243f40a8afe3677e4364779ce8da305a76eb48156522"]],
  // https://www.pttweb.cc/bbs/MayDay/M.1607000700.A.4CF
  ["noodlepeek",["https://i.imgur.com/snMRqhm.jpg","6b46c03d97d5477b15160585ae5d68fe306a88cacb25b9078fd653bdc62c0ea8"]]
]);

// Public IG cards use just the individually reviewed 320px thumbnails.
// Never fetch a carousel, related posts or login pages.
import {smallCards} from "./line-moment-cards.js";
async function fetchPhoto(src,type,timeout){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{
    const r=await fetch(src,{redirect:"manual",signal:controller.signal});
    if(r.status>=500||r.status===408)return null;
    if(r.status!==200 || r.headers.get("Content-Type")?.split(";")[0]!==type ||
       Number(r.headers.get("Content-Length"))>1200000)return false;
    const bytes=await r.arrayBuffer();
    return bytes.byteLength<=1200000&&bytes;
  }catch{return null}
  finally{clearTimeout(timer)}
}

// Only the previously reviewed bytes can enter the library. Hashing before
// display also protects against stale edge entries and corrupt database rows.
async function matches(bytes,digest){
  if(!bytes?.byteLength||bytes.byteLength>1200000)return false;
  const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
  return Array.from(hash,n=>n.toString(16).padStart(2,"0")).join("")===digest;
}
function fromBase64(data){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(data);
  const str=atob(data),result=new Uint8Array(str.length);
  for(let i=0;i<result.length;i++)result[i]=str.charCodeAt(i);
  return result;
}
function encode(bytes){
  const data=new Uint8Array(bytes);
  if(data.toBase64)return data.toBase64();
  const parts=[];
  for(let i=0;i<data.length;i+=8192)parts.push(String.fromCharCode(...data.subarray(i,i+8192)));
  return btoa(parts.join(""));
}
async function remember(db,expected,bytes){
  // D1 text bindings avoid the overhead of serializing one JSON number per byte.
  await db.prepare("INSERT INTO line_moment_library(digest,image_b64) VALUES (?,?) ON CONFLICT(digest) DO UPDATE SET image_b64=excluded.image_b64 WHERE image_b64<>excluded.image_b64")
    .bind(expected,encode(bytes)).run();
}
export async function linePreview(request,url,headers,ctx,db){
  const key=url.pathname.slice("/line-moments/".length);
  const miss=()=>new Response(null,{status:404,headers:{...headers,"Cache-Control":"no-store"}});
  if(request.method!=="GET" || url.search || !reviewed.has(key) ||
    request.headers.get("Origin")!=="https://zzymumu.github.io")return miss();
  const [src,expected]=reviewed.get(key);
  // The reviewed foggy skyline is a PNG served at a .jpg URL.
  const type=key==="fog101"||src.endsWith(".png")?"image/png":src.endsWith(".webp")?"image/webp":"image/jpeg";
  const cacheKey=url.origin+"/line-moments/library/"+expected;
  const cache=globalThis.caches?.default;
  try{
    let bytes,source;
    if(smallCards.has(key)){
      bytes=fromBase64(smallCards.get(key));
      if(!await matches(bytes,expected))return miss();
      source="built-in";
    }else{
      try{
        const hit=await (await cache?.match(cacheKey))?.arrayBuffer();
        if(await matches(hit,expected)){bytes=hit;source="edge"}
      }catch{}
      if(!bytes&&db){
        try{
          const b64=await db.prepare("SELECT image_b64 FROM line_moment_library WHERE digest=?").bind(expected).first("image_b64");
          const saved=b64&&fromBase64(b64);
          if(await matches(saved,expected)){bytes=saved;source="library"}
        }catch{}
      }
      if(!bytes){
        const deadline=Date.now()+5600;
        bytes=await fetchPhoto(src,type,5600);
        const left=deadline-Date.now();
        if(bytes===null&&left>500)bytes=await fetchPhoto(src,type,left);
        if(!await matches(bytes,expected))return miss();
        source="origin";
        if(db){
          const write=remember(db,expected,bytes).catch(()=>{});
          if(ctx?.waitUntil)ctx.waitUntil(write);
          else await write;
        }
      }
      // Cache only confirmed library hits. A failed write can heal on the next request.
      if(source==="library"&&cache&&ctx?.waitUntil){
        const entry=new Response(bytes,{headers:{"Content-Type":type,"Cache-Control":"public, max-age=604800, no-transform"}});
        ctx.waitUntil(cache.put(cacheKey,entry).catch(()=>{}));
      }
    }
    return new Response(bytes,{headers:{...headers,"Content-Type":type,"X-Content-Type-Options":"nosniff",
      "Cache-Control":"private, max-age=86400, no-transform","X-Line-Photo":source}});
  }catch{return miss()}
}
