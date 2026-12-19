import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function fn(name,indent='  '){
  const at=html.lastIndexOf('function '+name+'(');
  assert.ok(at>=0,name);
  const end=html.indexOf('\n'+indent+'}',at);
  assert.ok(end>at,name);
  return html.slice(at,end+indent.length+2);
}
const render=runInNewContext([
  fn('linePrivateBubbleRows'),fn('lineMessageRow'),fn('lineGroupMessageRow'),
  fn('lineRenderMentionText'),fn('renderRoleRow','    '),
  '({direct:lineMessageRow,group:lineGroupMessageRow,role:renderRoleRow})'
].join('\n'),{
  lineEscape:v=>String(v).replaceAll('<','&lt;'),lineStore:{},lineMessageTime:()=>'09:37',
  lineGroupMessages:[],lineMessageCanBeCopied:()=>true,lineQuoteBlock:()=>'<quote/>',
  lineReactionBadge:()=>'',lineActiveCharacterId:'monster',roster:{}
});
const photo=Object.freeze({role:'user',type:'image',imageData:'data:image/png;base64,AA==',time:123,storyMode:true});
for(const scope of ['direct','group']){
  test(scope+' photos keep one quote, one picture and one standalone caption',()=>{
    const m=Object.freeze({...photo,content:'這個 <不是小金球>',replyTo:{preview:'哪個？'}});
    const out=render[scope](m,2);
    assert.equal(out.match(/<quote\/>/g)?.length,1);
    assert.equal(out.match(/<img /g)?.length,1);
    assert.equal(out.match(/09:37/g)?.length,2);
    assert.equal(out.match(/不是小金球/g)?.length,1);
    assert.match(out,/line-image-content"><img [^>]+><\/div><\/div>.*line-text-bubble">這個 &lt;不是小金球>/s);
    assert.doesNotMatch(out,/line-image-caption|<不是小金球>|line-story-paragraph/);
    assert.match(out,/data-line-message-index="2"/);
  });
  test(scope+' photos without a caption have no extra text or status',()=>{
    for(const content of ['',undefined,' \n ']){
      const out=render[scope]({...photo,content},2);
      assert.doesNotMatch(out,/line-text-bubble|undefined/);
      assert.equal(out.match(/09:37/g)?.length,1);
    }
  });
}
test('custom roles hide the picture placeholder and keep real captions outside the photo',()=>{
  const role=text=>render.role({speaker:'user',photoId:'pic1',text});
  assert.doesNotMatch(role('[照片]'),/line-text-bubble|\[照片\]/);
  assert.match(role('喜歡這個'),/data-role-photo="pic1"[^>]*><\/div>.*line-text-bubble">喜歡這個<\/div>/s);
});
