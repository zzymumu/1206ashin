// Virtual cards only. Financial state, shop receipts and pending shipments share
// one story-scoped wallet write, so a failed save cannot consume a balance.
(()=>{
  "use strict";
  const initial=900000; // CNY 200,000 at the game's fixed rate of 4.5.
  const safe=(s,n=100)=>String(s??"").trim().replace(/[\u0000-\u001f]/g," ").slice(0,n);
  function eligible(settings){
    let rel=settings?.relationship;
    if(rel&&typeof rel==="object")rel=rel.status||rel.id||rel.value||rel.type;
    if(rel==="custom")rel=settings.relationshipCustom;
    return /^(dating|long_term|married|conflict|交往中|熱戀中|熱戀|戀愛中|恋爱中|穩定交往(?:中|多年)?|稳定交往(?:中|多年)?|戀人|恋人|情[侶侣]|男朋友|女朋友|戀愛中／冷戰|已訂婚|訂婚|未婚夫妻|已婚|夫妻|夫妻／已婚|結婚|已結婚|已结婚)$/i.test(safe(rel));
  }
  function account(raw){
    const cards=raw?.cards;
    return {
      balance:Number.isSafeInteger(raw?.balance)&&raw.balance>=0?raw.balance:initial,
      cards:Array.isArray(cards)?cards.filter(c=>["midnight","rose","partner"].includes(c?.id)):[{id:"midnight"}],
      partnerInvite:raw?.partnerInvite||null,
      defaultId:raw?.defaultId||"midnight",
      ledger:Array.isArray(raw?.ledger)?raw.ledger.filter(r=>r?.id&&r.at):[]
    };
  }
  function create(env){
    const fail=text=>{env.toast(text);return null};
    const ledger=()=>account(env.read().gameCards).ledger;
    const invited=({partnerInvite:p})=>!!p&&p.hero===env.hero&&p.reset===env.reset();
    function model(wallet=env.read()){
      const state=account(wallet.gameCards),partnerName=env.hero==="chen"?"陳信宏":"溫尚翊";
      const can=eligible(env.settings()),partnerInvited=invited(state);
      const self=safe(env.player(),20)||"玩家";
      const card=(id,bank,name,owner,last4,style=id)=>({id,bank,name,owner,last4,style,partner:id==="partner",
        number:id==="line"?"":"0000 "+(id==="partner"?"8080 0520 ":id==="rose"?"0013 0002 ":"0012 0001 ")+last4,
        amount:id==="line"?wallet.balance:id==="partner"?null:state.balance});
      const catalogue=[
        card("midnight","台北富邦","鈦金卡",self,"0520"),
        card("rose","國泰世華","玫瑰卡",self,"0823"),
        card("partner","玉山銀行","世界卡 · 附卡",partnerName,env.hero==="chen"?"1206":"1128","jade")
      ];
      const cards=[],available=[];
      for(const c of catalogue){
        const saved=state.cards.find(item=>item.id===c.id);
        // Existing cards predate invitations. Only new enrollment requires one.
        if(c.partner&&(!can||!saved&&!partnerInvited))continue;
        if(!saved){available.push(c);continue}
        if(!c.partner&&saved.owner)c.owner=safe(saved.owner,20);
        cards.push(c);
      }
      cards.push(card("line","LINE Pay","LINE 錢包",self,""));
      const defaultId=cards.some(c=>c.id===state.defaultId)?state.defaultId:cards[0].id;
      return {cards,available,defaultId,history:state.ledger.filter(r=>r.cardId!=="cod"),partnerName,eligible:can,partnerInvited};
    }
    // Called by the partner's private LINE chat under the shared wallet lock.
    function invitePartner(){
      if(!env.active())return null;
      const wallet=env.read(),state=account(wallet.gameCards);
      const next={...wallet,gameCards:{...state,partnerInvite:{hero:env.hero,reset:env.reset()}}};
      const m=model(next);
      if(!m.eligible||!m.partnerInvited)return null;
      const partner=m.cards.find(c=>c.partner)||m.available.find(c=>c.partner);
      if(!partner||!invited(state)&&!env.write(next))return null;
      return partner;
    }
    function edit(action,id,owner){
      if(!env.active())return false;
      const wallet=env.read(),state=account(wallet.gameCards);
      const m=model(wallet),known=m.cards.some(c=>c.id===id);
      if(action==="add"){
        if(id==="partner"&&!m.eligible){fail("交往後才能加入對方的附卡");return false}
        if(id==="partner"&&!known&&!m.partnerInvited){fail("請先在 LINE 私聊向"+m.partnerName+"索取附卡");return false}
        if(id==="line"||!known&&!m.available.some(c=>c.id===id))return false;
        const name=id!=="partner"?safe(owner,20):"";
        if(/\d{8}/.test(name.replace(/[\s-]/g,""))){fail("只需填寫暱稱，請勿輸入卡號");return false}
        state.cards=state.cards.filter(c=>c.id!==id).concat({id,owner:name});
        if(!known)state.defaultId=id;
      }else{
        if(!known)return false;
        if(action==="remove"){
          if(id==="line")return false;
          if(id==="partner")state.partnerInvite=null;
          state.cards=state.cards.filter(c=>c.id!==id);
          if(id===state.defaultId)state.defaultId=m.cards.find(c=>c.id!==id).id;
        }else if(action==="prefer")state.defaultId=id;
        else return false;
      }
      return env.write({...wallet,gameCards:state});
    }
    const snapshot=order=>order.items.map(i=>({
        name:safe(i.name),brand:safe(i.brand,48),category:safe(i.category,32),
        color:safe(i.color,30),size:safe(i.size||i.variant,56),qty:Math.max(1,Number(i.qty||i.quantity)||1),
        price:Number(i.price)||0
      }));
    function matches(row,order){
      return row.amount===order.amount&&row.merchant===safe(order.merchant,60)&&
        row.recipientId===(order.recipientId||"")&&row.pickup===!!order.pickup&&row.food===!!order.food&&
        JSON.stringify(row.items)===JSON.stringify(snapshot(order));
    }
    // Call under the same exclusive lock as a LINE transfer. Re-read the
    // cards, relationship, recipient, receipt and balance at confirmation.
    function capture(order,id){
      if(!env.active())return null;
      const {amount,recipientId=""}=order,key=order.id;
      if(!Number.isSafeInteger(amount)||amount<=0||typeof key!=="string"||!/^[\w-]{6,112}$/.test(key)||
          key in Object.prototype||!Array.isArray(order.items)||!order.items.length||order.items.some(i=>!i?.name))return fail("請重新確認訂單");
      const wallet=env.read(),state=account(wallet.gameCards);
      const existing=state.ledger.find(r=>r.id===key);
      if(existing)return matches(existing,order)?existing:fail("訂單已變更");
      if(wallet.shopReceipts[key])return fail("這筆訂單已支付");
      const recipient=recipientId&&env.recipients().find(p=>p.id===recipientId);
      if(recipientId&&!recipient)return fail("收件人已變更，請重新選擇");
      const cod=id==="cod"&&order.cod===true;
      const card=cod?{bank:"",last4:""}:model(wallet).cards.find(c=>c.id===id);
      if(!card)return fail("這張卡目前無法使用，請改選付款方式");
      const items=snapshot(order);
      const receipt={id:key,at:Date.now(),cardId:id,amount,merchant:safe(order.merchant,60),
        method:cod?order.pickup?"取餐付款":"貨到付款":id==="line"?"LINE 錢包":card.bank+(card.partner?" 附卡":"")+" •• "+card.last4,
        partner:!!card.partner,bank:card.bank,last4:card.last4,items,
        summary:safe(order.summary,260),recipientId,recipientName:recipient?.name||"",
        food:!!order.food,pickup:!!order.pickup,reset:env.reset()};
      if(id==="line"){
        if(wallet.balance<amount)return fail("LINE 錢包餘額不足");
        wallet.balance-=amount;
        wallet.transactions.unshift({id:key,type:"purchase",amount,fromName:receipt.merchant,note:receipt.summary.slice(0,80),time:receipt.at});
        wallet.transactions=wallet.transactions.slice(0,100);
      }else if(!card.partner&&!cod){
        if(state.balance<amount)return fail("個人卡餘額不足，請改選付款方式");
        state.balance-=amount;
      }
      if(!cod)wallet.shopReceipts[key]=amount;
      state.ledger.unshift(receipt);
      if(!env.write({...wallet,gameCards:state}))return null;
      if(id!=="line"&&!cod)Promise.resolve().then(()=>env.notify(receipt)).catch(()=>env.toast("付款已完成，可在訊息查看紀錄"));
      return receipt;
    }
    function tracking(row,now=Date.now()){
      if(!row)return null;
      const labels=row.pickup?["店家備餐","等待取餐","已取餐"]:row.food?["店家備餐","外送途中","已送達"]:["商家備貨","運送中","已送達"];
      const times=row.food?[0,30000,90000]:[0,60000,180000];
      const steps=labels.map((label,i)=>({label,at:row.at+times[i],done:now>=row.at+times[i]}));
      const index=steps[2].done?2:steps[1].done?1:0;
      return {status:["preparing","shipping","delivered"][index],label:labels[index],steps};
    }
    // Advance from the paid timestamp even if the browser was suspended.
    // Persist acknowledgement only after the chat was actually stored.
    let polling=false;
    async function settle(){
      if(polling||!env.active())return;
      polling=true;
      try{
        for(const r of ledger().reverse()){
          if(r.arrived||r.reset!==env.reset()||tracking(r).status!=="delivered")continue;
          if(!env.active())break;
          if(r.recipientId&&!await env.delivered(r))continue;
          if(!env.active())break;
          const saved=await env.lock(()=>{
            if(!env.active()||r.reset!==env.reset())return false;
            const wallet=env.read(),state=account(wallet.gameCards),order=state.ledger.find(o=>o.id===r.id);
            if(!order||order.arrived||order.reset!==r.reset)return false;
            order.arrived=true;
            return env.write({...wallet,gameCards:state});
          });
          if(saved&&!r.recipientId)env.toast(r.merchant+" · "+tracking(r).label+"　"+r.items[0].name);
        }
      }finally{polling=false}
    }
    return {ledger,tracking,matches,capture,settle,invitePartner,model:()=>model(),add:(id,name)=>edit("add",id,name),
      remove:id=>edit("remove",id),prefer:id=>edit("prefer",id)};
  }
  window.GameCards={create,eligible};
})();
