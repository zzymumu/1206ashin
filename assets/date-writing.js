// Shared constants only. Each phone stores the preference with its own date data.
(() => {
  "use strict";
  const styles=[
    {id:"immersive",label:"細膩沉浸",example:"紙袋底下滲出一小塊油漬。他原本要遞給妳，瞧見了，手腕一轉，把那一面留給自己。",
      guide:"貼近妳所在的位置，寫清手勢、聲音、呼吸或物件如何改變兩人的距離與當下的決定。把心緒藏在前後有差別的動作裡，對白留有各自的口吻。"},
    {id:"quiet",label:"克制留白",example:"他把紙袋換到另一隻手。靠妳的那一側，空了出來。",
      guide:"用準確的動詞、言行間的落差和沒有說完的話表現關係。省下情緒解說，在沉默裡仍讓眼前的事情往前走。"},
    {id:"banter",label:"輕快日常",example:"「這袋我提就好。」他探頭數了數，「等一下少一顆的話，是它自己跑掉的喔。」",
      guide:"從手邊的小事生出日常趣味。讓對白帶著各自的停頓、接梗與改口，穿插忙著做事的動作和真實後果，不強迫每個人都講笑話。"},
    {id:"film",label:"電影感",example:"車燈掃過騎樓，紙袋上兩道影子短短疊在一起。紅燈跳了，他的腳步卻停在原地。",
      guide:"用人物站位、環境聲的遠近、光影和視線帶出場景變化。以可見的動作轉移注意力，保留小說的段落，不寫鏡號、分鏡指令或旁白解說。"}
  ];
  const lengths=[
    {id:"short",label:"輕讀",low:350,high:500},
    {id:"standard",label:"標準",low:800,high:1100},
    {id:"long",label:"長篇",low:1200,high:1600}
  ];
  const limit=2000;
  function preference(value){
    if(value!=null&&(typeof value!=="object"||Array.isArray(value)))return null;
    const {style="immersive",length="standard",prompt=""}=value||{};
    if(!styles.some(item=>item.id===style)||!lengths.some(item=>item.id===length)||
       typeof prompt!=="string"||prompt.length>limit)return null;
    return {style,length,prompt:prompt.trim()};
  }
  globalThis.DateWriting={styles,lengths,limit,preference};
})();
