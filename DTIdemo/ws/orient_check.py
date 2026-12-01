"""Colour-FA orientation check and per-mouse ROI recompute (DIPY outputs from the Artemis BTBR pipeline)."""
import json, numpy as np, nibabel as nib, dipy, sys
from scipy import ndimage as ndi
from dipy.reconst.dti import color_fa
sys.path.insert(0, '/workspace/artemis_cohort_mosaic/pipeline'); from subjects import SUBJECTS
W = '/workspace/artemis_cohort_mosaic/work'
print(f'dipy {dipy.__version__} | 17 mice | test: cortex fibres should run radially (perpendicular to the brain surface)')
PERM = {'as stored (x,y,z)': [0, 1, 2], 'y<->z swapped': [0, 2, 1], 'x<->y swapped': [1, 0, 2], 'x<->z swapped': [2, 1, 0]}
res = {k: [] for k in PERM}
for s in sorted(SUBJECTS):
    z = np.load(f'{W}/{s}/native.npz'); fa, v1 = z['fa'], z['v1']; m = nib.load(f'{W}/{s}/mask.nii.gz').get_fdata() > 0
    vs = np.sqrt((z['affine'][:3, :3]**2).sum(0))
    d = ndi.distance_transform_edt(m, sampling=vs) / vs.min()
    rib = m & (d >= 2) & (d <= 6) & (fa > .08) & (fa < .4)
    n = np.stack(np.gradient(ndi.gaussian_filter(d, 1.5), *vs), -1)[rib]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    e = v1[rib]
    row = []
    for k, p in PERM.items():
        r = float(np.abs((e[:, p] * n).sum(1)).mean()); res[k].append(r); row.append(r)
    print(f'{s} ({SUBJECTS[s][0]:>8}) ribbon voxels {rib.sum():6d} | ' + ' '.join(f'{x:.3f}' for x in row))
print('mean |v1 . surface normal| (0.5 = random, higher = more radial):')
for k in PERM: print(f'  {k:<20} {np.mean(res[k]):.3f}  wins {sum(np.argmax([res[q][i] for q in PERM]) == list(PERM).index(k) for i in range(17))}/17')
best = max(PERM, key=lambda k: np.mean(res[k])); print('verdict:', best, '-> colour FA green = stored ey (front-back), blue = stored ez (up-down)' if best == 'y<->z swapped' else '')
# DIPY colour FA on corrected vectors, one mouse, as a sanity check of the display mapping
z = np.load(f'{W}/ag120215c/native.npz'); ev = np.zeros(z['v1'].shape + (3,)); ev[..., 0] = z['v1'][..., [0, 2, 1]]
rgb = color_fa(z['fa'], ev); print('dipy color_fa(ag120215c, corrected) mean R,G,B in FA>0.3:', np.round(rgb[z['fa'] > .3].mean(0), 3).tolist())
# recompute per-mouse ROI FA in template space and compare with stats.json
st = json.load(open(f'{W}/stats.json')); R = np.asarray(nib.load('/workspace/artemis_cohort_mosaic/site/data/vol/rois.nii.gz').dataobj)
BM = np.load(f'{W}/brainmask_tmpl.npy'); ii, jj, kk = np.nonzero(BM)
lo = np.maximum([ii.min()-2, jj.min()-2, kk.min()-2], 0); C = tuple(slice(a, a+b) for a, b in zip(lo, R.shape))
roi = {r['key']: r for r in st['rois_all']}; mx = 0
for s in sorted(SUBJECTS):
    fa = np.load(f'{W}/{s}/tmpl.npz')['fa'][C]
    for lab, key in [(1, 'cc'), (2, 'hc')]: mx = max(mx, abs(fa[R == lab].mean() - roi[key]['stats']['fa']['values'][s]))
print(f'ROI recompute: CC and HC FA for 17 mice, max abs diff vs stats.json = {mx:.2e}', 'PASS' if mx < 1e-4 else 'CHECK')
