import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });

export function wrapKey(sessionKey: Buffer) {
  return crypto.publicEncrypt({ key: publicKey, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING }, sessionKey);
}
export function agree(peer: Buffer) {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  return ecdh.computeSecret(peer);
}
export const sign = (claims: object) => jwt.sign(claims, privateKey, { algorithm: 'RS256' });
export const etag = (body: string) => crypto.createHash('md5').update(body).digest('hex');
export const legacy = (body: string) => crypto.createHash('sha1').update(body).digest('hex'); // quantrich:ignore
