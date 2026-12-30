"""A stopgap for the home screen until the 96 second loop is rendered: the first film at a third of its speed, with the steps between computed."""
import cv2, numpy as np, pathlib, subprocess, sys, concurrent.futures as cf
R = pathlib.Path(__file__).parent
def one(l):
    f = [cv2.imread(str(R / f'out/v-b{l}/{i:04d}.png')).astype(np.float32) for i in range(108)]
    ring = [f[100 + i] * (1 - (i + 1) / 9) + f[i] * ((i + 1) / 9) for i in range(8)] + f[8:100]; h, w = f[0].shape[:2]; ring = ring[-3:] + ring + ring[:4]
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '20', '-i', '-', '-vf', 'minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,setpts=3*PTS,trim=start_frame=9:end_frame=309,setpts=PTS-STARTPTS,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-r', '20', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv', '-g', '999', '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-movflags', '+faststart', str(R.parent / f'public/scene/home-{l}.mp4')], stdin=subprocess.PIPE)
    for x in ring: p.stdin.write(np.clip(x, 0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); assert p.wait() == 0; return l
for l in sys.argv[1:]: print('made', one(int(l)))
