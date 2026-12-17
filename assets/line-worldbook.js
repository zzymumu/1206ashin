// LINE world books: extract main-story text locally, without opening embedded
// objects, following links, or sending the document to a conversion service.
(() => {
  "use strict";
  const maxFile = 2 * 1024 * 1024;
  const maxXml = 8 * 1024 * 1024;
  const invalid = "無法讀取這份 Word 檔，請用 Word 重新另存為 .docx 再試一次";
  const locked = "這份 Word 檔有密碼保護，請先解除加密再匯入";
  class WordError extends Error {}
  function check(ok, message = invalid) {
    if (!ok) throw new WordError(message);
  }
  const view = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u16 = (b, p) => view(b).getUint16(p, true);
  const u32 = (b, p) => view(b).getUint32(p, true);
  function part(b, at, length) {
    check(Number.isInteger(at) && at >= 0 && length >= 0 && at + length <= b.length);
    return b.subarray(at, at + length);
  }
  const wide = new TextDecoder("utf-16le", {fatal: true});
  const latin = new TextDecoder("windows-1252");

  // MS-CFB. At 2 MB the header's 109 FAT references cover the entire file.
  function compound(bytes) {
    const version = u16(bytes, 26), shift = u16(bytes, 30);
    check((version === 3 && shift === 9) || (version === 4 && shift === 12));
    check(u16(bytes, 28) === 0xfffe && u16(bytes, 32) === 6 && u32(bytes, 56) === 4096);
    const size = 2 ** shift, end = 0xfffffffe, none = 0xffffffff;
    const sector = id => part(bytes, (id + 1) * size, size);
    const count = u32(bytes, 44);
    check(count > 0 && count <= 109);
    const fat = Array.from({length: count}, (_, i) => sector(u32(bytes, 76 + 4 * i)));
    const next = id => u32(fat[Math.floor(4 * id / size)], (4 * id) % size);
    function chain(id, length, block = sector, advance = next) {
      check(length == null || length <= bytes.length);
      const seen = new Set(), blocks = [];
      let total = 0;
      while (id !== end) {
        check(!seen.has(id) && (length == null || total < length));
        seen.add(id);
        const chunk = block(id);
        total += chunk.length;
        check(total <= bytes.length);
        blocks.push(chunk);
        id = advance(id);
      }
      check(length == null || total >= length);
      const out = new Uint8Array(length ?? total);
      let offset = 0;
      for (const chunk of blocks) {
        out.set(chunk.subarray(0, out.length - offset), offset);
        offset += chunk.length;
      }
      return out;
    }
    const directory = chain(u32(bytes, 48));
    const entry = id => part(directory, id * 128, 128);
    const root = entry(0);
    check(root[66] === 5);
    const streams = new Map(), seen = new Set(), children = [u32(root, 76)];
    // Walk only the root sibling tree. An attachment can have its own WordDocument.
    while (children.length) {
      const id = children.pop();
      if (id === none) continue;
      check(!seen.has(id));
      seen.add(id);
      const e = entry(id);
      children.push(u32(e, 68), u32(e, 72));
      if (e[66] !== 2) continue;
      const len = u16(e, 64);
      check(len >= 2 && len <= 64 && len % 2 === 0);
      const name = wide.decode(e.subarray(0, len - 2));
      check(!streams.has(name));
      streams.set(name, e);
    }
    check(!streams.has("EncryptedPackage") && !streams.has("EncryptionInfo"), locked);
    let miniFat, mini;
    return name => {
      const e = streams.get(name);
      check(e && (version === 3 || u32(e, 124) === 0));
      const id = u32(e, 116), length = u32(e, 120);
      if (length >= 4096) return chain(id, length);
      miniFat ??= chain(u32(bytes, 60), u32(bytes, 64) * size);
      mini ??= chain(u32(root, 116), u32(root, 120));
      return chain(id, length, n => part(mini, n * 64, 64), n => u32(miniFat, n * 4));
    };
  }

  function docText(bytes) {
    const stream = compound(bytes), word = stream("WordDocument");
    check(u16(word, 0) === 0xa5ec);
    const flags = u16(word, 10);
    check(!(flags & 0x8100), locked);
    check(u16(word, 2) >= 0xc1);
    // MS-DOC FibRgLw97.ccpText and FibRgFcLcb97.fcClx/lcbClx. Only the
    // first story belongs to the body, excluding footnotes, headers and comments.
    const limit = u32(word, 76);
    check(limit <= maxFile);
    if (!limit) return "";
    const table = stream(flags & 0x200 ? "1Table" : "0Table");
    const clx = part(table, u32(word, 418), u32(word, 422));
    let p = 0;
    while (clx[p] === 1) p += 3 + u16(clx, p + 1);
    check(clx[p] === 2);
    const plc = part(clx, p + 5, u32(clx, p + 1));
    const n = (plc.length - 4) / 12;
    check(n > 0 && Number.isInteger(n) && u32(plc, 0) === 0);
    const pieces = [];
    let cp = 0;
    for (let i = 0; i < n && cp < limit; i++) {
      const stop = Math.min(u32(plc, 4 * (i + 1)), limit);
      check(stop > cp);
      const fc = u32(plc, 4 * (n + 1) + 8 * i + 2);
      const compressed = !!(fc & 0x40000000);
      const at = (fc & 0x3fffffff) / (compressed ? 2 : 1);
      const raw = part(word, at, (stop - cp) * (compressed ? 1 : 2));
      pieces.push((compressed ? latin : wide).decode(raw));
      cp = stop;
    }
    check(cp === limit);
    // Keep field results (e.g. a link label), never the field instructions.
    let hidden = 0;
    const fields = [], text = [];
    for (const token of pieces.join("").split(/([\x13-\x15])/)) {
      if (token === "\x13") { fields.push(true); hidden++; }
      else if (token === "\x14") {
        check(fields.length && fields[fields.length - 1]);
        fields[fields.length - 1] = false;
        hidden--;
      } else if (token === "\x15") {
        check(fields.length);
        if (fields.pop()) hidden--;
      } else if (!hidden) text.push(token);
    }
    check(!fields.length);
    return text.join("").replace(/\x07\x07/g, "\n").replace(/\x07/g, "\t")
      .replace(/[\r\v\f]/g, "\n").replace(/\x1e/g, "-").replace(/[\x00-\x08\x0e-\x1f]/g, "");
  }

  async function unpack(data, method, length) {
    check(length <= maxXml, "Word 正文太大，請只保留語氣相關的段落再匯入");
    if (method === 0) {
      check(data.length === length);
      return data;
    }
    check(method === 8);
    let inflate;
    try { inflate = new DecompressionStream("deflate-raw"); }
    catch { throw new WordError("這個瀏覽器無法解壓縮 Word 檔，請更新瀏覽器或貼上文字"); }
    const reader = new Blob([data]).stream().pipeThrough(inflate).getReader();
    const output = new Uint8Array(length);
    let offset = 0;
    try {
      for (;;) {
        const {value, done} = await reader.read();
        if (done) break;
        check(offset + value.length <= length);
        output.set(value, offset);
        offset += value.length;
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    check(offset === length);
    return output;
  }

  function crc32(bytes) {
    let crc = -1;
    for (const b of bytes) {
      crc ^= b;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (~crc) >>> 0;
  }

  // Read only the main XML part. Use ZIP central directory sizes for files
  // that store their data descriptors after the compressed content.
  async function mainXml(bytes) {
    let end = bytes.length - 22;
    const min = Math.max(0, end - 65535);
    while (end >= min && (u32(bytes, end) !== 0x06054b50 ||
        end + 22 + u16(bytes, end + 20) !== bytes.length)) end--;
    check(end >= min && u32(bytes, end + 4) === 0);
    const count = u16(bytes, end + 10);
    let p = u32(bytes, end + 16);
    check(p + u32(bytes, end + 12) === end && count === u16(bytes, end + 8));
    const name = new TextEncoder().encode("word/document.xml");
    const matches = at => name.every((v, i) => bytes[at + i] === v);
    let entry;
    for (let i = 0; i < count; i++) {
      check(u32(bytes, p) === 0x02014b50);
      const len = u16(bytes, p + 28);
      if (len === name.length && matches(p + 46)) {
        check(entry === undefined);
        entry = p;
      }
      p += 46 + len + u16(bytes, p + 30) + u16(bytes, p + 32);
    }
    check(p === end && entry !== undefined);
    const local = u32(bytes, entry + 42), method = u16(bytes, entry + 10);
    check(u32(bytes, local) === 0x04034b50 && method === u16(bytes, local + 8));
    check(!((u16(bytes, entry + 8) | u16(bytes, local + 6)) & 1), locked);
    check(u16(bytes, local + 26) === name.length && matches(local + 30));
    const at = local + 30 + name.length + u16(bytes, local + 28);
    const packed = part(bytes, at, u32(bytes, entry + 20));
    check(at + packed.length <= u32(bytes, end + 16));
    const xml = await unpack(packed, method, u32(bytes, entry + 24));
    check(crc32(xml) === u32(bytes, entry + 16));
    const encoding = xml[0] === 0xff ? "utf-16le" : xml[0] === 0xfe ? "utf-16be" : "utf-8";
    return new TextDecoder(encoding, {fatal: true}).decode(xml);
  }

  function xmlText(xml) {
    check(!/<!DOCTYPE|<!ENTITY/i.test(xml));
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    const root = doc.documentElement, ns = root.namespaceURI;
    check(root.localName === "document" && !doc.querySelector("parsererror"));
    check(ns === "http://schemas.openxmlformats.org/wordprocessingml/2006/main" ||
          ns === "http://purl.oclc.org/ooxml/wordprocessingml/main");
    const body = root.getElementsByTagNameNS(ns, "body")[0];
    check(body);
    const parts = [];
    function visit(el, depth) {
      check(depth < 128);
      if (el.namespaceURI !== ns) return;
      const tag = el.localName;
      switch (tag) {
        case "del": case "moveFrom": case "instrText": case "object":
        case "drawing": case "pict": case "txbxContent": return;
        case "t": parts.push(el.textContent); return;
        case "tab": parts.push("\t"); return;
        case "br": case "cr": parts.push("\n"); return;
        case "noBreakHyphen": parts.push("‑"); return;
      }
      for (let child = el.firstElementChild; child; child = child.nextElementSibling) visit(child, depth + 1);
      if (tag === "p") parts.push("\n");
      if (tag === "tc" || tag === "tr") {
        if (parts[parts.length - 1] === (tag === "tc" ? "\n" : "\t")) parts.pop();
        parts.push(tag === "tc" ? "\t" : "\n");
      }
    }
    visit(body, 0);
    return parts.join("");
  }

  async function readWord(file) {
    try {
      check(file.size <= maxFile, "Word 檔超過 2 MB，請先取出語氣相關的段落");
      const bytes = new Uint8Array(await file.arrayBuffer());
      check(bytes.length <= maxFile);
      let text;
      if (u32(bytes, 0) === 0xe011cfd0 && u32(bytes, 4) === 0xe11ab1a1) {
        text = docText(bytes);
      } else {
        check(u32(bytes, 0) === 0x04034b50);
        text = xmlText(await mainXml(bytes));
      }
      text = text.trim();
      check(text && !text.includes("\0"), "這份 Word 檔沒有可匯入的正文，請選擇含文字的檔案");
      return text;
    } catch (error) {
      if (error instanceof WordError) throw error;
      throw new WordError(invalid);
    }
  }
  // Only the request is budgeted. Keep the core, recent edits and up to seven
  // distinct topical excerpts in book order, without changing the saved text.
  function selectStyle(style, query, limit = 8000) {
    const n = style.length;
    if (n <= limit) return style;
    const width = Math.min(600, Math.floor((limit - 8) * 0.55));
    const padding = Math.floor(width / 20);
    const maxHits = Math.min(7, Math.max(1, Math.floor((limit - 2) * 0.6 / (width + 2))));
    const freq = new Map(), blocks = [], ranges = [], phrases = new Set(), words = new Set();
    const recent = String(query || "").slice(-320).toLowerCase();
    for (const word of recent.match(/[a-z0-9]+|[\u3400-\u9fff]{2,}/g) || []) {
      if (/^[a-z0-9]/.test(word)) words.add(word);
      else for (const size of [2, 3, 4, 8]) {
        for (let i = 0; i + size <= word.length; i++) phrases.add(word.slice(i, i + size));
      }
    }
    // A long player message can contain over a thousand phrases. Index its
    // first pairs once so a long book does not need one full scan per phrase.
    const pairs = new Set();
    const pair = (s,i) => s.charCodeAt(i)*65536 + s.charCodeAt(i+1);
    if (phrases.size > 64) {
      for (const term of phrases) if (term.length === 2) pairs.add(pair(term,0));
    }
    // Overlap protects matches on block boundaries even in unbroken prose.
    for (let i = 0; (phrases.size || words.size) && i < n; i += width - padding * 4) {
      const text = style.slice(i, i + width - padding * 2), hits = new Set();
      if (pairs.size) {
        for (let j = 0; j + 1 < text.length; j++) {
          if (!pairs.has(pair(text,j))) continue;
          hits.add(text.slice(j,j+2));
          for (const size of [3,4,8]) {
            if (j + size > text.length) break;
            const term = text.slice(j,j+size);
            if (!phrases.has(term)) break;
            hits.add(term);
          }
        }
      } else {
        for (const term of phrases) if (text.includes(term)) hits.add(term);
      }
      if (words.size) {
        for (const word of text.toLowerCase().match(/[a-z0-9]+/g) || []) {
          if (words.has(word)) hits.add(word);
        }
      }
      if (!hits.size) continue;
      blocks.push({i, hits});
      for (const term of hits) freq.set(term, (freq.get(term) || 0) + 1);
    }
    // Rare phrases beat generic chatter. Count a shared cue only once so
    // repeated boilerplate cannot fill every slot.
    while (freq.size && ranges.length < maxHits) {
      let best, top = 0;
      for (const block of blocks) {
        let score = 0;
        for (const term of block.hits) {
          if (freq.has(term)) score += Math.min(8, term.length) ** 2 / freq.get(term);
        }
        if (score > 0 && score >= top) { top = score; best = block; }
      }
      if (!best) break;
      ranges.push([Math.max(0, best.i - padding), Math.min(n, best.i + width - padding)]);
      for (const term of best.hits) freq.delete(term);
    }
    const edge = Math.floor((limit - 2 - ranges.length * (width + 2)) / 2);
    ranges.push([0, edge], [n - edge, n]);
    const merged = [];
    for (const range of ranges.sort((a, b) => a[0] - b[0])) {
      const prev = merged.at(-1);
      if (prev && prev[1] >= range[0]) prev[1] = Math.max(prev[1], range[1]);
      else merged.push(range);
    }
    const segmenter = typeof Intl.Segmenter === "function" && new Intl.Segmenter();
    function cut(pos, start) {
      if (!pos || pos === n) return pos;
      if (!segmenter) return /[\uDC00-\uDFFF]/.test(style[pos]) ? pos + (start ? 1 : -1) : pos;
      const offset = Math.max(0, pos - 64);
      const part = segmenter.segment(style.slice(offset, pos + 64)).containing(pos - offset);
      const left = offset + part.index;
      return start && left < pos ? left + part.segment.length : left;
    }
    return merged.map(([a, b]) => style.slice(cut(a, true), cut(b, false))).join("\n\n");
  }

  function entries(source,fileName=""){
    const text=source.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n").trim();
    if(!text||text.includes("\0"))throw Error("請選擇有文字內容的世界書");
    if(!/\.json$/i.test(fileName)&&!/^\{\s*"|^\[\s*[{"\]]/.test(text))return [{text}];
    let data;
    try{data=JSON.parse(text)}catch{throw Error("世界書 JSON 格式有誤，請檢查檔案")}
    const rows=Array.isArray(data)?data:data?.entries??data?.character_book?.entries??
      data?.data?.character_book?.entries??data?.world_info?.entries??data?.worldbook?.entries;
    if(!rows||typeof rows!=="object")throw Error("找不到世界書條目，請匯入含 entries 的 JSON 或純文字檔");
    const entries=[];
    for(const item of Object.values(rows)){
      if(!item||item.enabled===false||item.enable===false||item.disable||item.disabled)continue;
      const value=typeof item==="string"?item:item.content??item.text;
      if(typeof value!=="string"||!value.trim())continue;
      entries.push({text:value.trim()});
    }
    if(!entries.length)throw Error("沒有可匯入的文字，請確認世界書條目已啟用");
    return entries;
  }
  // Read text only. Names, comments and disabled rows are not sent to a model.
  async function readFile(file){
    if(file.size>maxFile)throw Error("單一檔案上限為 2 MB，請分成幾份上傳");
    if(!/\.(json|txt|md|markdown|docx?)$/i.test(file.name))throw Error("請選擇 DOC、DOCX、JSON、TXT 或 MD 檔案");
    const source=/\.docx?$/i.test(file.name)?await readWord(file):await file.text();
    return entries(source,file.name).map(e=>e.text).join("\n\n");
  }
  // Let every active book contribute, even if a long file precedes it.
  // Short books release their unused share to longer ones. Preserve file order.
  function selectBooks(texts,query){
    const total=texts.reduce((n,s)=>n+s.length+2,-2);
    if(total<=8000)return texts.join("\n\n");
    if(texts.length===1)return selectStyle(texts[0],query);
    const result=[];
    let remaining=8000-2*(texts.length-1);
    // For hundreds of files, use one relevance search instead of tiny fragments.
    if(remaining<80*texts.length)return selectStyle(texts.join("\n\n"),query);
    const order=texts.map((_,i)=>i).sort((a,b)=>texts[a].length-texts[b].length);
    for(const [position,i] of order.entries()){
      const limit=Math.floor(remaining/(texts.length-position));
      result[i]=selectStyle(texts[i],query,limit);
      remaining-=result[i].length;
    }
    return result.join("\n\n");
  }
  globalThis.LineWorldBook = {readWord, selectStyle, entries, readFile, selectBooks};
})();
