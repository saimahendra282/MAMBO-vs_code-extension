import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

const AUDIO_EXTENSIONS = new Set([
  '.mp3',
  '.wav',
  '.ogg',
  '.flac',
  '.m4a',
  '.aac',
  '.webm',
]);

interface TrackItem {
  name: string;
  uri: string;
}

export function activate(context: vscode.ExtensionContext): void {
  const provider = new MamboPlayerViewProvider(context.extensionUri);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('mamboPlayer.view', provider, {
      webviewOptions: { retainContextWhenHidden: true },
    })
  );
}

export function deactivate(): void {}

class MamboPlayerViewProvider implements vscode.WebviewViewProvider {
  constructor(private readonly extensionUri: vscode.Uri) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    const mediaRoot = vscode.Uri.joinPath(this.extensionUri, 'media');

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [mediaRoot],
    };

    const idleGifUri = webviewView.webview
      .asWebviewUri(vscode.Uri.joinPath(mediaRoot, 'idle.gif'))
      .toString();
    const playingGifUri = webviewView.webview
      .asWebviewUri(vscode.Uri.joinPath(mediaRoot, 'findd.gif'))
      .toString();
    const bgImageUri = webviewView.webview
      .asWebviewUri(vscode.Uri.joinPath(mediaRoot, 'image.png'))
      .toString();
    const chibiUris = ['chibi.png', 'chibi2.png', 'chibi3.png', 'chibi4.png'].map(
      (name) =>
        webviewView.webview
          .asWebviewUri(vscode.Uri.joinPath(mediaRoot, name))
          .toString()
    );

    const tracks = this.loadTracks(webviewView.webview, mediaRoot);
    webviewView.webview.html = this.getHtml(
      idleGifUri,
      playingGifUri,
      bgImageUri,
      chibiUris,
      tracks
    );
  }

  private loadTracks(webview: vscode.Webview, mediaRoot: vscode.Uri): TrackItem[] {
    const musicDir = path.join(mediaRoot.fsPath, 'music');
    if (!fs.existsSync(musicDir)) {
      return [];
    }

    return fs
      .readdirSync(musicDir)
      .filter((file) => AUDIO_EXTENSIONS.has(path.extname(file).toLowerCase()))
      .sort((a, b) => a.localeCompare(b))
      .map((file) => ({
        name: path.basename(file, path.extname(file)),
        uri: webview
          .asWebviewUri(vscode.Uri.joinPath(mediaRoot, 'music', file))
          .toString(),
      }));
  }

  private getHtml(
    idleGifUri: string,
    playingGifUri: string,
    bgImageUri: string,
    chibiUris: string[],
    tracks: TrackItem[]
  ): string {
    const tracksJson = JSON.stringify(tracks);

    return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      * { box-sizing: border-box; }
      :root {
        --uma-green: #42c938;
        --uma-green-dark: #289e22;
        --uma-pink: #e94f84;
        --uma-gold: #f5b935;
        --uma-card: rgba(255, 255, 255, 0.06);
        --uma-border: rgba(255, 255, 255, 0.12);
      }
      body {
        margin: 0;
        padding: 8px 10px;
        font-family: var(--vscode-font-family);
        font-size: var(--vscode-font-size);
        color: var(--vscode-foreground);
        background: transparent;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .gif-wrap {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .gif-wrap img {
        width: 100%;
        height: 155px;
        object-fit: contain;
        display: block;
      }
      .now-playing {
        text-align: center;
        font-weight: 700;
        font-size: 13px;
        letter-spacing: 0.3px;
        overflow: hidden;
        white-space: nowrap;
      }
      .marquee-text {
        display: inline-block;
        white-space: nowrap;
      }
      .is-overflow .marquee-text {
        animation: marqueeSlide 8s linear infinite alternate;
      }
      @keyframes marqueeSlide {
        0%, 15% { transform: translateX(0); }
        85%, 100% { transform: translateX(var(--scroll-dist, -40%)); }
      }
      .controls {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 14px;
      }
      .circle-btn {
        position: relative;
        overflow: hidden;
        border-radius: 50%;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.12s ease, filter 0.15s ease;
        padding: 0;
      }
      .circle-btn::before {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: linear-gradient(
          135deg,
          transparent 55%,
          rgba(0, 0, 0, 0.08) 55%,
          rgba(0, 0, 0, 0.14) 100%
        );
      }
      .circle-btn::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: 50%;
        pointer-events: none;
      }
      .circle-btn:hover {
        transform: scale(1.06);
        filter: brightness(1.04);
      }
      .circle-btn:active {
        transform: scale(0.95);
      }
      .circle-btn.secondary {
        width: 38px;
        height: 38px;
        color: #7a3e00;
        background: linear-gradient(180deg, #ffffff 0%, #f1f0f6 65%, #e3e2ec 100%);
        border: 2px solid #595770;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.28);
      }
      .circle-btn.secondary::after {
        box-shadow: inset 0 0 0 2px #ffffff;
      }
      .circle-btn.primary {
        width: 50px;
        height: 50px;
        color: #ffffff;
        background: linear-gradient(180deg, #9ef000 0%, #7cd600 60%, #5db800 100%);
        border: 2px solid #357500;
        box-shadow: 0 3px 6px rgba(0, 0, 0, 0.3);
      }
      .circle-btn.primary::after {
        box-shadow: inset 0 0 0 2px rgba(200, 255, 90, 0.75);
      }
      .circle-btn svg {
        position: relative;
        z-index: 1;
        width: 18px;
        height: 18px;
        fill: currentColor;
      }
      .circle-btn.primary svg {
        width: 22px;
        height: 22px;
      }
      .bars {
        display: flex;
        align-items: flex-end;
        gap: 3px;
        height: 34px;
        cursor: pointer;
        user-select: none;
      }
      .bars span {
        flex: 1;
        height: 100%;
        border-radius: 3px;
        background: rgba(255, 255, 255, 0.18);
        transform-origin: bottom;
        transform: scaleY(0.12);
        transition: transform 0.12s linear, background 0.12s ease;
        pointer-events: none;
      }
      .bars span.played {
        background: linear-gradient(to top, #5db800, #9ef000);
      }
      .seek__times {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        opacity: 0.75;
        font-variant-numeric: tabular-nums;
      }
      .volume-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 11px;
        padding: 4px 0;
      }
      .vol-label {
        min-width: 66px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .vol-tilt-box {
        position: relative;
        flex: 1;
        height: 28px;
        background:
          repeating-linear-gradient(
            -45deg,
            rgba(255, 255, 255, 0.04) 0px,
            rgba(255, 255, 255, 0.04) 6px,
            transparent 6px,
            transparent 12px
          ),
          rgba(22, 32, 20, 0.1);
        border: 1.5px solid #5db800;
        border-radius: 999px;
        display: flex;
        align-items: center;
        padding: 0 14px;
        cursor: grab;
        user-select: none;
        transform-origin: center center;
        transition: box-shadow 0.15s ease;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
      }
      .vol-tilt-box:active {
        cursor: grabbing;
      }
      .vol-tilt-box::after {
        content: "Grab and tilt to control volume";
        position: absolute;
        bottom: calc(100% + 6px);
        left: 50%;
        transform: translateX(-50%);
        padding: 4px 8px;
        border-radius: 4px;
        background: rgba(20, 20, 20, 0.92);
        color: #ffffff;
        font-size: 10px;
        font-weight: 500;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.15s ease;
        z-index: 10;
      }
      .vol-tilt-box:hover::after {
        opacity: 1;
      }
      .vol-tilt-track {
        position: relative;
        width: 100%;
        height: 6px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgba(93, 184, 0, 0.35), rgba(245, 185, 53, 0.45));
        border: 1px solid rgba(255, 255, 255, 0.2);
      }
      .vol-tilt-ball {
        position: absolute;
        top: 50%;
        left: 80%;
        transform: translate(-50%, -50%);
        width: 24px;
        height: 24px;
        background-color: transparent;
        background-image: url('${chibiUris[0]}');
        background-size: contain;
        background-repeat: no-repeat;
        background-position: center;
        border: none;
        box-shadow: none;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45));
        pointer-events: none;
      }
      .playlist {
        list-style: none;
        margin: 0;
        padding: 14px 8px 8px 8px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background-image: url('${bgImageUri}');
        background-size: cover;
        background-position: center;
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-height: 260px;
        max-height: 290px;
        overflow-y: auto;
        scrollbar-width: none;
      }
      .playlist::-webkit-scrollbar {
        display: none;
      }
      .playlist li {
        position: relative;
        padding: 8px 34px 8px 10px;
        border-radius: 8px;
        cursor: pointer;
        background: rgba(255, 255, 255, 0.13);
        backdrop-filter: blur(3px);
        color: #111111;
        border: 1.5px solid rgba(255, 255, 255, 0.65);
        transition: background 0.12s ease, border-color 0.12s ease, transform 0.12s ease;
        font-size: 12px;
        font-weight: 600;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.18);
      }
      .playlist li .track-name {
        display: block;
        white-space: nowrap;
        overflow: hidden;
      }
      .playlist li .chibi-badge {
        position: absolute;
        width: 26px;
        height: 26px;
        object-fit: contain;
        pointer-events: none;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45));
      }
      .playlist li .chibi-badge.top-right { top: -11px; right: 6px; }
      .playlist li .chibi-badge.top-left { top: -11px; left: 6px; }
      .playlist li .chibi-badge.bottom-right { bottom: -10px; right: 6px; }
      .playlist li .chibi-badge.bottom-left { bottom: -10px; left: 6px; }
      .playlist li.pad-left { padding: 8px 10px 8px 34px; }
      .playlist li:hover {
        background: rgba(255, 255, 255, 0.55);
        border-color: #f5b935;
        transform: translateY(-1px);
      }
      .playlist li.active {
        background: rgba(226, 255, 184, 0.65);
        border-color: #45a800;
        color: #0b2400;
        font-weight: 700;
      }
      .empty {
        text-align: center;
        opacity: 0.7;
        font-size: 12px;
      }
    </style>
  </head>
  <body>
    <div class="gif-wrap">
      <img id="statusGif" src="${idleGifUri}" alt="Player status" />
    </div>

    <div id="trackTitle" class="now-playing">No track selected</div>

    <div class="controls">
      <button id="prevBtn" class="circle-btn secondary" title="Previous" aria-label="Previous">
        <svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
      </button>
      <button id="playBtn" class="circle-btn primary" title="Play / Pause" aria-label="Play or Pause">
        <svg id="playIcon" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
      </button>
      <button id="nextBtn" class="circle-btn secondary" title="Next" aria-label="Next">
        <svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zm-1.5 6L6 6v12z"/></svg>
      </button>
    </div>

    <div class="seek">
      <div id="bars" class="bars" title="Click or drag to seek"></div>
      <div class="seek__times">
        <span id="timeLabel">0:00</span>
        <span id="durationLabel">0:00</span>
      </div>
    </div>

    <div class="volume-wrap">
      <span id="volLabel" class="vol-label">Volume: 80</span>
      <div id="volTiltBox" class="vol-tilt-box" title="Grab and tilt to control volume">
        <div class="vol-tilt-track">
          <div id="volBall" class="vol-tilt-ball"></div>
        </div>
      </div>
    </div>

    <ul id="playlist" class="playlist"></ul>
    <audio id="audio"></audio>

    <script>
      const IDLE_GIF = ${JSON.stringify(idleGifUri)};
      const PLAYING_GIF = ${JSON.stringify(playingGifUri)};
      const CHIBI_IMGS = ${JSON.stringify(chibiUris)};
      const tracks = ${tracksJson}.map((t, idx) => {
        const side = idx % 2 === 0 ? 'right' : 'left';
        const vert = Math.random() < 0.5 ? 'top' : 'bottom';
        return {
          ...t,
          chibi: CHIBI_IMGS[Math.floor(Math.random() * CHIBI_IMGS.length)],
          corner: vert + '-' + side,
        };
      });

      const audio = document.getElementById('audio');
      const statusGif = document.getElementById('statusGif');
      const trackTitle = document.getElementById('trackTitle');
      const playBtn = document.getElementById('playBtn');
      const playIcon = document.getElementById('playIcon');
      const prevBtn = document.getElementById('prevBtn');
      const nextBtn = document.getElementById('nextBtn');
      const barsEl = document.getElementById('bars');
      const volLabel = document.getElementById('volLabel');
      const volTiltBox = document.getElementById('volTiltBox');
      const volBall = document.getElementById('volBall');
      const timeLabel = document.getElementById('timeLabel');
      const durationLabel = document.getElementById('durationLabel');
      const playlistEl = document.getElementById('playlist');

      const PLAY_PATH = '<path d="M8 5v14l11-7z"/>';
      const PAUSE_PATH = '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';

      let currentIndex = -1;
      let volPos = 0.8;
      let volVel = 0;
      let tiltAngle = 0;
      let isTilting = false;
      let tiltStartY = 0;
      let tiltSide = 1;

      function applyVolume(val) {
        volPos = Math.min(1, Math.max(0, val));
        audio.volume = volPos;
        const pct = Math.round(volPos * 100);
        volBall.style.left = pct + '%';
        volLabel.textContent = 'Volume: ' + pct;
      }

      applyVolume(0.8);

      function stepTiltPhysics() {
        if (!isTilting && Math.abs(tiltAngle) > 0.1) {
          tiltAngle *= 0.85;
        } else if (!isTilting) {
          tiltAngle = 0;
        }
        volTiltBox.style.transform = 'rotate(' + tiltAngle.toFixed(2) + 'deg)';

        const rad = (tiltAngle * Math.PI) / 180;
        volVel += Math.sin(rad) * 0.035;
        volVel *= 0.92;

        if (Math.abs(volVel) > 0.0002 || Math.abs(tiltAngle) > 0.2) {
          let nextPos = volPos + volVel;
          if (nextPos <= 0) {
            nextPos = 0;
            volVel = Math.abs(volVel) > 0.002 ? -volVel * 0.45 : 0;
          } else if (nextPos >= 1) {
            nextPos = 1;
            volVel = Math.abs(volVel) > 0.002 ? -volVel * 0.45 : 0;
          }
          applyVolume(nextPos);
        }
        requestAnimationFrame(stepTiltPhysics);
      }
      requestAnimationFrame(stepTiltPhysics);

      function formatTime(sec) {
        if (!Number.isFinite(sec)) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return m + ':' + (s < 10 ? '0' : '') + s;
      }

      const BAR_COUNT = 28;
      barsEl.innerHTML = '<span></span>'.repeat(BAR_COUNT);

      let audioCtx = null;
      let analyser = null;
      let freqData = null;
      let barFrameId = null;
      let isSeeking = false;

      function ensureAnalyser() {
        if (audioCtx) return;
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
        const source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
      }

      function drawBars(now) {
        const bars = barsEl.children;
        if (audio.paused) {
          for (const bar of bars) bar.style.transform = 'scaleY(0.12)';
          barFrameId = null;
          return;
        }
        let hasSignal = false;
        if (analyser && freqData) {
          analyser.getByteFrequencyData(freqData);
          for (let j = 0; j < freqData.length; j++) {
            if (freqData[j] > 0) {
              hasSignal = true;
              break;
            }
          }
        }
        const t = (now || performance.now()) * 0.005;
        for (let i = 0; i < bars.length; i++) {
          let level;
          if (hasSignal) {
            const idx = Math.floor((i / bars.length) * freqData.length * 0.7);
            level = Math.max(0.12, freqData[idx] / 255);
          } else {
            const wave =
              0.45 +
              0.3 * Math.sin(t * 1.7 + i * 0.65) +
              0.2 * Math.cos(t * 2.9 - i * 0.4);
            level = Math.max(0.15, Math.min(1, wave));
          }
          bars[i].style.transform = 'scaleY(' + level.toFixed(3) + ')';
        }
        barFrameId = requestAnimationFrame(drawBars);
      }

      function updateProgress(progress) {
        const activeCount = Math.round(progress * BAR_COUNT);
        const bars = barsEl.children;
        for (let i = 0; i < bars.length; i++) {
          bars[i].classList.toggle('played', i < activeCount);
        }
      }

      function setPlayingState(isPlaying) {
        statusGif.src = isPlaying ? PLAYING_GIF : IDLE_GIF;
        playIcon.innerHTML = isPlaying ? PAUSE_PATH : PLAY_PATH;
        if (isPlaying) {
          ensureAnalyser();
          if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
          if (barFrameId === null) barFrameId = requestAnimationFrame(drawBars);
        }
      }

    function setMarquee(container, text) {
      container.classList.remove('is-overflow');
      container.innerHTML = '';
      const span = document.createElement('span');
      span.className = 'marquee-text';
      span.textContent = text;
      container.appendChild(span);
      requestAnimationFrame(() => {
        const diff = span.scrollWidth - container.clientWidth;
        if (diff > 2) {
          span.style.setProperty('--scroll-dist', '-' + diff + 'px');
          container.classList.add('is-overflow');
        }
      });
    }

    function renderPlaylist() {
      playlistEl.innerHTML = '';
      if (tracks.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = 'Add audio files to media/music/';
        playlistEl.appendChild(empty);
        return;
      }

      tracks.forEach((track, idx) => {
        const li = document.createElement('li');
        const nameSpan = document.createElement('span');
        nameSpan.className = 'track-name';
        setMarquee(nameSpan, track.name);

        const chibi = document.createElement('img');
        chibi.className = 'chibi-badge ' + track.corner;
        chibi.src = track.chibi;
        chibi.alt = '';
        if (track.corner.endsWith('left')) li.classList.add('pad-left');

        li.appendChild(nameSpan);
        li.appendChild(chibi);
        if (idx === currentIndex) li.classList.add('active');
        li.addEventListener('click', () => loadTrack(idx, true));
        playlistEl.appendChild(li);
      });
    }

    function loadTrack(index, autoPlay) {
      if (tracks.length === 0) return;
      currentIndex = (index + tracks.length) % tracks.length;
      const track = tracks[currentIndex];
      audio.src = track.uri;
      setMarquee(trackTitle, track.name);
      renderPlaylist();
      if (autoPlay) {
        audio.play().catch(() => setPlayingState(false));
      }
    }

    playBtn.addEventListener('click', () => {
      if (tracks.length === 0) return;
      if (currentIndex === -1) {
        loadTrack(0, true);
        return;
      }
      if (audio.paused) {
        audio.play().catch(() => setPlayingState(false));
      } else {
        audio.pause();
      }
    });

    prevBtn.addEventListener('click', () => loadTrack(currentIndex - 1, true));
    nextBtn.addEventListener('click', () => loadTrack(currentIndex + 1, true));

    audio.addEventListener('play', () => setPlayingState(true));
    audio.addEventListener('pause', () => setPlayingState(false));
    audio.addEventListener('ended', () => loadTrack(currentIndex + 1, true));

    audio.addEventListener('timeupdate', () => {
      const progress = audio.duration ? audio.currentTime / audio.duration : 0;
      updateProgress(progress);
      timeLabel.textContent = formatTime(audio.currentTime);
      durationLabel.textContent = formatTime(audio.duration);
    });

    function seekFromBars(e) {
      if (!audio.duration) return;
      const rect = barsEl.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      audio.currentTime = ratio * audio.duration;
      updateProgress(ratio);
      timeLabel.textContent = formatTime(audio.currentTime);
    }

    barsEl.addEventListener('mousedown', (e) => {
      isSeeking = true;
      seekFromBars(e);
    });
    window.addEventListener('mousemove', (e) => {
      if (isSeeking) seekFromBars(e);
    });
    window.addEventListener('mouseup', () => {
      isSeeking = false;
    });

    volTiltBox.addEventListener('mousedown', (e) => {
      isTilting = true;
      tiltStartY = e.clientY;
      const rect = volTiltBox.getBoundingClientRect();
      tiltSide = e.clientX >= rect.left + rect.width / 2 ? 1 : -1;
    });
    window.addEventListener('mousemove', (e) => {
      if (!isTilting) return;
      const dy = e.clientY - tiltStartY;
      tiltAngle = Math.max(-28, Math.min(28, dy * 0.45 * tiltSide));
    });
    window.addEventListener('mouseup', () => {
      isTilting = false;
    });

    renderPlaylist();
    if (tracks.length > 0) {
      loadTrack(0, false);
    }
  </script>
</body>
</html>`;
  }
}
