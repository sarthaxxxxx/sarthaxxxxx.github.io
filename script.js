const root = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');
function setTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}
setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
themeToggle.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

const toggle = document.getElementById('nav-toggle');
const nav = document.getElementById('navbar-nav');
function closeNavigation() {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNavigation));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) { closeNavigation(); toggle.focus(); }
});

const pubs = document.querySelectorAll('.pub');

// Use each record's existing paper URL for its research title.
pubs.forEach(pub => {
  const paper = pub.querySelector('.links a');
  const title = pub.querySelector('.pub-title');
  if (paper && title) {
    const link = document.createElement('a');
    link.href = paper.href;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = title.textContent;
    title.replaceChildren(link);
  }
});
document.getElementById('year').textContent = new Date().getFullYear();

// Keep one accessible set of updates; a visual copy makes the scrolling loop seamless.
const newsViewport = document.getElementById('news-viewport');
const newsOriginal = document.getElementById('news-original');
const newsTrack = document.getElementById('news-track');
const newsToggle = document.getElementById('news-motion-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Keep previews still by default; motion begins only when a visitor shows intent.
document.querySelectorAll('.pub-preview video').forEach(video => {
  const pub = video.closest('.pub');
  const previewToggle = pub.querySelector('.preview-toggle');
  const play = () => {
    if (!reducedMotion.matches) video.play().catch(() => {});
  };
  const pause = () => {
    video.pause();
    video.currentTime = 0;
  };
  pub.addEventListener('mouseenter', play);
  pub.addEventListener('mouseleave', pause);
  if (!previewToggle) pub.addEventListener('focusin', play);
  pub.addEventListener('focusout', event => {
    if (!pub.contains(event.relatedTarget)) pause();
  });
  reducedMotion.addEventListener('change', event => { if (event.matches) pause(); });
  if (previewToggle) {
    previewToggle.addEventListener('click', () => {
      if (video.paused) video.play().catch(() => {});
      else pause();
    });
    const syncToggle = () => {
      previewToggle.setAttribute('aria-pressed', String(!video.paused));
      const previewName = previewToggle.dataset.previewName || 'GenAV sample';
      previewToggle.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} ${previewName} preview`);
      previewToggle.querySelector('span').textContent = video.paused ? 'Play samples' : 'Pause samples';
    };
    video.addEventListener('play', syncToggle);
    video.addEventListener('pause', syncToggle);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
});

let newsCopy = null;
let newsFrame = null;
let newsLastTime = 0;
let newsPosition = 0;
let newsPaused = true;
let newsHovered = false;
let newsFocused = false;
let newsVisible = true;

function updateNewsMotion() {
  const period = newsOriginal.offsetHeight;
  const canScroll = period > newsViewport.clientHeight;
  if (newsCopy && (!canScroll || reducedMotion.matches)) {
    newsCopy.remove();
    newsCopy = null;
    newsViewport.scrollTop = Math.min(newsViewport.scrollTop, Math.max(0, period - newsViewport.clientHeight));
  }
  if (!newsCopy && canScroll && !reducedMotion.matches) {
    newsCopy = newsOriginal.cloneNode(true);
    newsCopy.removeAttribute('id');
    newsCopy.setAttribute('aria-hidden', 'true');
    newsCopy.querySelectorAll('a').forEach(link => { link.tabIndex = -1; });
    newsTrack.appendChild(newsCopy);
  }
  newsToggle.hidden = !canScroll || reducedMotion.matches;
  newsToggle.textContent = newsPaused ? 'Resume news' : 'Pause news';
  document.getElementById('news-scroll-hint').textContent = reducedMotion.matches
    ? 'Scroll to explore all updates.'
    : 'Scroll to explore all updates. Auto-scroll pauses on hover or focus.';
  if (newsFrame !== null) cancelAnimationFrame(newsFrame);
  newsFrame = null;
  if (newsCopy && !newsPaused && !newsHovered && !newsFocused && newsVisible && !document.hidden) {
    newsPosition = newsViewport.scrollTop;
    newsLastTime = performance.now();
    newsFrame = requestAnimationFrame(scrollNews);
  }
}

function scrollNews(now) {
  const elapsed = Math.min(64, now - newsLastTime);
  newsLastTime = now;
  const period = newsOriginal.offsetHeight;
  if (period > 0) {
    newsPosition = (newsPosition + elapsed * .012) % period;
    newsViewport.scrollTop = newsPosition;
  }
  newsFrame = requestAnimationFrame(scrollNews);
}

newsToggle.addEventListener('click', () => { newsPaused = !newsPaused; updateNewsMotion(); });
newsViewport.addEventListener('mouseenter', () => { newsHovered = true; updateNewsMotion(); });
newsViewport.addEventListener('mouseleave', () => { newsHovered = false; updateNewsMotion(); });
newsViewport.addEventListener('focusin', () => { newsFocused = true; updateNewsMotion(); });
newsViewport.addEventListener('focusout', event => {
  newsFocused = newsViewport.contains(event.relatedTarget);
  updateNewsMotion();
});
newsViewport.addEventListener('touchstart', () => { newsPaused = true; updateNewsMotion(); }, { passive: true });
newsViewport.addEventListener('wheel', () => { newsPaused = true; updateNewsMotion(); }, { passive: true });
document.addEventListener('visibilitychange', updateNewsMotion);
reducedMotion.addEventListener('change', updateNewsMotion);
new ResizeObserver(updateNewsMotion).observe(newsOriginal);
new IntersectionObserver(entries => {
  newsVisible = entries[0].isIntersecting;
  updateNewsMotion();
}).observe(newsViewport);
updateNewsMotion();
