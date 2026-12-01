# Artemis BTBR DTI workspace: per-mouse comparison (R / ggplot2 only)
suppressPackageStartupMessages({library(ggplot2); library(jsonlite)})
d <- read.csv("per_mouse.csv", stringsAsFactors = FALSE)
d$flag <- d$flag %in% c("True", "TRUE"); d$group <- factor(d$group, levels = c("C57BL/6J", "BTBR"))
ms <- c("cc_fa", "cc_red", "hc_fa", "hc_red")
ctl <- d[d$group == "C57BL/6J", ]
for (m in ms) d[[paste0("z_", m)]] <- (d[[m]] - mean(ctl[[m]])) / sd(ctl[[m]])
zc <- paste0("z_", ms)
d$dist <- sqrt(rowMeans(d[, zc]^2))
cat(sprintf("loaded %d mice (%d BTBR, %d C57BL/6J); z-scores vs the 8 control mice\n", nrow(d), sum(d$group == "BTBR"), nrow(ctl)))
b <- d[d$group == "BTBR", ]; b <- b[order(b$dist), ]
cat("\nBTBR mice ranked by distance from the control distribution (RMS z over CC FA, CC red, HC FA, HC red):\n")
for (i in seq_len(nrow(b))) cat(sprintf("  %d. %-8s %s  CC FA %.3f (z %+.2f)  CC red %.3f (z %+.2f)  HC FA %.3f (z %+.2f)  dist %.2f\n",
  i, b$label[i], b$id[i], b$cc_fa[i], b$z_cc_fa[i], b$cc_red[i], b$z_cc_red[i], b$hc_fa[i], b$z_hc_fa[i], b$dist[i]))
ov <- sapply(c("cc_red", "hc_fa", "cc_fa"), function(m) sum(b[[m]] >= min(ctl[[m]])))
cat(sprintf("\nBTBR mice inside the control range: CC red %d/9, HC FA %d/9, CC FA %d/9\n", ov[1], ov[2], ov[3]))
long <- do.call(rbind, lapply(list(c("cc_fa", "Corpus callosum FA"), c("hc_fa", "Hippocampal commissure FA"), c("cc_red", "Callosum red (left-right) FA")), function(x)
  data.frame(label = d$label, group = d$group, flag = d$flag, roi = x[2], v = d[[x[1]]])))
long$roi <- factor(long$roi, levels = unique(long$roi)); long$flag <- factor(ifelse(long$flag, "gradient flag", "no flag"), levels = c("no flag", "gradient flag"))
cols <- c("C57BL/6J" = "#14b8a6", "BTBR" = "#fb7185")
p <- ggplot(long, aes(group, v, colour = group)) +
  stat_summary(fun = mean, geom = "crossbar", width = .5, linewidth = .35, colour = "grey35") +
  geom_point(aes(shape = flag), size = 2.6, position = position_jitter(width = .12, seed = 3)) +
  scale_shape_manual(values = c("no flag" = 16, "gradient flag" = 1), name = NULL) +
  scale_colour_manual(values = cols, guide = "none") + facet_wrap(~roi, scales = "free_y") +
  labs(x = NULL, y = NULL, title = "Every mouse, three midline measures", subtitle = "Open circles: mice with the gradient-sensitivity flag. Bars: group means.") +
  theme_minimal(base_size = 11) + theme(legend.position = "bottom", panel.grid.minor = element_blank(), strip.text = element_text(face = "bold"))
ggsave("results/fig_per_mouse.png", p, width = 8.4, height = 3.8, dpi = 160, bg = "white")
b$label <- factor(b$label, levels = rev(b$label))
q <- ggplot(b, aes(dist, label)) + geom_segment(aes(x = 0, xend = dist, yend = label), colour = "grey75") +
  geom_point(size = 3, colour = "#fb7185") + geom_vline(xintercept = max(sqrt(rowMeans(d[d$group == "C57BL/6J", zc]^2))), linetype = 2, colour = "#14b8a6") +
  labs(x = "RMS z from the control mice (dashed: most extreme control)", y = NULL, title = "Which BTBR mouse looks most like a control?") +
  theme_minimal(base_size = 11) + theme(panel.grid.minor = element_blank())
ggsave("results/fig_rank.png", q, width = 6.4, height = 3.6, dpi = 160, bg = "white")
write_json(list(mice = d, ctrl_max_dist = max(d$dist[d$group == "C57BL/6J"]), inside = as.list(ov)), "results/compare.json", digits = 6, auto_unbox = TRUE)
cat("wrote results/fig_per_mouse.png, results/fig_rank.png, results/compare.json\n")
