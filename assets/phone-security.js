// Local game screen lock. The system authenticator owns the private key and biometric check.
(() => {
  "use strict";
  const game = document.currentScript.dataset.game;
  if (!["1128","1206"].includes(game)) return;
  const prefix = "phone-security-" + game + "-v1-";
  const encoder = new TextEncoder();
  const bytes = s => encoder.encode(s);
  const random = length => crypto.getRandomValues(new Uint8Array(length));
  const b64 = data => btoa(String.fromCharCode(...new Uint8Array(data))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const parse = s => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c=>c.charCodeAt(0));
  // Use the device store, not the story-specific storage adapter.
  function load(field) {
    const s = window.localStorage.getItem(prefix+field);
    return s===null ? null : JSON.parse(s);
  }
  function save(field, value) {
    try {
      if (value===null) window.localStorage.removeItem(prefix+field);
      else window.localStorage.setItem(prefix+field,JSON.stringify(value));
    } catch { throw Error("無法儲存，請確認本機儲存空間。"); }
  }
  function length() {
    try { return load("pin")?.length === 6 ? 6 : 4; } catch { return 4; }
  }
  async function derive(code, salt) {
    const base=await crypto.subtle.importKey("raw",bytes(code),"PBKDF2",false,["deriveBits"]);
    return b64(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:parse(salt),iterations:600000},base,256));
  }
  async function verify(code) {
    if(typeof code!=="string" || !/^(?:\d{4}|\d{6})$/.test(code))return false;
    const stored = load("pin");
    if (stored === null) return code === game;
    if (!stored.salt || !stored.digest || code.length!==stored.length) return false;
    return await derive(code,stored.salt) === stored.digest && load("pin")?.digest===stored.digest;
  }
  async function change(oldCode,newCode) {
    if (typeof newCode!=="string" || !/^(?:\d{4}|\d{6})$/.test(newCode)) throw Error("請使用 4 或 6 位數字密碼。");
    if (!window.crypto?.subtle) throw Error("請使用安全連線更改密碼。");
    const before=load("pin")?.digest;
    if(!await verify(oldCode)) throw Error("原密碼不正確。");
    const salt=b64(random(16)), digest=await derive(newCode,salt);
    if(load("pin")?.digest!==before) throw Error("密碼已變更，請重新進入設定。");
    save("pin",{length:newCode.length,salt,digest});
    return true;
  }
  function configured(){
    try { const f=load("key");return !!(f?.id && f?.spki && f.host===location.hostname); } catch {return false}
  }
  function enabled(){
    try {return configured() && !load("key").paused} catch {return false}
  }
  function pause(paused){
    if(!configured())throw Error("請先設定面容 ID。");
    save("key",{...load("key"),paused:!!paused});
  }
  async function available(){
    try {
      return !!(isSecureContext && crypto.subtle && navigator.credentials?.create && navigator.credentials?.get &&
        window.PublicKeyCredential && window.AuthenticatorAttestationResponse?.prototype?.getPublicKey &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch {return false}
  }
  const digest = async data => new Uint8Array(await crypto.subtle.digest("SHA-256",data));
  async function check(response, type, challenge) {
    const data=JSON.parse(new TextDecoder().decode(response.clientDataJSON));
    if(data.type!==type || data.challenge!==b64(challenge) || data.origin!==location.origin || data.crossOrigin)throw Error();
    const auth=new Uint8Array(type==="webauthn.create" ? response.getAuthenticatorData() : response.authenticatorData);
    const expected=await digest(bytes(location.hostname));
    if(auth.length<37 || (auth[32]&5)!==5 || !expected.every((v,i)=>auth[i]===v))throw Error();
    return auth;
  }
  async function enable(signal) {
    const challenge=random(32),user=b64(random(16));
    let info;
    try {
      const credential=await navigator.credentials.create({signal,publicKey:{
        challenge,timeout:60000,attestation:"none",
        rp:{name:game+" · 手機解鎖",id:location.hostname},
        user:{id:parse(user),name:game+" · "+user.slice(0,5),displayName:game+" · 鎖定螢幕"},
        pubKeyCredParams:[{type:"public-key",alg:-7}],
        authenticatorSelection:{authenticatorAttachment:"platform",residentKey:"required",requireResidentKey:true,userVerification:"required"}
      }});
      if(!credential || credential.type!=="public-key" || credential.authenticatorAttachment==="cross-platform")throw Error();
      const r=credential.response;
      await check(r,"webauthn.create",challenge);
      const publicKey=r.getPublicKey();
      if(!publicKey || r.getPublicKeyAlgorithm()!==-7)throw Error();
      await crypto.subtle.importKey("spki",publicKey,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
      info={id:b64(credential.rawId),spki:b64(publicKey),host:location.hostname,user};
    }catch(e){
      if(e?.name==="NotAllowedError" || signal?.aborted)throw Error("未完成裝置驗證，仍可用遊戲密碼解鎖。");
      throw Error("無法設定通行密鑰，請確認裝置支援並已開啟螢幕鎖定。");
    }
    if(signal?.aborted)throw Error("已取消設定。");
    save("key",info);
    return true;
  }
  // WebAuthn ES256 signatures use ASN.1 DER. Web Crypto accepts two 32-byte unsigned integers.
  function signature(value){
    const der=new Uint8Array(value),raw=new Uint8Array(64);
    if(der[0]!==48||der[1]!==der.length-2||der.length>72)throw Error();
    let at=2;
    for(const end of [32,64]){
      if(der[at++]!==2)throw Error();
      const n=der[at++];
      if(!n || n>33 || at+n>der.length || der[at]&128)throw Error();
      const pad=der[at]===0 && n>1 ? 1 : 0;
      if(n-pad>32 || pad && !(der[at+1]&128))throw Error();
      raw.set(der.subarray(at+pad,at+n),end-n+pad);
      at+=n;
    }
    if(at!==der.length)throw Error();
    return raw;
  }
  async function authenticate(signal){
    try {
      if(!enabled() || signal?.aborted)return false;
      const f=load("key"),challenge=random(32);
      const assertion=await navigator.credentials.get({signal,publicKey:{
        rpId:location.hostname,challenge,userVerification:"required",timeout:60000,
        allowCredentials:[{type:"public-key",id:parse(f.id),transports:["internal"]}]
      }});
      if(!assertion || assertion.type!=="public-key" || assertion.authenticatorAttachment==="cross-platform" || b64(assertion.rawId)!==f.id)return false;
      const r=assertion.response;
      if(r.userHandle && r.userHandle.byteLength && b64(r.userHandle)!==f.user)return false;
      const auth=await check(r,"webauthn.get",challenge);
      const data=new Uint8Array(auth.length+32);
      data.set(auth);data.set(await digest(r.clientDataJSON),auth.length);
      const key=await crypto.subtle.importKey("spki",parse(f.spki),{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
      const ok=await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,signature(r.signature),data);
      return ok && enabled() && !signal?.aborted && load("key")?.id===f.id;
    } catch {return false}
  }
  window.PhoneSecurity=Object.freeze({length,verify,change,configured,pause,enabled,available,enable,disable:()=>save("key",null),authenticate});
})();
