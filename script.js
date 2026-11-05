const root = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');
function setTheme(theme, persist = false) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  if (persist) { try { localStorage.setItem('theme', theme); } catch (_) {} }
}
setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
themeToggle.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));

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

const chips = document.querySelectorAll('.chip');
const pubs = document.querySelectorAll('.pub');
const researchLinks = document.querySelectorAll('[data-research-filter]');
function filterPublications(tag) {
  chips.forEach(c => {
    const active = c.dataset.tag === tag;
    c.classList.toggle('is-active', active);
    c.setAttribute('aria-pressed', String(active));
  });
  pubs.forEach(pub => { pub.hidden = Boolean(tag) && !(pub.dataset.tags || '').split(/\s+/).includes(tag); });
  document.querySelectorAll('.year-group').forEach(group => {
    group.hidden = !Array.from(group.querySelectorAll('.pub')).some(pub => !pub.hidden);
  });
  researchLinks.forEach(link => {
    if (tag && link.dataset.researchFilter === tag) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  const count = Array.from(pubs).filter(pub => !pub.hidden).length;
  const selected = Array.from(chips).find(chip => chip.dataset.tag === tag);
  document.getElementById('filter-status').textContent = tag
    ? `${count} related publications · ${selected.textContent}`
    : `Showing all ${count} publications`;
}
chips.forEach(chip => chip.addEventListener('click', () => filterPublications(chip.dataset.tag)));
researchLinks.forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  filterPublications(link.dataset.researchFilter);
  document.getElementById('publications-heading').focus({ preventScroll: true });
  document.getElementById('publications').scrollIntoView({ block: 'start' });
}));
filterPublications('');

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
let newsCopy = null;
let newsFrame = null;
let newsLastTime = 0;
let newsPosition = 0;
let newsPaused = false;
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
