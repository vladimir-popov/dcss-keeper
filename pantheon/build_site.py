"""Render the Russian DCSS pantheon guide as standalone HTML pages."""

import argparse
from html import escape
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parent
VERSION = '0.35.0'
SOURCE = f'https://github.com/crawl/crawl/blob/{VERSION}/crawl-ref/source/'
SECTION_TITLES = {
    'piety': '1. Благочестие (Piety)',
    'abilities': '2. Таблица способностей',
    'examples': '3. Механики и примеры',
    'skill': '4. Навыки и сила способностей',
    'conduct': '5. Религиозные ограничения',
    'wrath': '6. Наказание за отступничество',
    'sources': 'Источники',
}


def load_guides():
    """Load and validate the hand-written guide entries and their ability rows."""
    guides = []
    for path in ('guides.txt', 'guides-mid.txt', 'guides-late.txt'):
        for number, line in enumerate((ROOT / path).read_text(encoding='utf-8').splitlines(), 1):
            if not line or line.startswith('#'):
                continue
            try:
                if line.startswith('@'):
                    slug, name, epithet, tile = line[1:].split('|')
                    god = dict(slug=slug, name=name, epithet=epithet, tile=tile, intro=[], abilities=[])
                    guides.append(god)
                    continue
                key, body = line.split('|', 1)
                if key == 'intro':
                    god['intro'].append(body)
                elif key in {'piety', 'skill', 'conduct', 'wrath'}:
                    god[key] = body
                else:
                    name, mp, cost, effect, example = body.split('|')
                    god['abilities'].append((key, name, mp, cost, effect, example))
            except (NameError, ValueError) as err:
                raise ValueError(f'{path}:{number}: invalid guide entry') from err
    if len(guides) != 26 or len({god['slug'] for god in guides}) != 26:
        raise ValueError('Expected 26 distinct playable gods')
    for god in guides:
        for field in ('intro', 'abilities', 'piety', 'skill', 'conduct', 'wrath'):
            if not god.get(field):
                raise ValueError(f'{god["slug"]}: missing {field}')
    return guides


def sidebar(guides, current=None):
    """Link to the current guide’s sections and every deity page."""
    links = []
    for god in sorted(guides, key=lambda item: item['name']):
        slug = god['slug']
        active = ' aria-current="page"' if slug == current else ''
        links.append(f'<li><a href="{slug}.html" lang="en"{active}>{escape(god["name"])}</a></li>')
    sections = ''
    if current:
        items = '\n'.join(f'<li><a href="#{key}">{title}</a></li>' for key, title in SECTION_TITLES.items())
        sections = f'<nav aria-labelledby="toc"><h2 id="toc">Содержание</h2><ul>{items}</ul></nav>'
    return f'''<aside class="sidebar">
<a class="brand" href="index.html">Боги DCSS <small>{VERSION}</small></a>
<button class="theme-toggle" type="button" aria-pressed="false" hidden>Тёмная тема</button>
{sections}
<nav aria-labelledby="pantheon"><h2 id="pantheon">Пантеон</h2><ul>{''.join(links)}</ul></nav>
</aside>'''


def page(title, content, guides, current=None):
    """Wrap a page in the shared layout without requiring a running application."""
    return f'''<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)} — Боги DCSS</title>
  <script src="theme.js"></script>
  <link rel="stylesheet" href="style.css">
  <link rel="icon" type="image/png" href="assets/altars/zin1.png">
</head>
<body>
<a class="skip" href="#main">К основному содержанию</a>
<div class="layout">
{sidebar(guides, current)}
<main id="main" tabindex="-1">
{content}
</main>
</div>
</body>
</html>
'''


def rank_label(rank):
    """Show unlock ranks as stars without confusing them with resource costs."""
    return ' / '.join(f'<span aria-label="{part} звёзд">{"★" * int(part)}</span>'
                      if part.isdigit() and int(part) > 0 else escape(part)
                      for part in rank.split(' / '))


