<p align="center">
  <img src="../assets/dscc-keeper.png" alt="DCSS Keeper" width="180">
</p>

# DCSS Handbook — Pantheon and Magic

A Russian-language static handbook to the 26 available gods and the schools of magic in **[DCSS 0.35.0](https://github.com/crawl/crawl/releases/tag/0.35.0)**. God names and in-game ability names are kept in English. The deprecated god Pakellas is not part of this version's new-game pantheon.

Open `index.html` directly in a browser, or start a local server from this directory:

```sh
python3 -m http.server --bind 127.0.0.1
```

If starting from the repository root instead, serve this directory explicitly:

```sh
python3 -m http.server --directory handbook --bind 127.0.0.1
```

In either case, visit <http://127.0.0.1:8000/>. The site requires no JavaScript, external fonts, or build step to read.

## Editing the handbook

Edit the god pages and indexes directly in their HTML files. Styling is in `style.css`; the magic catalogs and their interactive behavior are maintained in the HTML and JavaScript files under `magic/`. This is a static site, so no build step is needed after edits. The included images are used directly by the pages.

The homepage, `index.html`, provides equal entry points to both sections. The god index is `gods.html`; the pantheon pages link to verifiable mechanic sources and the original altar tiles. The [Magic](magic/index.html) section covers all 11 schools. The [Conjurations](magic/conjurations.html), [Hexes](magic/hexes.html), [Summonings](magic/summonings.html), [Necromancy](magic/necromancy.html), [Translocations](magic/translocations.html), [Forgecraft](magic/forgecraft.html), [Fire Magic](magic/fire.html), [Ice Magic](magic/ice.html), [Air Magic](magic/air.html), [Earth Magic](magic/earth.html), and [Alchemy](magic/alchemy.html) catalogs list the spells from player spellbooks in their respective schools. Local game tiles were copied from the 0.35.0 source; the license is in `magic/assets/LICENSE.txt`.

The magic pages are static and are published with the site; search and filters run locally in the browser. The [Magic mechanics](magic/mechanics.html) page explains spell costs and use, Spell Power, Power Cap, and Failure, and includes interactive calculators based on a user-entered profile. The calculators reproduce in-game formulas but do not import a character, and some hidden game values (such as the exact armour penalty) must be entered manually.
