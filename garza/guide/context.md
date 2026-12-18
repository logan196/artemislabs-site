# Garza portal facts (computed)
- cells: 140761
- cells_raw: 142770
- genes: 479
- clusters: 31
- states: 19
- ko_depth: 127 to 131
- wt_depth: 63 to 91
- germ_ko: 3.86%
- germ_wt: 0.93%
- germ_ratio: 4.2
- germ_p: 0.037
- wif_ko: 2.51%
- wif_wt: 0.94%
- wif_ratio: 2.7
- wif_p: 0.010
- bulge_ko: 5.30%
- bulge_wt: 2.99%
- bulge_p: 0.13
- mast_ko: 0.67%
- mast_wt: 0.32%
- mast_p: 0.028
- ifn_ko: 2.01%
- ifn_wt: 0.21%
- ifn_p: 0.28
- ifn_rlko3: 4.45%
- iface_ko: 8.8%
- iface_wt: 5.0%
- iface_p: 0.10
- iface_kovals: 11.5%, 8.0%, 6.9%
- iface_wtvals: 5.3%, 5.3%, 4.3%
- il_ko: 0.112
- il_wt: 0.104
- il_ratio: 1.08
- il_p: 0.74
- il_thin_ko: 3.33%
- il_thin_wt: 3.49%
- germ_thin_ko: 1.16%
- germ_thin_wt: 0.43%
- wif_thin_ko: 2.05%
- wif_thin_wt: 1.11%
- lef_ratio: 3.0
- lef_p: 0.021
- o2f_ratio: 2.57
- o2f_p: 0.0025
- o2i_ratio: 1.74
- o2i_p: 0.12
- o1e_ratio: 0.23
- o1e_p: 0.0007
- rn_ratio: 1.41
- rn_p: 0.0016
- il_rec_ko: 86%, 93%, 81%
- il_rec_wt: 84%, 86%, 78%
- n_rlko1: 32,517
- germ_rlko1: 1,590
- germ_wt1: 37
- wif_rlko1: 956
- wif_wt1: 135
- ifn_rlko1: 153
- crop_germ: 440
- crop_cells: 1191
- crop_wt_germ: 26
- crop_wt_cells: 498

# Prepared answers
Q: What changed in the knockout? main finding
A: The clearest shift is in follicle formation states: germ-like follicle cells (Lef1+, Shh+) are 3.86% of cells in knockout wounds vs 0.93% in wild type (4.2x, Welch p = 0.037, 3 vs 3 mice), and Wif1+ fibroblasts are 2.51% vs 0.94% (p = 0.010). Both hold after thinning knockout counts to wild-type depth.
Q: Did you reproduce the Il36a IL-36 result?
A: Not at whole-section level. Epithelial Il36a (probe Il1f6) averages 0.112 in knockout vs 0.104 in wild type (p = 0.74); after depth matching 3.33% vs 3.49% of cells are positive. The paper compared wound-bed cells defined on post-Xenium H&E, which is not public, so the two analyses are not like for like.
Q: What about OAS genes?
A: Mixed. Oas2 is higher in knockout fibroblasts (2.57x, p = 0.0025) and immune cells (1.74x, p = 0.12), while Oas1e is lower in knockout immune cells (0.23x, p = 0.0007). None of these p values are corrected for multiple testing.
Q: What is the germ-like state?
A: Leiden cluster 27 had a weak automatic follicle score, but its top genes were Lef1, Egfr and Stmn1, with Lhx2 detected in 39% and Shh in 21% of its cells. We called it germ-like follicle epithelium. It is a marker-based label, not a lineage-traced identity.
Q: What are Wif1+ fibroblasts?
A: A fibroblast cluster whose top genes are Pdgfra, Ccdc80 and Wif1. Wif1 is often used as a dermal papilla marker, so these may be the dermal partners of new follicles, but the panel cannot confirm that. They make up 2.51% of knockout cells vs 0.94% of wild-type cells.
Q: What is the epithelial immune interface?
A: Immune cells within 20 micrometres of an epithelial cell. In knockout sections 11.5%, 8.0%, 6.9% of immune cells are at the interface; in wild type 5.3%, 5.3%, 4.3%. Every knockout value is above every wild-type value, but p = 0.10 with three mice per group.
Q: What are the niches?
A: Each cell is summarised by the cell states of its 20 nearest neighbours, and k-means groups those summaries into eight niches: follicle infundibulum, fibroblast-rich dermis, wound-activated epidermis, follicle sheath or bulge with Wif1+ fibroblasts, a germ-like follicle niche with Wif1+ fibroblasts, a mixed deep dermis, basal epidermis and macrophage-rich dermis. The germ-like niche is 3.9 times more common in knockout sections (p = 0.032).
Q: Ligand receptor results
A: LIANA with the mouse consensus resource, run per genotype. The panel limits this: the IL-36 receptor complex needs Il1rap, which is not on the panel, so IL-36 signalling cannot be scored. Immune to epithelium S100a4 to Egfr appears in both genotypes. Bmp2 from germ-like cells to myeloid receptors appears only in knockout calls, but Bmp2 detection inside germ-like cells is the same (17.4% vs 17.1%), so that reflects more germ-like cells, not more Bmp2 per cell.
Q: What are the caveats limitations?
A: Three matter most. Genotype is confounded with slide: all knockout sections are on one slide and all wild-type sections on another, and knockout sections have higher depth (median 127 to 131 vs 63 to 91 transcripts per cell). There are only three mice per group and p values are uncorrected. And without the H&E wound mask we analysed whole sections.
Q: Rnasel signal in the knockout
A: Rnasel probe signal is actually higher in knockout sections (1.41x across all cells, p = 0.0016). The Xenium probes may sit outside the deleted region of the Rnasel tm1Slvm allele, so transcript detection does not tell you about protein. We flag it rather than interpret it.
Q: Is there matched H&E?
A: The paper did post-Xenium H&E on every section, but those images are not deposited on GEO. GEO has the DAPI morphology stacks (about 1.7 GB compressed per section). The portal shows the real cell and nucleus segmentation outlines instead. With your H&E we could align it and redo the wound-bed analysis.
Q: How were cells typed? methods
A: Cells with at least 10 counts and 5 genes were kept, normalised to 100 counts per cell and log-transformed, scaled, reduced to 30 principal components and clustered with Leiden at resolution 1.5 (seed 0). Each cluster was assigned the marker set with the highest z-scored mean expression, then seven clusters were reviewed by hand with the reasons recorded.
Q: What could Artemis do next?
A: Three things: align your post-Xenium H&E and repeat the comparison inside the wound bed; map these cells onto your single-cell data and public human wound atlases; and build a per-mouse model of the germ-like niche that adjusts for depth, with new sections that put both genotypes on one slide. Book a call: https://calendar.app.google/Gcn7m6neU3P3ktQA8 or email lbeharry@alumni.caltech.edu.
Q: How many cells and samples?
A: 140,761 of 142,770 cells passed quality control across six sections: three wild-type and three Rnasel knockout wounds at scab detachment day 0, measured with a 479-gene Xenium panel.
Q: Human wound atlas comparison
A: We did not compute a human comparison in this pilot. It is a proposed next step: mapping these mouse states onto public human wound single-cell and spatial atlases with orthologue-matched genes.