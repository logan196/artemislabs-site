"""Edge and registration check for the callosal FA difference (BTBR vs C57BL/6J).
Inputs: the shipped 8-bit template-space volumes (site/data/vol), so anyone can rerun it.
Tests: (1) eroded ROI core vs its 1-voxel shell, (2) distance of the ROI to the brain-mask edge,
(3) ROI shifted by 1 voxel in each of 6 directions, (4) per-mouse registration similarity
(Pearson r of FA with the control mean, leave-one-out for controls) and whether it explains CC FA."""
import json, numpy as np
from scipy import ndimage, stats
D = 'site/data/'; M = json.load(open(D + 'mice.json')); sh = tuple(M['shape']); vm = M['vmax']['fa']
ld = lambda k: np.fromfile(D + 'vol/' + k + '.u8', np.uint8).reshape(sh).astype(np.float64)
R = ld('rois').astype(int); MK = ld('mask') > 0; vox = 0.13
cc = R == 1; core = ndimage.binary_erosion(cc); shell = cc & ~core
ids = [m['id'] for m in M['mice']]; grp = np.array([m['group'] == 'BTBR' for m in M['mice']])
FA = {i: ld(i + '_fa') / 255 * vm for i in ids}
def g_ci(b, c):
    nb, nc = len(b), len(c); sp = np.sqrt(((nb - 1) * b.var(ddof=1) + (nc - 1) * c.var(ddof=1)) / (nb + nc - 2))
    d = (b.mean() - c.mean()) / sp; J = 1 - 3 / (4 * (nb + nc) - 9); g = d * J
    se = np.sqrt((nb + nc) / (nb * nc) + g * g / (2 * (nb + nc))); return g, g - 1.96 * se, g + 1.96 * se
def test(mask, name):
    v = np.array([FA[i][mask].mean() for i in ids]); b, c = v[grp], v[~grp]
    t, p = stats.ttest_ind(b, c, equal_var=False); g, lo, hi = g_ci(b, c)
    print(f'{name:<26} n_vox {int(mask.sum()):>5}  C57 {c.mean():.3f}  BTBR {b.mean():.3f}  {100*(b.mean()-c.mean())/c.mean():+6.1f}%  g {g:+.2f} [{lo:+.2f}, {hi:+.2f}]  Welch p {p:.1e}')
    return dict(name=name, n_vox=int(mask.sum()), ctrl=c.mean(), btbr=b.mean(), pct=100 * (b.mean() - c.mean()) / c.mean(), g=g, lo=lo, hi=hi, p=p)
out = {'rows': []}
print('# 1. core vs shell (CC ROI eroded by one voxel, 6-connected)')
for m, n in [(cc, 'CC full ROI'), (core, 'CC core (eroded 1 vox)'), (shell, 'CC shell (outer 1 vox)')]: out['rows'].append(test(m, n))
dist = ndimage.distance_transform_edt(MK) * vox
print(f'# 2. CC ROI distance to brain-mask edge: min {dist[cc].min():.2f} mm, median {np.median(dist[cc]):.2f} mm')
out['edge_mm'] = [float(dist[cc].min()), float(np.median(dist[cc]))]
print('# 3. ROI shifted by one voxel (0.13 mm)')
shifts = []
for ax, nm in [(0, 'L-R'), (1, 'D-V'), (2, 'A-P')]:
    for s in (-1, 1):
        r = test(np.roll(cc, s, axis=ax) & MK, f'CC shifted {nm} {s:+d}'); shifts.append(r)
out['shift_pct'] = [min(r['pct'] for r in shifts), max(r['pct'] for r in shifts)]; out['shift_pmax'] = max(r['p'] for r in shifts)
print('# 4. registration similarity: r(FA, control mean) inside the mask, leave-one-out for controls')
ctrl = [i for i, b in zip(ids, grp) if not b]; sim = []
for i, b in zip(ids, grp):
    ref = np.mean([FA[j] for j in ctrl if j != i], axis=0); sim.append(np.corrcoef(FA[i][MK], ref[MK])[0, 1])
sim = np.array(sim); ccfa = np.array([m['cc_fa'] for m in M['mice']])
t, p = stats.ttest_ind(sim[grp], sim[~grp], equal_var=False)
print(f'similarity C57 {sim[~grp].mean():.3f} (min {sim[~grp].min():.3f})  BTBR {sim[grp].mean():.3f} (min {sim[grp].min():.3f})  Welch p {p:.1e}')
rho, pr = stats.spearmanr(sim[grp], ccfa[grp]); print(f'within BTBR, Spearman rho(similarity, CC FA) {rho:+.2f} p {pr:.2f}')
X = np.c_[np.ones(17), grp, sim]; beta = np.linalg.lstsq(X, ccfa, rcond=None)[0]
print(f'CC FA ~ group + similarity: group effect {beta[1]:+.3f} FA (unadjusted {ccfa[grp].mean()-ccfa[~grp].mean():+.3f})')
out.update(sim={i: float(s) for i, s in zip(ids, sim)}, sim_p=float(p), rho=float(rho), rho_p=float(pr), adj=float(beta[1]))
json.dump(out, open('work/edge_check.json', 'w'), indent=1, default=float)
