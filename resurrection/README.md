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

- `dcss play [--app APP_PATH]` offers to restore missing characters, then opens
  the game so you can select a save or start a new game. After the app closes,
  it updates checkpoints for saves still present and prints each updated file's
  absolute path. If a save disappears after a death or a completed run, its
  previous checkpoint is kept.
- `dcss backup [name]` creates a full backup of the save directory. Without a name,
  it offers a default containing the creation date and time; press Enter to accept
  it or type a custom name. Names may contain letters, numbers, dots, underscores,
  and hyphens, and must not start with a dot or hyphen. An existing backup is never
  overwritten.
- `dcss list` lists saved character checkpoints, including mode-specific paths such as
  `sprint/Axe.cs`. `dcss list backups` lists named full backups. `dcss restore` with no
  name also lists full backups.
- `dcss delete CHARACTER` removes a saved character checkpoint after two confirmations.
  Use a path such as `sprint/Axe.cs` or `descent/Axe.cs` for mode-specific saves.
- `dcss restore NAME` asks before replacing the entire active save directory.
  If the directory exists, its previous contents are saved under `pre-restore/`.
- `dcss help` displays usage.

New full backups go to `~/.local/state/dcss/backups/`. Use the name shown by
`dcss list backups`, without the on-disk `snapshot-` prefix. New character checkpoints go
to `~/.local/state/dcss/characters/`, with separate `sprint/` and `descent/` paths.
If no checkpoint exists for a missing save, `play` looks for it in full backups,
preferring the newest backup directory that contains it. Character restore leaves
other saves, scores and ghost files alone.

Full backups and full restores reject symlinks and special files in the directory
being backed up or restored from.

For isolated filesystem testing, `DCSS_SAVE_DIR` and `DCSS_ARCHIVE_ROOT` can override
where the script reads and writes files. Keep the active save and archive directories
separate. Run `sh resurrection/tests/dcss.sh` from the repository root to test with a stubbed launcher and temporary saves.

## macOS

The default `play` configuration launches `/Applications/Dungeon Crawl Stone Soup - Tiles.app`
and uses `~/Library/Application Support/Dungeon Crawl Stone Soup/saves` as the active
save directory. The `--app` argument selects the app bundle to launch, not the save
location. The Console launcher is not supported because it starts the game in a
separate process in Terminal. Before copying saves, the utility checks that the game
is closed using macOS-specific process detection.
