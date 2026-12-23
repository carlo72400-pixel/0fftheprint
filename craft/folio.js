'use strict';

const one = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clickSound = new Audio('sfx/film_advance.mp3');
const shutter = new Audio('sfx/camera_shutter.mp3');
clickSound.volume = 0.25;
shutter.volume = 0.22;
let sound = false;

function playSound(clip = clickSound) {
  if (!sound) return;
  clip.currentTime = 0;
  clip.play().catch(() => {});
}
one('#soundToggle').addEventListener('click', (event) => {
  sound = !sound;
  event.currentTarget.setAttribute('aria-pressed', String(sound));
  event.currentTarget.textContent = sound ? 'Sound: On' : 'Sound: Off';
  if (sound) playSound();
  else {
    clickSound.pause();
    shutter.pause();
  }
});
one('#printBtn').addEventListener('click', () => window.print());
let closedNotes = [];
window.addEventListener('beforeprint', () => {
  closedNotes = all('details:not([open])');
  closedNotes.forEach(note => note.open = true);
});
window.addEventListener('afterprint', () => {
  closedNotes.forEach(note => note.open = false);
});

const instrumentData = {
  proc: ['Rules for light', 'The math describes the surface.', 'A shader can make a projector’s light line up with the corner of a wall. AaronFilm simulates light exposing the grains in a 35mm negative. In both cases I’d start with a physical question: where was the light coming from?', 'oscilloscope', 'Tektronix waveform monitor / archive photograph', 'A glowing waveform on an analog instrument'],
  ml: ['Tracking a mark', 'Somebody drew the line.', 'On Spider-Verse, artists could place a line on a face and use machine learning to help it follow the performance. I’d ask to see the drawing and the corrections. That’s where somebody decided what the face should feel like.', 'sketch', 'Leonardo da Vinci / figure study', 'Leonardo da Vinci’s Vitruvian Man drawing'],
  gen: ['Generating a take', 'Where did that voice come from?', 'A model can produce a voice reading a line nobody recorded. I might hear it as a temporary track in an edit, or as the finished performance in an ad. I’d have a different set of questions for the person who signed off on each.', 'mainframe', 'IBM System/360 / archive photograph', 'An early IBM mainframe cabinet']
};
const departments = {
  post: ['Finding the take.', 'A transcript can pull up every time someone said a line. The editor can still pick the take where the actor nearly said something else. That’s the choice I might remember a week later.'],
  sound: ['Leaving the room in.', 'Cleanup can lift a voice out of a noisy recording. Sometimes the noise is how I know two people are talking in a diner at midnight. I’m curious what the mixer puts back.'],
  vfx: ['Deciding where to look.', 'Tracking software can follow a point through a shot. Somebody still has to notice the reflection in the window that gives the trick away. I’d stay for that part of the breakdown.'],
  mkt: ['Finding a second episode.', 'A team can resize one ad for a dozen screens. Getting me to send episode two to a friend is a different job. I’d look at who came up with a character worth following.']
};
const surveyData = {
  ads: ['What Gen Z did about AI marketing', [['Took action against a brand',72],['Unfollowed a brand',50],['Stopped buying',43]], 'Rival Technologies surveyed 901 Gen Z consumers. Respondents could report multiple actions.', 'https://www.rivaltech.com/gen-z-ai-marketing-backlash', 'Rival study'],
  genz: ['How Gen Z described its AI use', [['Used generative AI weekly',51],['Excited about AI in 2025',36],['Excited about AI in 2026',22]], 'Gallup and Walton Family Foundation, Voices of Gen Z, 2025 and 2026.'],
  global: ['What respondents wanted from imagery', [['Excited about AI imagery',66],['Placed higher value on human work',66],['Wanted disclosure (approx.)',90]], 'Getty Images VisualGPS research on trust and AI imagery.']
};

function bindChoices(attribute, render) {
  const buttons = all('[data-' + attribute + ']');
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    render(button.dataset[attribute]);
    playSound();
  }));
}
bindChoices('spec', key => {
  const [tag, title, text, image, caption, alt] = instrumentData[key];
  one('#specTag').textContent = tag;
  one('#specTitle').textContent = title;
  one('#specText').textContent = text;
  one('#specImg').src = 'img/found/' + image + '.webp';
  one('#specImg').alt = alt;
  one('#specCap').textContent = caption;
});
bindChoices('dept', key => {
  const [title, text] = departments[key];
  one('#deptTitle').textContent = title;
  one('#deptText').textContent = text;
});
function drawSurvey(key) {
  const [title, rows, foot, url, name] = surveyData[key];
  one('#chartTitle').textContent = title;
  one('#bars').replaceChildren(...rows.map(([label,value]) => {
    const row = document.createElement('div');
    const info = document.createElement('div');
    info.className = 'bar-meta';
    const number = document.createElement('b');
    number.textContent = value + '%';
    info.append(label, number);
    const track = document.createElement('div');
    track.className = 'bar-track';
    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.width = value + '%';
    track.append(fill);
    row.append(info, track);
    return row;
  }));
  const footer = one('#chartFoot');
  footer.textContent = foot;
  if (url) {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = name;
    footer.append(' ', link);
  }
}
bindChoices('survey', drawSurvey);
drawSurvey('ads');

