# Personal Website/Blog
This is serving as my personal website and a blog for me to write about various topics. For the markup theme, credits to Jekyll and Sustain (https://github.com/jekyller/sustain).

## Adding a trip

Add a `trip` block to the post's front matter and it shows up on the departures board, the map, and the blog filters:

```yaml
---
layout: post
title: Japan Trip
date: 2024-08-25       # the day you left, not the day you posted
tags: [Trip]
trip:
  to: Tokyo            # 13 characters or fewer
  region: Japan
  from: SFO            # SFO, SJC, or OAK; leave out from and code if you didn't fly
  code: NRT
  lat: 35.68
  lon: 139.69
  kind: trip           # trip, wedding, or bach
  remark: "Typhoon reroute"   # 22 characters or fewer
---
```

- Add `quote: "..."` to feature a post on the home page (the newest three are used).
- To list a trip that has no post, add it to `_data/plain_trips.yml`.
- Posts without a `trip` block are listed under essays and poems.
- The state and country counters live in `_data/goals.yml`, and jobs live in `_data/work.yml`.
