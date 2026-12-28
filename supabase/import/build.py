"""Merge CSV + OSM + Punjab registry + web-search results into restaurant records,
then write supabase/import/directory.sql and docs/ESR Restaurant Directory - enriched.csv.
Run: python3 supabase/import/build.py"""
import csv, json, re, uuid

import os
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
work = json.load(open(f'{HERE}/research/worklist.json'))
results = json.load(open(f'{HERE}/research/results.json'))
hits = json.load(open(f'{HERE}/research/registry-hits.json'))
def supabase_url():
    if os.environ.get('NEXT_PUBLIC_SUPABASE_URL'):
        return os.environ['NEXT_PUBLIC_SUPABASE_URL']
    for line in open(f'{REPO}/.env.local'):
        if line.startswith('NEXT_PUBLIC_SUPABASE_URL='):
            return line.split('=', 1)[1].strip()
# Free-licence (Unsplash) photos uploaded to storage as restaurant-images/stock/<n>.jpg, grouped by food type
STOCK = json.load(open(f'{HERE}/research/stock-photos.json'))
STOCK_BASE = f'{supabase_url()}/storage/v1/object/public/restaurant-images/stock'
GENERIC = [0, 5, 8, 20, 21, 23]

def stock_image(rec):
    cats = [c for c in rec['categories'] if c != 'Buffet'] or rec['categories']
    pool = STOCK[cats[0]] if cats else GENERIC
    n = int(uuid.UUID(rec['id']).hex[:8], 16)
    return f'{STOCK_BASE}/{pool[n % len(pool)]}.jpg'

CITIES = {'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta'}

def ctx_city(w):
    c = w['city'].split('|')[0].strip()
    t = w['thread'].split(' - ')[0].strip()
    return c or (t if t in CITIES else '') or 'Lahore'

def titlecase_addr(s):
    s = s.strip().rstrip(',')
    return ' '.join(p if re.match(r'^[\dA-Z]{1,3}-?[\dA-Z]*$', p) and any(ch.isdigit() for ch in p) else p.capitalize()
                    for p in s.split(' '))

CAT_RULES = [
    ('Burgers', r'burger|zinger|broast|fast food|fries'),
    ('Pizza', r'pizza'),
    ('BBQ', r'bbq|bar ?b ?q|tikka|sajji|grill|chargha|charga|kebab|kabab|shinwari|karahi|koyla'),
    ('Pakistani', r'biryani|nihari|haleem|pulao|desi|nashta|halwa|paye|pakistani|daleem|khadda|lahori|beef pulao'),
    ('Continental', r'steak|continental|pasta|italian|cosa nostra|bistro'),
    ('Chinese', r'chinese|thai|wok|momos|asian|japanese|sushi|stir fry|kim mun|mandrin|mandarin|singapor|china'),
    ('Seafood', r'fish|seafood|prawn|shrimp'),
    ('Buffet', r'buffet|hi-tea|hi tea|iftar|sehri|brunch'),
    ('Cafés', r'\bcaf[eé]|coffee|matcha|tea house|chai|bakery|dessert|brownie|cbtl|tim hortons|peerus'),
]

def categories(w, osm_cuisine):
    text = ' '.join([w['name'], w['food'], w['thread'], osm_cuisine or '', 'buffet' if w['iftar'] or w['sehri'] else '']).lower()
    return [c for c, rx in CAT_RULES if re.search(rx, text)]

def topics(w):
    out = []
    for part in w['thread'].split('|'):
        t = part.split(' - ', 1)[-1].strip()
        if t and t.lower() not in [o.lower() for o in out]:
            out.append(t)
    return out

def description(w):
    bits = []
    food = [f.strip() for f in w['food'].split('|') if f.strip() and f.strip().lower() != 'ramadan buffet']
    tp = [t for t in topics(w) if t.lower() not in [f.lower() for f in food]]
    praise = ', '.join([food[0]] + [x.lower() for x in food[1:] + tp] if food else [x.lower() for x in tp])
    if praise:
        bits.append(f'Recommended by the ESR food community for {praise[0].lower() + praise[1:]}.')
    else:
        bits.append('Recommended by the ESR food community.')
    def price(label, v):
        if re.match(r'^\d+$', v):
            return f'Ramadan 2026 {label} was PKR {int(v):,} plus tax.'
        v = re.sub(r'\d{4,}', lambda m: f'{int(m.group()):,}', v)
        return f'Ramadan 2026 {label} (PKR, plus tax): {v}.'
    if w['iftar']:
        bits.append(price('iftar buffet', w['iftar']))
    if w['sehri']:
        bits.append(price('sehri', w['sehri']))
    if w['prices'] and '%' not in w['prices']:
        bits.append(f'Prices mentioned: {w["prices"]}.')
    bits.append('Details come from public listings and community posts; confirm with the restaurant before visiting.')
    return ' '.join(bits)

