const toolbar = document.querySelector('#tools');
const music = document.createElement('audio');
music.id = 'site-bgm';
music.src = './assets/site-bgm.m4a';
music.loop = true;
music.preload = 'metadata';
music.volume = 0.28;
document.body.append(music);

const button = document.createElement('button');
button.type = 'button';
button.id = 'bgm-toggle';
toolbar.insertBefore(button, toolbar.querySelector('#hint'));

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
for (const event of ['playing', 'pause', 'ended', 'error']) {
  music.addEventListener(event, () => {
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

