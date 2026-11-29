# Ackermann GARAGE — Multi-Platform Safe-Zone Overlays (`1080×1920`)

Transparent `1080×1920` (9:16) RGBA overlay templates for verifying that **zero** subtitles, lyrics, titles, reaction tags, counters, or watermarks are blocked by **TikTok**, **YouTube Shorts**, **Instagram Reels**, or **Facebook Reels** UI chrome.

---

## Included Templates
1. **`universal-safe-zone-1080x1920.png`** *(Primary QA Overlay)* — Combined 4-platform Organic Safe Zone (`X: 90–890px`, `Y: 250–1380px`) + `Ackermann GARAGE` Watermark slot (`top: 258px`) + `50:50` split-screen seam (`y: 960px`) + IG `4:5` Profile Grid cover bounds (`y: 285–1635px`).
2. **`tiktok-overlay-1080x1920.png`** — Realistic TikTok wireframe (Following/For You top tabs `0–240px`, right interaction rail `x: 900–1080px`, bottom handle/caption/sound/nav `1440–1920px`, plus long-caption caution band `1260–1440px`).
3. **`youtube-shorts-overlay-1080x1920.png`** — Realistic YouTube Shorts wireframe (`Shorts`/Search/Menu top `0–192px`, right Like/Dislike/Comment/Share/Remix/Audio rail `x: 910–1080px`, bottom Handle/Subscribe/Title/Scrubber/Nav `1380–1920px`, plus multi-line title caution band `1248–1380px`).

---

## Exact Pixel Reference (`1080 × 1920`)

| Boundary | TikTok (Organic) | YouTube Shorts (Organic) | IG / FB Reels (Organic) | **Ackermann Universal Safe Zone** |
| :--- | :---: | :---: | :---: | :---: |
| **Top Clear** | `240 px` | `192 px` | `269 px` | **`≥ 250 px` (`y ≥ 250`)** |
| **Bottom Clear** | `480 px` *(long: `660 px`)* | `540 px` *(strict: `672 px`)* | `600 px` | **`≥ 540 px` (`y ≤ 1380`)** |
| **Right Clear** | `180 px` | `170 px` | `220 px` *(lower-right)* | **`≥ 190 px` (`x ≤ 890`)** |
| **Left Clear** | `100 px` | `60 px` | `65 px` | **`≥ 90 px` (`x ≥ 90`)** |
| **Usable Safe Box** | `800 × 1200 px` | `850 × 1188 px` | `795 × 1051 px` | **`800 × 1130 px` (`X: 90–890, Y: 250–1380`)** |

---

## Quick QA Verification Command (FFmpeg)
Overlay `universal-safe-zone-1080x1920.png` onto any HyperFrames snapshot before rendering:
```powershell
ffmpeg -y -i "snapshot.png" -i "F:\AI\ackermann-creator\References\safe-zones\universal-safe-zone-1080x1920.png" -filter_complex "overlay=0:0" "snapshot-safezone-qa.png"
```
> Always remove or hide any safe-zone guide layer before final `hyperframes render`.
