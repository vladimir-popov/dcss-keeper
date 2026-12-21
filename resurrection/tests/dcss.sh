#!/bin/sh
# Integration tests with stubbed launchers and temporary saves.
set -eu

script=$(cd "$(dirname "$0")/.." && pwd)/dcss
work=$(mktemp -d)
trap 'rm -rf "$work"' 0
export DCSS_SAVE_DIR="$work/active saves" DCSS_ARCHIVE_ROOT="$work/archive"
export PATH="$work/bin:$PATH" LAUNCH_LOG="$work/launch.log"
mkdir -p "$work/bin" "$DCSS_SAVE_DIR/sprint"

cat > "$work/bin/swift" <<'EOF'
#!/bin/sh
printf '%s\n' "${GAME_STATUS:-CLOSED}"
EOF
cat > "$work/bin/pgrep" <<'EOF'
#!/bin/sh
[ "${GAME_STATUS:-CLOSED}" = RUNNING ] && exit 0
exit 1
EOF
for command_name in crawl crawl-tiles; do
  cat > "$work/bin/$command_name" <<EOF
#!/bin/sh
printf '%s\\n' '$command_name' >> "\$LAUNCH_LOG"
exec "$work/bin/open" "\$@"
EOF
done
cat > "$work/bin/open" <<'EOF'
#!/bin/sh
set -eu
case "${SESSION:-}" in
  die)
    test "$(/bin/cat "$DCSS_SAVE_DIR/ReadyToDie.cs")" = alive
    rm "$DCSS_SAVE_DIR/ReadyToDie.cs"
    printf '%s' progressed > "$DCSS_SAVE_DIR/Axe.cs" ;;
  continue)
    test "$(/bin/cat "$DCSS_SAVE_DIR/ReadyToDie.cs")" = alive
    printf '%s' progressed > "$DCSS_SAVE_DIR/ReadyToDie.cs" ;;
  none) test ! -e "$DCSS_SAVE_DIR/ReadyToDie.cs" ;;
  fail) exit 1 ;;
  *) exit 1 ;;
esac
EOF
cat > "$work/bin/custom-app" <<'EOF'
#!/bin/sh
printf '%s\n' custom >> "$LAUNCH_LOG"
exec "$TEST_OPEN" "$@"
EOF
export TEST_OPEN="$work/bin/open"
cat > "$work/bin/cp" <<'EOF'
#!/bin/sh
if [ "${FAIL_CHARACTER_COPY:-}" = yes ] && [ "$1" = -p ]; then
  printf '%s' partial > "$3"
  exit 1
fi
exec /bin/cp "$@"
EOF
chmod +x "$work/bin/swift" "$work/bin/pgrep" "$work/bin/crawl" "$work/bin/crawl-tiles" "$work/bin/custom-app" "$work/bin/open" "$work/bin/cp"

play() { "$script" play --app "$work/bin/custom-app"; }
contents_are() { [ "$(/bin/cat "$1")" = "$2" ]; }
characters="$DCSS_ARCHIVE_ROOT/characters"
backups="$DCSS_ARCHIVE_ROOT/backups"

# Linux defaults and XDG state home can be tested without changing host paths.
mkdir -p "$work/linux-bin" "$work/linux-home/.crawl/saves"
cat > "$work/linux-bin/uname" <<'EOF'
#!/bin/sh
printf '%s\n' Linux
EOF
chmod +x "$work/linux-bin/uname"
PATH="$work/linux-bin:$PATH" HOME="$work/linux-home" DCSS_SAVE_DIR= DCSS_ARCHIVE_ROOT= XDG_STATE_HOME="$work/linux-state" "$script" backup linux-default
[ -d "$work/linux-state/dcss/backups/snapshot-linux-default" ]

# Full backups include non-character files and accept an explicit or generated name.
[ "$("$script" list)" = 'No characters available.' ]
[ "$("$script" list --backup)" = 'No backups available.' ]
printf '%s' alive > "$DCSS_SAVE_DIR/ReadyToDie.cs"
printf '%s' normal > "$DCSS_SAVE_DIR/Axe.cs"
printf '%s' sprint > "$DCSS_SAVE_DIR/sprint/Axe.cs"
printf '%s' before > "$DCSS_SAVE_DIR/logfile"
"$script" backup ready-to-die
printf '\n' | "$script" backup
"$script" list --backup | grep -Ex '[0-9]{8}-[0-9]{6}-[0-9]+'
[ "$("$script" list --backup)" = "$("$script" restore --backup)" ]
if "$script" backup ready-to-die; then exit 1; fi
if "$script" restore --backup ../other; then exit 1; fi

