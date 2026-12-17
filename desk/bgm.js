const toolbar = document.querySelector('#tools');
const music = document.createElement('audio');
music.id = 'site-bgm';
music.src = './assets/site-bgm.m4a?v=stream';
music.loop = true;
music.preload = 'none';
music.volume = 0;
document.body.append(music);

const button = document.createElement('button');
button.type = 'button';
button.id = 'bgm-toggle';
toolbar.insertBefore(button, toolbar.querySelector('#hint'));

const targetVolume = 0.28;
const fadeSeconds = 2.4;
let audioContext, musicGain, fadeFrame;
let fadePending = false;

function prepareAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!audioContext && AudioContext) {
    audioContext = new AudioContext();
    musicGain = audioContext.createGain();
    musicGain.gain.value = 0;
    audioContext.createMediaElementSource(music).connect(musicGain);
    musicGain.connect(audioContext.destination);
    music.volume = 1;
  }
  if (audioContext?.state !== 'running') audioContext?.resume().catch(() => {});
}

function silenceMusic() {
  cancelAnimationFrame(fadeFrame);
  if (musicGain) {
    const now = audioContext.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setValueAtTime(0, now);
  } else {
    music.volume = 0;
  }
}

function fadeIn() {
  if (!fadePending || music.paused) return;
  fadePending = false;
  if (musicGain) {
    const now = audioContext.currentTime;
    musicGain.gain.setValueAtTime(0, now);
    musicGain.gain.linearRampToValueAtTime(targetVolume * 0.22, now + fadeSeconds * 0.4);
    musicGain.gain.linearRampToValueAtTime(targetVolume, now + fadeSeconds);
    return;
  }

  const startedAt = performance.now();
  function raiseVolume(now) {
    if (music.paused) return;
    const progress = Math.min(1, (now - startedAt) / (fadeSeconds * 1000));
    music.volume = targetVolume * progress ** 2;
    if (progress < 1) fadeFrame = requestAnimationFrame(raiseVolume);
  }
  fadeFrame = requestAnimationFrame(raiseVolume);
}

const english = () => document.documentElement.lang === 'en';
let buffering = false;
function updateSwitch() {
  button.setAttribute('aria-pressed', String(!music.paused));
  button.textContent = buffering
    ? (english() ? '♫ Loading…' : '♫ 加载中…')
    : (english() ? '♫ Music' : '♫ 音乐');
  button.title = music.paused
    ? (english() ? 'Play background music' : '播放背景音乐')
    : (english() ? 'Pause background music' : '暂停背景音乐');
}
music.addEventListener('playing', () => {
  buffering = false;
  fadeIn();
  updateSwitch();
});
for (const event of ['pause', 'ended', 'error']) {
  music.addEventListener(event, () => {
    if (music.paused || event === 'error') {
      fadePending = false;
      silenceMusic();
    }
    buffering = false;
    updateSwitch();
  });
}
music.addEventListener('waiting', () => {
  if (music.paused) return;
  buffering = true;
  updateSwitch();
});
new MutationObserver(updateSwitch).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['lang'],
});
button.addEventListener('click', async () => {
  if (!music.paused) {
    music.pause();
    return;
  }
  try {
    prepareAudio();
    silenceMusic();
    fadePending = true;
    await music.play();
  } catch (error) {
    if (error.name !== 'AbortError') {
      button.title = english() ? 'Music unavailable. Try again.' : '音乐暂时无法播放，请重试';
      document.querySelector('#hint').textContent = button.title;
    }
  }
});
document.addEventListener('play', event => {
  if (event.target instanceof HTMLVideoElement && !event.target.muted) music.pause();
}, true);
updateSwitch();

