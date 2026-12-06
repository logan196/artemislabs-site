#!/usr/bin/env python3
"""Adds the motion layer to a built index.html (the Next export served on artemislabs.bio).
Usage: python3 patch-index.py path/to/index.html  (also copy motion-layer.css/js next to it)"""
import sys
p=sys.argv[1];s=open(p).read()
assert 'motion-layer' not in s and s.count('<head>')==1 and s.count('</body>')==1
s=s.replace('<head>','<head><link rel="stylesheet" href="motion-layer.css?v=6"/>',1)
s=s.replace('</body>','<script src="motion-layer.js?v=6" defer></script></body>',1)
open(p,'w').write(s)
