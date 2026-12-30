"""sketch.py <a|b|c|d> <still|test|id|video|close|roomloop> [pct] [t] [from] [to]: one view of the plant. roomloop: a still and a moving crop of each room in ONLY."""
import bpy, json, math, os, sys, kit
from mathutils import Vector
from common import *
import plant as pl, people as pp
from plant import *
view, job = sys.argv[1], sys.argv[2]; pct = int(sys.argv[3]) if len(sys.argv) > 3 else 100
sc = setup({'test': 24, 'still': 90, 'video': 28, 'close': 90, 'id': 1, 'crew': 60, 'roomloop': 48, 'sky': 28}[job]); pp.LOOP, pp.PACE = (20.0, 1.0) if job in ('close', 'roomloop', 'crew') else (96.0, 1.1); pp.MAPS = 512 if job != 'roomloop' else 1024 if os.environ.get('ONLY') == 'groundwork' else 0; kit.reset(); pl.reset(); pp.reset(); mats()
from kit import P
FONT = bpy.data.fonts.load(str(R / 'Overpass-Black.ttf'))
ROOMS = 'product intake plan build verify review ship learn'.split(); PITCH = 10.4; X = {r: PITCH * (i + .5) for i, r in enumerate(ROOMS)}; W = PITCH * 8
def put(cid, loc, rz=0, k=1.15):
    kit.take(); kit.MACHINES[cid](); objs = kit.take(); e = bpy.data.objects.new(cid, None); sc.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
        if o.type != 'EMPTY': OWN[o] = U[0]
    e.location = loc; e.rotation_euler = (0, 0, math.radians(rz)); e.scale = (k,) * 3; return e
def man(*a, **k):
    w = pp.worker(*a, **k)
    for m in w['meshes']: OWN[m] = U[0]
    return w
M1, M2, M4, M6, F1, B1, B2 = 'Construction_Male_01 Construction_Male_02 Construction_Male_04 Construction_Male_06 Construction_Female_01 Business_Female_01 Business_Male_02'.split()
R_ = math.radians
NOTES = ((-.36, 0, 'yellow'), (-.36, 1, 'yellow'), (-.12, 2, 'blue'), (-.12, 0, 'green'), (-.12, 1, 'yellow'), (.12, 2, 'red'), (.12, 0, 'blue'), (.36, 1, 'green'))
def whiteboard(x, y, z, w=3.4, h=1.7, notes=NOTES, lines=(-.24, 0, .24)):
    box((x, y, z + 1.65), (w + .12, .06, h + .12), 'grey'); box((x, y - .035, z + 1.65), (w, .02, h), 'board'); 
    for a, k, c in notes: box((x + a * w, y - .055, z + 2.12 - .42 * k), (.52, .012, .3), c)
    for a in lines: box((x + a * w, y - .05, z + 1.65), (.02, .012, h * .9), 'dark')
def words(x, y, z, w, ws, at=(-.36, -.12, .12, .36)):
    kit.take()
    for a, t in zip(at, ws): kit.text(t, .17, (x + a * w - .42, y - .06, z + 2.44), P.black, font=FONT)
    for o in kit.take(): OWN[o] = U[0]
def bench(x, y, z, w=2.6): box((x, y, z + .92), (w, .8, .07), 'cream'); [box((x + s * (w / 2 - .1), y, z + .45), (.08, .7, .9), 'grey') for s in (-1, 1)]
def screens(x, y, z, n=4, rows=2):
    for i in range(n):
        for j in range(rows): p = (x + (i - (n - 1) / 2) * 1.12, y, z + 1.55 + j * .72); box(p, (1.06, .08, .66), 'dark'); box((p[0], p[1] - .045, p[2]), (.98, .01, .58), 'scr'); [box((p[0] - .36 + q * .14, p[1] - .055, p[2] - .2 + .05 * ((q * 7 + i * 3 + j) % 6) / 2), (.08, .008, .06 + .06 * ((q * 7 + i * 3 + j) % 6)), 'scron') for q in range(6)]
