---
layout: page
title: The Reading Map
description: An interactive 3D galaxy of 10,000+ reading highlights, placed by meaning (sentence embeddings → 3D UMAP) and clustered into themes like love, money, fear, and writing. Rotate it, fly into it, hover a point to read the quote and where it's from, and click a theme to fly to it. Fast, self-contained, and mobile-friendly — with a banner back to the full quotes list and flashcards.
img: https://res.cloudinary.com/dozxd4znm/image/upload/q_auto,f_auto/v1794860186/site/projects/reading-map.webp
importance: 1
category: art
redirect: /reading-highlights/
---

A fast, self-contained embedding map of years of reading highlights.

Every highlight is embedded (MiniLM sentence embeddings), projected to 3-D with
UMAP, and clustered into themes (love, money, fear & anxiety, writing, the mind,
relationships, …). The whole layout ships as a small pre-gzipped file so it loads
almost instantly, then renders as lit spheres in a few lines of hand-written
WebGL (with a plain Canvas fallback) — drag to orbit the galaxy, scroll to fly
into it, hover (or tap) any point to read the quote and the book it came from,
or click a theme to fly to it.

A banner links back to [the full, searchable quotes list and flashcards](/reading-quotes/).

Open the live map: [/reading-highlights/](/reading-highlights/)