OFFERS = {  # CSV "offers" mentions, imported live (the 4 discounts the community reported)
    "Butcher's Burger": (15, 'ESR member discount (reported in the community group)'),
    "Captain Cook's": (20, '20% off advertised (original clip dated 22 January; validity unknown)'),
    'Saudi Xpress': (25, '25% off at the PIA Road branch (reported in the community group)'),
    'Villa': (20, 'ESR dinner discount (reported in the community group)'),
}

AREA_FIX = {"Bell n Tell": "Shah Rukn-e-Alam", "Bonfire": "Allama Iqbal Town", "Pink Pistachio": "DHA Phase 6 (Raya)",
    "Tao Pan": "Gulberg", "Rina's Kitchenette": "F-6", "The Burger Co": "Beverly Market", "Meikong": "Faisal Town",
    "Sesame": "DHA Phase 3", "Eggspectation": "DHA Phase 6 (Raya)", "Karachi Hot and Spicy": "DHA",
    "Salt N Pepper": "The Mall", "Master Biryani": "Hall Road", "Lal Qila": "Garden Town", "Chaye Gossip": "Gulberg III",
    "Cheesy Spot": "Gulshan-e-Ravi", "Mansha Tikka": "Joray Pul", "The Second Wife BBQ": "G.T. Road"}
records = []
for w in work:
    city = ctx_city(w)
    r = results.get(str(w['i']))
    o = w['osm'] if w['osm'] and w['osm']['how'] == 'exact' and w['osm']['city'] == city else None
    reg = [h for h in hits.get(str(w['i']), []) if h['district'] == city]
    rec = dict(name=w['name'], city=city, area='', address='', phone='', hours=None, website=None,
               lat=None, lng=None, verified=False, src=[])
    csv_area = w['areas'].split('|')[0].strip()
    if r:  # web-searched entries: the search result wins
        if r.get('city') in CITIES:
            rec['city'] = r['city']
        rec['area'] = r.get('area') or csv_area
        if r['conf'] == 'address' and r.get('address'):
            rec['address'] = r['address']; rec['verified'] = True
        for k in ('phone', 'hours', 'website', 'lat', 'lng'):
            if r.get(k): rec[k] = r[k]
        if r.get('src') and r['src'] != 'CSV' and r['conf'] in ('address', 'area'):
            rec['src'].append(r['src'])
    else:
        rec['area'] = (o and o['suburb']) or csv_area
        if o and o['street']:
            parts = [o['street'], o['suburb'], city]
            rec['address'] = ', '.join(dict.fromkeys(p for p in parts if p)); rec['verified'] = True
            rec['src'].append(f'OpenStreetMap {o["id"]}')
        elif reg:
            rec['address'] = titlecase_addr(reg[0]['address'].split(',', 1)[1] if ',' in reg[0]['address'] else reg[0]['address'])
            rec['verified'] = True
            rec['src'].append('Punjab Dept. of Tourist Services registered-restaurants list')
        if o:
            rec['phone'] = rec['phone'] or o['phone']
            rec['hours'] = rec['hours'] or (o['hours'] or None)
            rec['website'] = rec['website'] or (o['website'] or None)
    if rec['verified'] and not r:
        # registry/OSM give one branch; keep the CSV area only if that branch is in it
        segs = [x.strip() for x in re.split(r',', rec['address']) if x.strip()]
        segs = [x for x in segs if x.lower() not in (city.lower(), city.lower() + ' cantt')] or segs
        if not (csv_area and csv_area.split()[0].lower() in rec['address'].lower()):
            loc = segs[-1] if len(segs) > 1 else segs[0]
            rec['area'] = re.sub(r'\s*\b' + city + r'\b.*$', '', loc, flags=re.I).strip() or loc
    rec['area'] = AREA_FIX.get(w['name'], re.sub(r'(?i)gulberg-?iii', 'Gulberg III', re.sub(r'(?i)\bdha\b', 'DHA', rec['area'])))
    if o and rec['lat'] is None and (not r or r.get('conf') != 'address'):
        rec['lat'], rec['lng'] = o['lat'], o['lng']
    rec['categories'] = categories(w, (o or {}).get('cuisine'))
    rec['description'] = description(w)
    rec['source_urls'] = [u.strip() for u in w['sources'].split('|') if u.strip().startswith('http')]
    # shown when the address is confirmed, or when it has a reported ESR discount to claim
    rec['status'] = 'active' if rec['verified'] or w['name'] in OFFERS else 'inactive'
    rec['i'] = w['i']
    rec['id'] = str(uuid.uuid5(uuid.NAMESPACE_URL, f'esr-directory/{w["i"]}/{w["name"]}'))
    rec['images'] = [stock_image(rec)]
    records.append(rec)


