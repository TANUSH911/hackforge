"""All AI calls go through ask_json(). Order: demo cache -> Claude or Gemini (15s timeout, 1 retry) -> None.
On None the caller must fall back honestly (manual choice / "couldn't check automatically"),
never invent a result.

Env (read on every call, so main.py can load .env first): ANTHROPIC_API_KEY + CLAUDE_MODEL (paid, console.anthropic.com),
or GEMINI_API_KEY + GEMINI_MODEL (free at aistudio.google.com). If both keys are set, Claude is used.
"""
import hashlib, json, logging, os, sqlite3, time

DEFAULT_MODEL = "gemini-3.5-flash-lite"
CLAUDE_DEFAULT_MODEL = "claude-haiku-5-5"
log = logging.getLogger("traceback.ai")
COOL_OFF_SECONDS = 60
_skip_until = 0  # after a failure, don't make the next users wait 30 s for the same failure


def cache_key(kind, inputs):
    """inputs: list of bytes (text.encode() or raw image bytes)."""
    return hashlib.sha256(kind.encode() + b"".join(inputs)).hexdigest()


def _mime(b):
    return "image/png" if b[:4] == b"\x89PNG" else "image/webp" if b[8:12] == b"WEBP" else "image/jpeg"


def _call_gemini(key, prompt, texts, images):
    from google import genai
    from google.genai import types
    client = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=15000))  # ms
    # The prompt goes first: the texts end with "everything after this line is quoted data".
    parts = [prompt] + [types.Part.from_bytes(data=b, mime_type=_mime(b)) for b in images] + texts
    r = client.models.generate_content(
        model=os.environ.get("GEMINI_MODEL", DEFAULT_MODEL), contents=parts,
        config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0))
    return json.loads(r.text)


def _call_claude(key, prompt, texts, images):
    import anthropic, base64
    client = anthropic.Anthropic(api_key=key, timeout=15.0, max_retries=0)  # _gemini() below already retries once
    # Same order as Gemini: prompt, photos, then the quoted texts.
    content = [{"type": "text", "text": prompt}]
    content += [{"type": "image", "source": {"type": "base64", "media_type": _mime(b),
                                             "data": base64.standard_b64encode(b).decode()}} for b in images]
    content += [{"type": "text", "text": t} for t in texts if t]
    r = client.messages.create(model=os.environ.get("CLAUDE_MODEL", CLAUDE_DEFAULT_MODEL), max_tokens=16000,
                               output_config={"effort": "low"}, messages=[{"role": "user", "content": content}])
    text = "".join(block.text for block in r.content if block.type == "text")
    return json.loads(text[text.find("{"):text.rfind("}") + 1])  # Claude may wrap the JSON in a code fence


# shortcut: the live-AI source is still stored as "gemini" (the DB CHECK allows only that word) even when Claude
# answered; the screen says "Live AI". Rename it when the schema is next rebuilt.
def _gemini(prompt, texts, images):
    global _skip_until
    claude_key = os.environ.get("ANTHROPIC_API_KEY")
    key = claude_key or os.environ.get("GEMINI_API_KEY")
    if not key or time.time() < _skip_until:
        return None
    for _ in range(2):  # one retry
        try:
            return (_call_claude if claude_key else _call_gemini)(key, prompt, texts, images)
        except Exception as error:
            # Type and code only: an SDK error message could repeat request details.
            log.warning("AI call failed: %s %s", type(error).__name__, getattr(error, "code", ""))
    _skip_until = time.time() + COOL_OFF_SECONDS
    return None


def _is_valid(valid, out):
    try:
        return isinstance(out, dict) and valid(out)
    except (TypeError, ValueError, KeyError, AttributeError):  # e.g. a list where a validator expects a word
        return False


def ask_json(con, kind, prompt, valid, texts=(), images=()):
    """Return (dict, source) with source in {"cache", "gemini"}, or (None, None) if unavailable.
    valid(d) -> bool checks the shape, so a malformed answer never reaches the user.
    Call it with no write transaction open on `con`: Gemini can take 30 s and the lock would block everyone."""
    texts, images = list(texts), list(images)
    key = cache_key(kind, [t.encode() for t in texts] + images)
    row = con.execute("SELECT response_json FROM ai_cache WHERE key=?", (key,)).fetchone()
    if row:
        return json.loads(row[0]), "cache"
    out = _gemini(prompt, texts, images)
    if not _is_valid(valid, out):
        return None, None
    try:
        con.execute("INSERT OR REPLACE INTO ai_cache VALUES (?,?)", (key, json.dumps(out)))
        con.commit()
    except sqlite3.OperationalError:  # Busy database: the answer is still good, it just isn't cached this time.
        con.rollback()
    return out, "gemini"
