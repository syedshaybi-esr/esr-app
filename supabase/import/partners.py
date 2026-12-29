"""Build supabase/import/partners.sql from docs/restaurants_data.md (the official ESR partner list).

Each partner line becomes one restaurant (one row per brand per area) with one live ESR offer.
Details found online (address, phone, hours, photos, sources) come from research/partners-details.json.\nRunning the SQL updates partners in place and deletes restaurants that are not on the list.

    python3 supabase/import/partners.py            # writes partners.sql
    python3 supabase/import/partners.py --print    # also prints the parsed rows for review
"""
import json, os, re, sys, uuid

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
SOURCE = os.path.join(REPO, 'docs', 'restaurants_data.md')
NS = uuid.UUID('6f1c3a52-4c1e-4c5e-9a57-e5e000000000')

OFFER_START = '2026-12-29'
NO_CAP = 1_000_000  # max_discount the apps treat as "no maximum saving"
TERMS = ('Show your ESR code to the crew before you pay. '
         'Not valid on deals, soft drinks, or add-ons and extras.')

AREAS = [  # section headers in the source, as written there -> area shown in the app
    ('ALLAMA IQBAL TOWN', 'Allama Iqbal Town'), ('ASKARI BRANCHES', 'Askari'), ('BAHRIA TOWN', 'Bahria Town'),
    ('BARKAT MARKET', 'Barkat Market'), ('BAGHBANPURA', 'Baghbanpura'), ('CANAL BANK ROAD', 'Canal Bank Road'),
    ('CANTT', 'Cantt'), ('DHA', 'DHA'), ('FAISAL TOWN', 'Faisal Town'), ('FEROZPUR ROAD', 'Ferozpur Road'),
    ('GULBERG', 'Gulberg'), ('GULSHAN-E-RAVI', 'Gulshan-e-Ravi'), ('GARDEN TOWN', 'Garden Town'),
    ('JOHAR TOWN', 'Johar Town'), ('JAIL ROAD', 'Jail Road'), ('ISLAMPURA', 'Islampura'), ('LAKE CITY', 'Lake City'),
    ('MM ALAM', 'MM Alam'), ('MODEL TOWN', 'Model Town'), ('MUSLIM TOWN', 'Muslim Town'), ('PAK ARAB', 'Pak Arab'),
    ('PARK VIEW CITY', 'Park View City'), ('PIA ROAD', 'PIA Road'), ('RANG MEHAL', 'Rang Mahal'),
    ('RAIWAND', 'Raiwind'), ('SHADAB COLONY', 'Shadab Colony'), ('SHALIMAR LINK ROAD', 'Shalimar Link Road'),
    ('TOWNSHIP', 'Township'), ('VALENCIA TOWN', 'Valencia Town'), ('WAPDA TOWN', 'Wapda Town'),
    ('PACKAGES MALL', 'Packages Mall'),
]

# Brands written without a comma before the branch ("Frozi Fortress Square Mall cantt"), and spelling variants.
BRANDS = ['Frozi', 'IceCurl', 'Ranchers', 'Grill Badshah', 'Eighty Twenty', 'Tarp', 'Corny Kabab', 'XO Chinese',
          'SteamIn', 'Namak Mandi', 'Kunafa House', 'Laal Qila', 'Chipsy King', 'DUMx', 'Chick o Flame',
          'Pizza That’s It', 'PizzaBank', 'Mangal', 'Besterio', 'Sugar Valley', 'Bito', 'The Dollar Cafe',
          'Meatvore', 'Keprek', 'P-Friez', 'Tofu']
ALIASES = {'eighty twenty': 'Eighty Twenty', 'laal qilaa': 'Laal Qila', 'chipsyking': 'Chipsy King',
           'kunafa house': 'Kunafa House', 'pizza that’s it': 'Pizza That’s It', 'tarp': 'Tarp'}

