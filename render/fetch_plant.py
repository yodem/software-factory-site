"""Workers and their recorded movements (Microsoft Rocketbox, MIT) and skies, ground and trees (Poly Haven, CC0)."""
import json, pathlib, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
A = pathlib.Path(__file__).parent / 'assets'; RB = 'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'
AV = 'Construction_Male_01 Construction_Male_02 Construction_Male_04 Construction_Male_06 Construction_Female_01 Business_Female_01 Business_Male_02'.split()
def get(u): return urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(u, ':/?=&'), headers={'User-Agent': 'factory-render/1.0'}), timeout=180).read()
def save(j):
    u, to = j
    try:
        if not to.exists(): to.parent.mkdir(parents=True, exist_ok=True); to.write_bytes(get(u))
        return f'ok {to.name} {to.stat().st_size // 1000}k'
    except Exception as e: return f'FAIL {u} {e}'
tree = [x['path'] for x in json.loads(get('https://api.github.com/repos/microsoft/Microsoft-Rocketbox/git/trees/master?recursive=1'))['tree']]
jobs = [(RB + p, A / 'people' / a / p.split('/')[-1]) for a in AV for p in tree if p.startswith(f'Assets/Avatars/Professions/{a}/') and (p.endswith(f'/{a}.fbx') or p.endswith(('_color.tga', '_normal.tga', '_specular.tga')))]
clips = 'm_documents_check m_cell_phone_talk_01 m_gestic_talk_neutral_01 m_gestic_talk_neutral_02 m_gestic_listen_neutral_01 m_gestic_listen_accept_01 m_gestic_presentation_left_01 m_gestic_presentation_right_01 m_work_mid m_work_table m_idle_look_around_01 m_idle_neutral_01 m_documents_note m_trolley_idle m_gestic_thoughtful_01 f_documents_idle f_gestic_talk_neutral_01 f_gestic_listen_neutral_01'.split()
have = {p.split('/')[-1]: p for p in tree if p.startswith('Assets/Animations/')}
walks = [p for n, p in sorted(have.items()) if 'walk' in n or 'trolley' in n]
print('walks', [w.split('/')[-2][-8:] + '/' + w.split('/')[-1] for w in walks])
jobs += [(RB + have[c + '.max.fbx'], A / 'clips' / f'{c}.fbx') for c in clips if c + '.max.fbx' in have]
jobs += [(RB + 'LICENSE.md', A / 'people' / 'LICENSE.md')]
for h in 'industrial_sunset_puresky kloofendal_overcast_puresky kloppenheim_06_puresky rustig_koppie_puresky wasteland_clouds_puresky'.split(): jobs.append((json.loads(get(f'https://api.polyhaven.com/files/{h}'))['hdri']['4k']['hdr']['url'], A / f'{h}.hdr'))
for t in 'asphalt_02 gravel_floor concrete_wall_008 rusty_metal_02 dry_ground_01 corrugated_iron red_brick_04'.split():
    try: f = json.loads(get(f'https://api.polyhaven.com/files/{t}'))
    except Exception as e: print('no', t); continue
    for k in ('Diffuse', 'Rough', 'nor_gl'):
        if k in f: jobs.append((f[k]['2k']['jpg']['url'], A / 'tex' / t / f'{k}.jpg'))
with ThreadPoolExecutor(12) as x: r = list(x.map(save, jobs))
from PIL import Image  # the server gets smaller files, at the full size they were made in
for t in (A / 'people').glob('*/*.tga'): Image.open(t).save(t.with_suffix('.png'))
print(sum(i.startswith('ok') for i in r), 'ok'); print('\n'.join(i for i in r if i.startswith('FAIL')))
