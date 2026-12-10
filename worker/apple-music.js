const APPLE_MUSIC_ORIGIN = "https://zzymumu.github.io";
let cachedAppleMusicToken = "";
let cachedAppleMusicTokenExpiresAt = 0;
function appleMusicBase64Url(bytes){let binary="";const view=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);for(let i=0;i<view.length;i++)binary+=String.fromCharCode(view[i]);return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");}
function appleMusicEncodeJson(value){return appleMusicBase64Url(new TextEncoder().encode(JSON.stringify(value)));}
function appleMusicPrivateKeyBytes(pem){const base64=String(pem||"").replace(/-----BEGIN PRIVATE KEY-----/g,"").replace(/-----END PRIVATE KEY-----/g,"").replace(/\s+/g,"");if(!base64)throw new Error("Missing Apple Music private key");const binary=atob(base64),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes;}
export async function createAppleMusicDeveloperToken(env){
  const teamId=String(env&&env.APPLE_MUSIC_TEAM_ID||"").trim(),keyId=String(env&&env.APPLE_MUSIC_KEY_ID||"").trim(),privateKeyPem=String(env&&env.APPLE_MUSIC_PRIVATE_KEY||"").trim();
  if(!teamId||!keyId||!privateKeyPem)return null;
  const now=Math.floor(Date.now()/1000);
  if(cachedAppleMusicToken&&cachedAppleMusicTokenExpiresAt>now+300)return{developerToken:cachedAppleMusicToken,expiresAt:cachedAppleMusicTokenExpiresAt*1000};
  const header={alg:"ES256",kid:keyId,typ:"JWT"},payload={iss:teamId,iat:now,exp:now+60*60*24*7,origin:[APPLE_MUSIC_ORIGIN]};
  const signingInput=appleMusicEncodeJson(header)+"."+appleMusicEncodeJson(payload);
  const privateKey=await crypto.subtle.importKey("pkcs8",appleMusicPrivateKeyBytes(privateKeyPem),{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
  const signature=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},privateKey,new TextEncoder().encode(signingInput));
  cachedAppleMusicToken=signingInput+"."+appleMusicBase64Url(signature);cachedAppleMusicTokenExpiresAt=payload.exp;
  return{developerToken:cachedAppleMusicToken,expiresAt:cachedAppleMusicTokenExpiresAt*1000};
}
