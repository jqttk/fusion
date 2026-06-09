from __future__ import annotations

import base64
import json
import re
import time
from collections import Counter
from pathlib import Path

import httpx

from fusion.models import Act

DEFAULT_CACHE_DIR = Path(__file__).resolve().parent.parent / "cache" / "links"
ENV_PATH = Path(__file__).resolve().parent.parent / ".env"

_PAREN_RE = re.compile(r"\s*\([^)]*\)\s*$")   # trailing "(DE/EN)", "(live)" …
_NONWORD_RE = re.compile(r"[^\w]+", re.UNICODE)


def normalize_name(s: str) -> str:
    """Lowercased, punctuation/space-stripped name for fuzzy-exact matching."""
    s = _PAREN_RE.sub("", s or "")
    return _NONWORD_RE.sub("", s).lower()


def _search_query(name: str) -> str:
    return _PAREN_RE.sub("", name or "").strip() or name


def load_env(path: Path = ENV_PATH) -> dict:
    if not Path(path).exists():
        return {}
    return dict(
        line.strip().split("=", 1)
        for line in Path(path).read_text(encoding="utf-8").splitlines()
        if "=" in line and not line.strip().startswith("#")
    )


# ---- Pure pickers (testable, no network) -------------------------------------

def pick_spotify_url(name: str, items: list) -> str | None:
    """Spotify artist URL from search items whose name matches `name`."""
    target = normalize_name(name)
    for it in items:
        if normalize_name(it.get("name", "")) == target:
            url = (it.get("external_urls") or {}).get("spotify")
            if url:
                return url
    return None


def pick_soundcloud_url(name: str, collection: list) -> str | None:
    """SoundCloud profile URL from user search results whose name matches.

    Tracking query params are stripped from the permalink.
    """
    target = normalize_name(name)
    for u in collection:
        cand = u.get("username") or u.get("full_name") or ""
        if normalize_name(cand) == target:
            url = (u.get("permalink_url") or "").split("?")[0]
            if url:
                return url
    return None


# ---- Tokens + search (network) -----------------------------------------------

def _spotify_token(env: dict) -> str | None:
    cid, sec = env.get("SPOTIFY_CLIENT_ID"), env.get("SPOTIFY_CLIENT_SECRET")
    if not cid or not sec:
        return None
    try:
        auth = base64.b64encode(f"{cid}:{sec}".encode()).decode()
        r = httpx.post(
            "https://accounts.spotify.com/api/token",
            data={"grant_type": "client_credentials"},
            headers={"Authorization": f"Basic {auth}"}, timeout=20,
        )
        return r.json().get("access_token") if r.status_code == 200 else None
    except Exception:
        return None


def _soundcloud_token(env: dict) -> str | None:
    cid, sec = env.get("SOUNDCLOUD_CLIENT_ID"), env.get("SOUNDCLOUD_CLIENT_SECRET")
    if not cid or not sec:
        return None
    try:
        auth = base64.b64encode(f"{cid}:{sec}".encode()).decode()
        r = httpx.post(
            "https://secure.soundcloud.com/oauth/token",
            headers={"Authorization": f"Basic {auth}", "Accept": "application/json; charset=utf-8"},
            data={"grant_type": "client_credentials"}, timeout=20,
        )
        return r.json().get("access_token") if r.status_code == 200 else None
    except Exception:
        return None


def _search_spotify(name: str, token: str, client: httpx.Client) -> list:
    try:
        r = client.get(
            "https://api.spotify.com/v1/search",
            params={"q": _search_query(name), "type": "artist", "limit": 3},
            headers={"Authorization": f"Bearer {token}"}, timeout=20,
        )
        return r.json().get("artists", {}).get("items", []) if r.status_code == 200 else []
    except Exception:
        return []


def _search_soundcloud(name: str, token: str, client: httpx.Client) -> list:
    try:
        r = client.get(
            "https://api.soundcloud.com/users",
            params={"q": _search_query(name), "limit": 3},
            headers={"Authorization": f"OAuth {token}", "Accept": "application/json; charset=utf-8"},
            timeout=20, follow_redirects=True,
        )
        if r.status_code != 200:
            return []
        body = r.json()
        return body.get("collection", body) if isinstance(body, dict) else body
    except Exception:
        return []


def _load_cache(cache_dir: Path, slug: str) -> dict:
    p = cache_dir / f"{slug}.json"
    if p.exists():
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def _save_cache(cache_dir: Path, slug: str, data: dict) -> None:
    cache_dir.mkdir(parents=True, exist_ok=True)
    (cache_dir / f"{slug}.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


def enrich_links(acts: list[Act], env: dict | None = None,
                 cache_dir: Path = DEFAULT_CACHE_DIR, sleep: float = 0.25) -> dict:
    """Add Spotify/SoundCloud profile links to music acts that lack them, via
    name-matched search. Results (incl. misses) are cached per act so re-runs are
    cheap. Skips a provider entirely if its credentials are absent. Mutates acts.
    """
    env = env if env is not None else load_env()
    cache_dir = Path(cache_dir)
    sp_token = _spotify_token(env)
    sc_token = _soundcloud_token(env)
    added: Counter[str] = Counter()
    if not sp_token and not sc_token:
        return {"added_spotify": 0, "added_soundcloud": 0}

    with httpx.Client() as client:
        for act in acts:
            if not act.is_music:
                continue
            want_sp = sp_token and "spotify" not in act.links
            want_sc = sc_token and "soundcloud" not in act.links
            if not want_sp and not want_sc:
                continue
            cache = _load_cache(cache_dir, act.slug)
            changed = False
            if want_sp:
                if "spotify" not in cache:
                    cache["spotify"] = pick_spotify_url(act.name, _search_spotify(act.name, sp_token, client))
                    changed = True
                    time.sleep(sleep)
                if cache["spotify"]:
                    act.links["spotify"] = cache["spotify"]
                    added["spotify"] += 1
            if want_sc:
                if "soundcloud" not in cache:
                    cache["soundcloud"] = pick_soundcloud_url(act.name, _search_soundcloud(act.name, sc_token, client))
                    changed = True
                    time.sleep(sleep)
                if cache["soundcloud"]:
                    act.links["soundcloud"] = cache["soundcloud"]
                    added["soundcloud"] += 1
            if changed:
                _save_cache(cache_dir, act.slug, cache)

    return {"added_spotify": added["spotify"], "added_soundcloud": added["soundcloud"]}
