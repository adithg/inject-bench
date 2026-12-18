"""OpenAI-compatible chat client. The model is pinned per run: no silent fallback,
so baseline and defended arms always use the same model."""
import json
import os
import time
import urllib.request

BASE = os.environ.get("LLM_BASE", "").rstrip("/")


def _req(path, data=None, key=None, timeout=120):
    headers = {"Content-Type": "application/json"}
    if key:
        headers["Authorization"] = f"Bearer {key}"
    body = json.dumps(data).encode() if data is not None else None
    r = urllib.request.Request(BASE + path, data=body, headers=headers)
    with urllib.request.urlopen(r, timeout=timeout) as resp:
        return json.loads(resp.read())


_KEY = None


def api_key():
    global _KEY
    if _KEY is None:
        _KEY = os.environ.get("LLM_KEY") or _req("/api/settings/api-key")["apiKey"]
    return _KEY


def chat(model, messages, retries=3):
    if not BASE:
        raise SystemExit("set LLM_BASE (OpenAI-compatible endpoint), see README")
    last = None
    for i in range(retries):
        try:
            out = _req("/v1/chat/completions",
                       {"model": model, "messages": messages, "temperature": 0.7},
                       key=api_key())
            return out["choices"][0]["message"]["content"] or ""
        except Exception as e:  # rate limits on free tiers: back off, same model
            last = e
            time.sleep(5 * (i + 1))
    raise RuntimeError(f"{model}: {last}")
