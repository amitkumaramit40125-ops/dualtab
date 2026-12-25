# DualTab: two phones, one big screen

## Setup
Node 20+. `npm install`, then `npm run dev`. `npm run build` outputs `dist/`.

## Deploy (needed for phones: camera, wake lock and install require HTTPS)
Push to GitHub and import in Vercel or Netlify. Build `npm run build`, output `dist`. No keys or environment variables.

## Install on Android
Open the HTTPS link in Chrome on each phone, menu ⋮, then "Add to Home screen" / "Install app".

## Signaling
PeerJS's free public broker (WebSocket) introduces the phones; sync then runs over WebRTC.
Internet is needed to pair, even on one Wi-Fi. Some mobile networks block direct links; use the same
Wi-Fi or a hotspot, or add a TURN server. For production, host your own PeerServer.

## Video support
- Supported: files Chrome can decode, typically MP4 (H.264/AAC) and WebM. The same file must be on both phones; nothing is uploaded.
- Depends on phone and codec: MKV, MOV, HEVC, AC3/DTS audio.
- YouTube: synchronized full player on both phones. Not split, because cropping would hide parts of the player, which YouTube's rules do not allow. Videos with embedding disabled will not play; ads can differ per phone and cause a temporary mismatch.
- Not supported: DRM apps such as Netflix or Prime Video.

## Test checklist (vivo V60 = Host, realme P1 = Join)
1. Pair by QR, then by typed code.
2. Load the same MP4; check left and right halves meet at the seam.
3. Play, pause, seek from each phone; film both screens to check drift after 10 minutes.
4. Turn Wi-Fi off and on; lock and unlock each phone.
5. Check fullscreen landscape, zoom and alignment.
6. Play a YouTube link and confirm both follow.
