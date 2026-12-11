/**
 * MadenciHome Güvenli Belge Kasası — İstemci Tarafı Şifreleme (Web Crypto API)
 * Belgeler tarayıcıda PBKDF2 + AES-GCM (256-bit) ile şifrelenir;
 * düz metin veri asla sunucuya veya yerel depolamaya açık yazılmaz.
 */

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export interface EncryptedBlob {
  encrypted_payload: string;
  salt: string;
  iv: string;
}

export async function encryptSecretText(plainText: string, pin: string): Promise<EncryptedBlob> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(pin, salt);
  const encoded = new TextEncoder().encode(plainText);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  return {
    encrypted_payload: toBase64(new Uint8Array(cipherBuffer)),
    salt: toBase64(salt),
    iv: toBase64(iv),
  };
}

export async function decryptSecretText(blob: EncryptedBlob, pin: string): Promise<string | null> {
  try {
    const salt = fromBase64(blob.salt);
    const iv = fromBase64(blob.iv);
    const cipherBytes = fromBase64(blob.encrypted_payload);
    const key = await deriveKey(pin, salt);
    const plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      cipherBytes as unknown as BufferSource
    );
    return new TextDecoder().decode(plainBuffer);
  } catch {
    return null;
  }
}