def ability_index(abilities):
    """Summarize availability and costs and link to the detailed descriptions."""
    rows = []
    for i, (rank, name, mp, cost, _, _) in enumerate(abilities, 1):
        rows.append(f'<tr><td>{rank_label(rank)}</td><th scope="row"><a href="#ability-{i}">{escape(name)}</a></th>'
                    f'<td>{escape(mp)}</td><td>{escape(cost)}</td></tr>')
    return f'''<div class="table-scroll"><table>
  <caption>Порог открытия и цена одного применения</caption>
  <thead><tr><th scope="col">Ранг</th><th scope="col">Способность</th><th scope="col">MP</th><th scope="col">Благочестие или ресурс</th></tr></thead>
  <tbody>{''.join(rows)}</tbody>
</table></div>
<p class="muted">0 — с начала служения; «—» — без отдельного порога или расхода. Дополнительные условия и затраты указаны в описании. Активные молитвы ищи в меню <kbd>a</kbd>, сведения о религии — в меню <kbd>^</kbd>.</p>'''


def shadow_schools():
    """Explain how Shadow Mimic chooses a spell from the caster’s schools."""
    spells = (
        ('Fire Magic', 'Shadowball'), ('Ice Magic', 'Creeping Shadow'),
        ('Earth Magic', 'Shadow Shard'), ('Air Magic', 'Shadow Tempest'),
        ('Conjurations', 'Shadow Beam'), ('Alchemy', 'Shadow Prism'),
        ('Necromancy', 'Shadow Draining'), ('Summoning', 'Shadow Puppet'),
        ('Hexes', 'Shadow Torpor'), ('Translocations', 'Shadow Bind'),
        ('Forgecraft', 'Shadow Turret'),
    )
    rows = ''.join(f'<tr><td lang="en">{school}</td><td lang="en">{spell}</td></tr>' for school, spell in spells)
    return f'''<details><summary>Шансы появления и заклинания тени</summary>
<p>Базовый шанс появления тени растёт от 10% до 20% для атаки и от 15% до 25% для заклинания между ★★ и ★★★★★★. Для ближних атак есть дополнительная гарантия: после долгой паузы без тени она срабатывает без броска вероятности.</p>
<p>Если исходное заклинание относится к нескольким поддерживаемым школам, тень случайно выбирает одну из них.</p>
<table><thead><tr><th scope="col">Школа</th><th scope="col">Заклинание тени</th></tr></thead><tbody>{rows}</tbody></table>
</details>'''


def shadowslip_diagram():
    """Show how swapping positions redirects attacks rather than moving the enemy."""
    return '''<figure class="diagram">
<svg viewBox="0 0 340 133" role="img" aria-labelledby="swap-title">
<title id="swap-title">До обмена враг атакует игрока слева; после обмена он атакует тень на той же клетке.</title>
<g fill="currentColor" text-anchor="middle" font-size="14">
<text x="30" y="38">До</text><text x="30" y="95">После</text>
<text x="100" y="38">Игрок</text><text x="270" y="38">Тень</text>
<text x="100" y="95">Тень</text><text x="270" y="95">Игрок</text>
</g>
<g class="diagram-enemy" text-anchor="middle" font-size="14">
<text x="180" y="38">← Враг</text><text x="180" y="95">← Враг</text>
</g>
<path class="diagram-divider" d="M 70 66 H 304" stroke-dasharray="4 4"/>
</svg>
<figcaption>Условная схема: враг бьёт по прежней позиции, хотя там уже тень.</figcaption>
</figure>'''


def examples(god):
    """Render one mechanics and tactics card for each table entry."""
    articles = []
    for i, (_, name, _, _, effect, example) in enumerate(god['abilities'], 1):
        detail = ''
        if god['slug'] == 'dithmenos':
            if name == 'Shadow Mimic':
                detail = shadow_schools()
            elif name == 'Shadowslip':
                detail = shadowslip_diagram()
        articles.append(f'''<article class="ability" id="ability-{i}">
<h3>{escape(name)}</h3>
<p>{escape(effect)}</p>
{detail}
<p class="example"><strong>Пример.</strong> {escape(example)}</p>
</article>''')
    return '\n'.join(articles)


