"""A stopgap for the home screen until the slow loop is rendered: only the smoke moves, a third of its old speed; the people stand still."""
import cv2, numpy as np, pathlib, subprocess
R = pathlib.Path(__file__).parent; k = np.linspace(0, 1, 20, dtype=np.float32)[:, None, None]
for l in (1, 2, 3):
    f = [cv2.imread(str(R / f'out/v-b{l}/{i:04d}.png')).astype(np.float32) for i in range(108)]; low = f[0]; h, w = low.shape[:2]
    top = [f[i][:510] for i in range(108)]; loop = [top[i] if i >= 25 else None for i in range(100)]
    n = 83; ring = [top[i + 25] if i < n - 25 else top[i + 25] * (1 - (i - n + 26) / 26) + top[i + 25 - n] * ((i - n + 26) / 26) for i in range(n)]
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '20', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv', '-g', '999', '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-movflags', '+faststart', str(R.parent / f'public/scene/home-{l}.mp4')], stdin=subprocess.PIPE)
    for i in range(n * 3):
        a, q = i // 3, i % 3 / 3; t = ring[a] * (1 - q) + ring[(a + 1) % n] * q
        p.stdin.write(np.clip(np.vstack([t[:490], t[490:] * (1 - k) + low[490:510] * k, low[510:]]), 0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); assert p.wait() == 0