# Play must ignore characters available only from full backups.
printf '%s' stale > "$DCSS_SAVE_DIR/ReadyToDie.cs"
"$script" backup older
rm "$DCSS_SAVE_DIR/ReadyToDie.cs"
printf '%s' after > "$DCSS_SAVE_DIR/logfile"
"$script" backup already-dead
touch -t 200001010000 "$backups"/snapshot-*
touch -t 200001020000 "$backups/snapshot-ready-to-die"
touch -t 200001030000 "$backups/snapshot-already-dead"
printf 'n\n' | SESSION=none "$script" play
[ "$(/bin/cat "$LAUNCH_LOG")" = crawl ]
printf 'n\n' | SESSION=none "$script" play --tiles
[ "$(tail -n 1 "$LAUNCH_LOG")" = crawl-tiles ]
[ ! -e "$characters/ReadyToDie.cs" ]
mkdir -p "$characters"
printf '%s' alive > "$characters/ReadyToDie.cs"
session_output=$(printf 'y\n' | SESSION=die play)
character_root=$(cd "$characters" && pwd -P)
printf '%s\n' "$session_output" | grep -Fx "Character backup saved: $character_root/Axe.cs"
printf '%s\n' "$session_output" | grep -Fx "Character backup saved: $character_root/sprint/Axe.cs"
if printf '%s\n' "$session_output" | grep -Fq 'ReadyToDie.cs'; then exit 1; fi
[ ! -e "$DCSS_SAVE_DIR/ReadyToDie.cs" ]
contents_are "$characters/ReadyToDie.cs" alive
contents_are "$characters/Axe.cs" progressed
contents_are "$characters/sprint/Axe.cs" sprint
[ "$("$script" list)" = "$(printf 'Axe.cs\nReadyToDie.cs\nsprint/Axe.cs')" ]
contents_are "$DCSS_SAVE_DIR/logfile" after
[ ! -e "$characters/logfile" ]

# The next session can retry, and a surviving save updates its checkpoint.
printf 'y\n' | SESSION=continue play
contents_are "$characters/ReadyToDie.cs" progressed
printf '%s' unbacked > "$DCSS_SAVE_DIR/Axe.cs"
if SESSION=fail play </dev/null; then exit 1; fi
if (export GAME_STATUS=RUNNING SESSION=none; play </dev/null); then exit 1; fi
rm "$DCSS_SAVE_DIR/ReadyToDie.cs"
if failed_output=$(export FAIL_CHARACTER_COPY=yes SESSION=none; play </dev/null); then exit 1; fi
[ -z "$failed_output" ]
contents_are "$characters/Axe.cs" progressed

# Checkpoint deletion requires both confirmations and supports mode-specific paths.
printf '\n' | "$script" delete Axe.cs
contents_are "$characters/Axe.cs" progressed
printf 'y\nn\n' | "$script" delete Axe.cs
contents_are "$characters/Axe.cs" progressed
printf 'y\ny\n' | "$script" delete Axe.cs
[ ! -e "$characters/Axe.cs" ]
for backup in "$backups"/snapshot-*; do [ -e "$backup/Axe.cs" ] || exit 1; done
rm -f "$DCSS_SAVE_DIR/Axe.cs"
session_output=$(printf '\n\n' | SESSION=none play)
if printf '%s\n' "$session_output" | grep -Fq 'Restore character Axe.cs?'; then exit 1; fi
printf '%s' progressed > "$characters/Axe.cs"
printf 'y\n' | "$script" restore Axe.cs
contents_are "$DCSS_SAVE_DIR/Axe.cs" progressed
printf '%s' normal > "$characters/Axe.cs"
printf '%s' sprint > "$characters/sprint/Axe.cs"
printf 'y\ny\ny\ny\n' | "$script" delete Axe.cs sprint/Axe.cs
[ ! -e "$characters/Axe.cs" ]
[ ! -e "$characters/sprint/Axe.cs" ]
printf '%s' sprint > "$characters/sprint/Axe.cs"
printf 'y\ny\n' | "$script" delete sprint/Axe.cs
[ ! -e "$characters/sprint/Axe.cs" ]
if "$script" delete ../Axe.cs; then exit 1; fi

# Full restore requires confirmation and preserves displaced files.
printf '%s' current > "$DCSS_SAVE_DIR/active-only"
printf '\n' | "$script" restore --backup ready-to-die
[ -f "$DCSS_SAVE_DIR/active-only" ]
printf 'y\n' | "$script" restore --backup ready-to-die
[ ! -e "$DCSS_SAVE_DIR/active-only" ]
contents_are "$DCSS_SAVE_DIR/logfile" before
contents_are "$DCSS_SAVE_DIR/ReadyToDie.cs" alive
contents_are "$DCSS_ARCHIVE_ROOT"/pre-restore/save-*/active-only current

# Full backups also work when all characters are gone.
rm -f "$DCSS_SAVE_DIR"/*.cs "$DCSS_SAVE_DIR"/sprint/*.cs
"$script" backup empty
printf 'y\n' | "$script" restore --backup empty
[ ! -e "$DCSS_SAVE_DIR/Axe.cs" ]
contents_are "$DCSS_SAVE_DIR/logfile" before
"$script" backup disposable
printf 'y\ny\n' | "$script" delete --backup disposable
[ ! -e "$backups/snapshot-disposable" ]
[ -f "$characters/ReadyToDie.cs" ]
printf '%s\n' 'All dcss tests passed.'
