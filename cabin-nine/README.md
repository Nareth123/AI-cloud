# Cabin Nine

A 70-second vertical (1080x1920) horror short set in a forest in 1974, made with three.js on WebGPU. All models, textures and sound are generated in code; the only outside asset is the Young Serif font.

    npm install
    npm run build                              # bundles into public/
    npm run audio                              # writes soundtrack.wav (needs numpy)
    node tools/render.mjs stills 9,37,59       # test frames, in seconds
    node tools/render.mjs all 3                # every frame, 3 browsers; resumes if stopped
    ffmpeg -framerate 24 -i frames/%05d.jpg -i soundtrack.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart cabin-nine.mp4

Rendering needs Playwright with Chromium. The 3D renders at 720x1280 and is enlarged under full-size captions; set `W=1080 H=1920` for native (much slower). Delete `frames/` after changing a scene, since existing frames are skipped.

| File | What it holds |
|---|---|
| `src/cues.json` | Shot, ring and scare times, shared by picture and sound |
| `src/film.js` | Camera, lights, dust compute shader, television feed, film look, captions |
| `src/forest.js` | Trees, ferns, stones, trail |
| `src/set.js` | Cabins, lanterns, cabin nine, switchboard, phone |
| `src/creature.js` | The guest and the ranger |
| `tools/audio.py` | The soundtrack |
| `src/player.js` | Live browser player (falls back to WebGL 2) |
