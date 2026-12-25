# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy>=2.0", "pillow>=10.0"]
# ///
"""Bake the underwater light field for room 11. Run with uv run tools/lagoon_caustics.py.

The sun is overhead. Sample a periodic ocean height field, refract collimated
rays through its normals and count photons striking the receiving plane. The
64 frames span six seconds without duplicating the first frame at the end.

The 4096x4096 atlas is row-major from the upper left (flipY=false), 8x8 cells
of 512x512 including two wrapped border pixels per side. Sample as linear data
without mipmaps at (cell * 512 + 2 + fract(worldUV) * 508) / 4096.
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / 'public/assets/lagoon/caustics.webp'
SIDE, BORDER, GRID = 508, 2, 8
FRAMES = GRID * GRID
TAU = 2 * np.pi
ETA = 1.0 / 1.333


class Water:
    """Fourier waves on a torus. The wavelengths and phase speeds both tile."""

    def __init__(self, samples=2048, seed=1977, scale=1.30, focus=1.23):
        rng = np.random.default_rng(seed)
        self.samples = samples
        freq = np.arange(-40, 41)
        u, v = np.meshgrid(freq, freq)
        self.indices = (v % samples, u % samples)
        self.k = (u + 1j*v) * (TAU / SIDE)
        radius = np.abs(self.k)
        band = np.hypot(.94*u, 1.06*v) / scale
        # Design the curvature spectrum directly. The swells vary the focal
        # plane, shorter waves branch and feather the brightest folds.
        curvature = (np.exp(-.5*((band-9.4)/3.0)**2)
                     + .55*np.exp(-.5*((band-4.5)/1.6)**2)
                     + .305*np.exp(-.5*((band-17.5)/4.2)**2))
        curvature[radius == 0] = 0
        heights = curvature / np.maximum(radius, 1e-6)**2
        coeff = heights * (rng.normal(size=u.shape) + 1j*rng.normal(size=u.shape))
        # RMS over every wave, fixed for the whole sequence to avoid pulsing.
        self.coeff = coeff * (.195 / np.sqrt(.5*np.sum(np.abs(coeff*radius)**2)))
        bend = np.sqrt(.5*np.sum(np.abs(self.coeff*radius**2)**2))
        self.depth = focus / ((1-ETA)*bend)
        # Deep water dispersion, quantised to whole cycles per loop.
        cycles = 1.26*np.sqrt(band/10)
        self.cycles = np.maximum(1, np.floor(cycles + rng.random(size=u.shape)))
        self.spectrum = np.zeros((samples, samples), dtype=np.complex64)
        self.xy = (np.arange(samples, dtype=np.float32)+.5) * (SIDE/samples)

    def waves(self, frame):
        z = self.coeff * np.exp(1j * TAU * frame / FRAMES * self.cycles)
        height = .5*(z + z[::-1, ::-1].conj())
        # The conjugate symmetry makes both derivatives real, so one complex
        # inverse FFT can reconstruct the pair of slopes simultaneously.
        self.spectrum[self.indices] = 1j * self.k * height
        slopes = np.fft.ifft2(self.spectrum, norm='forward')
        self.spectrum[self.indices] = height
        surface = np.fft.ifft2(self.spectrum, norm='forward').real
        return surface, slopes.real, slopes.imag

    def photons(self, frame):
        h, dx, dy = self.waves(frame)
        # Snell's law with I = (0,0,-1), N = normalize((-dx,-dy,1)).
        nz2 = 1 / (1 + dx*dx + dy*dy)
        bend = np.sqrt((1 - ETA**2) * nz2 + (ETA*nz2)**2) - ETA*nz2
        distance = (self.depth + h) * bend / (ETA + bend)
        x = np.floor(self.xy + dx*distance).astype(np.int32) % SIDE
        y = np.floor(self.xy[:, None] + dy*distance).astype(np.int32) % SIDE
        hits = np.bincount((x + y*SIDE).ravel(), minlength=SIDE*SIDE)
        return hits.reshape(SIDE, SIDE).astype(np.float32) * (SIDE/self.samples)**2


def blur(field, sigma):
    """Separable periodic Gaussian for finite source size and light scatter."""
    x = np.arange(int(np.ceil(sigma * 3.5))+1)
    weights = np.exp(-.5*(x/sigma)**2)
    weights /= weights[0]+2*sum(weights[1:])
    for axis in (0, 1):
        out = field * np.float32(weights[0])
        for k, weight in enumerate(weights[1:], 1):
            out += np.float32(weight)*(np.roll(field, k, axis) + np.roll(field, -k, axis))
        field = out
    return field


def expose(light):
    irradiance = .825*blur(light, 2.22) + .175*blur(light, 5.0)
    return np.clip(.08 + .92*(1-np.exp(-.54*irradiance**1.37)), 0, 1)


def bake():
    water = Water()
    cells = []
    for i in range(FRAMES):
        values = expose(water.photons(i))
        cells.append(np.pad(np.rint(255*values).astype(np.uint8), BORDER, mode='wrap'))
        if (i+1) % GRID == 0:
            print(f'Baked {i+1}/{FRAMES}', flush=True)
    atlas = np.vstack([np.hstack(cells[i:i+GRID]) for i in range(0, FRAMES, GRID)])
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(atlas).save(TARGET, quality=94, method=6)
    print(f'{TARGET} · {TARGET.stat().st_size/1024:.0f} KiB')


if __name__ == '__main__':
    bake()
