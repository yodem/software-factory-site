"""Downloads the CC0 models, floors, walls and light used by the renders from Poly Haven (polyhaven.com/license)."""
import json, pathlib, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
ROOT = pathlib.Path(__file__).parent / 'assets'
MODELS = '''cardboard_box_01 wooden_crate_01 wooden_crate_02 plastic_crate_03 metal_office_desk classic_laptop clipboard magnifying_glass_01 steel_frame_shelves_01
steel_frame_shelves_02 worn_metal_rack drill_press_01 bench_vice_01 metal_tool_chest metal_toolbox tool_cart industrial_storage_cart hand_truck power_box_01 utility_box_01 fire_alarm
security_camera_01 rollershutter_door overhead_crane projector_screen industrial_microscope retro_multimeter vintage_spacecraft_instrument portable_generator metal_stool_01 drawer_cabinet
book_encyclopedia_set_01 decorative_book_set_01 office_notepads stationery_supplies caged_hanging_light hanging_industrial_lamp mounted_fluorescent_lights modular_industrial_pipes_01 desk_lamp_arm_01
wall_clock circuit_board chemistry_set television_02 vintage_radio_transceiver old_military_compressor wooden_military_crate industrial_pastic_container measuring_tape_01 Television_01 Megaphone_01
bench_vice_01 korean_fire_extinguisher_01 WetFloorSign_01 filmstrip_projector_8mm vintage_stapler'''.split()
TEXTURES = 'concrete_floor_worn_001 painted_plaster_wall metal_plate red_brick_04 rubber_tiles corrugated_iron_02 brushed_concrete factory_wall green_metal_rust blue_metal_plate wood_table_001'.split()
UA = {'User-Agent': 'factory-render/1.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
def save(url, to):
    if not to.exists(): to.parent.mkdir(parents=True, exist_ok=True); to.write_bytes(get(url))
def one(job):
    kind, name = job
    try:
        f = json.loads(get(f'https://api.polyhaven.com/files/{name}'))
        if kind == 'model':
            b = f['gltf']['1k']['gltf']; save(b['url'], ROOT / name / f'{name}.gltf')
            base = (ROOT / name).resolve()
            for rel, x in b['include'].items():
                to = (base / rel).resolve()
                if not to.is_relative_to(base) or to.suffix not in ('.bin', '.jpg', '.png', '.exr') or not x['url'].startswith('https://dl.polyhaven.org/'): raise ValueError(f'refused {rel}')
                save(x['url'], to)
        elif kind == 'tex':
            for m in ('Diffuse', 'Rough', 'nor_gl'):
                if m in f: save(f[m]['2k']['jpg']['url'], ROOT / 'tex' / name / f'{m}.jpg')
        else: save(f['hdri']['2k']['hdr']['url'], ROOT / f'{name}.hdr')
        return f'ok {name}'
    except Exception as e: return f'FAIL {kind} {name}: {e}'
jobs = [('model', m) for m in dict.fromkeys(MODELS)] + [('tex', t) for t in TEXTURES] + [('hdri', h) for h in ('empty_warehouse_01', 'studio_small_08')]
with ThreadPoolExecutor(8) as p: r = list(p.map(one, jobs))
print(sum(x.startswith('ok') for x in r), 'ok'); print('\n'.join(x for x in r if not x.startswith('ok')))
