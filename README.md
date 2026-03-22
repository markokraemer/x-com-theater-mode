# X.com Theater Mode

Chrome extension that adds YouTube-style theater mode to video posts on X (Twitter). Hover over any video post, click the expand icon, and the video takes over your screen — sidebars, nav, and all the noise disappear.

![demo](demo.gif)

## Install

1. Download [`x-com-theater-mode.zip`](https://github.com/markokraemer/x-com-theater-mode/releases/latest/download/x-com-theater-mode.zip)
2. Unzip it
3. Go to `chrome://extensions`
4. Enable **Developer mode** (top right)
5. Click **Load unpacked** → select the unzipped folder
6. Open any video post on x.com

## Usage

- **Hover** over the video → expand icon appears (top-right corner)
- **Click** the icon → theater mode (video fills screen, everything else hides)
- **Hover** again → shrink icon appears → click to exit
- **Escape** key also exits

## What it does

- Hides sidebars (trending, "Relevant people", etc.), navigation, and header
- Expands the video to full viewport width at 80% viewport height
- Works with regular videos, live streams, and replays
- Doesn't touch your theme — light mode stays light, dark mode stays dark
- Doesn't break video playback — no DOM reparenting, pure CSS

## License

MIT
