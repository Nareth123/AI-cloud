# The Ninth Door

A 70-second horror short set in a 1974 hotel, made with three.js on WebGPU. All models, textures and sound are generated in code; the only outside asset is the Young Serif font.

    npm install
    npm run build                              # bundles into public/
    npm run audio                              # writes soundtrack.wav (needs numpy)
    node tools/render.mjs stills 9,37,59       # test frames, in seconds
    node tools/render.mjs all 3                # every frame, 3 browsers; resumes if stopped
    ffmpeg -framerate 24 -i frames/%05d.jpg -i soundtrack.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart ninth-door.mp4

Rendering needs Playwright with Chromium. Delete `frames/` after changing a scene, since existing frames are skipped.

| File | What it holds |
|---|---|
| `src/cues.json` | Shot, ring and scare times, shared by picture and sound |
| `src/film.js` | Camera, lights, dust compute shader, television feed, film look, captions |
| `src/set.js` | Corridor, room nine, switchboard, phone |
| `src/creature.js` | The guest and the clerk |
| `tools/audio.py` | The soundtrack |
| `src/player.js` | Live browser player (falls back to WebGL 2) |
