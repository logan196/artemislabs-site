#!/usr/bin/env Rscript
# Publication figures for the BTBR DTI workspace: Fig 1 mouse embedding (PCA), Fig 2 ROI group comparisons, Fig 3 all 17 mice ranked.
# Inputs: data/per_mouse.csv (17 mice x ROI values) and data/mice.json (group statistics written by the original pipeline).
# Every number drawn here comes from those two files; the script checks that its own Welch tests reproduce mice.json.
suppressPackageStartupMessages({
  library(ggplot2); library(patchwork); library(ggrepel); library(ggsignif); library(rstatix)
  library(scico); library(jsonlite); library(svglite); library(ragg); library(dplyr); library(tidyr)
})
args <- commandArgs(TRUE); site <- if (length(args)) args[1] else "../site"
out <- file.path(site, "figs"); dir.create(out, showWarnings = FALSE)
d <- read.csv(file.path(site, "data/per_mouse.csv"), stringsAsFactors = FALSE)
J <- fromJSON(file.path(site, "data/mice.json"), simplifyVector = FALSE)
d$group <- factor(ifelse(d$group == "BTBR", "BTBR", "C57BL/6J"), levels = c("C57BL/6J", "BTBR"))
d$flag <- d$flag %in% c("True", "TRUE", TRUE)
n <- table(d$group); cat(sprintf("read %d mice: %d C57BL/6J, %d BTBR, %d flagged\n", nrow(d), n[[1]], n[[2]], sum(d$flag)))

GRP <- c("C57BL/6J" = "#0072B2", "BTBR" = "#D55E00")         # Okabe-Ito blue / vermilion, colourblind safe
FAM <- "Arimo"                                                  # Arial-metric font on this box; SVGs name Arial/Helvetica first
theme_paper <- function(dark = FALSE) {
  ink <- if (dark) "#E5E7EB" else "#000000"; sub <- if (dark) "#9CA3AF" else "#4B5563"; bg <- if (dark) "#0B0E13" else "#FFFFFF"
  theme_classic(base_size = 7, base_family = FAM) %+replace% theme(
    text = element_text(colour = ink, size = 7, family = FAM, face = "plain", hjust = .5, vjust = .5, angle = 0, lineheight = .95, margin = margin(), debug = FALSE), axis.text = element_text(colour = ink, size = 6.5), axis.title = element_text(size = 7),
    axis.line = element_line(colour = ink, linewidth = .25), axis.ticks = element_line(colour = ink, linewidth = .25), axis.ticks.length = unit(1.2, "pt"),
    plot.title = element_text(size = 7, face = "bold", hjust = 0, margin = margin(b = 3)), plot.subtitle = element_text(size = 6, colour = sub, hjust = 0, margin = margin(b = 2)),
    legend.text = element_text(size = 6.5), legend.title = element_text(size = 6.5), legend.key.size = unit(7, "pt"), legend.background = element_blank(), legend.key = element_blank(),
    panel.background = element_rect(fill = bg, colour = NA), plot.background = element_rect(fill = bg, colour = NA),
    strip.background = element_blank(), strip.text = element_text(size = 7, face = "bold", colour = ink),
    plot.tag = element_text(size = 8, face = "bold", colour = ink), plot.margin = margin(3, 4, 3, 3))
}
inkc <- function(dark) if (dark) "#E5E7EB" else "#000000"
sci <- function(p) ifelse(p < 1e-3, sub("e-0?", "e-", formatC(p, format = "e", digits = 1)), formatC(p, format = "f", digits = 3))
save_fig <- function(p, name, w, h) {
  for (dark in c(FALSE, TRUE)) {
    q <- p(dark); sfx <- if (dark) "_dark" else ""
    svglite(file.path(out, paste0(name, sfx, ".svg")), width = w / 25.4, height = h / 25.4, system_fonts = list(sans = FAM), fix_text_size = FALSE); print(q); invisible(dev.off())
    f <- file.path(out, paste0(name, sfx, ".svg")); writeLines(gsub('font-family: "Arimo"', "font-family: Arial, Helvetica, Arimo, sans-serif", readLines(f), fixed = TRUE), f)
    agg_png(file.path(out, paste0(name, sfx, ".png")), width = w, height = h, units = "mm", res = 300, background = if (dark) "#0B0E13" else "white"); print(q); invisible(dev.off())
    if (!dark && !grepl("_panel$", name)) { cairo_pdf(file.path(out, paste0(name, ".pdf")), width = w / 25.4, height = h / 25.4, family = FAM); print(q); invisible(dev.off()) }
  }
  cat("wrote", name, "(svg, png 300 dpi, light + dark; pdf light)\n")
}

