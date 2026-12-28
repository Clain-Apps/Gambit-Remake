# Puts one backup of the Blender file online, keeping only the newest few. The Gambit add-on starts
# this on its own, so that Blender does not wait and closing it does not stop an upload.
#
# Each upload is a GitHub release of the repository the file is in. Unlike the repository's history,
# a release can be deleted for good, which is what keeps the space used from growing.
import datetime
import json
import os
import subprocess
import sys

KEPT = 5
PREFIX = "backup-"


def upload(blend, folder):
    def github(*arguments):
        hidden = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        done = subprocess.run(
            ["gh", *arguments], cwd=folder, capture_output=True, text=True, creationflags=hidden
        )
        if done.returncode:
            raise RuntimeError(done.stderr.strip())
        return done.stdout

    name = os.path.basename(blend).removesuffix(".blend")
    tag = PREFIX + name.replace(" ", "-")
    fighters = blend.removesuffix(".blend") + " fighters.json"
    files = [blend] + ([fighters] if os.path.exists(fighters) else [])
    github("release", "create", tag, *files, "--title", name, "--notes", "Automatic backup")

    releases = json.loads(github("release", "list", "--limit", "100", "--json", "tagName"))
    # Tags start with the date, so the newest sort last.
    backups = sorted(r["tagName"] for r in releases if r["tagName"].startswith(PREFIX))
    for old in backups[:-KEPT]:
        github("release", "delete", old, "--yes", "--cleanup-tag")


def main():
    blend = sys.argv[1]
    # The backups folder is inside the repository.
    folder = os.path.dirname(blend)
    try:
        upload(blend, folder)
        outcome = "uploaded"
    except (OSError, RuntimeError) as problem:
        outcome = f"FAILED: {problem}"
    with open(os.path.join(folder, "online.log"), "a", encoding="utf-8") as log:
        log.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M} {os.path.basename(blend)} {outcome}\n")


main()
