from cryptography.hazmat.primitives.asymmetric import ec, x25519, ed25519
from cryptography.hazmat.primitives import hashes

signing_key = ec.generate_private_key(ec.SECP256K1())
exchange_key = x25519.X25519PrivateKey.generate()
device_key = ed25519.Ed25519PrivateKey.generate()

def sign(tx: bytes) -> bytes:
    return signing_key.sign(tx, ec.ECDSA(hashes.SHA256()))