## ---- check: our Welch tests reproduce the stored group statistics ----
ROI <- c(cc = "Corpus callosum", hc = "Hippocampal commissure", ic = "Lateral WM (comparator)")
MEA <- c(fa = "FA", md = "MD", rd = "RD", red = "Left-right (colour FA)")
long <- d %>% pivot_longer(matches("^(cc|hc|ic)_(fa|md|rd|red)$"), names_to = c("roi", "measure"), names_sep = "_")
chk <- long %>% group_by(roi, measure) %>% t_test(value ~ group, var.equal = FALSE) %>% ungroup()
chk$p_json <- mapply(function(r, m) J$group_stats[[r]][[m]]$p, chk$roi, chk$measure)
stopifnot(max(abs(chk$p - chk$p_json) / chk$p_json) < 1e-3)
cat(sprintf("rstatix Welch p matches mice.json for %d ROI x measure tests (max rel diff %.1e)\n", nrow(chk), max(abs(chk$p - chk$p_json) / chk$p_json)))

## ---- Fig 1: PCA embedding ----
F <- as.vector(outer(c("cc", "hc", "ic"), c("fa", "md", "rd", "red"), paste, sep = "_"))
pc <- prcomp(d[, F], center = TRUE, scale. = TRUE)
if (pc$rotation["cc_fa", 1] < 0) { pc$rotation[, 1] <- -pc$rotation[, 1]; pc$x[, 1] <- -pc$x[, 1] }
if (pc$rotation["cc_fa", 2] < 0) { pc$rotation[, 2] <- -pc$rotation[, 2]; pc$x[, 2] <- -pc$x[, 2] }
ve <- 100 * pc$sdev^2 / sum(pc$sdev^2)
sc <- data.frame(d[, c("id", "label", "group", "flag")], PC1 = pc$x[, 1], PC2 = pc$x[, 2])
pc1t <- sc %>% t_test(PC1 ~ group, var.equal = FALSE)
cat(sprintf("PCA on %d z-scored features: PC1 %.1f%%, PC2 %.1f%%; PC1 BTBR vs C57 Welch p %s\n", length(F), ve[1], ve[2], sci(pc1t$p)))
nice <- function(f) { r <- sub("_.*", "", f); m <- sub(".*_", "", f); paste(toupper(r), c(fa = "FA", md = "MD", rd = "RD", red = "L-R")[m]) }
ld <- data.frame(feature = nice(F), PC1 = pc$rotation[, 1], PC2 = pc$rotation[, 2]) %>% pivot_longer(c(PC1, PC2), names_to = "pc", values_to = "loading")
ld$feature <- factor(ld$feature, levels = nice(F)[order(abs(pc$rotation[, 1]))])
pcaA <- function(dark) {
  ink <- inkc(dark)
  ggplot(sc, aes(PC1, PC2, colour = group)) +
    geom_hline(yintercept = 0, linewidth = .2, colour = ink, alpha = .25) + geom_vline(xintercept = 0, linewidth = .2, colour = ink, alpha = .25) +
    stat_ellipse(aes(fill = group), geom = "polygon", type = "t", level = .95, alpha = .08, linewidth = .3, linetype = 2, show.legend = FALSE) +
    geom_point(aes(shape = flag), size = 1.6, stroke = .5, fill = NA) +
    geom_text_repel(aes(label = label), size = 5.5 / .pt, family = FAM, show.legend = FALSE, seed = 4, box.padding = .18, min.segment.length = .2, segment.size = .2, max.overlaps = 30) +
    scale_colour_manual(values = GRP, name = NULL) + scale_fill_manual(values = GRP) +
    scale_shape_manual(values = c(`FALSE` = 16, `TRUE` = 1), labels = c("gradient table consensus", "gradient flag"), name = NULL) +
    labs(x = sprintf("PC1 (%.1f%% of variance)", ve[1]), y = sprintf("PC2 (%.1f%%)", ve[2]), tag = "a",
         title = "Mouse embedding, 12 ROI features", subtitle = sprintf("PC1, BTBR vs C57BL/6J: Welch p = %s; dashed: 95%% ellipses (t)", sci(pc1t$p))) +
    guides(shape = guide_legend(override.aes = list(colour = ink))) + coord_cartesian(clip = "off") + theme_paper(dark) + theme(legend.position = "bottom", legend.box = "vertical", legend.spacing.y = unit(0, "pt"), legend.margin = margin(0, 0, 0, 0))
}
fig1 <- function(dark) {
  ink <- inkc(dark); a <- pcaA(dark)
  b <- ggplot(ld, aes(loading, feature, fill = loading)) + geom_col(width = .7) + geom_vline(xintercept = 0, linewidth = .25, colour = ink) +
    facet_wrap(~pc, nrow = 1) + scale_fill_scico(palette = "vik", limits = c(-.8, .8), oob = scales::squish, guide = "none") +
    scale_x_continuous(breaks = c(-.4, 0, .4)) + labs(x = "Loading", y = NULL, tag = "b", title = "Loadings", subtitle = "features z-scored; L-R = colour FA left-right") + theme_paper(dark)
  sv <- data.frame(pc = factor(seq_along(ve)), v = ve, cum = cumsum(ve))[1:8, ]
  c <- ggplot(sv, aes(pc, v)) + geom_col(width = .65, fill = scico(1, palette = "batlow", begin = .35)) + geom_line(aes(y = cum, group = 1), linewidth = .3, colour = ink) + geom_point(aes(y = cum), size = .7, colour = ink) +
    scale_y_continuous(limits = c(0, 100), expand = c(0, 0)) + labs(x = "Principal component", y = "Variance explained (%)", tag = "c", title = "Scree", subtitle = "bars: per PC; line: cumulative") + theme_paper(dark)
  a + b + c + plot_layout(widths = c(1.45, 1.25, .8)) & theme(plot.background = element_rect(fill = if (dark) "#0B0E13" else "#FFFFFF", colour = NA))
}
save_fig(fig1, "fig1_embedding", 180, 82)
## compact versions sized for the workspace panels (same data and code paths)
save_fig(function(dark) pcaA(dark) + labs(tag = NULL) + theme(legend.position = "right", legend.box = "vertical"), "fig1a_pca_panel", 120, 72)