glow('scr', (.02, .07, .07), 1.5); glow('scron', (.10, .85, .55), 4)
def crates(x, y, z, n=5):
    for i in range(n): s = rnd.uniform(.7, 1.0); box((x + (i % 3) * 1.05, y + (i // 3) * .1, z + s / 2 + (.95 if i >= 3 else 0)), (s, s, s), 'cream', rnd.uniform(-.1, .1))
def inside(r, x, y, z=0, w=8, front=True):
    """What happens in each station. The person is the point; the things around them say which step it is."""
    unit(r); q = lambda dx, dy: (x + dx, y + dy, z + .06); bk = y + 4.95
    for j, (m, rr) in enumerate((('pipe', .09), ('pipe2', .06), ('yellow', .05))): tube((x - w / 2 + .2, bk - .12, z + 3.45 + j * .24), (x + w / 2 - .2, bk - .12, z + 3.45 + j * .24), rr, m)
    s_ = -1 if r in ('build', 'ship', 'learn') else 1; dx = s_ * (w / 2 - .55)
    box((x + dx, bk - .3, z + 1.05), (.8, .5, 2.0), 'grey'); box((x + dx, bk - .56, z + 1.5), (.5, .02, .3), 'dark'); [box((x + dx + k * .16, bk - .57, z + 1.1), (.07, .03, .07), 'scron') for k in (-1, 0, 1)]
    tube((x + dx, bk - .15, z + 2.05), (x + dx, bk - .15, z + 3.4), .05, 'pipe'); tube((x - dx, bk - .5, z + .06), (x - dx, bk - .5, z + .62), .1, 'red'); tube((x - dx, bk - .12, z), (x - dx, bk - .12, z + 3.5), .08, 'pipe2')
    box((x, bk - 2.2, z + 3.72), (w * .8, .42, .36), 'clad'); [tube((x + k, bk - 2.2, z + 3.4), (x + k, bk - 2.2, z + 3.6), .17, 'dark') for k in (-2, 0, 2)]
    if r == 'product': whiteboard(x - 1.9, y + 4.5, z, 3, 1.6); bench(x + 1.6, y + 2.4, z, 2.4); put('prototype', q(1.7, 3.9), 0, 1); man(B1, 'f_gestic_talk_neutral_01', q(-.6, 2.4), R_(35), .2); man(B2, 'm_gestic_listen_accept_01', q(.7, 1.6), R_(-70), .3)
    if r == 'intake': put('queue', q(-2.5, 3.2), -8, 1.3); crates(x + 1.5, y + 3.6, z, 5); man(M2, 'm_cell_phone_talk_01', q(-.7, 1.7), R_(20), .3); man(F1, 'm_documents_check', q(1.5, 1.9), R_(-25), .4)
    if r == 'plan': whiteboard(x + .3, y + 4.4, z, 5.2, 2.0); man(M4, 'm_gestic_presentation_left_01', q(-2.75, 3.5), R_(15), .4); man(F1, 'm_gestic_listen_neutral_01', q(.1, 2.5), R_(205), .3); man(B2, 'm_documents_note', q(1.5, 2.6), R_(215), .2); words(x + .3, y + 4.4, z, 5.2, ('WANTED', 'PROOF', 'PIECES', 'DECIDED'))
    if r == 'build': put('fix-loop', q(-2.5, 3.4), 0, 1.35); put('workshop', q(2.5, 3.6), 0, 1.3); bench(x, y + 2.2, z, 2.4); put('foreman', q(.2, 4.1), 0, 1.1); man(M6, 'm_work_table', q(-.3, 3.0), R_(0), .4); man(M1, 'm_work_mid', q(2.3, 2.1), R_(165), .3); man(M2, 'm_work_mid', q(-2.4, 2.0), R_(190), .6)
    if r == 'verify': put('press', q(-2.4, 3.3), 0, 1.35); put('tryout', q(2.4, 3.5), 0, 1.25); put('looks', q(.1, 4.0), 0, 1.15); man(F1, 'm_work_mid', q(-1.0, 2.0), R_(140), .3); man(M4, 'm_documents_check', q(1.4, 1.7), R_(30), .5)
    if r == 'review': bench(x, y + 2.7, z, 3.4); put('lenses', q(-2.6, 4.0), 0, 1.15); put('against-plan', q(2.6, 4.0), 0, 1.15); man(M2, 'm_work_table', q(-.7, 3.4), R_(10), .5); man(B1, 'f_documents_idle', q(.9, 1.7), R_(-60), .3); man(M6, 'm_gestic_thoughtful_01', q(2.1, 2.0), R_(-50), .3)
    if r == 'ship': crates(x - 2.8, y + 3.3, z, 6); put('gate', q(2.5, 3.6), 0, 1.3); man(M6, 'm_trolley_idle', q(.2, 2.0), R_(60), .3); man(M1, 'm_gestic_presentation_right_01', q(1.4, 1.2), R_(-20), .3)
    if r == 'learn': screens(x, y + 4.4, z, 5, 2); bench(x, y + 3.2, z, 5); man(M4, 'm_work_table', q(-1.3, 2.3), R_(180), .3); man(B1, 'f_gestic_talk_neutral_01', q(1.2, 2.1), R_(120), .5)
# ---- the dusk plant: every machine has its own place, and a level only ever adds
import os
LEVEL = int(os.environ.get('LEVEL', 3))
MACH = {  # machine: level, x, y, turn, size
    'product': {'bet': (1, -2.8, 3.5, 5, 1.2), 'prototype': (2, -.9, 4.0, 0, 1.15), 'design-system': (2, 1.0, 4.3, 0, 1.15), 'decider': (3, 2.8, 3.6, -12, 1.2)},
    'intake': {'queue': (1, -2.6, 3.8, 6, 1.3), 'sizing': (2, 0, 3.9, 0, 1.2), 'triage': (3, 2.3, 4.1, -8, 1.2)},
    'plan': {'spec': (1, -2.35, 4.4, 0, 1), 'board': (2, .75, 4.4, 0, 1), 'split': (3, -.3, 1.7, 0, .95), 'critics': (3, 2.7, 2.5, -28, 1.05), 'features': (3, 3.0, 4.2, -4, 1.05)},
    'build': {'fix-loop': (1, -2.7, 3.6, 5, 1.25), 'foreman': (2, -.6, 4.1, 0, 1.15), 'models': (2, 1.2, 4.3, 0, 1.15), 'lanes': (2, 2.9, 3.6, -6, 1.15), 'stops': (3, 1.0, 2.2, -10, 1.1)},
    'verify': {'press': (1, -2.7, 3.7, 6, 1.25), 'tryout': (2, -.6, 4.0, 0, 1.15), 'looks': (2, 1.4, 4.0, -4, 1.15), 'hidden': (3, 3.1, 3.6, -14, 1.15)},
    'review': {'lenses': (1, -2.5, 3.6, 5, 1.25), 'second': (2, -.4, 4.0, 0, 1.2), 'against-plan': (2, 1.6, 4.2, -4, 1.2), 'findings': (3, 3.2, 4.0, -8, 1.15)},
    'ship': {'gate': (1, -2.4, 3.2, 4, 1.3), 'release': (2, -.5, 4.0, 0, 1.25), 'rollback': (2, .9, 4.2, -4, 1.2), 'watch': (3, 2.4, 4.1, -8, 1.2), 'usage': (3, 2.9, 2.2, -24, 1.05)},
    'learn': {'corrections': (1, -2.7, 3.9, 5, 1.2), 'records': (2, -.8, 4.3, 0, 1.15), 'numbers': (2, 1.35, 4.5, 0, 1), 'feedback': (3, 3.1, 1.9, -25, 1.05), 'self-test': (3, 3.1, 3.9, -8, 1.1)},
    'groundwork': {'map': (1, -3.3, 1.7, 4, 1.15), 'safe': (1, -1.65, 1.6, 0, 1.1), 'gauges': (1, .05, 1.7, 0, 1.1), 'workshop': (2, 1.85, 1.6, 0, 1.05), 'people': (2, 3.5, 1.5, 0, 1.0), 'fleet': (3, 5.2, 1.6, 0, 1.05)}}
CREW = {  # level, who, movement, x, y, turn, start, in the hands
    'product': [(1, B1, 'f_gestic_talk_neutral_01', -1.7, 2.4, 55, .2, 0), (1, B2, 'm_gestic_listen_accept_01', -.5, 2.0, -75, .3, 0), (2, F1, 'm_documents_check', 1.0, 2.8, 20, .4, 'paper'), (3, M4, 'm_gestic_listen_neutral_01', 2.0, 2.2, 160, .3, 0)],
    'intake': [(1, M2, 'm_cell_phone_talk_01', -1.0, 2.3, 25, .3, 'phone'), (1, F1, 'm_documents_check', -2.5, 2.2, -15, .4, 'paper'), (2, M6, 'm_work_mid', .3, 2.8, 175, .3, 0), (3, B1, 'f_gestic_talk_neutral_01', 1.9, 2.4, -50, .5, 0)],
    'plan': [(1, M4, 'm_gestic_presentation_left_01', -3.5, 3.4, 20, .4, 0), (1, F1, 'm_gestic_listen_neutral_01', -1.4, 2.7, 205, .3, 0), (2, B2, 'm_documents_check', .8, 2.7, 200, .2, 'paper'), (3, M2, 'm_gestic_talk_neutral_02', 1.6, 1.9, -60, .3, 0)],
    'build': [(1, M6, 'm_work_mid', -1.5, 2.6, 150, .4, 0), (2, M2, 'm_work_mid', -.6, 3.0, 180, .2, 0), (2, M4, 'm_documents_check', 1.9, 2.5, 25, .4, 'paper'), (3, F1, 'm_gestic_presentation_right_01', 2.7, 1.5, -35, .3, 0)],
    'verify': [(1, F1, 'm_documents_check', -1.5, 2.5, 30, .5, 'paper'), (2, M4, 'm_work_mid', -.4, 2.7, 185, .3, 0), (2, B1, 'f_gestic_listen_neutral_01', 1.0, 2.4, 170, .3, 0), (3, M2, 'm_gestic_talk_neutral_01', 2.3, 2.1, 60, .4, 0)],
    'review': [(1, M6, 'm_gestic_thoughtful_01', -1.3, 2.6, 60, .3, 0), (1, B2, 'm_gestic_talk_neutral_01', -2.6, 1.9, -50, .2, 0), (2, B1, 'f_gestic_listen_neutral_01', .2, 2.6, 190, .3, 0), (3, M1, 'm_documents_check', 2.2, 2.5, 25, .4, 'paper')],
    'ship': [(1, M1, 'm_gestic_talk_neutral_02', -.8, 1.7, -70, .3, 0), (1, M6, 'm_gestic_listen_accept_01', -2.3, 1.7, 70, .3, 0), (2, F1, 'm_documents_check', .3, 2.7, 15, .4, 'paper'), (3, B2, 'm_cell_phone_talk_01', 1.7, 2.7, 30, .4, 'phone')],
    'learn': [(1, M4, 'm_work_mid', -2.6, 2.6, 185, .3, 0), (2, B1, 'f_gestic_talk_neutral_01', .5, 2.8, 60, .5, 0), (2, B2, 'm_gestic_listen_neutral_01', 1.6, 2.6, -70, .3, 0), (3, F1, 'm_documents_check', 2.0, 1.7, 30, .4, 'paper')],
    'groundwork': [(1, F1, 'm_documents_check', -2.5, .5, 15, .4, 'paper'), (2, M6, 'm_work_mid', 1.9, .35, 180, .3, 0), (3, M2, 'm_gestic_talk_neutral_01', 4.2, .4, 40, .3, 0)]}
if job in ('roomloop', 'crew') and not os.environ.get('FIRST_POSES'):  # seen from inside, the two reviewers face each other over the change. The home films keep the first poses, so they stay alike from part to part
    CREW['review'][:2] = [(1, M6, 'm_gestic_listen_accept_01', -.95, 2.4, -65, .3, 0), (1, B2, 'm_gestic_talk_neutral_01', -2.3, 2.1, 60, .2, 0)]
def station(r, x, y, z):
    if r != 'groundwork': fittings(r, x, y, z)
    for cid, (lv, dx, dy, rz, k) in MACH[r].items():
        if lv > LEVEL: continue
        unit(f'{r}/{cid}'); X_, Y_ = x + dx, y + dy
        if cid == 'spec': whiteboard(X_, Y_, z, 2.8, 1.9, ((-.25, 0, 'yellow'), (-.25, 1, 'yellow'), (-.25, 2, 'yellow'), (.25, 0, 'green'), (.25, 1, 'blue')), (0,)); words(X_, Y_, z, 2.8, ('WANTED', 'PROOF'), (-.25, .25))
        elif cid == 'board': whiteboard(X_, Y_, z, 2.8, 1.9, ((-.25, 0, 'blue'), (-.25, 1, 'red'), (.25, 0, 'green')), (0,)); words(X_, Y_, z, 2.8, ('CHOICES', 'DECIDED'), (-.25, .25))
        elif cid == 'numbers': screens(X_, Y_, z, 2, 2)
        else: put(cid, (X_, Y_, z + .06 if r != 'groundwork' else z), rz, k)
    unit(r)
    for lv, who, clp, dx, dy, rz, st, prop in CREW[r]:
        if lv <= LEVEL: man(who, clp, (x + dx, y + dy, z + (.06 if r != 'groundwork' else 0)), R_(rz), st, prop=prop or None)
def fittings(r, x, y, z, w=8):
    unit(r); bk = y + 4.95; odd = r in ('intake', 'plan', 'review', 'learn')
    for j, (m, rr) in enumerate((('pipe', .09), ('pipe2', .06), ('yellow', .05))[:2 if odd else 3]): tube((x - w / 2 + .2, bk - .12, z + 3.45 + j * .24), (x + w / 2 - .2, bk - .12, z + 3.45 + j * .24), rr, m)
    for s_ in (-1, 1): tube((x + s_ * 3.85, bk - .15, z), (x + s_ * 3.85, bk - .15, z + 3.4), .07, 'pipe2' if odd else 'pipe')
    if odd: [box((x + k * 2.4, y + 2.6, z + 3.8), (.16, 4.6, .3), 'steel') for k in (-1, 0, 1)]
    else: box((x, bk - 2.2, z + 3.78), (w * .8, .42, .34), 'clad')
def big(r, x, y):
    """The equipment behind each bay: every station has its own outline against the sky."""
    unit(r)
    if r == 'product': sphere(x - 2, y + 5.5, 2.9, 6.6); column(x + 2.9, y + 5, .55, 13, 'clad', 3); drum(x + .5, y + 1.6, 6, .8, 3.4)
    if r == 'intake': tank(x - 2.1, y + 5, 2.6, 8.6, 'white'); tank(x + 2.9, y + 6, 2.1, 11, 'clad2'); pumps(x - 1, y + .8, 3)
    if r == 'plan': column(x - 2.4, y + 4, .9, 19, 'clad', 4, -1); column(x + 1.0, y + 5, .7, 23, 'clad2', 5); frame(x - 1, y + 1, 4.6, 3, 9, 2, nx=1); drum(x + 1.4, y + 2.5, 10.4, .75, 3.6)
    if r == 'build': frame(x - 3.6, y + 1.6, 6.6, 5.4, 27, 7, stair=1); lathe(x - .3, y + 4.3, [(8, .5), (11, 2.0), (17, 2.0), (19, 1.0), (22, 1.0), (22.6, .3)], 'rusty'); pipe([(x - .3, y + 4.3, 22.4), (x - .3, y + 4.3, 25), (x + 2.2, y + 4.3, 25), (x + 2.2, y + 4.3, 10)], .5, 'cream'); stack(x - 4.6, y + 5.5, .42, 31, 'cream', bands=True); drum(x - .2, y + 3, 5.8, .8, 4)
    if r == 'verify': column(x - 2.9, y + 4, 1.15, 17, 'vessel', 4, -1); column(x + .4, y + 5, .8, 21, 'clad', 5); column(x + 3.1, y + 4.2, .95, 15, 'clad2', 3); pumps(x - 2, y + .8, 4)
    if r == 'review': furnace(x - .4, y + 4.2, 6, 4.6, 10.5); stack(x - .4, y + 4.2, .85, 21, 'dark', steam=.75, z0=0); stack(x + 3.9, y + 6, .45, 26, 'clad2', steam=1.0); pipe([(x - 3, y + 3, 7), (x - 4.4, y + 3, 7), (x - 4.4, y + 3, 1.5)], .55, 'clad')
    if r == 'ship': [tank(x - 3 + i * 2.9, y + 5, 1.32, 13, ('white', 'clad', 'white')[i]) for i in range(3)]; frame(x - 4.4, y + 1, 8.6, 1.8, 9, 2, nx=3, stair=0); pipe([(x - 3, y + 5, 13), (x - 3, y + 5, 15), (x + 2.8, y + 5, 15), (x + 2.8, y + 5, 13)], .26, 'pipe')
    if r == 'learn': stack(x + 2.6, y + 6, .5, 24, 'grey', steam=.8, bands=True); column(x - 1.9, y + 4.6, 1.05, 14, 'clad', 3); sphere(x + .9, y + 9, 2.3, 6); drum(x + .8, y + 2, 5.9, .7, 3.4)
def far(y0=24, n=26, x0=-46, x1=W + 46):
    unit(None)
    for i in range(n):
        x = x0 + (x1 - x0) * (i + rnd.random() * .8) / n; y = y0 + rnd.uniform(0, 34); k = rnd.random()
        if k < .42: column(x, y, rnd.uniform(.5, 1.1), rnd.uniform(9, 22), rnd.choice(('clad', 'clad2', 'vessel')), rnd.randint(2, 4))
        elif k < .6: frame(x, y, 5, 4, rnd.uniform(8, 17), 3, stair=0, nx=1)
        elif k < .76: stack(x, y, .4, rnd.uniform(16, 27), rnd.choice(('grey', 'cream', 'clad2')))
        elif k < .9: tank(x, y, rnd.uniform(2, 4), rnd.uniform(5, 8))
        else: furnace(x, y, 5, 4, 9)
    for y in (y0 - 3, y0 + 13): rack(x0, x1, y, 6.5, 2.6, False)
def yard(y=-1):
    unit(None); box((W / 2, 60, -.1), (700, 400, .2), 'soil'); box((W / 2, 14, -.05), (W + 300, 190, .14), 'ground')
    for k in (-6.4, -11.8): box((W / 2, k, .024), (W + 110, .14, .006), 'yellow')
    for i in range(8): box((X[ROOMS[i]], -4.0, .05), (6.4, .5, .05), 'concrete')
    for i in range(9): x = i * PITCH; tube((x, -1.6, 0), (x, -1.6, 1), .09, 'yellow'); lamp((x, -3.4, 6.2), 6.2, 26)
def road_people():
    unit(None); s = 1.33 * pp.LOOP
    man(M1, 'm_walk_neutral_01', (X['intake'] + 1, -5, .02), R_(90), walk=s); man(M4, 'm_walk_neutral_02', (X['build'] - 3.6, -4.2, .02), R_(90), walk=s, phase=.3); man(F1, 'f_walk_neutral_01', (X['ship'] - .8, -5.4, .02), R_(-90), walk=s, phase=.6); man(M6, 'm_walk_neutral_01', (X['learn'] + 3, -4.4, .02), R_(-90), walk=s, phase=.1); man(B2, 'm_walk_neutral_02', (X['product'] - 3, -4.6, .02), R_(90), walk=s, phase=.8)
    man(M2, 'm_gestic_talk_neutral_02', (X['verify'] - 1, -3.6, .02), R_(70), .3); man(M6, 'm_gestic_listen_neutral_01', (X['verify'] + .1, -3.5, .02), R_(-70), .4); man(M4, 'm_cell_phone_talk_01', (X['plan'] + 4.7, -2.6, .02), R_(-15), .6)
def deck_people(z, y):
    unit('groundwork'); s = 1.33 * pp.LOOP
    man(M2, 'm_walk_neutral_01', (X['intake'] - 2, y, z), R_(90), walk=s); man(M6, 'm_walk_neutral_02', (X['review'] + 4, y, z), R_(-90), walk=s, phase=.4); man(F1, 'm_documents_check', (X['build'] - 1, y - .5, z), R_(10), .4); man(M1, 'm_idle_look_around_01', (X['verify'] + 2, y - .6, z), R_(-10), .2); man(M4, 'm_gestic_presentation_right_01', (X['learn'] - 2, y - .5, z), R_(0), .4)
HW = {'product': (8.2, 4.0, 'wall', 'steel'), 'intake': (9.2, 5.0, 'sheet2', 'dark'), 'plan': (8.4, 4.2, 'wall', 'steel'), 'build': (9.6, 5.0, 'brick', 'steel'), 'verify': (8.4, 4.4, 'wall', 'grey'), 'review': (8.8, 4.0, 'sheet', 'dark'), 'ship': (9.4, 5.0, 'navy', 'steel'), 'learn': (8.4, 4.2, 'sheet2', 'steel')}
DY = {'product': .3, 'intake': -1.4, 'plan': 0, 'build': -2.2, 'verify': .5, 'review': -.7, 'ship': -1.9, 'learn': .4}
def deck_things(z, y, xs):
    unit('groundwork')
    for c, x in zip(('map', 'safe', 'gauges'), xs): put(c, (x, y + .7, z), 0, 1.15)
def crew(y, xs=None, k=1):
    unit(None); s = 1.33 * pp.LOOP; xs = xs or (27, 28.8, 47, 56)
    for i, (x, a, c) in enumerate(zip(xs, (M1, F1, M6, M4), ('m_walk_neutral_01', 'f_walk_neutral_01', 'm_walk_neutral_02', 'm_walk_neutral_01'))): man(a, c, (x, y + i * 1.1, .02), R_((165, 165, -120, 150)[i]), walk=s, phase=i * .27)
def yard_things():
    unit(None)
    for x, y, n in ((9, -17, 5), (34, -13, 4), (68, -16, 6)): crates(x, y, 0, n)
    for i in range(9): x = 4 + i * 9.4; lathe(x, -11, [(0, .2), (.05, .2), (.05, .13), (.6, .03)], 'red', 20)
    man(M2, 'm_gestic_talk_neutral_01', (33.0, -15.2, .02), R_(60), .4); man(F1, 'm_documents_check', (34.3, -15.4, .02), R_(-40), .3); man(M6, 'm_gestic_presentation_left_01', (66.3, -18, .02), R_(20), .4); man(M4, 'm_gestic_listen_accept_01', (68, -18.6, .02), R_(-60), .3)
def plant_line(trucks=True):
    yard()
    for r in ROOMS: unit(r); house(X[r], DY[r], HW[r][0], 5.2, HW[r][1], HW[r][2], HW[r][3]); inside(r, X[r], DY[r]); big(r, X[r], 9.4)
    unit('groundwork'); z = rack(-3, W + 3, 5.9, 5.4, 2.6); deck_people(z + .02, 7.2)
    for i, r in enumerate(ROOMS): x = X[r] + 3.9; pipe([(x, 7, 5.9), (x, 7, 4.9), (x, 11.4, 4.9), (x, 11.4, 8)], .16, 'green')
    deck_things(z + .02, 7.2, (X['plan'], X['review'], X['learn'] + 1.6)); dense(0, W, 19, 25, 26, 1.1); unit(None); truck(-9, -5, 0, 'white', 'tank'); truck(W + 10, -5.4, 0, 'white'); road_people(); far(27)
def lights(hdr, k, sun=None, bay=260, pole=60):
    world(hdr, k)
    for p, e in pl.LAMPS:
        if e == 'bay': o = area(p, (p[0], p[1], 0), (6, 2.4), bay, (1, .86, .68)); 
        else: l = bpy.data.lights.new('p', 'POINT'); l.energy = pole * e / 10; l.color = (1, .7, .4); l.shadow_soft_size = .2; o = bpy.data.objects.new('p', l); sc.collection.objects.link(o); o.location = Vector(p) + Vector((0, -.4, -.2))
    if sun: d, e, c = sun; l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = .02; o = bpy.data.objects.new('s', l); sc.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
def spin(deg):
    n = sc.world.node_tree; m = n.nodes.new('ShaderNodeMapping'); t = n.nodes.new('ShaderNodeTexCoord'); m.inputs['Rotation'].default_value[2] = R_(deg); n.links.new(t.outputs['Generated'], m.inputs[0]); n.links.new(m.outputs[0], next(x for x in n.nodes if x.type == 'TEX_ENVIRONMENT').inputs[0])
def cam(loc, at, lens, shift=0):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.sensor_width = 36; c.clip_end = 900; c.shift_y = shift; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
if view == 'a': plant_line(); crew(-41, (22, 23.7, 47, 60)); yard_things(); lights('industrial_sunset_puresky', .62, ((.85, .45, -.3), 2.0, (1, .66, .42)), 330, 90); cam((W / 2, -88, 3.8), (W / 2, 0, 3.8), 37, .172)
if view == 'b':
    unit(None); box((24, 60, -.1), (700, 400, .2), 'soil'); box((24, 14, -.05), (170, 90, .14), 'ground'); UP = 5.2
    P2 = {'product': (3.9, 0, 7.8), 'intake': (12.5, 0, 8.2), 'plan': (17.4, 1, 8.4), 'build': (22.4, 0, 9.4), 'verify': (28.4, 1, 8.8), 'review': (32.4, 0, 8.4), 'learn': (40.2, 1, 8.6), 'ship': (42.8, 0, 9.4)}
    WALL = dict(product='plaster', intake='sheet2', plan='slate', build='brick', verify='tile', review='sheet', ship='navy', learn='umber')
    DECK = job in ('roomloop', 'crew') and os.environ.get('ONLY') == 'groundwork'; SOLO = os.environ.get('ONLY', '') if job in ('roomloop', 'crew') and not DECK else ''; GZ = 8.4  # one closed room needs nothing of the plant around it
    for r, (x, up, w) in P2.items():
        if (SOLO and r != SOLO) or DECK: continue
        z = UP * up; unit(r)
        with lifted(z): house(x, .5 if up else 0, w, 5.2, 4.3 if up else 4.5, WALL[r], HW[r][3], bool(up))
        station(r, x, .3 * up, z)
        if up: box((x, .6, z + .02), (w + 1.2, 3.0, .08), 'grate'); rail([(x - w / 2 - .5, -.8), (x + w / 2 + .5, -.8)], z + .06); [beam((x + s * (w / 2 + .3), -.7, 0), (x + s * (w / 2 + .3), -.7, z), .22, 'steel') for s in (-1, 1) if job != 'close']
    if not SOLO:
        unit('groundwork'); z = rack(-14, 62, 6.2, 8.4, 2.6); s = 1.33 * pp.LOOP; station('groundwork', 6.6, 6.0, z); GZ = z; unit('groundwork'); man(M2, 'm_walk_neutral_01', (62, 6.4, z), R_(-90), walk=72, phase=.3, back=True); man(M6, 'm_gestic_presentation_right_01', (23, 6.9, z), 0, .4); man(M4, 'm_walk_neutral_02', (62, 7.0, z), R_(-90), walk=72, phase=.86, back=True)
        ox = {'product': 3, 'intake': 10, 'plan': 14.5, 'build': 22.5, 'verify': 29.5, 'review': 36, 'ship': 45, 'learn': 50}
        for r, x in ox.items(): big(r, x, 11.5)
        dense(-14, 62, 10, 20, 34, 1.35); unit(None); far(24, 30, -30, 78); truck(-6.5, -3.5, 0, 'white', 'tank'); [lamp((x, -2.2, 6), 6, 30) for x in (-1, 27.6, 37.4, 49)]
        if not DECK: [man(a, c, (-12 if rz > 0 else 60, yy, .02), R_(rz), walk=72, phase=ph) for a, c, rz, yy, ph in ((M1, 'm_walk_neutral_01', 90, -5.3, .24), (F1, 'f_walk_neutral_01', -90, -6.3, .36), (M4, 'm_walk_neutral_02', 90, -5.6, .71), (M6, 'm_walk_neutral_01', -90, -6.7, .84), (M2, 'm_walk_neutral_02', 90, -17.2, .36), (F1, 'f_walk_neutral_01', 90, -18.3, .375), (M1, 'm_walk_neutral_01', -90, -20, .3))]; man(M4, 'm_gestic_talk_neutral_02', (27.0, -1.8, .02), R_(70), .3); man(M6, 'm_gestic_listen_neutral_01', (28.2, -1.7, .02), R_(-70), .4); man(M2, 'm_cell_phone_talk_01', (48.6, -1.5, .02), R_(-20), .5)
    lights('kloppenheim_06_puresky', .2, None, 330, 130); area((24, -34, 11), (24, -8, 1), (56, 3), 5200, (1, .86, .7)); cam((24, -62, 3.0), (24, 0, 3.0), 36, .2)
if view == 'c': plant_line(); dense(-30, W + 40, 46, 80, 26, 1); [rack(-60, W + 70, yy, 6.5, 2.6, False) for yy in (52, 74)]; lights('rustig_koppie_puresky', .5, ((.8, .42, -.40), 3.4, (1, .76, .54))); cam((W / 2 - 24, -58, 43), (W / 2 - 2, 6.5, 3), 32)
if view == 'd':
    unit(None); box((14, 60, -.1), (700, 400, .2), 'soil'); box((14, 10, -.05), (150, 60, .14), 'ground'); BW, BH = 9.6, 5.0
    order = ['groundwork'] * 0 + ROOMS
    grid = {'product': (0, 0), 'intake': (1, 0), 'plan': (2, 0), 'build': (2, 1), 'verify': (1, 1), 'review': (0, 1), 'ship': (0, 2), 'learn': (1, 2)}
    unit(None); frame(0, 0, BW * 3, 6, BH * 3 + 1, 3, 'steel', 1, 3, False)
    for r, (i, j) in grid.items(): x, z = BW * (i + .5), (BH + 1 / 3) * j + (.22 if j else 0); inside(r, x, .4, z); unit(r); box((x, 6, z + 2.4), (BW - .3, .12, 4.6), {'build': 'brick', 'review': 'sheet', 'ship': 'navy', 'learn': 'sheet2', 'intake': 'sheet2'}.get(r, 'wall')); [box((x + k * 2.6, 2.6, z + BH - .25), (1.7, .16, .07), 'lampw') for k in (-1, 0, 1)]; pl.LAMPS.append(((x, 2.4, z + BH - .5), 'bay'))
    unit('groundwork'); x, z = BW * 2.5, (BH + 1 / 3) * 2 + .22; put('map', (x - 2.8, 4, z), 0, 1.2); put('safe', (x, 4, z), 0, 1.2); put('gauges', (x + 2.8, 4, z), 0, 1.2); man(F1, 'm_documents_check', (x - 1, 2, z), R_(15), .4); man(M2, 'm_work_mid', (x + 2.4, 2.3, z), R_(170), .3); box((x, 6, z + 2.4), (BW - .3, .12, 4.6), 'sheet'); pl.LAMPS.append(((x, 2.4, z + BH - .5), 'bay'))
    unit(None); column(-3.4, 5, 1.2, 25, 'clad', 5, -1); column(-7.4, 7, .8, 20, 'clad2', 4, -1); column(34.5, 6, 1.0, 28, 'vessel', 5); stack(39, 8, .6, 30, 'cream', 1.0, True); stack(10, 13, .7, 31, 'grey', 1.0); furnace(44, 7, 6, 5, 11); tank(-13.5, 8, 3.4, 9); sphere(-21, 8, 3, 6.6); drum(8, 3, 17.6, .9, 5); drum(20, 3, 17.6, .9, 5); column(16, 10, 1.3, 24, 'rusty', 2); rack(-40, -9, 3, 6, 2.6); rack(32.6, 70, 3, 6, 2.6)
    s = 1.33 * pp.LOOP; man(M1, 'm_walk_neutral_01', (-9, -3, .02), R_(90), walk=s); man(M6, 'm_walk_neutral_02', (38, -3.5, .02), R_(-90), walk=s, phase=.4); man(M4, 'm_gestic_talk_neutral_01', (31.6, -2.6, .02), R_(60), .4); man(M2, 'm_gestic_listen_neutral_01', (32.8, -2.5, .02), R_(-60), .4); truck(-15, -5, 0, 'white', 'tank'); dense(-26, -2, 9, 16, 12, 1.4); dense(31, 58, 9, 16, 12, 1.4); dense(0, 29, 9, 14, 12, 2.0); far(20, 26, -50, 80); crew(-15.5, (5, 6.4, 24), 1)
    for k in range(3): unit(None); pipe([(-1.2, -.4 - .35 * k, 0), (-1.2, -.4 - .35 * k, 17 + .4 * k), (30, -.4 - .35 * k + 1, 17 + .4 * k)], .13 + .04 * k, ('pipe', 'pipe2', 'clad')[k])
    [beam((BW * i, .1, (BH + 1/3) * j), (BW * i + s * 1.5, .1, (BH + 1/3) * (j + 1) - .1), .12, 'steel') for i in range(4) for j in range(0)  for s in (-1, 1)]
    lights('industrial_sunset_puresky', .42, None, 330, 80); cam((14.6, -44, 4.2), (14.6, 0, 4.2), 32, .16)
SP = {'a': 262, 'b': 185, 'c': 0, 'd': 138}
if len(sys.argv) > 5 and job == 'test': SP[view] = float(sys.argv[5])
spin(SP[view])
if view == 'a': t_ = sc.world.node_tree; bg = t_.nodes['Background']; src = bg.inputs[0].links[0].from_socket; mx = t_.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; t_.links.new(src, mx.inputs[6]); mx.inputs[7].default_value = (1.12, .90, .80, 1); t_.links.new(mx.outputs[2], bg.inputs[0])
PLAN = {'a': (X['plan'], 0, 0), 'c': (X['plan'], 0, 0), 'b': (17.4, .5, 5.2), 'd': (BW * 2.5 if view == 'd' else 0, .4, 0)}[view]
ROOM = sys.argv[5] if job == 'close' and len(sys.argv) > 5 else ''
def look(room):  # 2500 x 1330: the right part is only wall, for the card to lie on
    sc.render.resolution_x, sc.render.resolution_y = 2500, 1330
    if room == 'groundwork': cam((7.4, .3, GZ + 2.2), (7.2, 7.5, GZ + 1.35), 16.13); sc.camera.data.shift_x = .193
    else: x, up, _ = P2[room]; y, z = .3 * up, UP * up; cam((x + .5, y - 2.0, z + 2.0), (x + .1, y + 3.6, z + 1.72), 14.6); sc.camera.data.shift_x = .187
def key_light(room):
    """A soft window from the camera's left, so faces and cloth have a light and a dark side."""
    global KEY
    if KEY: bpy.data.objects.remove(KEY, do_unlink=True); KEY = None
    if room == 'groundwork': return
    x, up, _ = P2[room]; y, z = .3 * up, UP * up; KEY = area((x - 1.2, y - 2.6, z + 3.3), (x - 1.4, y + 3, z + 1.1), (2.2, 1.6), 150, (1, .95, .88))
KEY = None
if ROOM or job == 'roomloop': fill = area((5, 2, GZ + 5), (6.5, 7.5, GZ + 1), (5, 3), 520, (1, .84, .64)); look('plan' if ROOM in ('all', '') else ROOM)
elif job == 'close': x, y, z = PLAN; cam((x + 1.3, y - 1.15, z + 1.85), (x - .25, y + 3.6, z + 1.72), 21)
if job in ('video', 'close', 'still', 'roomloop', 'sky'):
    import os
    sc.cycles.samples = int(os.environ.get('SPP', 28)); sc.cycles.denoiser = os.environ.get('DN', 'OPENIMAGEDENOISE'); sc.cycles.denoising_use_gpu = True; sc.cycles.volume_step_rate = 5
build(); sc.cycles.transparent_max_bounces = 12; sc.cycles.volume_bounces = 3; sc.cycles.volume_step_rate = 3 if job not in ('video', 'sky') else 6
if job != 'id' and view != 'x': steam_plumes(0)
def at(t):
    pp.pose(t); 
    if job != 'id': steam_plumes(t * pp.LOOP * .5)
def idmap(ids, of, name):
    tab = {}; mm = {}
    def flat(col): m = bpy.data.materials.new('id'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); o = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0], o.inputs[0]); return m
    for i, u in enumerate(ids): v = ((i % 3 + 1) / 3, (i // 3 + 1) / 3, .5); mm[u] = flat(v); tab[u] = [round(q * 255) for q in v]
    mm[None] = flat((0, 0, 0)); crew = {m for w in pp.ALL for m in w['meshes']} | {w['prop'][1] for w in pp.ALL if w['prop']}
    for o in list(sc.objects):
        if o.type == 'LIGHT' or o in crew or o.name.startswith('steam'): o.hide_render = True
        if o.type not in ('MESH', 'CURVE', 'FONT'): continue
        for sl in o.material_slots: sl.link = 'OBJECT'; sl.material = mm.get(of(OWN.get(o)), mm[None])
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.cycles.samples = 1
    sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = .01; sc.render.dither_intensity = 0; shoot(name, pct); json.dump(tab, open(R / 'out' / f'{name}.json', 'w'))
t0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0
print('polys', sum(len(o.data.polygons) for o in sc.objects if o.type == 'MESH'), flush=True)
if job == 'close' and not ROOM: at(.2); shoot(f'close-{view}', pct)
if ROOM:
    at(0); todo = list(MACH) if ROOM == 'all' else [ROOM]
    for r in (os.environ.get('ONLY', '').split() or todo): look(r); fill.hide_render = r != 'groundwork'; shoot(f'close-{view}-{r}-{LEVEL}', pct)
    for r in (os.environ.get('ONLY', '').split() or todo): look(r); idmap(list(MACH[r]), lambda u: (u or '').split('/')[1] if (u or '').startswith(r + '/') else None, f'id-{r}-{LEVEL}')
if job in ('test', 'still'): at(t0); shoot(f'sk-{view}-{LEVEL}' + (sys.argv[5] if len(sys.argv) > 5 else ''), pct)
if job == 'id': at(t0); idmap(ROOMS + ['groundwork'], lambda u: (u or '').split('/')[0] or None, f'id-{view}')
FPS_ = 8 if job == 'video' else 4 if job == 'sky' else 15
def give_way():
    """The server is shared: leave when memory runs low (exit 75). moving.sh waits for room and carries on."""
    import pathlib
    m = pathlib.Path('/proc/meminfo')
    if m.exists() and int(m.read_text().split('MemAvailable:')[1].split()[0]) < 1.6e6: print('GAVE WAY', flush=True); sys.exit(75)
from bpy_extras.object_utils import world_to_camera_view
def crop(pts, pct_, pad):
    """Render only the part of the picture around these points. Returns that part in pixels: left, top, width, height."""
    rd = sc.render; w, h = rd.resolution_x * pct_ // 100, rd.resolution_y * pct_ // 100; bpy.context.view_layer.update(); q = [world_to_camera_view(sc, sc.camera, Vector(p)) for p in pts]; q = [p for p in q if p.z > .1]
    x0, x1 = (max(0, min(w, round(f(p.x for p in q) * w + d))) for f, d in ((min, -pad), (max, pad))); y0, y1 = (max(0, min(h, round(f(p.y for p in q) * h + d))) for f, d in ((min, -pad), (max, pad)))
    rd.use_border = rd.use_crop_to_border = True; rd.border_min_x, rd.border_max_x, rd.border_min_y, rd.border_max_y = (x0 + .01) / w, (x1 + .01) / w, (y0 + .01) / h, (y1 + .01) / h; return [x0, h - y1, x1 - x0, y1 - y0]
def folder(n): d = R / 'out' / n; d.mkdir(exist_ok=True); return d
def rows(a, b):  # only these rows of the picture, over its full width
    rd = sc.render; h = rd.resolution_y * pct // 100; rd.use_border = rd.use_crop_to_border = True; rd.border_min_x, rd.border_max_x, rd.border_min_y, rd.border_max_y = 0, 1, (h - b + .01) / h, min(1, (h - a + .01) / h)
if job in ('video', 'sky'):  # people are all below row 490 and the smoke above it. The smoke is slow and the same at every level: drawn once, 4 times a second
    N = int(pp.LOOP * FPS_); d = folder('sky' if job == 'sky' else f'b-{LEVEL}'); H_ = sc.render.resolution_y * pct // 100; rows(*((0, H_ * 510 // 918) if job == 'sky' else (H_ * 490 // 918, H_)))
    for f in range(int(sys.argv[5]), int(sys.argv[6])):
        if not (d / f'{f:04d}.png').exists():
            give_way(); steam_plumes(f / N * pp.LOOP * .5) if job == 'sky' else pp.pose(f / N); shoot(f'{d.name}/{f:04d}', pct)
if job == 'crew':  # where people stand in front of the machines: white people on black, at 12 moments of the loop
    r = os.environ['ONLY']; look(r); mine = [w for w in pp.ALL if (OWN.get(w['meshes'][0]) or '').split('/')[0] == r and w['loc'].x < (14 if r == 'groundwork' else 99)]; people = {m for w in mine for m in w['meshes']} | {w['prop'][1] for w in mine if w['prop']}
    def flat(v): m = bpy.data.materials.new('who'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (v, v, v, 1); o = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0], o.inputs[0]); return m
    on, off = flat(1), flat(0)
    for o in list(sc.objects):
        if o.type == 'LIGHT' or o.name.startswith('steam'): o.hide_render = True
        if o.type not in ('MESH', 'CURVE', 'FONT'): continue
        for sl in o.material_slots: sl.link = 'OBJECT'; sl.material = on if o in people else off
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False
    for k in range(12): pp.pose(k / 12, mine); shoot(f'who-{r}-{LEVEL}-{k:02d}', pct)
if job == 'roomloop':
    N = int(pp.LOOP * FPS_); spp = sc.cycles.samples
    BIG = int(os.environ.get('BIG', 140))  # the still, in % of 2500 x 1330: sharp on a retina screen
    for r in os.environ['ONLY'].split():
        d = folder(f'r-{r}-{LEVEL}'); look(r); key_light(r); fill.hide_render = r != 'groundwork'; sc.render.use_border = False; at(0)
        mine = [w for w in pp.ALL if (OWN.get(w['meshes'][0]) or '').split('/')[0] == r and w['loc'].x < (14 if r == 'groundwork' else 99)]; assert mine, r
        for w in mine: pp.finer(w)
        if not (R / 'out' / f'close-b-{r}-{LEVEL}.png').exists(): sc.cycles.samples = spp; shoot(f'close-b-{r}-{LEVEL}', BIG)
        pts = []
        for k in range(24): pp.pose(k / 24, mine); pts += [w['arm'].matrix_world @ p for w in mine for b in w['arm'].pose.bones for p in (b.head, b.tail)]
        pts = [p + Vector(o) for p in pts for o in ((-.14, 0, 0), (.14, 0, 0), (0, 0, .28), (0, 0, -.06))]  # hair, fingers and shoes reach past the bones
        json.dump(crop(pts, pct, 26), open(d / 'crop.json', 'w')); sc.cycles.samples = 16
        for f in range(N):
            if not (d / f'{f:04d}.png').exists(): give_way(); pp.pose(f / N, mine); shoot(f'{d.name}/{f:04d}', pct)
            if len(sys.argv) > 4 and f + 1 >= int(sys.argv[4]) > 0: break
