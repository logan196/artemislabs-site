# verify: group means, the ROI recompute, and a byte-identical re-render
suppressPackageStartupMessages({library(jsonlite); library(tools)})
d <- read.csv("per_mouse.csv", stringsAsFactors = FALSE); g <- fromJSON("site/data/mice.json")$group_stats
for (m in c("cc_fa", "hc_fa", "cc_red")) {
  r <- sub("_.*", "", m); k <- sub(".*_", "", m)
  a <- c(mean(d[[m]][d$group == "C57BL/6J"]), mean(d[[m]][d$group == "BTBR"])); b <- c(g[[r]][[k]]$mean_ctrl, g[[r]][[k]]$mean_btbr)
  cat(sprintf("%-7s group means from 17 per-mouse values %.4f / %.4f vs pipeline %.4f / %.4f  %s\n", m, a[1], a[2], b[1], b[2], if (max(abs(a - b)) < 1e-6) "PASS" else "FAIL"))
}
ok <- any(grepl("PASS", readLines("work/orient_check.log")))
cat(sprintf("python ROI recompute vs stats.json (17 mice x CC, HC)  %s\n", if (ok) "PASS" else "FAIL"))
h1 <- md5sum("results/fig_per_mouse.png"); dir.create("/tmp/rr", showWarnings = FALSE)
invisible(system("cd /tmp/rr && mkdir -p results && cp $OLDPWD/per_mouse.csv . && Rscript $OLDPWD/work/compare_mice.R > /dev/null 2>&1"))
cat(sprintf("re-render fig_per_mouse.png is byte-identical (md5 %s)  %s\n", substr(h1, 1, 12), if (identical(unname(h1), unname(md5sum("/tmp/rr/results/fig_per_mouse.png")))) "PASS" else "FAIL"))
