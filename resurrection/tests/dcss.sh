#!/bin/sh
# Integration tests with a stubbed macOS launcher and temporary saves.
set -eu

script=$(cd "$(dirname "$0")/.." && pwd)/dcss
work=$(mktemp -d)
trap 'rm -rf "$work"' 0
export DCSS_SAVE_DIR="$work/active saves" DCSS_ARCHIVE_ROOT="$work/archive"
export PATH="$work/bin:$PATH"
mkdir -p "$work/bin" "$DCSS_SAVE_DIR/sprint" "$work/Test.app/Contents"
printf '%s\n' '<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>org.example.dcss</string></dict></plist>' > "$work/Test.app/Contents/Info.plist"

cat > "$work/bin/swift" <<'EOF'
#!/bin/sh
printf '%s\n' "${GAME_STATUS:-CLOSED}"
EOF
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
cat > "$work/bin/cp" <<'EOF'
#!/bin/sh
if [ "${FAIL_CHARACTER_COPY:-}" = yes ] && [ "$1" = -p ]; then
  printf '%s' partial > "$3"
  exit 1
fi
exec /bin/cp "$@"
EOF
chmod +x "$work/bin/swift" "$work/bin/open" "$work/bin/cp"

play() { "$script" play --app "$work/Test.app"; }
contents_are() { [ "$(/bin/cat "$1")" = "$2" ]; }
characters="$DCSS_ARCHIVE_ROOT/characters"
backups="$DCSS_ARCHIVE_ROOT/backups"

# Full backups include non-character files and accept an explicit or generated name.
[ "$("$script" list)" = 'No characters available.' ]
[ "$("$script" list backups)" = 'No backups available.' ]
printf '%s' alive > "$DCSS_SAVE_DIR/ReadyToDie.cs"
printf '%s' normal > "$DCSS_SAVE_DIR/Axe.cs"
printf '%s' sprint > "$DCSS_SAVE_DIR/sprint/Axe.cs"
printf '%s' before > "$DCSS_SAVE_DIR/logfile"
"$script" backup ready-to-die
printf '\n' | "$script" backup
"$script" list backups | grep -Ex '[0-9]{8}-[0-9]{6}-[0-9]+'
[ "$("$script" list backups)" = "$("$script" restore)" ]
if "$script" backup ready-to-die; then exit 1; fi
if "$script" restore ../other; then exit 1; fi

# Ignore the more recent archive if it does not contain the missing character.
printf '%s' stale > "$DCSS_SAVE_DIR/ReadyToDie.cs"
"$script" backup older
rm "$DCSS_SAVE_DIR/ReadyToDie.cs"
printf '%s' after > "$DCSS_SAVE_DIR/logfile"
"$script" backup already-dead
touch -t 200001010000 "$backups"/snapshot-*
touch -t 200001020000 "$backups/snapshot-ready-to-die"
touch -t 200001030000 "$backups/snapshot-already-dead"
printf 'n\n' | SESSION=none play
[ ! -e "$characters/ReadyToDie.cs" ]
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
printf '\n' | "$script" restore ready-to-die
[ -f "$DCSS_SAVE_DIR/active-only" ]
printf 'y\n' | "$script" restore ready-to-die
[ ! -e "$DCSS_SAVE_DIR/active-only" ]
contents_are "$DCSS_SAVE_DIR/logfile" before
contents_are "$DCSS_SAVE_DIR/ReadyToDie.cs" alive
contents_are "$DCSS_ARCHIVE_ROOT"/pre-restore/save-*/active-only current

# Full backups also work when all characters are gone.
rm "$DCSS_SAVE_DIR"/*.cs "$DCSS_SAVE_DIR"/sprint/*.cs
"$script" backup empty
printf 'y\n' | "$script" restore empty
[ ! -e "$DCSS_SAVE_DIR/Axe.cs" ]
contents_are "$DCSS_SAVE_DIR/logfile" before
printf '%s\n' 'All dcss tests passed.'
