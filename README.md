# Personal Portfolio Website

A responsive personal portfolio for Muhammad Sayyah Ghunaim, Backend Developer. The site keeps the original dark visual identity and 3D drone, with a recruiter-focused introduction, project summaries, skills, education, contact links, and a CV linked from Google Drive.

## Live site

[View the portfolio](https://msg-webpage.onrender.com/)

## Run locally

The site is static and has no build step or npm dependencies. From the repository root, start a local HTTP server:

```bash
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Use a modern browser with WebGL enabled to see the animated drone. The Three.js modules load from jsDelivr, so an internet connection is needed for the 3D scene. The rest of the portfolio remains usable if WebGL or the module CDN is unavailable. The 3D scene is not loaded on small screens or when reduced motion is enabled.

## Project files

- `index.html` — semantic page structure, metadata, project and contact content
- `style.css` — responsive visual system and reduced-motion behavior
- `app.js` — progressive 3D scene, scroll-based drone movement, and navigation/reveal effects
- `drone.glb` — 3D model
- `images/` — existing artwork, favicon, social preview, and Wetube application screenshot

The ArenaLink, Wetube, and Telebat repository links point to public GitHub repositories. The Swishy project is described without a source or demo link because a matching public repository/live URL could not be verified. The CV link opens its Google Drive file. Project screenshots were not available locally apart from the verified Wetube application preview.