def q(v):
    if v is None: return 'null'
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, list): return "array[" + ','.join(q(x) for x in v) + "]::text[]" if v else "'{}'::text[]"
    return "'" + str(v).replace("'", "''") + "'"

lines = ['-- ESR Restaurant Directory import (generated). Re-running replaces imported rows by id.',
         'begin;']
for r in records:
    cols = dict(id=r['id'], name=r['name'], city=r['city'], area=r['area'], address=r['address'], lat=r['lat'],
                lng=r['lng'], phone=r['phone'] or '', description=r['description'], price_per_person=None,
                hours=r['hours'], categories=r['categories'], images=r['images'], website=r['website'], source_urls=r['source_urls'],
                verified=r['verified'], status=r['status'])
    upd = ', '.join(f'{k} = excluded.{k}' for k in cols if k != 'id')
    lines.append(f"insert into public.restaurants ({', '.join(cols)}) values ({', '.join(q(v) for v in cols.values())})"
                 f" on conflict (id) do update set {upd};")
by_name = {r['name']: r for r in records}
for name, (pct, why) in OFFERS.items():
    r = by_name[name]
    oid = str(uuid.uuid5(uuid.NAMESPACE_URL, f'esr-offer/{name}'))
    terms = f'Dine-in only. {why}. Show your code to the restaurant team before paying.'
    lines.append("insert into public.offers (id, restaurant_id, title, discount_percent, min_bill, max_discount, start_date, end_date, available_days, terms, status) values "
                 f"({q(oid)}, {q(r['id'])}, {q(f'{pct}% off dine-in')}, {pct}, 0, 5000, current_date, current_date + 90, 'Every day', {q(terms)}, 'active')"
                 " on conflict (id) do update set terms = excluded.terms, discount_percent = excluded.discount_percent,"
                 " status = excluded.status, start_date = least(offers.start_date, excluded.start_date),"
                 " end_date = greatest(offers.end_date, excluded.end_date), published_at = now();")
lines.append('commit;')
open(f'{REPO}/supabase/import/directory.sql', 'w').write('\n'.join(lines) + '\n')

with open(f'{REPO}/docs/ESR Restaurant Directory - enriched.csv', 'w', newline='') as f:
    wr = csv.writer(f)
    wr.writerow(['Name', 'Status in app', 'City', 'Area', 'Address', 'Phone', 'Hours', 'Website', 'Lat', 'Lng',
                 'Categories', 'Where the address came from', 'Community sources'])
    for r in records:
        wr.writerow([r['name'], r['status'], r['city'], r['area'], r['address'], r['phone'], r['hours'] or '',
                     r['website'] or '', r['lat'] or '', r['lng'] or '', ', '.join(r['categories']),
                     ' | '.join(r['src']), ' | '.join(r['source_urls'])])

act = [r for r in records if r['status'] == 'active']
print(len(records), 'records;', len(act), 'active;', sum(1 for r in records if r['area']), 'with area;',
      sum(1 for r in records if not r['categories']), 'uncategorised')
from collections import Counter
print(Counter(r['city'] for r in act)); print(Counter(c for r in records for c in r['categories']))
