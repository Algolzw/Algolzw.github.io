"""Refresh the two profile badges before a Jekyll build. Requires Python 3 and curl."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "_data" / "profile_metrics.json"


def fetch(url):
    return subprocess.check_output(["curl", "-fsSL", "--max-time", "15", url])


def citations():
    url = "https://scholar.google.com/citations?user=3WQTKocAAAAJ&hl=en"
    # The first numeric column on the Citations row is the all-time total.
    match = re.search(rb'>Citations</a>\s*</td>\s*<td class="gsc_rsb_std">([\d,]+)</td>', fetch(url))
    if not match:
        raise ValueError("Missing Google Scholar citation total")
    return int(match[1].replace(b",", b""))


def stars():
    page, total = 1, 0
    while True:
        url = f"https://api.github.com/users/Algolzw/repos?per_page=100&type=owner&page={page}"
        repos = json.loads(fetch(url))
        if not isinstance(repos, list) or (page == 1 and not repos):
            raise ValueError("Missing GitHub repositories")
        total += sum(repo["stargazers_count"] for repo in repos)
        if len(repos) < 100:
            return total
        page += 1


def refresh():
    metrics = json.loads(DATA.read_text()) if DATA.exists() else {}
    failed = False
    for key, read in [("citations", citations), ("stars", stars)]:
        try:
            metrics[key] = read()
            print(key, metrics[key])
        except (subprocess.CalledProcessError, ValueError, KeyError, TypeError) as error:
            print(f"{key}: {error}. Keeping the last successful count.")
            failed = True
    if len(metrics) == 2:
        content = json.dumps(metrics, indent=2) + "\n"
        if not DATA.exists() or DATA.read_text() != content:
            DATA.write_text(content)
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(refresh())