## ---- Fig 2: ROI comparisons ----
G <- function(r, m) J$group_stats[[r]][[m]]
ci95 <- long %>% group_by(roi, measure, group) %>% summarise(mu = mean(value), lo = mu - qt(.975, n() - 1) * sd(value) / sqrt(n()), hi = mu + qt(.975, n() - 1) * sd(value) / sqrt(n()), n = n(), .groups = "drop")
unit_of <- list(fa = "FA (unitless)", md = "MD (\u00b5m\u00b2/ms)", rd = "RD (\u00b5m\u00b2/ms)", red = "Left-right, colour FA")
panel <- function(r, m, dark, tag) {
  ink <- inkc(dark); x <- long %>% filter(roi == r, measure == !!m); s <- ci95 %>% filter(roi == r, measure == !!m); g <- G(r, m)
  top <- max(x$value); rng <- diff(range(x$value))
  lab <- sprintf("g = %.2f [%.2f, %.2f]\nHolm p = %s", g$g, g$g_ci[[1]], g$g_ci[[2]], sci(g$p_holm))
  ggplot(x, aes(group, value, colour = group)) +
    geom_boxplot(width = .5, outlier.shape = NA, linewidth = .25, colour = ink, alpha = 0, median.linewidth = .45) +
    geom_point(aes(shape = flag), position = position_jitter(width = .1, seed = 2), size = 1.1, stroke = .45, fill = NA) +
    geom_errorbar(data = s, aes(x = group, ymin = lo, ymax = hi, colour = group), inherit.aes = FALSE, width = 0, linewidth = .5, position = position_nudge(x = .36)) +
    geom_point(data = s, aes(x = group, y = mu, colour = group), inherit.aes = FALSE, size = 1.6, shape = 18, position = position_nudge(x = .36)) +
    geom_signif(comparisons = list(c("C57BL/6J", "BTBR")), annotations = lab, y_position = top + rng * .1, tip_length = .015, textsize = 5.5 / .pt, family = FAM, colour = ink, size = .25, vjust = -.15) +
    scale_colour_manual(values = GRP, guide = "none") + scale_shape_manual(values = c(`FALSE` = 16, `TRUE` = 1), guide = "none") +
    scale_x_discrete(labels = c(sprintf("C57BL/6J\nn = %d", g$n_ctrl), sprintf("BTBR\nn = %d", g$n_btbr))) +
    scale_y_continuous(expand = expansion(mult = c(.05, .3))) +
    labs(x = NULL, y = unit_of[[m]], title = ROI[[r]], tag = tag) + theme_paper(dark)
}
fst <- bind_rows(lapply(names(J$group_stats), function(r) bind_rows(lapply(names(MEA), function(m) { g <- G(r, m)
  data.frame(roi = r, measure = m, g = g$g, lo = g$g_ci[[1]], hi = g$g_ci[[2]], p_holm = g$p_holm) }))))
