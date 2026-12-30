// 웹 푸시 보내기. 내용은 받는 휴대폰만 풀 수 있게 잠근다(RFC 8291, 8188, 8292).
const te = new TextEncoder();
export const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const join = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt: Uint8Array, key: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey("raw", key, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
const EC = { name: "ECDH", namedCurve: "P-256" };

export async function seal(text: string, p256dh: string, auth: string, pair?: CryptoKeyPair, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const mine = pair ?? await crypto.subtle.generateKey(EC, true, ["deriveBits"]) as CryptoKeyPair, ua = un64(p256dh);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", mine.publicKey));
  const their = await crypto.subtle.importKey("raw", ua, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: their }, mine.privateKey, 256));
  const ikm = await hkdf(un64(auth), shared, join(te.encode("WebPush: info\0"), ua, pub), 32);
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, join(te.encode(text), Uint8Array.of(2))));
  return join(salt, Uint8Array.of(0, 0, 16, 0, pub.length), pub, body);
}
/** 보내는 곳이 우리임을 증명하는 서명 */
export async function sign(endpoint: string, jwk: JsonWebKey, subject: string) {
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claim = b64(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(`${head}.${claim}`));
  return `vapid t=${head}.${claim}.${b64(sig)}, k=${b64(join(Uint8Array.of(4), un64(jwk.x!), un64(jwk.y!)))}`;
}