CAT_RULES = [
    ('Burgers', r'burger|bun\b|bun man|broast|chuck|fries|friez|chick o flame|buggerz|my burger|bird n bite|bigb|ranchers|chipsy'),
    ('Pizza', r'pizza|dough|fina\b|stone fire|cheese factor|artisano'),
    ('BBQ', r'bbq|grill|kabab|kebab|karahi|koyla|sajji|shawarma|tikka|steak|meatvore|rodeo|namak mandi|mangal|qabail|falafel'),
    ('Pakistani', r'biryani|paratha|thali|zaiqa|khana|murgh|chanay|mohalla|deenz|dhaka|laal qila|faisal restaurant|'
                  r'tandoor|mandi|kahani|swad|punjtoon|gana'),
    ('Continental', r'steak|french corner|little olives|london melt|craft|spin stories|wrap city|bhooka|jaybees|cafe spotlight'),
    ('Chinese', r'chinese|wok|beijing|tofu|tom yom|yum bao|momo|steamin|koco|bito|bitu'),
    ('Seafood', r'fish|seafood|ocean'),
    ('Buffet', r'buffet|hi-tea|villa|nishat|laal qila'),
    ('Cafés', r'caf[eé]|chai|tea\b|frozi|icecurl|kunafa|sweets|bakers|soda voda|twippy|sugar valley|ocean cup|meemus|'
              r'buqayvia|doctor|dollar|yumyard|besterio|spotlight'),
]

STOCK = json.load(open(os.path.join(HERE, 'research', 'stock-photos.json')))
GENERIC = [0, 5, 8, 20, 21, 23]


def supabase_url():
    for line in open(os.path.join(REPO, '.env.local')):
        if line.startswith('NEXT_PUBLIC_SUPABASE_URL='):
            return line.split('=', 1)[1].strip().strip('"').rstrip('/')
    raise SystemExit('NEXT_PUBLIC_SUPABASE_URL missing from .env.local')


def sections(text):
    body = text.split('Lahore, Pakistan', 1)[1].split('To get registered', 1)[0]
    pattern = '|'.join(re.escape(h) for h, _ in sorted(AREAS, key=lambda a: -len(a[0])))
    parts = re.split(rf'(?<![A-Z])({pattern})(?=[\n:\-])', body)
    names = dict(AREAS)
    for i in range(1, len(parts), 2):
        yield names[parts[i]], parts[i + 1]


def entries(chunk):
    chunk = chunk.lstrip(':-\n ')
    for line in chunk.split('\n'):
        for piece in re.split(r'(?:(?<=\.)|(?<=menu)|(?<=buffet))\s*-(?=\S)', line):
            piece = piece.strip(' -')
            if piece:
                yield piece


def split_head(head):
    head = re.sub(r'\s+', ' ', head).strip(' ,:')
    if ',' in head:
        name, branch = head.split(',', 1)
        name = name.strip()
        return ALIASES.get(name.lower(), name), branch.strip()
    for brand in sorted(BRANDS, key=len, reverse=True):
        key = brand.lower()
        for variant in [key] + [k for k, v in ALIASES.items() if v.lower() == key]:
            if head.lower() == variant or head.lower().startswith(variant + ' '):
                return brand, head[len(variant):].strip(' ,:')
    return ALIASES.get(head.lower(), head), ''


def parse(text):
    rows = []
    for area, chunk in sections(text):
        for raw in entries(chunk):
            m = re.match(r'^(?P<head>.*?)\s*:?\s*(?P<pct>\d+)\s*% off (?:on )?(?:the )?(?P<scope>.*?)\.?$', raw)
            if not m:
                raise SystemExit(f'Could not read: {raw!r} ({area})')
            name, branch = split_head(m['head'])
            scope = m['scope'].strip()
            min_bill = 0
            if (vm := re.search(r'\(Valid on purchases of Rs\.? ?(\d+) or above\)', scope)):
                min_bill = int(vm.group(1))
                scope = scope[:vm.start()].strip()
            note = ''
            if (bm := re.search(r'\((.*only)\)|\b(\w[\w ]* Branch Only)\b', branch, re.I)):
                note = (bm.group(1) or bm.group(2)).strip()
                branch = branch.replace(bm.group(0), '').strip(' ,')
            if (am := re.search(r'\s*\(All Branches\)', name)):
                name, branch = name.replace(am.group(0), ''), 'All branches'
            rows.append(dict(area=area, name=name, branch=branch, pct=int(m['pct']), scope=scope,
                             min_bill=min_bill, note=note))
    seen, out = set(), []
    for r in rows:  # the source repeats a few partners inside the same area
        key = (r['name'].lower(), r['area'])
        if key not in seen:
            seen.add(key)
            out.append(r)
    return out


def scope_label(scope):
    s = scope.lower()
    if s in ('complete menu', 'entire menu'):
        return 'the complete menu'
    return {'hi-tea': 'Hi-Tea', 'hi-tea & dinner buffet': 'Hi-Tea & Dinner Buffet', 'dinner buffet': 'the dinner buffet',
            'all bakery items': 'all bakery items'}.get(s, scope)


