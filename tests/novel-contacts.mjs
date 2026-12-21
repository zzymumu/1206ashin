import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {runInNewContext} from "node:vm";

const env={};env.window=env;
for(const name of ["books","roles","memory","contacts"]){
  runInNewContext(readFileSync(new URL("../assets/novel-"+name+".js",import.meta.url),"utf8"),env);
}
const {canonical,context}=env.NovelContacts;
const suggest=r=>[...env.NovelContacts.suggest(r)];
const campus=env.NovelBooks.fields("school").length>0;
const chapter=(who,n=1,view="scene")=>{
  const basis=who+"把雨傘放在門邊";
  const row={who,n,view,basis,relation:"秘密立場",want:"秘密計畫",thread:"秘密任務"};
  return {scene:basis+"。",castState:{through:n,people:[row]}};
};

test("cast labels and aliases belong only to this script",()=>{
  const stage={book:"stage",cards:{g0f0:"小雨",g1f0:"石錦航（Stone）"}};
  assert.deepEqual(suggest(stage),["石錦航","陳信宏","溫尚翊","蔡昇晏","劉冠佑"]);
  for(const [name,label] of [[" 石頭 ","石錦航"],["陈信宏（Ashin）","陳信宏"],["怪獸","溫尚翊"],["masa","蔡昇晏"],["冠佑","劉冠佑"]]){
    assert.equal(canonical(name,stage),label);
    assert.equal(canonical(name,{book:""}),name.trim());
  }
  for(const name of ["阿信經紀人","怪獸與阿信","石頭（私人）","王小明","男主","學長"])assert.equal(canonical(" "+name+" ",stage),name);
  const school={book:"school",cards:{g0f0:"小雨",g1f0:"青梅竹馬"}};
  assert.deepEqual(suggest(school),campus?["溫尚翊","阿信","瑪莎","石頭","錢佑達"]:[]);
  assert.equal(canonical("陳信宏",school),campus?"阿信":"陳信宏");
  if(campus)assert.match(context(school,"怪獸").relation,/青梅竹馬/);
  assert(!suggest({...stage,cards:{g0f0:"怪獸"}}).includes("溫尚翊"));
});

test("the dual-view book only uses the player's present-day view and its own cast",()=>{
  const t=chapter("小南",1,"woman");
  t.views=["future","man","bonus","woman"].map(key=>({key,text:key==="woman"?t.scene:"阿康說：「保密。」"}));
  t.scene="阿康說：「未來。」";
  t.castState.people.push({...t.castState.people[0],view:"man",who:"阿康",basis:"阿康說"},
    {...t.castState.people[0],who:"小北",basis:"小北從未出現"});
  const run={book:"years",cards:{g0f0:"安晴",g1f0:"周生",g2f0:"Leo",g1f5:"秘密婚禮",g3f4:"秘密朋友"},history:[t]};
  assert.deepEqual(suggest(run),["周生","Leo","小南"]);
  const info=context(run,"小南");
  assert.equal(info.player,"安晴");
  assert.match(info.scene,/小南把雨傘放在門邊/);
  assert.doesNotMatch(JSON.stringify(info),/秘密/);
  assert.equal(context(run,"Leo").scene,"");
  delete t.views;
  assert.deepEqual(suggest(run),["周生","Leo"]);
});

test("anonymous identities, private progress and hidden settings stay out of suggestions",()=>{
  const yellow={book:"yellow",cards:{g1f0:"溫尚翊（Monster）",g0f5:"秘密帳號"},history:[chapter("暗處")]};
  assert.equal(suggest(yellow)[0],"溫尚翊");
  assert.equal(suggest(yellow).length,5);
  assert.equal(canonical("小帳",yellow),"小帳");
  assert.equal(context({...yellow,cards:{...yellow.cards,g0f0:"真名"}},"小帳").player,"");
  assert.equal(canonical("A",yellow),"A");
  assert.match(context(yellow,"怪獸").relation,/界線|越界/);
  const m={book:"marriage",cards:{g0f0:"公司職員",g0f2:"王小明",g0f5:"秘密約定",g0f7:"小雨",g0f8:"婚前",g0f9:"秘密條款"}};
  assert.deepEqual(suggest(m),["王小明"]);
  assert.equal(context(m,"王小明").player,"小雨");
  assert.equal(context(m,"同事").player,"");
  assert.match(context(m,"王小明").relation,/婚前/);
  const p={book:"priest",cards:{g0f0:"艾米",g1f0:"宋安",g1f15:"秘密弱點",g2f0:"未登場者"},
    history:[{progress:{privateRecord:"秘密",axes:{}}}]};
  assert.deepEqual(suggest(p),["宋安"]);
  assert.doesNotMatch(JSON.stringify([context(yellow,"怪獸"),context(m,"王小明"),context(p,"宋安")]),/秘密|未登場/);
});

test("uploaded stories use named answers and accepted actors without scanning the manuscript",()=>{
  const roleSheet=env.NovelBooks.roles.local("【玩家】\n姓名：__\n【男主角】\n姓名：__\n【配角】\n暱稱：__");
  roleSheet.groups.push({role:"主持人",fields:[{name:"名字"}]},{role:"朋友",fields:[{name:"名字",hidden:true}]});
  const first=chapter("阿佑");
  const run={book:"",script:"老吳說：「下一章才見。」",player:"其他設定與秘密",roleSheet,
    roleValues:{r0f0:"小棠",r1f0:"陸墨",r2f0:"王小明",r3f0:"甲甲",r4f0:"乙乙"},
    history:[first,chapter("小棠",2),{scene:"小風說：「午安。」",mail:[{sender:"另外的人",original:"秘密"}]}],
    chapterCandidate:chapter("改寫人物",4),receivedChapter:chapter("未確認",4),draft:"寄給別人",worldbooks:[{text:"秘密"}]};
  const before=JSON.stringify(run);
  assert.deepEqual(suggest(run),["陸墨","王小明","小風","阿佑"]);
  assert.equal(context(run,"王小明").player,"小棠");
  assert.equal(context(run,"小棠").scene,"");
  assert.equal(JSON.stringify(run),before);
  assert.deepEqual(suggest({...run,history:[]}),["陸墨","王小明"]);
  assert.deepEqual(suggest({book:"",history:[chapter("小棠")]}),["小棠"]);
});

test("stale snapshots, unsupported guesses and private text never reach a peer",()=>{
  const t=chapter("阿佑");
  const run={book:"",history:[t]};
  t.castState.through=2;
  assert.deepEqual(suggest(run),[]);
  t.castState.through=1;
  t.castState.people[0].basis=t.scene="阿佑讀完別人的私訊";
  assert.equal(context(run,"阿佑").scene,"");
  t.castState.people[0].basis="阿佑看見下一章";
  assert.deepEqual(suggest(run),[]);
  assert.deepEqual(suggest({book:"",history:[null,{scene:"",castState:{people:[null]}}]}),[]);
  assert.equal(canonical(null,run),"");
});
