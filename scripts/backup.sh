#!/bin/bash
# The nightly backup (docs/setup.md, "backing up"): a consistent copy of the database, sent compressed to Backblaze B2, old ones pruned.
# Cron, as the lorconquest user:
#   0 3 * * * /home/lorconquest/lorconquest/scripts/backup.sh >> /home/lorconquest/backups/backup.log 2>&1
set -e
export PATH=/usr/local/bin:/usr/bin:/bin
cd "$(dirname "$0")/.."

# the copy is made by Node's own sqlite (tools/backup.js), so the sqlite3 program is not needed; it keeps 7 days here
FILE=$(node --env-file-if-exists=.env tools/backup.js "$HOME/backups" --keep-days 7)

# compressed only for B2 (about a quarter of the size); the copies here stay ready to use
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
GZ="$TMP/$(basename "$FILE").gz"
gzip -c "$FILE" > "$GZ"

# 30 days there (the privacy page says 30). Pruned before the upload, so that a full bucket makes room for itself; if pruning
# fails, tonight's copy is still sent, and the job fails after it.
PRUNED=0
rclone delete b2:lorconquest-backups/ --min-age 30d --b2-hard-delete || PRUNED=$?
rclone copy "$GZ" b2:lorconquest-backups/
if [ "$PRUNED" -ne 0 ]; then
    echo "$(date) backup sent, but deleting the old ones FAILED: $FILE"
    exit 1
fi

echo "$(date) backup OK: $FILE"