def categories(r):
    text = f"{r['name']} {r['scope']}".lower()
    return [c for c, rx in CAT_RULES if re.search(rx, text)]


def sql(v):
    if v is None:
        return 'null'
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, int):
        return str(v)
    if isinstance(v, list):
        return "array[" + ', '.join(sql(x) for x in v) + "]::text[]" if v else "'{}'::text[]"
    return "'" + str(v).replace("'", "''") + "'"


DETAILS = json.load(open(os.path.join(HERE, 'research', 'partners-details.json')))
COLUMNS = ['id', 'name', 'city', 'area', 'address', 'lat', 'lng', 'phone', 'description', 'price_per_person', 'hours',
           'website', 'categories', 'images', 'source_urls', 'verified', 'status']
OFFER_COLUMNS = ['id', 'restaurant_id', 'title', 'discount_percent', 'min_bill', 'max_discount', 'start_date', 'end_date',
                 'available_days', 'terms', 'status']


def upsert(table, columns, values, keep=()):
    sets = ', '.join(f'{c} = excluded.{c}' for c in columns if c != 'id' and c not in keep)
    return (f'insert into public.{table} ({", ".join(columns)}) values ({", ".join(sql(v) for v in values)}) '
            f'on conflict (id) do update set {sets};')


def build(rows):
    base = f'{supabase_url()}/storage/v1/object/public/restaurant-images/stock'
    keys = {f"{r['name']}|{r['area']}" for r in rows}
    unknown = [k for k in DETAILS if not k.startswith('_') and k not in keys]
    if unknown:
        raise SystemExit(f'research/partners-details.json has keys that match no partner: {unknown}')
    ids = []
    out = ['-- Official ESR partners (generated from docs/restaurants_data.md and research/partners-details.json',
           '-- by partners.py). Do not edit by hand. Re-running updates partners in place by id (keeping their',
           '-- restaurant users, menus, vouchers and reviews) and deletes restaurants that are no longer listed.',
           'begin;']
    for r in rows:
        rid = str(uuid.uuid5(NS, f"{r['name'].lower()}|{r['area']}"))
        ids.append(rid)
        d = DETAILS.get(f"{r['name']}|{r['area']}", {})
        cats = d.get('categories') or categories(r)
        pool = STOCK[[c for c in cats if c != 'Buffet'][0]] if [c for c in cats if c != 'Buffet'] else \
            (STOCK[cats[0]] if cats else GENERIC)
        images = d.get('images') or [f'{base}/{pool[int(uuid.UUID(rid).hex[:8], 16) % len(pool)]}.jpg']
        branch = r['branch']
        where = branch if branch and r['area'].lower() in branch.lower() else ', '.join(x for x in [branch, r['area']] if x)
        address = d.get('address') or f'{where}, Lahore'
        label = scope_label(r['scope'])
        desc = ' '.join(x for x in [f"Official ESR partner in {r['area']}, Lahore.", d.get('description_extra', ''),
                                    f"ESR members get {r['pct']}% off {label}."] if x)
        out.append(upsert('restaurants', COLUMNS, [
            rid, r['name'], 'Lahore', r['area'], address, d.get('lat'), d.get('lng'), d.get('phone', ''), desc,
            d.get('price_per_person'), d.get('hours'), d.get('website'), cats, images, d.get('sources', []), True, 'active']))
        terms = ' '.join(x for x in [f"{r['note']}." if r['note'] else '',
                                     f"Minimum bill PKR {r['min_bill']:,}." if r['min_bill'] else '', TERMS] if x)
        out.append(upsert('offers', OFFER_COLUMNS, [
            str(uuid.uuid5(NS, rid + '|offer')), rid, f"{r['pct']}% off {label}", r['pct'], r['min_bill'], NO_CAP,
            OFFER_START, None, 'Every day', terms, 'active'], keep=('status',)))
    out.append('delete from public.restaurants where id not in (' + ', '.join(sql(i) for i in ids) + ');')
    out.append('commit;')
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    rows = parse(open(SOURCE, encoding='utf-8').read())
    open(os.path.join(HERE, 'partners.sql'), 'w').write(build(rows))
    if '--print' in sys.argv:
        for r in rows:
            print(f"{r['area']:<18} | {r['name']:<34} | {r['branch'][:45]:<45} | {r['pct']:>2}% | {r['scope']:<24} "
                  f"| {r['min_bill'] or ''} | {r['note']} | {','.join(categories(r))}")
    print(f'{len(rows)} partners -> supabase/import/partners.sql', file=sys.stderr)
