// The accepted chapter list is the only source of truth. No second database,
// mutable global story state or asynchronous summaries to undo on a fork.
(() => {
  "use strict";
  const clean=(s,max)=>typeof s==="string"?s.trim().slice(0,max).replace(/[\uD800-\uDBFF]$/,""):"";
  const line=s=>clean(s,16000).replace(/\s+/g," ");
  const compact=(s,n)=>s.length<=n?s:clean(s,n-1)+"…";
  // A renamed separator does not revive an older, unresolved record.
  const topic=value=>fold(line(value)).replace(/[\s\p{P}|]/gu,"").replace(/^([\p{Script=Han}]{2,4})的(?=[\p{Script=Han}]{2,})/u,"$1");

  // Each accepted chapter owns its outcome and the facts that changed.
  // A missing/malformed optional field must not invalidate a playable response.
  function change(row,convert){
    const key=convert(clean(row?.key,36)),fact=convert(clean(row?.fact,150));
    if(!key||!fact||(key==="人物與事項"&&fact==="本章結果"))return;
    const knownBy=convert(clean(row.knownBy,80))||"知情者未明";
    const status=["open","closed"].includes(row.status)?row.status:"fact";
    return {key,fact,knownBy,status};
  }
  function changes(rows,convert=s=>s){
    const found=new Map();
    if(Array.isArray(rows))for(const row of rows.slice(0,6)){
      const item=change(row,convert);
      const key=item&&topic(item.key);
      if(key)found.set(key,item);
    }
    return [...found.values()];
  }

  // Reproject both on the phone and at the Worker boundary. No client-supplied
  // object is passed through, even if a stale tab sends a malformed packet.
  const maxPast=180, timelineBudget=8400, maxLine=144;
  function read(raw,turn,recentCount){
    const result={};
    if(!turn||!raw)return result;
    for(const [field,count,width,budget] of [["timeline",maxPast,maxLine,timelineBudget],["threads",48,0,3600],["recall",8,380,2350]]){
      if(!Array.isArray(raw[field]))continue;
      let left=budget;
      const rows=[];
      for(const row of raw[field].slice(0,count)){
        const n=row?.n;
        if(!Number.isSafeInteger(n)||n<1||n>(field==="timeline"?turn-recentCount:turn))continue;
        const item=width?{text:clean(row.text,width)}:change(row,s=>s);
        if(!item||(width&&!item.text))continue;
        const cost=width?item.text.length:item.key.length+item.fact.length+item.knownBy.length;
        if(cost>left)continue;
        rows.push({n,...item});
        left-=cost;
      }
      rows.sort((a,b)=>a.n-b.n);
      if(field==="threads"){
        // A queued older client may send both states. Filter before the
        // handoff derives its closed list, including a later reopening.
        const latest=new Map(rows.map(r=>[topic(r.key),r]));
        if(rows.length)result.threads=rows.filter(r=>latest.get(topic(r.key))===r);
      }else if(rows.length)result[field]=rows;
    }
    return result;
  }

  // Older saves predate changes. Prefer a concrete consequence from the actual
  // scene; a rolling recap alone can omit it or describe much earlier chapters.
  const durable=/答應|答应|承諾|承诺|約好|约好|約定|约定|說好|说好|保管|保密|交給|交给|歸還|归还|拒絕|拒绝|取消|分手|交往|結婚|结婚|和好|告白|坦白|發現|发现|得知|只有.{0,10}知道|再也不|從今以後|从今以后/;
  const consequence=/履行|完成|兌現|兑现|解開|解开|取消|告一段落|放棄|放弃|拒絕|拒绝|歸還|归还|交還|交还|分手|和好|澄清|真相|證實|证实|揭穿|揭曉|揭晓|失效|作廢|作废/;
  const evidence=/暗號|暗号|線索|线索|目擊|目击|鑰匙|钥匙|藏在|下落|證物|证物|口供|監視器|监视器|失蹤|失踪|遺書|遗书/;
  const important=s=>consequence.test(s)?3:durable.test(s)?2:evidence.test(s)?1:0;
  // A phone reference points to one message, not an instruction to revisit
  // its entire chapter. Don't search by the quoted sender's words either.
  // The original reference is still part of the action delivered to the story.
  function actionText(value,showRecipient=false){
    return normalizeReplyRefs(clean(value,1200)).replace(
      /(^|；)【劇中私訊｜第\d+章第\d+則｜(LINE|Instagram)｜([^｜】\r\n]{1,40})】回覆「[^」\r\n]{1,72}」：/gmu,
      (_,start,app,to)=>start+(showRecipient?app+" 私訊給"+to+"：":" ")
    );
  }
  const actionOf=t=>/^(繼續|继续|開始第一章|开始第一章)$/.test(line(t.action))?"":line(actionText(t.action,true));
  function passage(value){
    const sentences=clean(value,16000).match(/[^\n\r。！？!?]+[。！？!?]*[」』”]*/g)||[];
    let best="",score=0;
    for(const sentence of sentences){
      const weight=important(sentence);
      if(weight&&weight>=score){best=line(sentence);score=weight}
    }
    return best;
  }
  // Keep the lead subject and the closing consequence on an unusually
  // long response or a tighter timeline window in an older save.
  function outcome(value,width){
    if(value.length<=width)return value;
    const begin=Math.floor(width*.38);
    return clean(value,begin)+"…"+value.slice(begin+1-width).replace(/^[\uDC00-\uDFFF]/,"");
  }
  // Normalize the virtual channel at input/output boundaries. Never read
  // the main phone's message store or rewrite the player's original words.
  function storyMailApp(value){
    const app=clean(value,24);
    if(/^(?:LINE|Kakao(?:\s*Talk)?|카카오톡)$/iu.test(app))return "LINE";
    return /^(?:Instagram|IG)$/iu.test(app)?"Instagram":"";
  }
  function normalizeReplyRefs(value){
    if(typeof value!=="string")return value;
    return value.replace(/(【劇中私訊｜第\d+章第\d+則｜)([^｜\r\n]{1,24})(?=｜)/gu,
      (_,prefix,app)=>prefix+(storyMailApp(app)||app));
  }
  // Only accepted, visible material may enter an overview repair.
  // Old drafts could attach a message to a scene that wasn't printed.
  // Never surface it later as a memory or an unlabelled message.
  function visibleMail(t){
    const rows=(Array.isArray(t?.mail)?t.mail:[]).filter(m=>m&&typeof m.original==="string"&&
      !m.hidden&&!m.deleted&&!m.recalled&&!m.unsent&&!m.withdrawn&&
      !/撤回|收回|未傳送|傳送失敗|草稿|unsent|deleted/i.test(m.status||""))
      // Read old playthroughs as LINE without rewriting the saved message or its text.
      .map(m=>{
        const app=storyMailApp(m.app);
        return app&&app!==m.app?{...m,app}:m;
      });
    if(!Array.isArray(t?.views))return rows;
    const visible=new Set(t.views.map(v=>v?.key));
    return rows.filter(m=>m&&(!m.view||m.view==="scene"||visible.has(m.view)));
  }
  function visibleChapter(t){
    if(!Array.isArray(t?.views))return typeof t?.scene==="string"?t.scene.trim():"";
    return t.views.filter(v=>typeof v?.text==="string"&&v.text.trim()).map(v=>
      [clean(v.label,40),clean(v.date,12),clean(v.time,10),clean(v.place,80),v.text.trim()].filter(Boolean).join(" ")
    ).join("\n\n");
  }
  function overviewText(raw){
    if(typeof raw!=="string")return "";
    const value=raw.trim();
    if(value.length<30||value.length>3000||
      /^(?:system|assistant|developer|user)\s*[:：]|^(?:\x60{3}|[\[{])|^data:|(?:privateRecord|chapterSummary|readerSummary|retryGuide)/i.test(value))return "";
    return value;
  }
  function overviews(history,book){
    const rows=[];
    for(let through=10;through<=history.length;through+=10){
      const t=history[through-1];
      // Only the old dual-view book had player-visible ten-turn summaries.
      const legacy=book==="years"&&t?.summaryThrough==null;
      const text=legacy?clean(t?.summary,3000):t?.summaryThrough===through?overviewText(t.summary):"";
      if(text)rows.push({through,text});
    }
    return rows;
  }
  function overviewInput(history,book,through){
    if(!Number.isSafeInteger(through)||through<10||through%10||through>history.length)return;
    const rows=overviews(history,book);
    if(rows.some(row=>row.through===through))return;
    const previous=rows.find(row=>row.through===through-10)?.text||"";
    if(through>10&&!previous)return;
    const chapters=history.slice(through-10,through).map(visibleChapter);
    if(chapters.some(s=>!s))return;
    return {task:"summarize",through,previous,chapters};
  }
  function stored(t){
    const value=line(t?.chapterSummary);
    if(value.length<4||value==="本章結果與待續"||value==="截至目前的故事摘要"||
       /^(?:system|assistant|developer|user)\s*[:：]|^(?:\x60{3}|[\[{])|^data:/i.test(value))return "";
    return outcome(value,120);
  }
  // The old short window is only used when reopening a pre-overview save.
  function recentWindow(history,recent){
    // Keep two chapters across a rollover, then append for three turns.
    // Start from the same 4–10 cap the Worker enforces (occasionally only
    // four fit). Never skip an undigested legacy chapter to fill a block.
    const keep=2+Math.max(0,history.length-2)%4;
    let first=0;
    const offset=history.length-recent.length;
    while(first<recent.length-keep&&stored(history[offset+first]))first++;
    return recent.slice(first);
  }
  function moment(t,updates,width){
    const action=compact(actionOf(t),Math.min(36,Math.floor(width/3)));
    const choice=action?"行動「"+action+"」 ":"";
    const summary=stored(t);
    if(summary){
      const result=!summary.startsWith("已結・")&&updates.length&&updates.every(c=>c.status==="closed")?"已結・":"";
      return choice+result+outcome(summary,width-choice.length-result.length);
    }
    if(updates.length){
      // Put a resolution first so it survives a tight timeline budget.
      const status={open:"當時待續",closed:"已結",fact:"紀錄"};
      const ordered=updates.slice().sort((a,b)=>Number(b.status==="closed")-Number(a.status==="closed"));
      const facts=ordered.map(c=>status[c.status]+"・"+c.fact+"（"+c.knownBy+"）").join("、");
      return compact(choice+facts,width);
    }
    // A rolling recap can describe the same promise for twenty chapters.
    // Prefer that chapter's own outcome. Leave ambiguous passages as quotes.
    const scene=line(t.scene);
    const detail=passage(t.scene)||scene.slice(-96);
    return choice+outcome(detail||line(t.recap).slice(-96),width-choice.length);
  }

  // Compact OpenCC STCharacters / TWVariants search keys, derived from this
  // project's dictionaries. Apache-2.0, see worker/OPENCC-LICENSE.txt. Search only;
  // never rewrite a player's action, quote or chapter.
  const pairs="㐷傌㐹㑶㐽偑㑇㑳㑈倲㑔㑯㑩儸㓥劏㓰劃㔉劚㖊噚㖞喎㘎㘚㚯㜄㛀媰㛣㜏㛤孋㟆㠏㟥嵾㡎幓㤘㥮㤽懤㥪慺㧏掆㧐㩳㧑撝㧟擓㧰擽㨫㩜㭎棡㭏椲㭤樢㭴樫㱩殰㱮殨㲿瀇㳔濧㳕灡㳠澾㳡濄㳽瀰㴋潚㶉鸂㶶燶㶽煱㺍獱㻅璯䀥䁻䁖瞜䂵碽䃅磾䅉稏䅟穇䇲筴䉤籔䌶䊷䌷紬䌸縳䌹絅䌺䋙䌻䋚䌼綐䌽綵䌾䋻䌿䋹䍀繿䍁繸䍠䍦䎬䎱䏝膞䓓薵䓕薳䓖藭䓨罃䗖螮䙌䙡䙓襬䜣訢䜤鿁䜧䜀䜩讌䝙貙䞍䝼䞐賰䟢躎䥺釾䥽鏺䥾䥱䦂䥇䦃鐯䦅鐥䦆钁䦶䦛䦷䦟䩄靦䯄騧䯅䯀䲝䱽䲟鮣䲠鰆䲡鰌䲢鰧䲣䱷䴓鳾䴔鵁䴕鴷䴖鶄䴗鶪䴘鷉䴙鸊䶮龑万萬与與丑醜专專业業丛叢东東丝絲丢丟两兩严嚴丧喪个個丰豐临臨为為丽麗举舉么麼义義乌烏乐樂乔喬习習乡鄉书書买買乱亂争爭于於亏虧云雲亘亙亚亞产產亩畝亲親亵褻亸嚲亿億仅僅仆僕从從仑侖仓倉仪儀们們价價众眾优優伙夥会會伛傴伞傘伟偉传傳伡俥伣俔伤傷伥倀伦倫伧傖伪偽伫佇体體余餘佣傭佥僉侠俠侣侶侥僥侦偵侧側侨僑侩儈侪儕侬儂侭儘俣俁俦儔俨儼俩倆俪儷俫倈俭儉债債倾傾偬傯偻僂偾僨偿償傤儎傥儻傧儐储儲傩儺儿兒兑兌兖兗党黨兰蘭关關兴興兹茲养養兽獸冁囅内內冈岡册冊写寫军軍农農冯馮冲衝决決况況冻凍净淨凄悽准準凉涼减減凑湊凛凜几幾凤鳳凫鳧凭憑凯凱凶兇击擊凿鑿刍芻划劃刘劉则則刚剛创創删刪别別刬剗刭剄刹剎刽劊刾㓨刿劌剀剴剂劑剐剮剑劍剥剝剧劇劝勸办辦务務劢勱动動励勵劲勁劳勞势勢勋勳勚勩匀勻匦匭匮匱区區医醫华華协協单單卖賣占佔卢盧卤滷卧臥卫衛却卻卺巹厂廠厅廳历歷厉厲压壓厌厭厍厙厐龎厕廁厘釐厢廂厣厴厦廈厨廚厩廄厮廝县縣叁叄参參叆靉叇靆双雙发發变變叙敘叠疊台臺叶葉号號叹嘆叽嘰吁籲吃吃后後吓嚇吕呂吗嗎吨噸听聽启啟吴吳呐吶呒嘸呓囈呕嘔呖嚦呗唄员員呙咼呛嗆呜嗚咏詠咙嚨咛嚀咝噝咤吒咨諮咸鹹响響哑啞哒噠哓嘵哔嗶哕噦哗譁哙噲哜嚌哝噥哟喲唇唇唛嘜唝嗊唠嘮唡啢唢嗩唤喚啧嘖啬嗇啭囀啮齧啯嘓啰囉啴嘽啸嘯喷噴喽嘍喾嚳嗫囁嗳噯嘘噓嘤嚶嘱囑噜嚕嚣囂团團园園囱囪围圍囵圇国國图圖圆圓圣聖圹壙场場坏壞块塊坚堅坛壇坜壢坝壩坞塢坟墳坠墜垄壟垅壠垆壚垒壘垦墾垩堊垫墊垭埡垯墶垱壋垲塏垴堖埘塒埙壎埚堝堑塹堕墮塆壪墙牆壮壯声聲壳殼壶壺壸壼处處备備复復够夠头頭夸誇夹夾夺奪奁奩奂奐奋奮奖獎奥奧妆妝妇婦妈媽妩嫵妪嫗妫媯姗姍姹奼娄婁娅婭娆嬈娇嬌娈孌娱娛娲媧娴嫻婳嫿婴嬰婵嬋婶嬸媪媼媭嬃嫒嬡嫔嬪嫱嬙嬷嬤孙孫学學孪孿宁寧宝寶实實宠寵审審宪憲宫宮宽寬宾賓寝寢对對寻尋导導寿壽将將尔爾尘塵尝嘗尧堯尴尷尸屍尽盡层層屃屓屉屜届屆属屬屡屢屦屨屿嶼岁歲岂豈岖嶇岗崗岘峴岚嵐岛島岩巖岭嶺岳嶽岽崬岿巋峃嶨峄嶧峡峽峣嶢峤嶠峥崢峦巒峰峰崂嶗崃崍崄嶮崭嶄嵘嶸嵚嶔嵝嶁巅巔巩鞏巯巰币幣帅帥师師帏幃帐帳帘簾帜幟带帶帧幀帮幫帱幬帻幘帼幗幂冪干幹并並广廣庄莊庆慶床床庐廬庑廡库庫应應庙廟庞龐废廢庼廎廪廩开開异異弃棄弑弒张張弥彌弪弳弯彎弹彈强強归歸当當录錄彟彠彦彥彨彲彻徹征徵径徑徕徠忆憶忏懺忧憂忾愾怀懷态態怂慫怃憮怄慪怅悵怆愴怜憐总總怼懟怿懌恋戀恒恆恳懇恶惡恸慟恹懨恺愷恻惻恼惱恽惲悦悅悫愨悬懸悭慳悮悞悯憫惊驚惧懼惨慘惩懲惫憊惬愜惭慚惮憚惯慣愠慍愤憤愦憒愿願慑懾慭憖懑懣懒懶懔懍戆戇戋戔戏戲戗戧战戰戬戩戯戱户戶扑撲执執扩擴扪捫扫掃扬揚扰擾抚撫抛拋抟摶抠摳抡掄抢搶护護报報担擔拟擬拢攏拣揀拥擁拦攔拧擰拨撥择擇挂掛挚摯挛攣挜掗挝撾挞撻挟挾挠撓挡擋挢撟挣掙挤擠挥揮挦撏捝挩捞撈损損捡撿换換捣搗据據掳擄掴摑掷擲掸撣掺摻掼摜揽攬揾搵揿撳搀攙搁擱搂摟搄揯搅攪携攜摄攝摅攄摆擺摇搖摈擯摊攤撄攖撑撐撵攆撷擷撸擼撺攛擜㩵擞擻攒攢敌敵敚敓敛斂敩斆数數斋齋斓斕斗鬥斩斬断斷无無旧舊时時旷曠旸暘昙曇昵暱昼晝昽曨显顯晋晉晒曬晓曉晔曄晕暈晖暉暂暫暧曖术術朴樸机機杀殺杂雜权權杠槓条條来來杨楊杩榪杰傑极極构構枞樅枢樞枣棗枥櫪枧梘枨棖枪槍枫楓枭梟柜櫃柠檸柽檉栀梔栅柵标標栈棧栉櫛栊櫳栋棟栌櫨栎櫟栏欄树樹栖棲样樣栾欒桠椏桡橈桢楨档檔桤榿桥橋桦樺桧檜桨槳桩樁桪樳梦夢梼檮梾棶梿槤检檢棁梲棂欞椁槨椝槼椟櫝椠槧椢槶椤欏椫樿椭橢椮槮楼樓榄欖榅榲榇櫬榈櫚榉櫸榝樧槚檟槛檻槟檳槠櫧横橫樯檣樱櫻橥櫫橱櫥橹櫓橼櫞檩檁欢歡欤歟欧歐歼殲殁歿殇殤残殘殒殞殓殮殚殫殡殯殴毆毁毀毂轂毕畢毙斃毡氈毵毿氇氌气氣氢氫氩氬氲氳汇匯汉漢汤湯汹洶沄澐沟溝没沒沣灃沤漚沥瀝沦淪沧滄沨渢沩溈沪滬泞濘泪淚泶澩泷瀧泸瀘泺濼泻瀉泼潑泽澤泾涇洁潔洒灑洼窪浃浹浅淺浆漿浇澆浈湞浉溮浊濁测測浍澮济濟浏瀏浐滻浑渾浒滸浓濃浔潯浕濜涂塗涌湧涚涗涛濤涝澇涞淶涟漣涠潿涡渦涢溳涣渙涤滌润潤涧澗涨漲涩澀淀澱渊淵渌淥渍漬渎瀆渐漸渑澠渔漁渖瀋渗滲温溫游遊湾灣湿溼溁濚溃潰溅濺溆漵溇漊滗潷滚滾滞滯滟灩滠灄满滿滢瀅滤濾滥濫滦灤滨濱滩灘滪澦潆瀠潇瀟潋瀲潍濰潜潛潴瀦澛瀂澜瀾濑瀨濒瀕灏灝灭滅灯燈灵靈灶灶灾災灿燦炀煬炉爐炖燉炜煒炝熗点點炼煉炽熾烁爍烂爛烃烴烛燭烟煙烦煩烧燒烨燁烩燴烫燙烬燼热熱焕煥焖燜焘燾煴熅熏燻爱愛爷爺牍牘牦犛牵牽牺犧犊犢状狀犷獷犸獁犹猶狈狽狝獮狞獰独獨狭狹狮獅狯獪狰猙狱獄狲猻猃獫猎獵猕獼猡玀猪豬猫貓猬蝟献獻獭獺玑璣玙璵玚瑒玛瑪玮瑋环環现現玱瑲玺璽珐琺珑瓏珰璫珲琿琎璡琏璉琐瑣琼瓊瑶瑤瑷璦瑸璸璎瓔瓒瓚瓮甕瓯甌电電画畫畅暢畴疇疖癤疗療疟瘧疠癘疡瘍疬癧疭瘲疮瘡疯瘋疱皰疴痾痈癰痉痙痒癢痖瘂痨癆痪瘓痫癇痴痴瘅癉瘆瘮瘗瘞瘘瘻瘪癟瘫癱瘾癮瘿癭癞癩癣癬癫癲皂皂皑皚皱皺皲皸盏盞盐鹽监監盖蓋盗盜盘盤眍瞘眦眥眬矓睁睜睐睞睑瞼瞆瞶瞒瞞瞩矚矫矯矶磯矾礬矿礦砀碭码碼砖磚砗硨砚硯砜碸砺礪砻礱砾礫础礎硁硜硕碩硖硤硗磽硙磑硚礄确確硵磠碍礙碛磧碜磣碱鹼礼禮祃禡祎禕祢禰祯禎祷禱祸禍禀稟禄祿禅禪离離秃禿秆稈种種秘祕积積称稱秽穢秾穠稆穭税稅稣穌稳穩穑穡穞穭穷窮窃竊窍竅窎窵窑窯窜竄窝窩窥窺窦竇窭窶竖豎竞競笃篤笋筍笔筆笕筧笺箋笼籠笾籩筑築筚篳筛篩筜簹筝箏筹籌筼篔签籤筿篠简簡箓籙箦簀箧篋箨籜箩籮箪簞箫簫篑簣篓簍篮籃篯籛篱籬簖籪籁籟籴糴类類籼秈粜糶粝糲粤粵粪糞粮糧粽粽糁糝糇餱糍餈紧緊絷縶緼縕縆緪纟糹纠糾纡紆红紅纣紂纤纖纥紇约約级級纨紈纩纊纪紀纫紉纬緯纭紜纮紘纯純纰紕纱紗纲綱纳納纴紝纵縱纶綸纷紛纸紙纹紋纺紡纻紵纼紖纽紐纾紓线線绀紺绁紲绂紱练練组組绅紳细細织織终終绉縐绊絆绋紼绌絀绍紹绎繹经經绐紿绑綁绒絨结結绔絝绕繞绖絰绗絎绘繪给給绚絢绛絳络絡绝絕绞絞统統绠綆绡綃绢絹绣繡绤綌绥綏绦絛继繼绨綈绩績绪緒绫綾绬緓续續绮綺绯緋绰綽绱鞝绲緄绳繩维維绵綿绶綬绷繃绸綢绹綯绺綹绻綣综綜绽綻绾綰绿綠缀綴缁緇缂緙缃緗缄緘缅緬缆纜缇緹缈緲缉緝缊縕缋繢缌緦缍綞缎緞缏緶缐線缑緱缒縋缓緩缔締缕縷编編缗緡缘緣缙縉缚縛缛縟缜縝缝縫缞縗缟縞缠纏缡縭缢縊缣縑缤繽缥縹缦縵缧縲缨纓缩縮缪繆缫繅缬纈缭繚缮繕缯繒缰韁缱繾缲繰缳繯缴繳缵纘罂罌网網罗羅罚罰罢罷罴羆羁羈羟羥羡羨群群翘翹翙翽翚翬耢耮耧耬耸聳耻恥聂聶聋聾职職聍聹联聯聩聵聪聰肃肅肠腸肤膚肮骯肴餚肾腎肿腫胀脹胁脅胆膽胜勝胧朧胨腖胪臚胫脛胶膠脉脈脍膾脏髒脐臍脑腦脓膿脔臠脚腳脱脫脶腡脸臉腊臘腌醃腘膕腭顎腻膩腼靦腽膃腾騰膑臏膻羶臜臢舆輿舣艤舰艦舱艙舻艫艰艱艳豔艺藝节節芈羋芗薌芜蕪芦蘆苁蓯苇葦苈藶苋莧苌萇苍蒼苎薴苏蘇苧薴苹蘋范範茎莖茏蘢茑蔦茔塋茕煢茧繭荆荊荐薦荙薘荚莢荛蕘荜蓽荝萴荞蕎荟薈荠薺荡蕩荣榮荤葷荥滎荦犖荧熒荨蕁荩藎荪蓀荫蔭荬蕒荭葒荮葤药藥莅蒞莱萊莲蓮莳蒔莴萵莶薟获獲莸蕕莹瑩莺鶯莼蓴萚蘀萝蘿萤螢营營萦縈萧蕭萨薩葱蔥蒀蒕蒇蕆蒉蕢蒋蔣蒌蔞蒏醟蓝藍蓟薊蓠蘺蓣蕷蓥鎣蓦驀蔂虆蔷薔蔹蘞蔺藺蔼藹蕰薀蕲蘄蕴蘊薮藪藓蘚藴蘊蘖櫱虏虜虑慮虚虛虫蟲虬虯虮蟣虱蝨虽雖虾蝦虿蠆蚀蝕蚁蟻蚂螞蚃蠁蚕蠶蚝蠔蚬蜆蛊蠱蛎蠣蛏蟶蛮蠻蛰蟄蛱蛺蛲蟯蛳螄蛴蠐蜕蛻蜗蝸蜡蠟蝇蠅蝈蟈蝉蟬蝎蠍蝼螻蝾蠑螀螿螨蟎蟏蠨衅釁衔銜补補衬襯衮袞袄襖袅嫋袆褘袜襪袭襲袯襏装裝裆襠裈褌裢褳裣襝裤褲裥襉褛褸褴襤襕襴见見观觀觃覎规規觅覓视視觇覘览覽觉覺觊覬觋覡觌覿觍覥觎覦觏覯觐覲觑覷觞觴触觸觯觶訚誾詟讋誉譽誊謄讠訁计計订訂讣訃认認讥譏讦訐讧訌讨討让讓讪訕讫訖讬託训訓议議讯訊记記讱訒讲講讳諱讴謳讵詎讶訝讷訥许許讹訛论論讻訩讼訟讽諷设設访訪诀訣证證诂詁诃訶评評诅詛识識诇詗诈詐诉訴诊診诋詆诌謅词詞诎詘诏詔诐詖译譯诒詒诓誆诔誄试試诖詿诗詩诘詰诙詼诚誠诛誅诜詵话話诞誕诟詬诠詮诡詭询詢诣詣诤諍该該详詳诧詫诨諢诩詡诪譸诫誡诬誣语語诮誚误誤诰誥诱誘诲誨诳誑说說诵誦诶誒请請诸諸诹諏诺諾读讀诼諑诽誹课課诿諉谀諛谁誰谂諗调調谄諂谅諒谆諄谇誶谈談谉讅谊誼谋謀谌諶谍諜谎謊谏諫谐諧谑謔谒謁谓謂谔諤谕諭谖諼谗讒谘諮谙諳谚諺谛諦谜謎谝諞谞諝谟謨谠讜谡謖谢謝谣謠谤謗谥諡谦謙谧謐谨謹谩謾谪謫谫譾谬謬谭譚谮譖谯譙谰讕谱譜谲譎谳讞谴譴谵譫谶讖豮豶贝貝贞貞负負贠貟贡貢财財责責贤賢败敗账賬货貨质質贩販贪貪贫貧贬貶购購贮貯贯貫贰貳贱賤贲賁贳貰贴貼贵貴贶貺贷貸贸貿费費贺賀贻貽贼賊贽贄贾賈贿賄赀貲赁賃赂賂赃贓资資赅賅赆贐赇賕赈賑赉賚赊賒赋賦赌賭赍齎赎贖赏賞赐賜赑贔赒賙赓賡赔賠赕賧赖賴赗賵赘贅赙賻赚賺赛賽赜賾赝贗赞贊赟贇赠贈赡贍赢贏赣贛赪赬赵趙赶趕趋趨趱趲趸躉跃躍跄蹌跖蹠跞躒践踐跶躂跷蹺跸蹕跹躚跻躋踌躊踪蹤踬躓踯躑蹑躡蹒蹣蹰躕蹿躥躏躪躜躦躯軀輼轀车車轧軋轨軌轩軒轪軑轫軔转轉轭軛轮輪软軟轰轟轱軲轲軻轳轤轴軸轵軹轶軼轷軤轸軫轹轢轺軺轻輕轼軾载載轾輊轿轎辀輈辁輇辂輅较較辄輒辅輔辆輛辇輦辈輩辉輝辊輥辋輞辌輬辍輟辎輜辏輳辐輻辑輯辒轀输輸辔轡辕轅辖轄辗輾辘轆辙轍辚轔辞辭辟闢辩辯辫辮边邊辽遼达達迁遷过過迈邁运運还還这這进進远遠违違连連迟遲迩邇迳逕迹跡适適选選逊遜递遞逦邐逻邏遗遺遥遙邓鄧邝鄺邬鄔邮郵邹鄒邺鄴邻鄰郁鬱郏郟郐鄶郑鄭郓鄆郦酈郧鄖郸鄲酂酇酝醞酦醱酱醬酽釅酾釃酿釀醖醞采採释釋里裡鉴鑑銮鑾錾鏨钅釒钆釓钇釔针針钉釘钊釗钋釙钌釕钍釷钎釺钏釧钐釤钑鈒钒釩钓釣钔鍆钕釹钖鍚钗釵钘鈃钙鈣钚鈈钛鈦钜鉅钝鈍钞鈔钟鍾钠鈉钡鋇钢鋼钣鈑钤鈐钥鑰钦欽钧鈞钨鎢钩鉤钪鈧钫鈁钬鈥钭鈄钮鈕钯鈀钰鈺钱錢钲鉦钳鉗钴鈷钵缽钶鈳钷鉕钸鈽钹鈸钺鉞钻鑽钼鉬钽鉭钾鉀钿鈿铀鈾铁鐵铂鉑铃鈴铄鑠铅鉛铆鉚铇鉋铈鈰铉鉉铊鉈铋鉍铌鈮铍鈹铎鐸铏鉶铐銬铑銠铒鉺铓鋩铔錏铕銪铖鋮铗鋏铘鋣铙鐃铚銍铛鐺铜銅铝鋁铞銱铟銦铠鎧铡鍘铢銖铣銑铤鋌铥銩铦銛铧鏵铨銓铩鎩铪鉿铫銚铬鉻铭銘铮錚铯銫铰鉸铱銥铲鏟铳銃铴鐋铵銨银銀铷銣铸鑄铹鐒铺鋪铻鋙铼錸铽鋱链鏈铿鏗销銷锁鎖锂鋰锃鋥锄鋤锅鍋锆鋯锇鋨锈鏽锉銼锊鋝锋鋒锌鋅锍鋶锎鐦锏鐧锐銳锑銻锒鋃锓鋟锔鋦锕錒锖錆锗鍺锘鍩错錯锚錨锛錛锜錡锝鍀锞錁锟錕锠錩锡錫锢錮锣鑼锤錘锥錐锦錦锧鑕锨鍁锩錈锪鍃锫錇锬錟锭錠键鍵锯鋸锰錳锱錙锲鍥锳鍈锴鍇锵鏘锶鍶锷鍔锸鍤锹鍬锺鍾锻鍛锼鎪锽鍠锾鍰锿鎄镀鍍镁鎂镂鏤镃鎡镄鐨镅鎇镆鏌镇鎮镈鎛镉鎘镊鑷镋钂镌鐫镍鎳镎鎿镏鎦镐鎬镑鎊镒鎰镓鎵镔鑌镕鎔镖鏢镗鏜镘鏝镙鏍镚鏰镛鏞镜鏡镝鏑镞鏃镟鏇镠鏐镡鐔镢钁镣鐐镤鏷镥鑥镦鐓镧鑭镨鐠镩鑹镪鏹镫鐙镬鑊镭鐳镮鐶镯鐲镰鐮镱鐿镲鑔镳鑣镴鑞镵鑱镶鑲长長门門闩閂闪閃闫閆闬閈闭閉问問闯闖闰閏闱闈闲閒闳閎间間闵閔闶閌闷悶闸閘闹鬧闺閨闻聞闼闥闽閩闾閭闿闓阀閥阁閣阂閡阃閫阄鬮阅閱阆閬阇闍阈閾阉閹阊閶阋鬩阌閿阍閽阎閻阏閼阐闡阑闌阒闃阓闠阔闊阕闋阖闔阗闐阘闒阙闕阚闞阛闤队隊阳陽阴陰阵陣阶階际際陆陸陇隴陈陳陉陘陕陝陦隯陧隉陨隕险險随隨隐隱隶隸隽雋难難雇僱雏雛雠讎雳靂雾霧霁霽霉黴霡霢霭靄靓靚靔靝静靜靥靨鞑韃鞒鞽鞯韉鞲韝韦韋韧韌韨韍韩韓韪韙韫韞韬韜韵韻页頁顶頂顷頃顸頇项項顺順须須顼頊顽頑顾顧顿頓颀頎颁頒颂頌颃頏预預颅顱领領颇頗颈頸颉頡颊頰颋頲颌頜颍潁颎熲颏頦颐頤频頻颒頮颓頹颔頷颕頴颖穎颗顆题題颙顒颚顎颛顓颜顏额額颞顳颟顢颠顛颡顙颢顥颣纇颤顫颥顬颦顰颧顴风風飏颺飐颭飑颮飒颯飓颶飔颸飕颼飖颻飗飀飘飄飙飆飚飈飞飛飨饗餍饜饣飠饤飣饥飢饦飥饧餳饨飩饩餼饪飪饫飫饬飭饭飯饮飲饯餞饰飾饱飽饲飼饳飿饴飴饵餌饶饒饷餉饸餄饹餎饺餃饻餏饼餅饽餑饾餖饿餓馀餘馁餒馂餕馃餜馄餛馅餡馆館馇餷馈饋馉餶馊餿馋饞馌饁馍饃馎餺馏餾馐饈馑饉馒饅馓饊馔饌馕饢马馬驭馭驮馱驯馴驰馳驱驅驲馹驳駁驴驢驵駔驶駛驷駟驸駙驹駒驺騶驻駐驼駝驽駑驾駕驿驛骀駘骁驍骂罵骃駰骄驕骅驊骆駱骇駭骈駢骉驫骊驪骋騁验驗骍騂骎駸骏駿骐騏骑騎骒騍骓騅骔騌骕驌骖驂骗騙骘騭骙騤骚騷骛騖骜驁骝騮骞騫骟騸骠驃骡騾骢驄骣驏骤驟骥驥骦驦骧驤髅髏髋髖髌髕鬓鬢鬶鬹魇魘魉魎鱼魚鱽魛鱾魢鱿魷鲀魨鲁魯鲂魴鲃䰾鲄魺鲅鮁鲆鮃鲇鯰鲈鱸鲉鮋鲊鮓鲋鮒鲌鮊鲍鮑鲎鱟鲏鮍鲐鮐鲑鮭鲒鮚鲓鮳鲔鮪鲕鮞鲖鮦鲗鰂鲘鮜鲙鱠鲚鱭鲛鮫鲜鮮鲝鮺鲞鯗鲟鱘鲠鯁鲡鱺鲢鰱鲣鰹鲤鯉鲥鰣鲦鰷鲧鯀鲨鯊鲩鯇鲪鮶鲫鯽鲬鯒鲭鯖鲮鯪鲯鯕鲰鯫鲱鯡鲲鯤鲳鯧鲴鯝鲵鯢鲶鯰鲷鯛鲸鯨鲹鰺鲺鯴鲻鯔鲼鱝鲽鰈鲾鰏鲿鱨鳀鯷鳁鰮鳂鰃鳃鰓鳄鱷鳅鰍鳆鰒鳇鰉鳈鰁鳉鱂鳊鯿鳋鰠鳌鰲鳍鰭鳎鰨鳏鰥鳐鰩鳑鰟鳒鰜鳓鰳鳔鰾鳕鱈鳖鱉鳗鰻鳘鰵鳙鱅鳚䲁鳛鰼鳜鱖鳝鱔鳞鱗鳟鱒鳠鱯鳡鱤鳢鱧鳣鱣鳤䲘鸟鳥鸠鳩鸡雞鸢鳶鸣鳴鸤鳲鸥鷗鸦鴉鸧鶬鸨鴇鸩鴆鸪鴣鸫鶇鸬鸕鸭鴨鸮鴞鸯鴦鸰鴒鸱鴟鸲鴝鸳鴛鸴鷽鸵鴕鸶鷥鸷鷙鸸鴯鸹鴰鸺鵂鸻鴴鸼鵃鸽鴿鸾鸞鸿鴻鹀鵐鹁鵓鹂鸝鹃鵑鹄鵠鹅鵝鹆鵒鹇鷳鹈鵜鹉鵡鹊鵲鹋鶓鹌鵪鹍鵾鹎鵯鹏鵬鹐鵮鹑鶉鹒鶊鹓鵷鹔鷫鹕鶘鹖鶡鹗鶚鹘鶻鹙鶖鹚鷀鹛鶥鹜鶩鹝鷊鹞鷂鹟鶲鹠鶹鹡鶺鹢鷁鹣鶼鹤鶴鹥鷖鹦鸚鹧鷓鹨鷚鹩鷯鹪鷦鹫鷲鹬鷸鹭鷺鹮䴉鹯鸇鹰鷹鹱鸌鹲鸏鹳鸛鹴鸘鹾鹺麦麥麸麩麹麴麺麵麽麼黄黃黉黌黡黶黩黷黪黲黾黽鼋黿鼌鼂鼍鼉鼹鼴齐齊齑齏齿齒龀齔龁齕龂齗龃齟龄齡龅齙龆齠龇齜龈齦龉齬龊齪龋齲龌齷龙龍龚龔龛龕龟龜鿎䃮鿏䥑鿒鿓鿔鎶僞偽啓啟喫喫嫺嫻嬀媯峯峯幺麼棱稜樑梁檐簷污汙泄洩潙溈潨潀爲為牀牀痹痺癡癡皁皁着著睾睪竈竈糉糉繮韁纔才羣羣脣脣蔘參蔿蒍衆眾裏裡覈核踊踴鉢缽鍼針鮎鯰麪麵齶顎";
  let han,variants;
  function fold(s){
    if(!han){
      han=new Map();
      for(let i=0;i<pairs.length;i+=2)han.set(pairs[i],pairs[i+1]);
      // Most prose already uses traditional characters. Only visit the
      // characters from the fixed conversion table when comparing scenes.
      variants=new RegExp("["+[...han.keys()].join("")+"]","g");
    }
    return s.normalize("NFKC").toLowerCase().replace(variants,c=>han.get(c));
  }
  // CJK bigrams don't depend on spaces or a particular device's word breaker.
  function terms(s,visit){
    for(const m of fold(s).matchAll(/[\u3400-\u9fff]{2,}|[a-z0-9_]{2,}/g)){
      const word=m[0];
      if(word.charCodeAt(0)<128)visit(word);
      else for(let i=1;i<word.length;i++)visit(word.slice(i-1,i+1));
    }
  }
  function references(action){
    const ids=new Set();
    if(/一開始|最初|開局|開頭/.test(action))ids.add(1);
    for(const m of action.matchAll(/第\s*([0-9零〇一二兩三四五六七八九十百千]+)\s*[章回]/g)){
      let n=0,d=0;
      for(const c of m[1]){
        const unit=({十:10,百:100,千:1000})[c];
        if(unit){n+=(d||1)*unit;d=0}
        else d=d*10+(Number(c)||Math.max(0,"零一二三四五六七八九".indexOf(c==="兩"?"二":c)));
      }
      ids.add(n+d);
    }
    return ids;
  }

  // Rank short source passages, not whole chapters. Rare terms from the
  // player's action outweigh incidental overlap with the previous scene.
  function search(action,tail){
    const query=new Map(),hits=[],frequency=new Map(),asked=references(fold(action));
    const add=weight=>word=>query.set(word,weight);
    terms(tail,add(1));
    terms(action,add(6));
    for(const word of ["繼續","接著","然後","一下","他說","她說","看著","自己","我們","那個","這個","記得","怎麼","什麼"])query.delete(word);
    function index(n,label,value,digest=false){
      const s=line(value);
      if(!s)return;
      for(let start=0;start<s.length;start+=260){
        const text=s.slice(start,start+330);
        const matches=new Set();
        terms(label+text,word=>{if(query.has(word))matches.add(word)});
        const direct=asked.has(n);
        // A single incidental bigram ("玻璃", "走過") is not a reason to
        // import a previous scene. Explicit short questions still qualify.
        if(!direct&&matches.size<2&&![...matches].some(word=>query.get(word)>1))continue;
        for(const word of matches)frequency.set(word,(frequency.get(word)||0)+1);
        hits.push({n,text:label+text,matches,direct,digest});
        if(start+330>=s.length)break;
      }
    }
    function best(){
      for(const hit of hits){
        hit.score=hit.direct?(hit.digest?10100:10000):0;
        for(const word of hit.matches){
          const weight=query.get(word);
          const score=weight/Math.sqrt(frequency.get(word));
          hit.score+=weight>1?Math.max(1,score):score;
        }
      }
      hits.sort((a,b)=>b.score-a.score||b.n-a.n);
      const counts=new Map(),seen=new Set(),rows=[];
      // Repeated words in the last scene alone can fill the entire recall
      // budget with similar paragraphs. Keep the two best such passages,
      // then require a new cue. Explicit player matches never use this filter.
      const covered=new Set();
      let incidental=0;
      for(const hit of hits){
        const used=counts.get(hit.n)||0;
        if(hit.score<1||used>=(hit.direct?4:2)||seen.has(hit.text))continue;
        if(!hit.direct&&![...hit.matches].some(word=>query.get(word)>1)){
          if(incidental>=2&&[...hit.matches].every(word=>covered.has(word)))continue;
          for(const word of hit.matches)covered.add(word);
          incidental++;
        }
        seen.add(hit.text);counts.set(hit.n,used+1);
        rows.push(hit);
        if(rows.length===8)break;
      }
      return rows;
    }
    function affinity(c){
      const seen=new Set();
      let score=0;
      terms(c.key+" "+c.fact,word=>{
        if(!query.has(word)||seen.has(word))return;
        seen.add(word);
        score+=query.get(word)/Math.sqrt(frequency.get(word)||1);
      });
      return score;
    }
    return {index,best,affinity,asked};
  }
  function build(history,recent,action,jumpTo,book,required="",covered=0){
    const end=history.length-recent.length;
    const timeline=[],latest=new Map(),viewEnds=[];
    // Recent results stay complete even after hundreds of chapters. Width
    // steps avoid changing the cached prefix with every newly accepted turn.
    const tail=Math.min(end,8),past=end-tail,limit=maxPast-8;
    const width=[144,112,88,70,56,46,42].find(w=>Math.min(past,limit)*w+tail*maxLine<=timelineBudget);
    const views=history.at(-1)?.views;
    const sceneCue=book==="years"&&Array.isArray(views)
      ?views.filter(v=>v?.key==="woman"||v?.key==="man").map(v=>line(v.text).slice(-180)).join("\n")
      :recent.at(-1)?.scene.slice(-180)||"";
    const query=search([actionText(action),clean(jumpTo,120),clean(required,2000)].join(" "),sceneCue);
    // Resolve keys against the full accepted branch before ranking excerpts.
    // An old promise can be quoted, but its "open" flag must not come back.
    const records=history.map(t=>changes(t.changes));
    records.forEach((rows,i)=>{
      for(const c of rows)latest.set(topic(c.key),{n:i+1,...c});
    });
    // With very long histories choose a landmark in each interval, favouring
    // old promises and discoveries. All chapters are still searched below.
    const anchors=new Map();
    const weight=t=>t.changes?.some?.(c=>c?.status==="closed")?5:
      t.changes?.length?4:important(t.scene);
    for(let i=0;i<past;i++){
      const slot=Math.floor(i*(limit-1)/Math.max(1,past-1));
      const prior=anchors.get(slot);
      if(prior===undefined||(prior>0&&weight(history[i])>weight(history[prior])))anchors.set(slot,i);
    }
    for(let i=past;i<end;i++)anchors.set(limit+i-past,i);
    for(const i of anchors.values()){
      if(i<covered)continue;
      timeline.push({n:i+1,text:moment(history[i],records[i],i<past?width:maxLine)});
    }
    const sent=new Map(timeline.map(row=>[row.n,row.text]));
    for(const [i,t] of history.entries()){
      const n=i+1,updates=records[i];
      const index=(label,s)=>query.index(n,label,s);
      const old=i<end;
      const summary=stored(t);
      // A named chapter can still supply its outcome while its prose
      // remains in the current block, including a clipped opening.
      if(summary&&(query.asked.has(n)||(old&&!sent.get(n)?.includes(summary))))
        query.index(n,"本章摘要　",summary,true);
      if(old)for(const part of actionText(t.action,true).split("\n"))index("玩家行動　",part);
      if(n<covered&&n%10===0&&query.asked.has(n)&&(book==="years"||t.summaryThrough===n))index("前文概要　",t.summary);
      // Recent scenes already arrive verbatim except for the front of long
      // chapters. Also search side records that can overflow their own windows.
      if(old||t.scene?.trim().length>3200){
        if(book==="years"&&Array.isArray(t.views)&&t.views.length){
          // A long second viewpoint or bonus can push the first character's
          // stopping point out of recent. Reserve it before ranking old cues.
          const scene=old?"":t.scene.trim(),cut=old?0:scene.length-recent[i-end].scene.length;
          for(const v of t.views){
            if(typeof v?.text!=="string"||!v.text)continue;
            const label=compact([v.label,v.date,v.time,v.place].map(line).join(" "),46)+"　";
            const start=old?0:scene.indexOf(v.text);
            if(start<0)continue;
            let unseen=old?v.text:v.text.slice(0,Math.max(0,cut-start));
            if(i===history.length-1&&!old&&unseen===v.text&&["man","woman"].includes(v.key)){
              const stop=unseen.slice(-180).replace(/^[\uDC00-\uDFFF]/,"");
              viewEnds.push({n,text:label+"章末　"+stop});
              unseen=unseen.slice(0,-180);
            }
            index(label,unseen);
          }
        }else index("正文　",old?t.scene:clean(t.scene,16000).slice(0,-3200));
      }
      if(old)for(const c of updates){
        const newest=latest.get(topic(c.key));
        const status=newest.n===n?c.status:"舊紀錄，第"+newest.n+"章"+(newest.status==="closed"?"已結":"已更新");
        index("當章紀錄　",c.key+"｜"+c.fact+"｜"+c.knownBy+"｜"+status);
      }
      if(book==="years"){
        for(const f of t.facts||[]){
          const source=[f.who,f.certainty,f.when].map(line).filter(Boolean).join("｜");
          index("知情 "+compact(source,45)+"　",[f.what,f.via].map(line).join("｜"));
        }
        for(const e of t.events||[])index("事件　",[e.date,e.place,e.people,e.cause,e.result].map(line).join("｜"));
      }
      if(book==="marriage")for(const post of t.posts||[])index("動態　",post);
      if(!book||["years","marriage","yellow","stage"].includes(book)){
        for(const m of visibleMail(t)){
          if(!book&&(!["LINE","Instagram"].includes(m.app)||m.view&&m.view!=="scene"))continue;
          const source=[m.view,m.status,m.sender,m.time].map(line).filter(Boolean).join("｜");
          index("私訊 "+compact(source,45)+"　",[m.original,m.translation].map(line).filter(Boolean).join("｜"));
        }
      }
      if(i<history.length-1){
        if(book==="priest")index("當章內部紀錄　",t.progress?.privateRecord);
        if(!summary)index("當時摘要　",t.recap);
      }
    }
    const recall=[...viewEnds,...query.best()].slice(0,8);
    // A matched earlier promise may have been resolved much later, even
    // without reusing any of the wording in the original promise.
    const relevant=new Set();
    for(const {n} of recall){
      for(const c of records[n-1])relevant.add(topic(c.key));
    }
    // Returning only the newest open threads drops every resolved
    // mystery from a busy book. Pick a few matches first, then
    // interleave open, settled and lasting facts.
    const ranked=[...latest].map(([key,t])=>({t,score:query.affinity(t)+(relevant.has(key)?6:0)}));
    ranked.sort((a,b)=>b.score-a.score||b.t.n-a.t.n);
    // Reserve the last accepted chapter's changes before either limit in
    // read(): older keyword hits must not crowd out what just happened.
    // At most six changes fit comfortably within the existing 3,600 chars.
    const threads=ranked.filter(({t})=>t.n===history.length).map(x=>x.t);
    threads.push(...ranked.filter(({t,score})=>t.n<history.length&&score>=1).slice(0,8).map(x=>x.t));
    const rest={open:[],closed:[],fact:[]};
    for(const {t} of ranked)if(!threads.includes(t))rest[t.status].push(t);
    for(let i=0;threads.length<Math.min(48,ranked.length);i++){
      for(const rows of Object.values(rest))if(rows[i])threads.push(rows[i]);
    }
    return read({timeline,threads,recall},history.length,recent.length);
  }

  function searchOverviews(history,book,query){
    const needle=fold(clean(query,80));
    return overviews(history,book).filter(row=>!needle||fold(row.text).includes(needle)).reverse();
  }
  // Readers can revisit actual prose, never the narrator's private ledger,
  // a hidden culprit, unselected choices or future chapters on another fork.
  function excerpts(history,searchText=""){
    const needle=fold(clean(searchText,80));
    const rows=[],seen=new Set();
    for(let i=history.length-1;i>=0&&rows.length<12;i--){
      const t=history[i];
      const body=Array.isArray(t.views)?t.views.map(v=>line(v.text)).join(" "):line(t.scene);
      const action=actionOf(t);
      let text;
      if(needle){
        const index=fold(body).indexOf(needle);
        if(index>=0){
          const from=Math.max(0,index-30);
          text=(from?"…":"")+compact(body.slice(from),120);
        }else if(fold(action).includes(needle))text="行動「"+compact(action,120)+"」";
      }else{
        const visible=passage(body);
        text=visible||action&&"行動「"+action+"」"||body;
        if(i<history.length-3&&!visible&&!action)continue;
        text=compact(text,96);
      }
      if(!text||seen.has(text))continue;
      seen.add(text);
      rows.push({n:i+1,text});
    }
    return rows;
  }

  // Compare a sliding 48-character passage with one prior chapter at a
  // time. 33 matching four-grams catch a 36-character copy or several
  // small edits. Short quotes and recurring names can still be reused.
  function replayIndex(next){
    // Build one index for the candidate. Mark each match with the chapter
    // number so fragments from separate chapters never count as one passage.
    const index=new Map(),grams=[];
    for(let i=0;i+4<=next.length;i++){
      const key=next.slice(i,i+4);
      let gram=index.get(key);
      if(!gram)index.set(key,gram={chapter:0});
      grams.push(gram);
    }
    return (old,n)=>{
      if(old.length<28||grams.length<33)return false;
      for(let i=0;i+4<=old.length;i++){
        const gram=index.get(old.slice(i,i+4));
        if(gram)gram.chapter=n;
      }
      let hits=0,local=0;
      for(let i=0;i<grams.length;i++){
        if(grams[i].chapter===n){local++;hits++}
        if(i>=45&&grams[i-45].chapter===n)local--;
        if(local>=33)return true;
      }
      // Catch a chapter assembled from many shorter fragments as well.
      return hits>=33&&hits>=grams.length*.60;
    };
  }
  // The Worker can repair repeats in recent. The phone also sees the
  // previous block after a checkpoint and the full text of long chapters.
  // Return a one-based position in the supplied branch, or zero.
  function repeated(history,candidate,requiredContent=""){
    if(!history.length)return 0;
    const strip=s=>s.normalize("NFKC").replace(/[\p{P}\p{S}\s\p{Cf}]/gu,"");
    const body=t=>strip(Array.isArray(t?.views)&&t.views.length
      ?t.views.map(v=>clean(v?.text,30000)).join(""):clean(t?.scene,30000));
    const next=body(candidate);
    if(!next)return 0;
    // A required literal may be a line of a letter. Exempt one occurrence
    // from passage matching only. Whole-chapter checks still use all text.
    const rules=Array.isArray(requiredContent)?requiredContent.join("\n"):clean(requiredContent,2000);
    let normalized=fold(next);
    for(const [,quote] of rules.matchAll(/「([^」\n]+)」/gu)){
      const literal=fold(strip(quote));
      if(literal.length>=8)normalized=normalized.replace(literal," ");
    }
    const replayed=replayIndex(normalized);
    const samples=new Set();
    for(let i=0;i+16<=next.length;i+=16)samples.add(next.slice(i,i+16));
    for(let i=history.length-1;i>=0;i--){
      const old=body(history[i]);
      if(old===next)return i+1;
      if(i>=history.length-10){
        const previous=fold(old);
        if(i===history.length-1&&normalized.length>=28&&previous.slice(-120).includes(normalized.slice(0,28)))return i+1;
        if(replayed(previous,i+1))return i+1;
      }
      // Outside the recent block keep the cheaper whole-chapter check.
      if(samples.size<16||Math.abs(old.length-next.length)>next.length*.10)continue;
      let misses=0;
      for(const sample of samples)if(!old.includes(sample)&&++misses>samples.size*.09)break;
      if(misses<=samples.size*.09)return i+1;
    }
    return 0;
  }
  globalThis.NovelBooks.memory={storyMailApp,normalizeReplyRefs,fold,changes,recentWindow,visibleChapter,visibleMail,overviewText,overviews,overviewInput,searchOverviews,build,read,excerpts,repeated};
})();
