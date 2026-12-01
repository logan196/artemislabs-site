"""Per-mouse browser volumes, gallery thumbnails and per-mouse ROI table for the BTBR DTI workspace.
Source: /workspace/artemis_cohort_mosaic/work/<sid>/tmpl.npz (DIPY 1.12.1 tensor maps, SyN-registered to the study template).
Colour FA uses the corrected channel order (green = stored ey = front-back, blue = stored ez = up-down); see work/orient_check.py."""
import json, os, sys, numpy as np, nibabel as nib
from PIL import Image
sys.path.insert(0, '/workspace/artemis_cohort_mosaic/pipeline'); from subjects import SUBJECTS
W = '/workspace/artemis_cohort_mosaic/work'; O = '/workspace/autism-dti-portal-v2/workspace_v2/site/data'
for d in ['vol', 'thumb']: os.makedirs(f'{O}/{d}', exist_ok=True)
sids = sorted(SUBJECTS); grp = {s: SUBJECTS[s][0] for s in sids}
lab = {}; nb = nc = 0
for s in sids:
    if grp[s] == 'BTBR': nb += 1; lab[s] = f'BTBR-{nb:02d}'
    else: nc += 1; lab[s] = f'C57-{nc:02d}'
BM = np.load(f'{W}/brainmask_tmpl.npy'); ii, jj, kk = np.nonzero(BM)
lo = np.maximum([ii.min()-2, jj.min()-2, kk.min()-2], 0); hi = np.minimum([ii.max()+3, jj.max()+3, kk.max()+3], BM.shape)
C = tuple(slice(a, b) for a, b in zip(lo, hi)); SH = [int(b-a) for a, b in zip(lo, hi)]
VMAX = dict(fa=0.8, md=1.0, rd=0.9, dec=0.6)
def q(v, vmax): return np.clip(np.round(v[C]/vmax*255), 0, 255).astype(np.uint8)
maps = {}
for s in sids:
    z = np.load(f'{W}/{s}/tmpl.npz'); m = BM
    M = dict(fa=z['fa']*m, md=z['md']*1e3*m, rd=z['rd']*1e3*m, r=z['ex']*m, g=z['ey']*m, b=z['ez']*m); maps[s] = M
    for k in ['fa', 'md', 'rd']: q(M[k], VMAX[k]).tofile(f'{O}/vol/{s}_{k}.u8')
    np.stack([q(M['r'], .6), q(M['g'], .6), q(M['b'], .6)], -1).tofile(f'{O}/vol/{s}_dec.u8')
for g, name in [('C57BL/6J', 'ctrl'), ('BTBR', 'btbr')]:
    ids = [s for s in sids if grp[s] == g]
    for k in ['fa', 'md', 'rd']: q(np.mean([maps[s][k] for s in ids], 0), VMAX[k]).tofile(f'{O}/vol/mean_{name}_{k}.u8')
    np.stack([q(np.mean([maps[s][c] for s in ids], 0), .6) for c in 'rgb'], -1).tofile(f'{O}/vol/mean_{name}_dec.u8')
BM[C].astype(np.uint8).tofile(f'{O}/vol/mask.u8')
np.asarray(nib.load('/workspace/artemis_cohort_mosaic/site/data/vol/rois.nii.gz').dataobj).astype(np.uint8).tofile(f'{O}/vol/rois.u8')
anat = np.load(f'{W}/template_meandwi.npy'); q(anat*BM, float(np.percentile(anat[BM], 99.5))).tofile(f'{O}/vol/anat.u8')
# gallery thumbnails: coronal slice through the callosal body (cropped k = 64), bilinear x3
K = 64
for s in sids:
    M = maps[s]
    for k in ['fa', 'md', 'rd', 'dec']:
        if k == 'dec': a = np.stack([M[c][C][:, :, K] for c in 'rgb'], -1) / .45
        else: a = np.repeat((M[k][C][:, :, K] / {'fa': .75, 'md': .6, 'rd': .5}[k])[..., None], 3, -1)
        a = np.clip(a, 0, 1)[:, ::-1].transpose(1, 0, 2)  # rows = dorsal to ventral, cols = left-right
        im = Image.fromarray((a*255).astype(np.uint8)); im = im.resize((im.width*3, im.height*3), Image.BILINEAR); im.save(f'{O}/thumb/{s}_{k}.webp', quality=86)
st = json.load(open(f'{W}/stats.json')); ex = json.load(open('/workspace/artemis_cohort_mosaic/brainbook/extra.json'))
roi = {r['key']: r for r in st['rois_all']}
rows = []
for s in sids:
    rows.append(dict(id=s, label=lab[s], group=grp[s], flag=s in st['res_flag'], streamlines=ex['n_streamlines']['values'][s],
                     **{f'{r}_{k}': roi[r]['stats'][k]['values'][s] for r in ['cc', 'hc', 'ic'] for k in ['fa', 'md', 'rd', 'red']}))
import csv
with open('per_mouse.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
json.dump(dict(shape=SH, vmax=VMAX, slice_cc=K, mice=rows, rois={k: dict(name=v['name'], n_vox=v['n_vox']) for k, v in roi.items()},
               group_stats={r: {k: {x: roi[r]['stats'][k][x] for x in ['mean_ctrl', 'mean_btbr', 'pct', 'g', 'p_holm']} for k in ['fa', 'md', 'rd', 'red']} for r in ['cc', 'hc', 'ic']}), open(f'{O}/mice.json', 'w'))
print('mice', len(rows), 'shape', SH, 'vol MB', round(sum(os.path.getsize(f'{O}/vol/{f}') for f in os.listdir(f'{O}/vol'))/1e6, 1))