RN <- c(cc = "Corpus callosum", hc = "Hippocampal commissure", ac = "Ventral midline (AC level)", para = "Paramedian WM", ic = "Lateral WM")
fst$roi <- factor(RN[fst$roi], levels = rev(RN)); fst$measure <- factor(MEA[fst$measure], levels = MEA)
fst$sig <- ifelse(fst$p_holm < .05, "Holm p < 0.05", "n.s.")
forest <- function(dark, tag) { ink <- inkc(dark)
  ggplot(fst, aes(g, roi, colour = measure)) + geom_vline(xintercept = 0, linewidth = .25, colour = ink, linetype = 2) +
    geom_errorbar(aes(xmin = lo, xmax = hi), orientation = "y", width = 0, linewidth = .4, position = position_dodge(width = .7)) +
    geom_point(aes(shape = sig), size = 1.3, position = position_dodge(width = .7), fill = if (dark) "#0B0E13" else "white") +
    scale_shape_manual(values = c("Holm p < 0.05" = 16, "n.s." = 21), name = NULL) +
    scale_colour_manual(values = scico(100, palette = "batlow")[c(5, 33, 60, 85)], name = NULL) +
    labs(x = "Hedges g, BTBR vs C57BL/6J (95% CI)", y = NULL, tag = tag, title = "Effect sizes, 5 ROIs x 4 measures", subtitle = "Holm within each measure across the 5 ROIs; left-right is provisional (recovered gradient table)") +
    theme_paper(dark) + theme(legend.position = "right") }
fig2 <- function(dark) {
  P <- list(); k <- 0
  for (m in c("fa", "md", "rd")) for (r in names(ROI)) { k <- k + 1; P[[k]] <- panel(r, m, dark, letters[k]) }
  wrap_plots(P, ncol = 3) / forest(dark, "j") + plot_layout(heights = c(1, 1, 1, 1.15))
}
fig2w <- function(dark) { P <- list(); k <- 0
  for (m in c("fa", "md", "rd")) for (r in names(ROI)) { k <- k + 1; P[[k]] <- panel(r, m, dark, letters[k]) }
  (P[[1]] | P[[2]] | P[[3]]) / (P[[4]] | P[[5]] | P[[6]]) / (P[[7]] | P[[8]] | P[[9]]) / wrap_elements(full = forest(dark, "j")) + plot_layout(heights = c(1, 1, 1, 1.1)) &
  theme(plot.background = element_rect(fill = if (dark) "#0B0E13" else "#FFFFFF", colour = NA)) }
