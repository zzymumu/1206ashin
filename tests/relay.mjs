// Run with node tests/relay.mjs. All network responses are simulated.
import assert from "node:assert/strict";
import worker from "../worker/index.js";
import {relayEndpoints} from "../assets/relay-url.js";

const origin = "https://zzymumu.github.io";
const config = {provider:"custom", apiKey:"relay-key-only", baseUrl:"https://relay.example.com/api/v1"};
const actor = "chen";
const calls = [];
const original = globalThis.fetch;
let upstream;
globalThis.fetch = async (url, init) => {
  calls.push({url, ...init});
  return upstream();
};
async function send(path, apiConfig, rest = {}, requestOrigin = origin) {
  return worker.fetch(new Request("https://game.example.com/" + path, {
    method:"POST", headers:{"Content-Type":"application/json", Origin:requestOrigin, Authorization:"Bearer owner-session"},
    body:JSON.stringify({apiConfig, ...rest})
  }), {});
}

try {
  for (const [base, root] of [
    ["https://relay.example.com", "https://relay.example.com/v1"],
    ["https://relay.example.com/chat/completions", "https://relay.example.com"],
    [config.baseUrl, config.baseUrl], [config.baseUrl + "/chat/completions/", config.baseUrl],
    [config.baseUrl + "/models", config.baseUrl], [config.baseUrl + "///", config.baseUrl]
  ]) {
    const destinations = relayEndpoints(base, true);
    assert.equal(destinations.models, root + "/models");
    assert.equal(relayEndpoints(destinations.base).chat, root + "/chat/completions");
  }
  assert.equal(relayEndpoints("https://relay.example.com").chat, "https://relay.example.com/chat/completions");
  for (const baseUrl of ["http://relay.example.com","https://localhost.","https://10.2.3.4/",
    "https://[::1]/","https://127.0.0.1/","https://192.168.2.3","https://host.local/",
    "https://name:password@example.com","https://api.example.com/v1?key=abc","https://api.example.com/#fragment"]) {
    assert.equal((await send("models", {...config,baseUrl})).status, 400);
    assert.equal((await send("test-api", {...config,baseUrl,model:"m"})).status, 400);
  }
  for (const invalid of [{apiKey:""}, {apiKey:"a\r\nb"}, {provider:"unsupported"}, {apiKey:"X".repeat(9000)}]) {
    assert.equal((await send("models", {...config,...invalid})).status, 400);
  }
  assert.equal((await send("models", config, {}, "https://other.example.com")).status, 403);
  if (actor === "chen") assert.equal((await send("owner-test/models", config)).status, 401);
  assert.equal(calls.length, 0);

  // Built-in providers ignore a stale custom relay URL when listing models.
  upstream = () => Response.json({data:[{id:"available-model"}]});
  for (const [provider, url] of [
    ["deepseek","https://api.deepseek.com/models"],
    ["openai","https://api.openai.com/v1/models"]
  ]) {
    const result = await send("models", {...config,provider,ttsApiKey:"voice-only"});
    assert.equal(result.status, 200);
    assert.deepEqual((await result.json()).models, ["available-model"]);
    assert.equal(calls.length, 1);
    const request = calls.pop();
    assert.equal(request.url, url);
    assert.equal(request.method, "GET");
    assert.equal(request.headers.Authorization, "Bearer " + config.apiKey);
    assert.doesNotMatch(JSON.stringify(request), /voice-only|owner-session/);
  }

  upstream = () => Response.json({data:[
    {id:"vendor/one", price:"hidden"}, "z-chat", {id:"vendor/one"}, {id:"a-image"},
    null, {id:""}, {id:"x".repeat(121)}, {id:"<b>bad</b>"}, {id:config.apiKey}
  ]});
  let response = await send("models", {...config,ttsApiKey:"voice-only"}, {messages:["private"]});
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual((await response.json()).models, ["a-image","vendor/one","z-chat"]);
  const list = calls.at(-1);
  assert.equal(list.url, config.baseUrl + "/models");
  assert.equal(list.method,"GET");
  assert.equal(list.redirect,"manual");
  assert.equal(list.headers.Authorization, "Bearer " + config.apiKey);
  assert.equal(list.body, undefined);
  assert.doesNotMatch(JSON.stringify(list), /voice-only|owner-session|private/);
  for (const status of [302,401,403,404,429,503]) {
    upstream = () => Response.json({error:{message:config.apiKey}}, {status});
    const count = calls.length;
    response = await send("models", config);
    assert.equal(response.status, 502);
    assert.equal(calls.length, count + 1);
    assert(!(await response.text()).includes(config.apiKey));
  }
  for (const value of ["<html>log in</html>", '{"data":[]}', "x".repeat(4*1024*1024 + 1)]) {
    upstream = () => new Response(value);
    assert.equal((await send("models",config)).status,502);
  }

  const selected = {...config, model:"vendor/one", visionModel:"a-image", ttsApiKey:"voice-only"};
  const ok = () => Response.json({choices:[{message:{content:"好啊，走"}}]});
  let retry = false;
  upstream = () => {
    if (retry) return ok();
    retry = true;
    return Response.json({error:{message:"Unsupported parameter max_tokens. Use max_completion_tokens."}}, {status:400});
  };
  assert.equal((await send("test-api",selected)).status,200);
  assert.equal(calls.at(-1).url, config.baseUrl + "/chat/completions");
  assert.equal(calls.at(-1).redirect,"manual");
  assert.equal(JSON.parse(calls.at(-1).body).max_completion_tokens,64);
  assert(!("max_tokens" in JSON.parse(calls.at(-1).body)));
  upstream = () => Response.json({error:{message:config.apiKey}}, {status:403});
  assert(!(await (await send("test-api",selected)).text()).includes(config.apiKey));
  upstream = ok;
  const photo = [{type:"text",text:"好看嗎"}, {type:"image_url",image_url:{url:"data:image/png;base64,AAAA"}}];
  for (const [content, visionModel, expected] of [["你好","a-image","vendor/one"], [photo,"a-image","a-image"], [photo,"","vendor/one"]]) {
    response = await send("chat", {...selected,visionModel}, {characterId:actor, messages:[{role:"user",content}]});
    assert.equal(response.status,200,await response.text());
    assert.equal(calls.at(-1).url, config.baseUrl + "/chat/completions");
    assert.equal(JSON.parse(calls.at(-1).body).model, expected);
    assert.doesNotMatch(calls.at(-1).body, /voice-only|owner-session|relay-key-only/);
  }
  console.log(actor, "relay tests passed");
} finally {
  globalThis.fetch = original;
}
