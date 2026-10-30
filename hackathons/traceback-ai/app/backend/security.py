"""Password hashing with the standard library. Used by db/seed.py and the backend."""
import hashlib, hmac, os

# shortcut: below OWASP's 600,000 because Render's free plan has a tenth of a CPU and hashes on every login and reseed; raise it on real hosting.
ITERATIONS = 200_000


def _derive(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), ITERATIONS).hex()


def hash_password(password):
    """Return (password_hash, salt) as hex strings, for users.password_hash and users.salt."""
    salt = os.urandom(16).hex()
    return _derive(password, salt), salt


def verify_password(password, password_hash, salt):
    # compare_digest takes the same time wherever the strings differ, so timing leaks nothing.
    return hmac.compare_digest(_derive(password, salt), password_hash)