def sources(god):
    """Point readers to versioned descriptions, implementation, and tiles."""
    extra = ''
    if god['slug'] == 'dithmenos':
        extra = ('<p>История переработки: <a href="https://github.com/crawl/crawl/wiki/Dithmenos-Revamp-for-0.32">'
                 'Dithmenos Revamp for 0.32</a>.</p>')
    elif god['slug'] == 'xom':
        extra = f'<p><a href="{SOURCE}xom.cc">Вмешательства и благословения Ксома</a>.</p>'
    return f'''<p>Справочник составлен для DCSS {VERSION}. Механики и числа в других версиях могут отличаться.</p>
<ul class="sources">
<li><a href="{SOURCE}dat/descript/gods.txt">Внутриигровые описания богов</a> и <a href="{SOURCE}dat/descript/ability.txt">описания способностей</a>.</li>
<li><a href="{SOURCE}religion.cc">Ранги и дары</a>, <a href="{SOURCE}ability.cc">стоимость молитв</a>, <a href="{SOURCE}god-conduct.cc">правила поведения</a> и <a href="{SOURCE}god-wrath.cc">божественный гнев</a>.</li>
<li><a href="{SOURCE}rltiles/dngn/altars/{god['tile']}">Оригинальный тайл алтаря</a> · <a href="assets/altars/LICENSE.txt">заметка об игровых тайлах</a>.</li>
</ul>{extra}'''


def deity_page(god, guides):
    """Render a god’s guide using the same structure on every page."""
    name, epithet = escape(god['name']), escape(god['epithet'])
    tile = escape(god['tile'])
    intro = '\n'.join(f'<p>{escape(part)}</p>' for part in god['intro'])
    sections = {
        'abilities': ability_index(god['abilities']),
        'examples': examples(god),
        'sources': sources(god),
    }
    for field in ('piety', 'skill', 'conduct', 'wrath'):
        sections[field] = f'<p>{escape(god[field])}</p>'
    body = '\n'.join(f'<section id="{key}"><h2>{title}</h2>\n{sections[key]}\n</section>'
                     for key, title in SECTION_TITLES.items())
    return page(f'{god["name"]} — {god["epithet"]}', f'''<header class="hero">
  <figure><img src="assets/altars/{tile}" width="64" height="64" alt=""><figcaption>Алтарь</figcaption></figure>
  <div><p class="eyebrow">Пантеон · DCSS {VERSION}</p><h1 lang="en">{name}</h1><p class="epithet">{epithet}</p></div>
</header>
{intro}
{body}''', guides, god['slug'])


def index_page(guides):
    """Render the pantheon home page with direct links to all guides."""
    cards = []
    for god in sorted(guides, key=lambda item: item['name']):
        cards.append(f'''<li><a class="card" href="{god['slug']}.html">
<img src="assets/altars/{god['tile']}" width="48" height="48" alt="" loading="lazy">
<span><strong lang="en">{escape(god['name'])}</strong><span class="muted">{escape(god['epithet'])}</span></span>
</a></li>''')
    return page('Пантеон', f'''<header class="index-hero">
<p class="eyebrow">Справочник · DCSS {VERSION}</p>
<h1>Боги Dungeon Crawl Stone Soup</h1>
<p>26 божеств: как получить благочестие, когда открываются способности, как применять их в бою и чего ждать после смены веры.</p>
<p>В 0.35 обычное благочестие не убывает со временем, а большинство даров его не расходуют. Боевой ритм Ускайава по-прежнему затихает между схватками. Ненавистные богу предметы и заклинания теперь, как правило, нельзя использовать вовсе, а не просто получить за это наказание.</p>
<p><a href="https://github.com/crawl/crawl/releases/tag/{VERSION}">Официальный список изменений DCSS {VERSION}</a>.</p>
</header>
<ul class="grid">{''.join(cards)}</ul>''', guides)


def main():
    """Optionally import altar art from the versioned game source, then build locally."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--crawl-source', type=Path,
                        help=f'path to a DCSS {VERSION} checkout (only needed to re-import tiles)')
    args = parser.parse_args()
    guides = load_guides()
    assets = ROOT / 'assets' / 'altars'
    if args.crawl_source:
        rltiles = args.crawl_source / 'crawl-ref' / 'source' / 'rltiles'
        assets.mkdir(parents=True, exist_ok=True)
        for god in guides:
            tile = god['tile']
            shutil.copyfile(rltiles / 'dngn' / 'altars' / tile, assets / tile)
        shutil.copyfile(rltiles / 'license.txt', assets / 'LICENSE.txt')
    for god in guides:
        if not (assets / god['tile']).is_file():
            parser.error(f'missing altar tile: {god["tile"]}; re-import with --crawl-source')
        (ROOT / f'{god["slug"]}.html').write_text(deity_page(god, guides), encoding='utf-8')
    (ROOT / 'index.html').write_text(index_page(guides), encoding='utf-8')


if __name__ == '__main__':
    main()
