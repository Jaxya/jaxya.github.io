# Jesu Arockia Xavier – trainer profile site

A plain HTML, CSS and JavaScript website. There is no framework and no build step, so it runs on any web host (GitHub Pages, Cloudflare Pages, Netlify, or any shared hosting).

## What to edit, and where

| You want to change | Edit this file |
| --- | --- |
| Colour option (navy or ember), links, WhatsApp number, Microsoft Learn link, Google Analytics ID | `assets/js/config.js` |
| Courses and the four areas | `data/courses.json` |
| Badges | `data/badges.json` (+ images in `assets/badges/` if you upload your own) |
| Upcoming and recent deliveries | `data/deliveries.json` |
| Photo in About me | replace `assets/img/headshot.jpg` (same name, 4:5 portrait, at least 600 × 750 px) |
| Any wording on the page | `index.html` |

You can edit any of these directly on github.com: open the file, click the pencil icon, change it, and click **Commit changes**. The live site updates within about a minute.

## Badges

Each badge in `data/badges.json` has a `name`, `issuer` and `image`.

- `image` can be the badge's Credly image link (as now), or a file you upload, for example `assets/badges/ai-102.png`.
- Any size or shape works: the site shows every badge at the same 112 × 112 size.
- To add a badge, copy one line, change the three values, and keep the comma between lines.
- Microsoft certifications are not on Credly. Save those badge images from Microsoft Learn into `assets/badges/` and point `image` to them.

## Photos

Put photos in `assets/img/`. Keep each file under 500 KB (JPG, about 1600 px wide is plenty).

## Upcoming deliveries

`data/deliveries.json` currently holds **sample entries**. Replace them before going live, using course and month only, never client names. Leave `"upcoming": []` empty and the top line shows "Now taking bookings" instead.

## Moving to your own domain later

1. Add a file called `CNAME` containing just your domain, for example `jaxavier.com`.
2. At your domain registrar, point the domain to GitHub Pages (or to whichever host you choose).
3. Nothing in the site's code needs to change.