save_fig(fig2w, "fig2_roi", 180, 230)
fig2fa <- function(dark) { P <- lapply(seq_along(ROI), function(k) panel(names(ROI)[k], "fa", dark, letters[k]))
  wrap_plots(P, nrow = 1) & theme(plot.background = element_rect(fill = if (dark) "#0B0E13" else "#FFFFFF", colour = NA)) }
save_fig(fig2fa, "fig2_roi_fa_panel", 120, 74)

## ---- Fig 3: all 17 mice ranked ----
rk <- d %>% select(label, group, flag, cc_fa, hc_fa, cc_red) %>% pivot_longer(c(cc_fa, hc_fa, cc_red), names_to = "k", values_to = "v")
rk$k <- factor(c(cc_fa = "Corpus callosum FA", hc_fa = "Hippocampal commissure FA", cc_red = "Corpus callosum left-right")[rk$k], levels = c("Corpus callosum FA", "Hippocampal commissure FA", "Corpus callosum left-right"))
ord <- d$label[order(d$cc_fa)]; rk$label <- factor(rk$label, levels = ord)
band <- rk %>% filter(group == "C57BL/6J") %>% group_by(k) %>% summarise(lo = min(v), hi = max(v), .groups = "drop")
fig3 <- function(dark) { ink <- inkc(dark)
  ggplot(rk, aes(v, label, colour = group)) + geom_rect(data = band, aes(xmin = lo, xmax = hi, ymin = -Inf, ymax = Inf), inherit.aes = FALSE, fill = GRP[["C57BL/6J"]], alpha = .1) +
    geom_segment(aes(x = 0, xend = v, yend = label), linewidth = .2, alpha = .35) + geom_point(aes(shape = flag), size = 1.4, stroke = .5, fill = NA) +
    facet_wrap(~k, nrow = 1, scales = "free_x", labeller = label_wrap_gen(16)) + scale_colour_manual(values = GRP, name = NULL) +
    scale_shape_manual(values = c(`FALSE` = 16, `TRUE` = 1), labels = c("consensus gradient table", "gradient flag"), name = NULL) +
    labs(x = "ROI mean (unitless)", y = "Mouse, ordered by corpus callosum FA", title = "All 17 mice", subtitle = "shaded: range of the 8 C57BL/6J controls") +
    guides(shape = guide_legend(override.aes = list(colour = ink))) +
    theme_paper(dark) + theme(legend.position = "bottom", panel.spacing = unit(16, "pt")) + scale_x_continuous(breaks = scales::breaks_pretty(3), expand = expansion(mult = c(.02, .08))) }
save_fig(fig3, "fig3_all17", 180, 80)
save_fig(function(dark) fig3(dark) + theme(legend.position = "right") + labs(y = NULL), "fig3_all17_panel", 120, 74)

## ---- numbers used by the site legends ----
eb <- ggplot_build(ggplot(sc, aes(PC1, PC2, colour = group)) + stat_ellipse(type = "t", level = .95))$data[[1]]
ell <- lapply(split(eb, eb$group), function(z) list(x = round(z$x, 4), y = round(z$y, 4)))
names(ell) <- levels(sc$group)[as.integer(names(ell))]
write_json(list(ellipse = ell, pca = list(var = round(ve[1:4], 1), pc1_p = pc1t$p, n_features = length(F),
  top_pc1 = nice(F)[order(-abs(pc$rotation[, 1]))][1:4], top_pc1_loading = round(pc$rotation[order(-abs(pc$rotation[, 1])), 1][1:4], 3),
  scores = sc %>% mutate(PC1 = round(PC1, 4), PC2 = round(PC2, 4))),
  loadings = data.frame(feature = nice(F), PC1 = round(pc$rotation[, 1], 4), PC2 = round(pc$rotation[, 2], 4)),
  welch_check = nrow(chk), forest = fst %>% mutate(roi = as.character(roi), measure = as.character(measure))),
  file.path(out, "figs.json"), auto_unbox = TRUE, digits = NA)
cat("wrote figs.json\n")
