<p align="center">
  <img src="../assets/dscc-resurrection.png" alt="DCSS Resurrection" width="180">
</p>

# DCSS checkpoint utility

`dcss` is a shell utility for launching Dungeon Crawl Stone Soup, keeping
post-session character checkpoints, and managing full backups on demand.

## Install

The project script is `./dcss`. To run `dcss` from any directory, make it available
through a directory on your `PATH`. From the repository root, choose one of these options:

- If `~/.local/bin` is already on your `PATH`, or you can add it, install a symlink
  there:

  ```sh
  mkdir -p ~/.local/bin
  ln -s "$(pwd)/resurrection/dcss" ~/.local/bin/dcss
  ```

- Alternatively, add the directory containing the project script to `PATH`. This
  makes `dcss` available while the script remains at that location; moving the
  project means updating `PATH`.
- Or place the script or a symlink to it in another directory that is already on
  your `PATH`.

## Usage

- `dcss play [--tiles | --app APP_PATH]` offers to restore missing characters,
  then launches the game. By default it runs the terminal version (`crawl` on Linux;
  `crawl` from `PATH` or the macOS Console app). `--tiles` selects `crawl-tiles` on
  Linux or the macOS Tiles app. `--app APP_PATH` launches exactly the specified
  executable or macOS `.app` bundle and cannot be combined with `--tiles`. After
  the game exits, checkpoints are updated for saves still present; if a save
  disappears, its previous checkpoint is kept.
- `dcss backup [name]` creates a full backup of the save directory. Without a name,
  it offers a default containing the creation date and time; press Enter to accept
  it or type a custom name. Names may contain letters, numbers, dots, underscores,
  and hyphens, and must not start with a dot or hyphen. An existing backup is never
  overwritten.
- `dcss list` lists saved character checkpoints, including mode-specific paths such as
  `sprint/Axe.cs`. `dcss list --backup` lists named full backups.
- `dcss restore [CHARACTER]` lists checkpoints when no name is given, or asks before
  restoring one checkpoint to active saves. Use mode-specific paths such as `sprint/Axe.cs`.
  `dcss restore --backup [NAME]` lists full backups without a name, or asks before
  replacing all active saves with the named backup. Existing active saves are preserved
  under `pre-restore/`.
- `dcss delete CHARACTER...` removes only named character checkpoints after two
  confirmations. `dcss delete --backup NAME...` removes only named full backups after
  two confirmations. The two archives do not affect one another.
- `dcss help` displays usage.

New full backups go to `$XDG_STATE_HOME/dcss/backups/` (default:
`~/.local/state/dcss/backups/`). Use the name shown by `dcss list --backup`, without
the on-disk `snapshot-` prefix. New character checkpoints go to
`$XDG_STATE_HOME/dcss/characters/`, with separate `sprint/` and `descent/` paths.
`play` offers to restore missing saves only from character checkpoints, never from full
backups. Character restore leaves other saves, scores and ghost files alone.

`DCSS_SAVE_DIR` sets the game's active save directory, and `DCSS_ARCHIVE_ROOT`
sets the root directory used for both checkpoint and full-backup archives. These
are supported configuration variables for normal use, not test-only switches.
Their defaults are `~/Library/Application Support/Dungeon Crawl Stone Soup/saves`
on macOS and `~/.crawl/saves` on Linux for game saves; the archive root defaults to
`$XDG_STATE_HOME/dcss`. An absolute `XDG_STATE_HOME` overrides its standard default
of `~/.local/state`. For example, these can be set in a shell profile:

```sh
export DCSS_SAVE_DIR="$HOME/.crawl/saves"
export DCSS_ARCHIVE_ROOT="${XDG_STATE_HOME:-$HOME/.local/state}/dcss"
```

Keep the active save and archive directories separate.

Full backups and full restores reject symlinks and special files in the directory
being backed up or restored from.

Run `sh resurrection/tests/dcss.sh` from the repository root to test with stubbed
launchers and temporary saves.

On macOS, `--app` accepts an executable path or an application bundle path. When the
named command is unavailable, the default terminal and tiles modes use the registered
Console and Tiles applications, respectively. On Linux, the selected `crawl` or
`crawl-tiles` executable must be available on `PATH`.