const radioButtons = all('[data-ms]');
let answerTimer, timingAnimation;
radioButtons.forEach(button => button.addEventListener('click', () => {
  clearTimeout(answerTimer);
  timingAnimation?.cancel();
  const delay = Number(button.dataset.ms);
  radioButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  const reply = one('#response');
  reply.classList.remove('live');
  reply.setAttribute('aria-hidden','true');
  one('#radio-status').textContent = 'Waiting for the caller.';
  playSound();
  if (!reducedMotion.matches) {
    timingAnimation = one('.timing i').animate([{ transform:'scaleX(0)' },{ transform:'scaleX(1)' }],{ duration:delay,fill:'forwards' });
  }
  answerTimer = setTimeout(() => {
    reply.classList.add('live');
    reply.setAttribute('aria-hidden','false');
    one('#radio-status').textContent = 'Caller: It’s already tomorrow. Pause: ' + delay / 1000 + ' seconds.';
  }, delay);
}));

const horse = one('.horse');
const projector = one('#projector');
let frame = 0, interval;
function setFrame(index) {
  frame = index % 15;
  horse.style.setProperty('--frame', (frame * 100 / 14) + '%');
}
function stopStudy() {
  clearInterval(interval);
  interval = undefined;
  projector.setAttribute('aria-pressed','false');
  projector.textContent = 'Play study ▸';
}
projector.addEventListener('click', () => {
  playSound();
  if (interval) return stopStudy();
  projector.setAttribute('aria-pressed','true');
  projector.textContent = 'Pause study Ⅱ';
  interval = setInterval(() => setFrame(frame + 1), 100);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stopStudy(); });
reducedMotion.addEventListener('change', () => { stopStudy(); timingAnimation?.cancel(); });

const links = all('.reader-nav a');
const chapters = links.map(link => document.querySelector(link.hash));
const paragraphs = all('.dispatch');
const plate = one('#feed-image');
const caption = one('#feed-caption');
const hero = one('.cover');
const roll = one('.contact-roll');
const meter = one('#progressBar');
let plateIndex = 0;
function renderPlate(i) {
  const item = paragraphs[i].dataset;
  plate.src = 'img/found/' + item.plate + '.webp';
  plate.alt = item.alt;
  caption.textContent = item.caption;
  one('#feed-count').textContent = '0' + (i + 1) + ' / 03';
  if (!reducedMotion.matches) plate.animate([{opacity:.6},{opacity:1}], {duration:220});
  plateIndex = i;
}
function lastAbove(elements, threshold) {
  let current = 0;
  elements.forEach((el,i) => { if (el.getBoundingClientRect().top <= threshold) current = i; });
  return current;
}
let scheduled = false;
function updateScroll() {
  scheduled = false;
  const marker = innerHeight * 0.53;
  const chapter = lastAbove(chapters, innerHeight * 0.33);
  const i = lastAbove(paragraphs, marker);
  if (i !== plateIndex) renderPlate(i);
  links.forEach((link,i) => {
    if (i === chapter) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  const max = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  meter.style.transform = 'scaleX(' + Math.max(0, Math.min(1, scrollY / (max || 1))) + ')';
  if (hero.getBoundingClientRect().bottom <= 0) {
    if (interval) stopStudy();
    return;
  }
  if (!reducedMotion.matches) {
    roll.style.backgroundPositionX = -scrollY * 0.22 + 'px';
    if (!interval) setFrame(Math.max(0, Math.floor(scrollY / 14)));
  }
}
function queueScroll() {
  if (!scheduled) { scheduled = true; requestAnimationFrame(updateScroll); }
}
addEventListener('scroll', queueScroll, {passive:true});
addEventListener('resize', queueScroll);
all('details').forEach(item => item.addEventListener('toggle', queueScroll));
document.fonts.ready.then(queueScroll);
updateScroll();

const lightbox = one('#lightbox');
all('[data-zoom]').forEach(button => button.addEventListener('click', () => {
  const image = button.querySelector('img');
  one('#lbImg').src = image.currentSrc || image.src;
  one('#lbImg').alt = image.alt;
  one('#lbCap').textContent = (button.closest('figure').querySelector('figcaption span') || button.closest('figure').querySelector('figcaption')).textContent;
  lightbox.showModal();
  playSound(shutter);
}));
one('#lbClose').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', e => {if(e.target===lightbox)lightbox.close();});

one('#volumePlayer').addEventListener('click', event => {
  const player = document.createElement('iframe');
  player.className = 'credit-player';
  player.title = 'VOLUME: the new kid';
  player.allow = 'autoplay; encrypted-media; picture-in-picture';
  player.allowFullscreen = true;
  player.src = 'https://www.youtube-nocookie.com/embed/pQ0W-conqwE?autoplay=1&rel=0';
  event.currentTarget.replaceWith(player);
  player.focus();
  playSound(shutter);
});
