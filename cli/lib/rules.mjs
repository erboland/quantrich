// Quant.rich repo rules. Each rule: what we look for, why it matters, what replaces it.
//
// risk:
//   harvest  – key exchange / public-key encryption. Data protected by it today can be recorded
//              now and decrypted by a future quantum computer. Migrate first.
//   forge    – digital signatures. Forgeable only once a quantum computer exists. Migrate second.
//   weak     – broken or deprecated today, no quantum computer needed.
//   secret   – private key material committed to the repository.
//   pq       – post-quantum algorithm already in use (good news; shown in the inventory).
const CODE = ['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'go', 'java', 'kt', 'kts', 'scala', 'rs', 'cs', 'rb', 'php', 'swift', 'c', 'h', 'cc', 'cpp', 'hpp', 'm', 'sol', 'dart', 'ex', 'exs'];
const CONF = ['conf', 'cfg', 'cnf', 'ini', 'yaml', 'yml', 'toml', 'json', 'tf', 'hcl', 'env', 'properties', 'xml', 'sh', 'bash', 'zsh', 'dockerfile', 'config', 'nginx', 'tpl', 'j2'];
const ANY = null;

const KEM = 'ML-KEM-768 (FIPS 203)';
const DSA = 'ML-DSA-65 (FIPS 204)';

export const RULES = [
  // ---------------- harvest: RSA encryption / key transport ----------------
  { id: 'rsa-encrypt', risk: 'harvest', algorithm: 'RSA', primitive: 'pke', title: 'RSA encryption / key transport', fix: KEM, exts: CODE,
    re: /\b(publicEncrypt|privateDecrypt|RSA-OAEP(?:-256)?|RSA1_5|RSAES-PKCS1|EncryptOAEP|DecryptOAEP|EncryptPKCS1v15|DecryptPKCS1v15|padding\.OAEP|PKCS1_OAEP|openssl_public_encrypt|openssl_private_decrypt|RSAEncryptionPadding|Cipher\.getInstance\(\s*"RSA[^"]*"|rsa_oaep|Oaep::new|Pkcs1v15Encrypt)\b/ },
  // ---------------- harvest: (EC)DH key agreement ----------------
  { id: 'ecdh', risk: 'harvest', algorithm: 'ECDH', primitive: 'key-agree', title: 'Elliptic-curve Diffie-Hellman key agreement', fix: KEM, exts: CODE,
    re: /\b(createECDH|ECDiffieHellman\w*|KeyAgreement\.getInstance\(\s*"(?:ECDH|X25519|XDH)"|ec\.ECDH\b|ecdh\.(?:P256|P384|P521|X25519)\(|crypto\/ecdh|name:\s*['"]ECDH['"]|ECDH-ES(?:\+A\d+KW)?|EphemeralSecret|agreement::(?:X25519|ECDH_P256|ECDH_P384)|SecKeyCopyKeyExchangeResult|P256\.KeyAgreement|Curve25519\.KeyAgreement)/ },
  { id: 'x25519', risk: 'harvest', algorithm: 'X25519', primitive: 'key-agree', title: 'X25519 key agreement', fix: KEM, exts: CODE,
    re: /\b(X25519PrivateKey|X25519PublicKey|x25519_dalek|curve25519\.(?:X25519|ScalarMult|ScalarBaseMult)|crypto_scalarmult|crypto_box(?:_seal|_easy|_keypair)?\b|nacl\.box|generateKeyPair(?:Sync)?\(\s*['"]x25519['"]|['"]X25519['"]\s*[,)\]}])/ },
  { id: 'dh', risk: 'harvest', algorithm: 'Diffie-Hellman', primitive: 'key-agree', title: 'Finite-field Diffie-Hellman', fix: KEM, exts: CODE,
    re: /\b(createDiffieHellman(?:Group)?|getDiffieHellman|dh\.generate_parameters|DHParameterSpec|KeyAgreement\.getInstance\(\s*"(?:DH|DiffieHellman)"|KeyPairGenerator\.getInstance\(\s*"(?:DH|DiffieHellman)"|DH_generate_key|OpenSSL::PKey::DH)\b/ },
  // ---------------- harvest: transport configuration ----------------
  { id: 'tls-classical-groups', risk: 'harvest', algorithm: 'ECDHE (TLS)', primitive: 'key-agree', title: 'TLS key-exchange groups without a post-quantum hybrid', fix: 'add X25519MLKEM768 first in the group list', exts: ANY,
    re: /\b(ssl_ecdh_curve|ssl-ecdh-curve|SSLOpenSSLConfCmd\s+(?:Groups|Curves)|ecdhCurve\s*[:=]|CurvePreferences\s*:|curves\s+|Groups\s*=)\s*[^\n]*?\b(X25519|x25519|prime256v1|secp256r1|secp384r1|P-256|P-384|CurveP256|CurveP384)\b/, unless: /MLKEM|mlkem|Kyber|kyber/ },
  { id: 'ssh-kex', risk: 'harvest', algorithm: 'SSH key exchange', primitive: 'key-agree', title: 'SSH KexAlgorithms without a post-quantum hybrid', fix: 'mlkem768x25519-sha256 or sntrup761x25519-sha512 first', exts: ANY,
    re: /^\s*KexAlgorithms\s+[^\n]+/m, unless: /mlkem|sntrup/ },
  { id: 'tls-rsa-kx', risk: 'harvest', algorithm: 'RSA key exchange (TLS)', primitive: 'pke', title: 'TLS cipher list allows RSA key exchange (no forward secrecy)', fix: 'ECDHE-only suites, then X25519MLKEM768', exts: ANY,
    re: /\b(ssl_ciphers|SSLCipherSuite|ciphers\s*[:=])\s*[^\n]*?(?:^|[:'"\s])(AES(?:128|256)-(?:GCM-)?SHA(?:256|384)?|DES-CBC3-SHA|RC4-SHA)(?=[:'"\s;]|$)/m },
  // ---------------- forge: signatures ----------------
  { id: 'rsa-sign', risk: 'forge', algorithm: 'RSA signature', primitive: 'signature', title: 'RSA signatures', fix: DSA, exts: CODE.concat(CONF),
    re: /\b(RS256|RS384|RS512|PS256|PS384|PS512|RSASSA-PKCS1-v1_5|RSA-PSS|RSASSA-PSS|SHA(?:1|256|384|512)with(?:RSA|RSAandMGF1)|SignPKCS1v15|SignPSS|VerifyPKCS1v15|VerifyPSS|PKCS1_v1_5\.new|pkcs1_15\.new|padding\.PSS|RSASignaturePadding|RSA_PKCS1_SHA256|RSA_PSS_SHA256|sha256WithRSAEncryption|rsa-sha2-256|rsa-sha2-512)\b/ },
  { id: 'ecdsa', risk: 'forge', algorithm: 'ECDSA', primitive: 'signature', title: 'ECDSA signatures', fix: DSA, exts: CODE.concat(CONF),
    re: /\b(ES256K?|ES384|ES512|ECDSA\w*|ecdsa\.(?:Sign|Verify|GenerateKey|SignASN1|VerifyASN1)|SHA(?:1|256|384|512)withECDSA|ecdsa-with-SHA\d+|ECDsa\.Create|ecrecover|secp256k1\.(?:sign|verify|recover)\w*|SigningKey::random|ecdsa-sha2-nistp\d+)\b/ },
  { id: 'eddsa', risk: 'forge', algorithm: 'Ed25519', primitive: 'signature', title: 'Ed25519 / EdDSA signatures', fix: DSA, exts: CODE.concat(CONF),
    re: /\b(EdDSA|Ed25519(?:PrivateKey|PublicKey|Signer|Verifier)?|ed25519\.(?:Sign|Verify|GenerateKey|NewKeyFromSeed)|ed25519_dalek|nacl\.sign|crypto_sign(?:_detached|_keypair)?|generateKeyPair(?:Sync)?\(\s*['"]ed25519['"]|ssh-ed25519)\b/ },
  { id: 'dsa', risk: 'forge', algorithm: 'DSA', primitive: 'signature', title: 'DSA signatures', fix: DSA, exts: CODE,
    re: /\b(KeyPairGenerator\.getInstance\(\s*"DSA"|SHA\d+withDSA|dsa\.generate_private_key|DSA\.generate|OpenSSL::PKey::DSA|ssh-dss)\b/ },
  // ---------------- key generation (either risk; counted as forge unless used for encryption) ----------------
  { id: 'rsa-keygen', risk: 'forge', algorithm: 'RSA', primitive: 'keygen', title: 'RSA key generation', fix: "ML-DSA-65 to sign, ML-KEM-768 to encrypt", exts: CODE.concat(['sh', 'bash', 'yml', 'yaml', 'dockerfile', 'tf']),
    re: /(generateKeyPair(?:Sync)?\(\s*['"]rsa(?:-pss)?['"]|rsa\.generate_private_key|RSA\.generate\(|rsa\.GenerateKey|rsa\.GenerateMultiPrimeKey|KeyPairGenerator\.getInstance\(\s*"RSA"|RSA\.Create\(|new RSACryptoServiceProvider|RsaPrivateKey::new|OpenSSL::PKey::RSA\.(?:new|generate)|openssl_pkey_new|openssl\s+genrsa|openssl\s+req\b[^\n]*-newkey\s+rsa|ssh-keygen\b[^\n]*-t\s+rsa|pki\.rsa\.generateKeyPair|new NodeRSA|algorithm\s*=\s*"RSA")/ },
  { id: 'ec-keygen', risk: 'forge', algorithm: 'Elliptic curve', primitive: 'keygen', title: 'Elliptic-curve key generation', fix: "ML-DSA-65 to sign, ML-KEM-768 for key agreement", exts: CODE.concat(['sh', 'bash', 'yml', 'yaml', 'dockerfile', 'tf']),
    re: /(generateKeyPair(?:Sync)?\(\s*['"]ec['"]|ec\.generate_private_key|ECC\.generate\(|elliptic\.P(?:224|256|384|521)\(\)|KeyPairGenerator\.getInstance\(\s*"EC"|ECGenParameterSpec|new EC\(\s*['"](?:secp256k1|p256|p384|ed25519)['"]|OpenSSL::PKey::EC\.(?:new|generate)|openssl\s+ecparam|ssh-keygen\b[^\n]*-t\s+ecdsa|namedCurve\s*:\s*['"](?:P-256|P-384|P-521|prime256v1|secp256k1)['"]|algorithm\s*=\s*"ECDSA")/ },
  // ---------------- weak today ----------------
  { id: 'weak-hash', risk: 'weak', algorithm: 'MD5 / SHA-1', primitive: 'hash', title: 'Broken hash function', fix: 'SHA-256 or SHA-3', exts: CODE,
    re: /(createHash\(\s*['"](?:md5|sha1)['"]|hashlib\.(?:md5|sha1)\(|\bmd5\.(?:New|Sum)\(|\bsha1\.(?:New|Sum)\(|MessageDigest\.getInstance\(\s*"(?:MD5|SHA-?1)"|\bMD5\.Create\(|\bSHA1\.Create\(|Digest::(?:MD5|SHA1)\b|\bCC_MD5\(|\bCC_SHA1\()/ },
  { id: 'weak-cipher', risk: 'weak', algorithm: 'DES / 3DES / RC4', primitive: 'block-cipher', title: 'Broken or deprecated cipher', fix: 'AES-256-GCM or ChaCha20-Poly1305', exts: CODE.concat(CONF),
    re: /(createCipher(?:iv)?\(\s*['"](?:des|des-ede3|rc4|bf)[^'"]*['"]|Cipher\.getInstance\(\s*"(?:DES|DESede|RC4|ARCFOUR|Blowfish)[^"]*"|\bDES\.new\(|\bDES3\.new\(|\bARC4\.new\(|des\.NewCipher|des\.NewTripleDESCipher|rc4\.NewCipher|TripleDES\.Create|\bDES-CBC3-SHA\b|\bRC4-(?:SHA|MD5)\b)/ },
  { id: 'old-tls', risk: 'weak', algorithm: 'TLS 1.0 / 1.1', primitive: 'protocol', title: 'Obsolete TLS version enabled', fix: 'TLS 1.3 (required for post-quantum key exchange)', exts: ANY,
    re: /(ssl_protocols\s+[^;\n]*\bTLSv1(?:\.1)?\b(?!\.[23])|SSLProtocol\s+[^\n]*\+TLSv1(?:\.1)?\b(?!\.[23])|MinVersion\s*:\s*tls\.VersionTLS1[01]\b|minVersion\s*:\s*['"]TLSv1(?:\.1)?['"]|ssl\.PROTOCOL_TLSv1(?:_1)?\b|TLSv1_method|SecurityProtocolType\.Tls(?:11)?\b)/ },
  // ---------------- committed key material ----------------
  { id: 'private-key', risk: 'secret', algorithm: 'Private key', primitive: 'key', title: 'Private key committed to the repository', fix: 'remove from history, rotate, load from a secret manager', exts: ANY,
    re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/ },
  // ---------------- post-quantum already in use ----------------
  { id: 'pq-kem', risk: 'pq', algorithm: 'ML-KEM', primitive: 'kem', title: 'Post-quantum key encapsulation in use', fix: '', exts: ANY,
    re: /\b(ML-?KEM-?(?:512|768|1024)?|mlkem(?:512|768|1024)?|X25519MLKEM768|SecP256r1MLKEM768|X25519Kyber768|Kyber(?:512|768|1024)|sntrup761|mlkem768x25519)\b/i },
  { id: 'pq-sig', risk: 'pq', algorithm: 'ML-DSA / SLH-DSA', primitive: 'signature', title: 'Post-quantum signatures in use', fix: '', exts: ANY,
    re: /\b(ML-?DSA-?(?:44|65|87)?|mldsa(?:44|65|87)|SLH-?DSA|Dilithium[235]?|SPHINCS\+?|Falcon-?(?:512|1024))\b/i },
];

// Crypto libraries worth listing in the inventory even without a matched call site.
export const LIBRARIES = {
  'package.json': ['jsonwebtoken', 'jose', 'node-rsa', 'node-forge', 'elliptic', 'tweetnacl', 'libsodium-wrappers', 'crypto-js', 'bcrypt', 'secp256k1', '@noble/curves', '@noble/secp256k1', '@noble/ed25519', '@noble/post-quantum', 'ethers', 'web3', 'openpgp', 'ssh2'],
  'requirements.txt': ['cryptography', 'pycryptodome', 'pycryptodomex', 'pyjwt', 'rsa', 'ecdsa', 'pynacl', 'paramiko', 'pyopenssl', 'python-jose', 'authlib', 'liboqs-python', 'pqcrypto'],
  'pyproject.toml': ['cryptography', 'pycryptodome', 'pyjwt', 'ecdsa', 'pynacl', 'paramiko', 'python-jose', 'authlib'],
  'go.mod': ['golang.org/x/crypto', 'github.com/golang-jwt/jwt', 'github.com/cloudflare/circl', 'github.com/open-quantum-safe/liboqs-go'],
  'Cargo.toml': ['rsa', 'p256', 'k256', 'ed25519-dalek', 'x25519-dalek', 'ring', 'rustls', 'openssl', 'jsonwebtoken', 'ml-kem', 'ml-dsa', 'pqcrypto', 'oqs'],
  'pom.xml': ['bcprov', 'bcpkix', 'jjwt', 'nimbus-jose-jwt'],
  'build.gradle': ['bcprov', 'bcpkix', 'jjwt', 'nimbus-jose-jwt'],
  'Gemfile': ['jwt', 'rbnacl', 'ed25519', 'net-ssh'],
  'composer.json': ['firebase/php-jwt', 'phpseclib/phpseclib', 'paragonie/sodium_compat'],
};

export const RISK_META = {
  secret: { label: 'Private keys in the repository', severity: 'critical', sarif: 'error', order: 0 },
  harvest: { label: 'Key exchange and encryption (harvestable today)', severity: 'high', sarif: 'error', order: 1 },
  weak: { label: 'Broken today (no quantum computer needed)', severity: 'high', sarif: 'warning', order: 2 },
  forge: { label: 'Signatures and keys (forgeable on Q-day)', severity: 'medium', sarif: 'warning', order: 3 },
  pq: { label: 'Post-quantum already in use', severity: 'none', sarif: 'note', order: 4 },
};
