'use strict';

// Titles, order and the study to open all come from the live gallery.
// Each pair of films has the same garden but a different pace and framing.
const descriptions = {
  still: ['耙齒繞過石頭，慢慢回到起點。', '鋪苔，放石，手耙一圈，再看漣漪底紋。'],
  smile: ['兩顆石頭之間，添一道彎。', '擺兩顆立石，用五齒耙畫一道弧線。'],
  between: ['兩顆石頭，隔多遠剛剛好？', '鋪上流水，把楓樹旁的小石頭移遠。'],
};

window.startFilms = function ({ root, examples, current, how, leave, tryGarden }) {
  const $ = id => document.getElementById(id);
  const video = $('movie');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const ids = examples.map(example => example.image.replace(/\.jpg$/, ''));
  let index = Math.max(0, examples.indexOf(current));
  let chain = true;
  let pending;
  video.muted = true;

  const buttons = examples.map(({ title, theme, image }, i) => {
    const button = document.createElement('button');
    button.className = 'piece';
    button.setAttribute('aria-label', title);
    button.innerHTML = '<img alt="" width="380" height="312"><span><span class="name"><small></small></span><span class="desc"></span></span>';
    button.querySelector('img').src = root + image;
    button.querySelector('small').textContent = theme;
    button.querySelector('.name').append(title);
    button.onclick = () => {
      select(i, how);
      if (innerWidth < 900) window.scrollTo(0, 0);
    };
    $('gardens').append(button);
    return button;
  });

  function cancelTurn() {
    clearTimeout(pending);
    $('stage').classList.remove('fade');
  }
  function controls() {
    const paused = video.paused || video.ended;
    $('pause').title = paused ? '播放' : '暫停';
    $('pause').setAttribute('aria-label', $('pause').title);
    $('playpath').setAttribute('d', paused ? 'M7 4l13 8-13 8Z' : 'M7.5 5v14M16.5 5v14');
    $('large').hidden = !paused || video.ended || !$('error').hidden;
  }
  function progress() {
    const t = video.currentTime;
    const d = Number.isFinite(video.duration) ? video.duration : 0;
    const fraction = d ? t / d : 0;
    $('at').textContent = clock(t);
    $('duration').textContent = d ? clock(d) : '–:––';
    $('timeline').value = fraction * 1000;
    $('timeline').style.setProperty('--amount', fraction * 100 + '%');
    $('timeline').setAttribute('aria-valuetext', clock(t) + ' / ' + clock(d));
  }
  function play() {
    // If autoplay is blocked, keep the poster and offer a manual start.
    video.play().catch(controls);
  }
  function select(i, instruction, autoplay = true) {
    cancelTurn();
    index = i;
    how = instruction;
    document.body.classList.toggle('instruction', how);
    $('how').setAttribute('aria-pressed', how);
    $('calm').setAttribute('aria-pressed', !how);
    $('hint').textContent = how ? '小圓點是手指落下的位置。' : '三座庭，靜靜看它們成形。';
    buttons.forEach((button, j) => {
      button.querySelector('.desc').textContent = descriptions[ids[j]][how ? 1 : 0];
      if (i === j) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    const path = root + ids[i] + (how ? '-touch' : '');
    $('error').hidden = $('large').hidden = true;
    video.poster = path + '-start.jpg';
    video.src = path + '.mp4';
    $('direct').href = video.src;
    video.setAttribute('aria-label', examples[i].title + (how ? '・看操作' : '・靜看'));
    video.load();
    progress();
    if (autoplay) play();
    else controls();
  }
  function toggle() {
    cancelTurn();
    if (video.ended) video.currentTime = 0;
    if (video.paused) play();
    else video.pause();
  }
  $('back').onclick = leave;
  $('tryGarden').onclick = () => tryGarden(examples[index]);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.fullscreenElement) {
      event.preventDefault();
      leave();
    }
  });
  video.onclick = $('pause').onclick = $('large').onclick = toggle;
  video.onkeydown = event => {
    if (event.code === 'Space' || event.key === 'Enter') {
      event.preventDefault();
      toggle();
    }
  };
  $('again').onclick = () => { cancelTurn(); video.currentTime = 0; play(); };
  $('timeline').oninput = event => {
    cancelTurn();
    if (Number.isFinite(video.duration)) video.currentTime = event.target.value / 1000 * video.duration;
    progress();
  };
  $('chain').onclick = () => {
    chain = !chain;
    $('chain').setAttribute('aria-pressed', chain);
    if (!chain) cancelTurn();
  };
  $('calm').onclick = () => { if (how) select(index, false); };
  $('how').onclick = () => { if (!how) select(index, true); };
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (video.requestFullscreen) await video.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else video.controls = true;
    } catch { video.controls = true; }
  };
  video.onpause = video.onplay = video.onplaying = controls;
  video.ontimeupdate = video.onloadedmetadata = progress;
  video.onended = () => {
    controls();
    if (!chain || index === examples.length - 1) return;
    $('stage').classList.add('fade');
    pending = setTimeout(() => select(index + 1, how), reduced ? 0 : 520);
  };
  video.onerror = () => { $('error').hidden = false; controls(); };
  select(index, how, !reduced);
};
