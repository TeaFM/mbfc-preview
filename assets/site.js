(function () {
'use strict';
var doc = document;
var root = doc.documentElement;
var body = doc.body;
root.classList.add('js');
var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var hasGsap = typeof window.gsap !== 'undefined';
var isLg = function () { return window.matchMedia('(min-width: 1024px)').matches; };
var $ = function (sel, el) { return (el || doc).querySelector(sel); };
var $$ = function (sel, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(sel)); };
var pad = function (n) { return (n < 10 ? '0' : '') + n; };
var CHARS = 'mbia';
var header = $('[data-header]');
var menu = $('[data-menu]');
var menuPanel = $('[data-menu-panel]');
var menuToggle = $('[data-menu-toggle]');
var menuLabel = $('[data-menu-label]');
var menuOpen = false;
var menuTimeline = null;
var lastFocus = null;
var hooks = { onMenuOpen: null, onMenuClose: null, lock: function () {}, unlock: function () {}, sync: function () {} };
function setMenuLabel(open) {
if (!menuLabel) { return; }
menuLabel.textContent = open ? menuLabel.getAttribute('data-close') : menuLabel.getAttribute('data-open');
}
function focusables(el) {
return $$('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])', el);
}
function trapTab(e) {
if (e.key !== 'Tab' || !menuOpen) { return; }
var items = focusables(menuPanel);
if (!items.length) { return; }
var first = items[0];
var last = items[items.length - 1];
if (e.shiftKey && (doc.activeElement === first || doc.activeElement === menuPanel)) {
e.preventDefault();
last.focus();
} else if (!e.shiftKey && doc.activeElement === last) {
e.preventDefault();
first.focus();
}
}
function openMenu() {
if (!menu || menuOpen) { return; }
menuOpen = true;
lastFocus = doc.activeElement;
menu.hidden = false;
header.classList.add('is-open', 'is-dim');
menuToggle.setAttribute('aria-expanded', 'true');
hooks.lock();
hooks.sync();
if (hooks.onMenuOpen) { hooks.onMenuOpen(); } else { setMenuLabel(true); }
menuPanel.focus({ preventScroll: true });
}
function closeMenu() {
if (!menu || !menuOpen) { return; }
menuOpen = false;
header.classList.remove('is-dim');
menuToggle.setAttribute('aria-expanded', 'false');
hooks.sync();
var done = function () {
menu.hidden = true;
header.classList.remove('is-open');
hooks.unlock();
};
if (hooks.onMenuClose) { hooks.onMenuClose(done); } else { setMenuLabel(false); done(); }
if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
}
if (menuToggle && menu) {
menuToggle.addEventListener('click', function () { if (menuOpen) { closeMenu(); } else { openMenu(); } });
doc.addEventListener('keydown', function (e) {
if (e.key === 'Escape' && menuOpen) { closeMenu(); }
trapTab(e);
});
doc.addEventListener('click', function (e) {
if (!menuOpen) { return; }
if (menuPanel.contains(e.target) || menuToggle.contains(e.target)) { return; }
closeMenu();
});
$$('a', menuPanel).forEach(function (a) { a.addEventListener('click', function () { closeMenu(); }); });
}
var actionLink = $('[data-action]');
if (actionLink) {
var tipOn = function () { actionLink.removeAttribute('data-tip-off'); };
doc.addEventListener('keydown', function (e) {
if (e.key === 'Escape' && !menuOpen && (actionLink.matches(':hover') || doc.activeElement === actionLink)) {
actionLink.setAttribute('data-tip-off', '');
}
});
actionLink.addEventListener('mouseleave', tipOn);
actionLink.addEventListener('blur', tipOn);
}
var accordionHooks = { onToggle: null };
$$('[data-accordion]').forEach(function (acc) {
var items = $$('[data-accordion-item]', acc);
items.forEach(function (item) {
var btn = $('[data-accordion-toggle]', item);
btn.addEventListener('click', function () {
var open = item.classList.contains('is-open');
items.forEach(function (other) {
if (other !== item && other.classList.contains('is-open')) {
other.classList.remove('is-open');
$('[data-accordion-toggle]', other).setAttribute('aria-expanded', 'false');
if (accordionHooks.onToggle) { accordionHooks.onToggle(other, false); }
}
});
item.classList.toggle('is-open', !open);
btn.setAttribute('aria-expanded', open ? 'false' : 'true');
if (accordionHooks.onToggle) { accordionHooks.onToggle(item, !open); }
});
});
});
$$('[data-form-tabs]').forEach(function (wrap) {
var tabs = $$('[data-form-tab]', wrap);
var form = $('[data-form]');
tabs.forEach(function (t) {
t.addEventListener('click', function () {
tabs.forEach(function (o) {
o.classList.toggle('is-active', o === t);
o.setAttribute('aria-pressed', o === t ? 'true' : 'false');
});
if (form) { form.action = form.getAttribute('data-mailto') + '?subject=' + encodeURIComponent(t.textContent.trim()); }
});
});
});
var rowHooks = { enter: null, leave: null };
$$('[data-rows]').forEach(function (list) {
var bar = $('[data-rows-bar]', list);
var rows = $$('[data-row]', list);
var clear = function () { rows.forEach(function (r) { r.classList.remove('is-active'); }); };
var enter = function (row, i) {
rows.forEach(function (r) { r.classList.toggle('is-active', r === row); });
if (!bar) { return; }
if (rowHooks.enter) { rowHooks.enter(list, bar, i); } else { bar.style.gridRowStart = String(i + 1); bar.style.transform = 'scaleX(1.03)'; }
};
var leave = function () {
if (bar && rowHooks.leave) { rowHooks.leave(list, bar, clear); return; }
clear();
if (bar) { bar.style.transform = ''; }
};
rows.forEach(function (row, i) {
row.addEventListener('mouseenter', function () { enter(row, i); });
row.addEventListener('focusin', function () { enter(row, i); });
});
list.addEventListener('mouseleave', leave);
list.addEventListener('focusout', function (e) { if (!list.contains(e.relatedTarget)) { leave(); } });
});
var filterHooks = { swap: null };
$$('[data-filters]').forEach(function (wrap) {
var buttons = $$('[data-filter]', wrap);
var grid = $('[data-tiles-grid]');
var tiles = grid ? $$('[data-filter-key]', grid) : [];
buttons.forEach(function (b) {
b.addEventListener('click', function () {
if (b.classList.contains('is-active')) { return; }
buttons.forEach(function (o) {
o.classList.toggle('is-active', o === b);
o.setAttribute('aria-pressed', o === b ? 'true' : 'false');
});
var key = b.getAttribute('data-filter');
var apply = function () { tiles.forEach(function (t) { t.hidden = key !== '0' && t.getAttribute('data-filter-key') !== key; }); };
if (filterHooks.swap) { filterHooks.swap(grid, apply); } else { apply(); }
});
});
});
var fitted = $$('.display, .figure').map(function (el) { return { el: el, html: el.innerHTML }; });
function fitTitles() {
var changed = [];
fitted.forEach(function (t) {
var el = t.el;
var was = el.style.fontSize;
el.style.fontSize = '';
el.style.minWidth = '0';
el.style.overflowWrap = 'anywhere';
var box = el.clientWidth;
el.style.minWidth = '';
el.style.overflowWrap = '';
var size = '';
if (box && el.offsetParent) {
var probe = el.cloneNode(false);
probe.removeAttribute('id');
probe.innerHTML = t.html;
probe.style.cssText = 'position:absolute;left:0;top:0;width:auto;visibility:hidden;white-space:nowrap;font-kerning:none';
el.parentNode.insertBefore(probe, el);
var widest = 0;
var walker = doc.createTreeWalker(probe, NodeFilter.SHOW_TEXT, null);
var range = doc.createRange();
var node = walker.nextNode();
while (node) {
var word = /[^ \t\n\r]+/g;
var m = word.exec(node.textContent);
while (m) {
range.setStart(node, m.index);
range.setEnd(node, m.index + m[0].length);
widest = Math.max(widest, range.getBoundingClientRect().width);
m = word.exec(node.textContent);
}
node = walker.nextNode();
}
var px = parseFloat(getComputedStyle(probe).fontSize);
el.parentNode.removeChild(probe);
if (widest > box + 0.5) { size = (px * box / widest * 0.98 / window.innerWidth * 100).toFixed(3) + 'vw'; }
}
el.style.fontSize = size;
if (size !== was) { changed.push(el); }
});
return changed;
}
var fitHooks = { after: null };
var fitTimer = null;
var refit = function () { var changed = fitTitles(); if (fitHooks.after) { fitHooks.after(changed); } };
window.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(refit, 200); });
if (!hasGsap || reduced) {
body.style.opacity = '';
if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(refit); } else { refit(); }
return;
}
var gsap = window.gsap;
gsap.registerPlugin(window.ScrollTrigger, window.SplitText, window.Flip, window.ScrambleTextPlugin);
var ScrollTrigger = window.ScrollTrigger;
var SplitText = window.SplitText;
var Flip = window.Flip;
var lenis = null;
if (typeof window.Lenis !== 'undefined') {
lenis = new window.Lenis({ syncTouch: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
gsap.ticker.lagSmoothing(0);
}
hooks.lock = function () { if (lenis) { lenis.stop(); } };
hooks.unlock = function () { if (lenis) { lenis.start(); } };
var rail = $('[data-scrollbar]');
var handle = $('[data-scrollbar-handle]');
if (lenis && rail && handle && window.matchMedia('(pointer: fine)').matches) {
root.classList.add('has-scrollbar');
var handleH = 40;
var limit = 0;
var dragging = false;
var dragY = 0;
var dragScroll = 0;
var clamp = function (v) { return Math.max(0, Math.min(limit, v)); };
var sizeHandle = function () {
var vh = window.innerHeight;
limit = lenis.limit;
handleH = Math.max(vh / ((limit + vh) / vh), 40);
handle.style.height = handleH + 'px';
};
var placeHandle = function (scroll) {
var vh = window.innerHeight;
var y = limit ? scroll / limit * (vh - handleH) : 0;
handle.style.transform = 'translate3d(0, ' + y + 'px, 0)';
};
sizeHandle();
window.addEventListener('resize', function () { sizeHandle(); placeHandle(lenis.scroll); });
lenis.on('scroll', function (e) {
if (limit !== lenis.limit) { sizeHandle(); }
placeHandle(e.scroll);
rail.classList.toggle('show', dragging || Math.abs(e.velocity) > 0.1);
});
handle.addEventListener('pointerdown', function (e) {
dragging = true;
dragY = e.clientY;
dragScroll = lenis.scroll;
rail.classList.add('active', 'show');
body.style.userSelect = 'none';
handle.setPointerCapture(e.pointerId);
e.preventDefault();
});
handle.addEventListener('pointermove', function (e) {
if (!dragging) { return; }
var track = window.innerHeight - handleH;
lenis.scrollTo(clamp(dragScroll + (e.clientY - dragY) / track * limit), { immediate: true });
});
var endDrag = function () {
if (!dragging) { return; }
dragging = false;
rail.classList.remove('active');
body.style.userSelect = '';
};
handle.addEventListener('pointerup', endDrag);
handle.addEventListener('pointercancel', endDrag);
rail.addEventListener('pointerdown', function (e) {
if (e.target === handle || dragging) { return; }
var track = window.innerHeight - handleH;
lenis.scrollTo(clamp((e.clientY - handleH / 2) / track * limit));
});
}
var loaderDone = false;
var waiting = [];
function waitForLoader(fn) { if (loaderDone) { fn(); } else { waiting.push(fn); } }
function loaderComplete() {
loaderDone = true;
var fns = waiting.slice();
waiting = [];
fns.forEach(function (fn) { fn(); });
}
function colourOf(sel, prop) {
var el = $(sel);
return el ? getComputedStyle(el)[prop] : '';
}
function exact(el, text) { return function () { el.textContent = text; }; }
var lastW = window.innerWidth;
var lastH = root.clientHeight;
var resizeFns = [];
var resizeTimer = null;
window.addEventListener('resize', function () {
clearTimeout(resizeTimer);
resizeTimer = setTimeout(function () {
if (window.innerWidth === lastW && root.clientHeight === lastH) { return; }
lastW = window.innerWidth;
lastH = root.clientHeight;
resizeFns.forEach(function (fn) { fn(); });
requestAnimationFrame(function () { ScrollTrigger.refresh(); });
}, 250);
});
var PRESET = {
fadeIn: { duration: 1, ease: 'power4.out', stagger: 0.1 },
fadeUp: { duration: 1, ease: 'power4.out', stagger: 0.1, y: 30 },
line: { duration: 0.6, ease: 'power4.out', stagger: 0.1 },
lineUp: { duration: 0.8, ease: 'power4.out', stagger: 0.1 },
title: { duration: 1, ease: 'power4.out' }
};
function reveal(el, build, opts) {
opts = opts || {};
var tl = gsap.timeline({ paused: true });
build(tl);
var start = opts.start || 'top 80%';
var st = ScrollTrigger.create({
trigger: opts.trigger || el,
start: start,
once: true,
onEnter: function () { waitForLoader(function () { tl.play(); }); }
});
tl.eventCallback('onComplete', function () { st.kill(); });
return tl;
}
$$('[data-reveal]').forEach(function (el) {
var kind = el.getAttribute('data-reveal') || 'fadeUp';
var p = PRESET[kind] || PRESET.fadeUp;
var delay = parseFloat(el.getAttribute('data-reveal-delay') || '0');
var targets = el.hasAttribute('data-reveal-children') ? $$(':scope > *', el) : [el];
reveal(el, function (tl) {
if (kind === 'line') {
tl.from(targets, { scaleY: 0, transformOrigin: 'top center', duration: p.duration, ease: p.ease, stagger: p.stagger, delay: delay });
} else {
tl.from(targets, { opacity: 0, y: p.y || 0, duration: p.duration, ease: p.ease, stagger: p.stagger, delay: delay });
}
});
});
var splits = [];
function splitAndReveal(el) {
var kind = el.getAttribute('data-split');
var delay = parseFloat(el.getAttribute('data-split-delay') || '0');
var start = el.getAttribute('data-split-start') || (kind === 'title' && el.closest('#hero') ? 'top 100%' : 'top 80%');
var tl = null;
var started = false;
var split = SplitText.create(el, {
type: kind === 'title' ? 'lines, words, chars' : 'lines',
mask: 'lines',
autoSplit: true,
linesClass: 'line-split',
wordsClass: 'word-split',
onSplit: function (self) {
var targets = kind === 'title' ? self.chars : self.lines;
self.masks.forEach(function (mask) { mask.style.overflow = 'visible'; });
var anim = gsap.timeline({ paused: !started });
if (kind === 'title') {
anim.fromTo(targets, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, stagger: { amount: 0.2 }, ease: 'power4.out', delay: delay });
} else {
anim.fromTo(targets, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'power4.out', delay: delay });
}
tl = anim;
return anim;
}
});
el.classList.add('is-split');
var st = ScrollTrigger.create({
trigger: el,
start: start,
once: true,
onEnter: function () { waitForLoader(function () { started = true; if (tl) { tl.play(); } }); }
});
splits.push({ el: el, split: split, st: st });
}
var heroTitle = $('.hero-title');
if (heroTitle && !isLg()) {
$$('[data-split]', heroTitle).forEach(function (line) { line.removeAttribute('data-split'); });
heroTitle.setAttribute('data-split', 'title');
}
fitHooks.after = function (changed) {
splits.forEach(function (s) { if (changed.indexOf(s.el) > -1 || changed.some(function (el) { return el.contains(s.el); })) { s.split.split(); } });
if (changed.length) { ScrollTrigger.refresh(); }
};
if (doc.fonts && doc.fonts.ready) {
doc.fonts.ready.then(function () { fitTitles(); $$('[data-split]').forEach(splitAndReveal); ScrollTrigger.refresh(); });
} else {
fitTitles();
$$('[data-split]').forEach(splitAndReveal);
}
var preloader = $('[data-preloader]');
var firstLoad = false;
try { firstLoad = !(doc.referrer && doc.referrer.indexOf(location.origin + '/') === 0); } catch (e) { firstLoad = false; }
try {
var navEntry = performance.getEntriesByType('navigation')[0];
if (navEntry && navEntry.type === 'back_forward') { firstLoad = false; }
} catch (e) {  }
var lockup = $('[data-lockup]');
var menuBox = $('[data-menu-box]');
var langBox = $('[data-lang]');
var action = $('[data-action]');
var tools = [menuBox, langBox, action].filter(Boolean);
gsap.set(tools, { opacity: 0 });
function headerIn() {
gsap.to(menuBox, { opacity: 1, duration: 0.5, ease: 'power4.out', delay: 0.3 });
gsap.to([langBox, action], { opacity: 1, duration: 0.5, ease: 'power4.out', delay: 0.4 });
hooks.sync();
}
function playPreloader() {
hooks.lock();
preloader.hidden = false;
preloader.setAttribute('aria-hidden', 'false');
preloader.setAttribute('aria-busy', 'true');
var lines = $('[data-preloader-lines]', preloader);
var h = $('.preloader-line-h', preloader);
var v = $('.preloader-line-v', preloader);
var circles = $$('[data-preloader-circle]', preloader);
var mark = $('[data-preloader-mark]', preloader);
var label = $('[data-preloader-label]', preloader);
var paper = colourOf('.surface', 'backgroundColor');
var blue = colourOf('.surface-accent', 'backgroundColor');
var t = mark.clientWidth;
var wordmark = $('[data-lockup-wordmark]', lockup);
if (wordmark) { gsap.set(wordmark, { opacity: 0 }); }
var tl = gsap.timeline({
onComplete: function () {
var slot = $('.lockup-mark', lockup);
var from = mark.getBoundingClientRect();
var unit = from.width / 496.9;
body.appendChild(mark);
gsap.set(mark, { position: 'fixed', left: from.left, top: from.top, width: from.width, height: from.height, margin: 0, zIndex: 1600, rotate: 0, x: 0, y: 0, transformOrigin: '0 0' });
Flip.fit(preloader, lockup, { duration: 1.33, ease: 'power4.inOut', scale: true, absolute: true, getVars: false,
onComplete: function () {
preloader.hidden = true;
preloader.setAttribute('aria-hidden', 'true');
gsap.to(mark, { opacity: 0, duration: 0.3, onComplete: function () { mark.remove(); } });
if (wordmark) { gsap.to(wordmark, { opacity: 1, duration: 0.5, ease: 'power4.out', clearProps: 'opacity' }); }
} });
if (slot) {
var probe = doc.createElement('span');
probe.style.cssText = 'display:inline-block;width:0;height:0';
slot.insertBefore(probe, slot.firstChild);
var origin = probe.getBoundingClientRect();
slot.removeChild(probe);
var size = parseFloat(getComputedStyle(slot).fontSize);
var scale = size / 100 / unit;
gsap.to(mark, { x: origin.left + size * 0.06 - from.left - 56 * unit * scale, y: origin.bottom - from.top - 137.8 * unit * scale, scale: scale, duration: 1.33, ease: 'power4.inOut' });
}
gsap.to(label, { opacity: 0, duration: 0.4 });
setTimeout(function () { hooks.unlock(); loaderComplete(); headerIn(); }, 500);
}
});
gsap.set(preloader, { backgroundColor: paper });
gsap.set([lines, mark], { force3D: true });
tl.to(preloader, { backgroundColor: blue, ease: 'power4.out', duration: 0.66 })
.to(v, { scaleY: t * 0.97 / v.offsetHeight, ease: 'power4.inOut', duration: 1 }, 0)
.to(h, { scaleX: t * 0.97 / h.offsetWidth, ease: 'power4.inOut', duration: 1 }, 0)
.to([lines, mark], { rotate: 360, ease: 'power4.inOut', duration: 1.8 }, 0)
.fromTo(circles[0], { opacity: 1, scale: 0 }, { scale: 1, ease: 'power4.inOut', duration: 1 }, 0)
.fromTo(circles[1], { opacity: 1, scale: 0 }, { scale: 1, ease: 'power4.inOut', duration: 1 }, 0.2)
.addLabel('end')
.to([lines, circles], { display: 'none', opacity: 0, duration: 0 }, 'end-=0.7')
.to(mark, { opacity: 1, rotate: 0, duration: 0 }, 'end-=0.7')
.fromTo(label, { opacity: 1, yPercent: 101 }, { yPercent: 0, ease: 'power4.out', duration: 1 }, 0.66);
}
function fadeIn() {
gsap.set(body, { opacity: 0 });
gsap.to(body, { opacity: 1, ease: 'power2.out', delay: 0.4, duration: 0.5, onComplete: function () { gsap.set(body, { clearProps: 'opacity' }); } });
setTimeout(function () { loaderComplete(); headerIn(); }, 400);
}
window.addEventListener('pageshow', function (e) {
if (e.persisted) {
if (preloader) { preloader.hidden = true; }
gsap.set(body, { clearProps: 'opacity' });
hooks.unlock();
}
});
function sameSite(a) {
var href = a.getAttribute('href') || '';
if (!href || href.charAt(0) === '#' || /^(mailto|tel):/.test(href) || a.target || a.hasAttribute('download')) { return false; }
if (a.hasAttribute('data-mbfc')) { return false; }
var url = new URL(a.href, location.href);
if (url.origin !== location.origin) { return false; }
if (url.pathname === location.pathname && url.hash) { return false; }
return true;
}
doc.addEventListener('click', function (e) {
var a = e.target.closest && e.target.closest('a[href]');
if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) { return; }
if (!sameSite(a)) { return; }
e.preventDefault();
var href = a.href;
closeMenu();
hooks.lock();
gsap.to(body, { opacity: 0, duration: 0.6, ease: 'power2.in', onComplete: function () { location.href = href; } });
});
doc.addEventListener('click', function (e) {
var a = e.target.closest && e.target.closest('a[href]');
if (!a || !lenis) { return; }
var url = new URL(a.href, location.href);
if (url.pathname !== location.pathname || !url.hash) { return; }
var target = $(url.hash);
if (!target) { return; }
e.preventDefault();
if (a.classList.contains('skip')) {
lenis.scrollTo(target, { offset: 0, immediate: true });
target.focus({ preventScroll: true });
return;
}
closeMenu();
lenis.scrollTo(target, { offset: 0 });
});
var navIntro = null;
var navLinks = $$('[data-nav-link]');
navLinks.concat($$('footer a')).forEach(function (a) { a.ownText = a.textContent; });
var navRules = $$('[data-nav-rule]');
var menuBtn = $('[data-menu-toggle]');
var menuSlide = null;
var navIn = false;
var pastTop = (window.scrollY || 0) > 20;
if (navLinks.length) {
navIntro = gsap.timeline({ paused: true, defaults: { ease: 'power4.inOut', duration: 0.5 } });
navIntro.fromTo(navRules, { scaleY: 0, transformOrigin: 'top center' }, { scaleY: 1 }, 0);
navLinks.forEach(function (a, i) {
var text = a.textContent.trim();
navIntro.fromTo(a, { scrambleText: { text: '' } }, { scrambleText: { text: text }, duration: 0.5, onComplete: exact(a, text) }, (i % 4) * 0.1);
});
if (menuBtn && body.getAttribute('data-page') !== 'home') {
menuSlide = gsap.timeline({ paused: true }).fromTo(menuBtn, { xPercent: 101 }, { xPercent: 0, duration: 0.5, ease: 'power4.inOut' });
menuBtn.addEventListener('focus', function () { menuSlide.play(); });
menuBtn.addEventListener('blur', function () { hooks.sync(); });
}
hooks.sync = function () {
var show = loaderDone && !pastTop && !menuOpen;
if (show !== navIn) {
navIn = show;
if (show) { navIntro.play(); } else { navLinks.forEach(function (a) { if (a.hoverTween) { a.hoverTween.kill(); } }); navIntro.reverse(); }
}
if (menuSlide) { if (pastTop || menuOpen || !isLg()) { menuSlide.play(); } else { menuSlide.reverse(); } }
};
var onScroll = function (y) {
var past = y > 20;
if (past === pastTop) { return; }
pastTop = past;
hooks.sync();
};
if (lenis) { lenis.on('scroll', function (e) { onScroll(e.scroll); }); } else { window.addEventListener('scroll', function () { onScroll(window.scrollY); }); }
resizeFns.push(hooks.sync);
hooks.sync();
}
if (menu && menuPanel) {
var primary = $$('[data-menu-primary]', menuPanel);
var secondary = $$('[data-menu-secondary]', menuPanel);
var contacts = $$('[data-menu-contact]', menuPanel);
var titles = $$('[data-menu-title]', menuPanel);
var rules = $$('[data-menu-rule]', menuPanel);
var titleTexts = titles.map(function (t) { return t.textContent; });
gsap.set(menuPanel, { xPercent: 101 });
gsap.set(primary.concat(secondary, contacts), { yPercent: 100 });
gsap.set(rules, { scaleX: 0, transformOrigin: 'left center' });
menuPanel.classList.add('is-masked');
hooks.onMenuOpen = function () {
if (menuTimeline) { menuTimeline.kill(); }
menuPanel.classList.add('is-masked');
gsap.to(menuLabel, { scrambleText: { text: menuLabel.getAttribute('data-close'), speed: 0.5, chars: CHARS }, duration: 0.4 });
var n = 1;
var m = 'power4.out';
menuTimeline = gsap.timeline({ onComplete: function () { menuPanel.classList.remove('is-masked'); } });
menuTimeline.to(menuPanel, { xPercent: 0, duration: n, ease: 'power4.inOut' }, 0)
.to(primary, { yPercent: 0, duration: n * 0.3, ease: m, stagger: { amount: n * 0.2 } }, n * 0.5)
.to(secondary, { yPercent: 0, duration: n * 0.5, ease: m }, '<50%')
.to(contacts, { yPercent: 0, duration: n * 0.5, ease: m }, '<15%')
.to(titles[0], { duration: n * 0.5, scrambleText: { text: titleTexts[0], speed: 0.1 }, onComplete: exact(titles[0], titleTexts[0]) }, n * 0.6)
.to(titles[1], { duration: n * 0.6, scrambleText: { text: titleTexts[1], speed: 0.1 }, onComplete: exact(titles[1], titleTexts[1]) }, n * 0.7)
.to(rules, { scaleX: 1, transformOrigin: 'left', duration: n * 0.4, ease: m, stagger: { amount: n * 0.2 } }, n * 0.5);
};
hooks.onMenuClose = function (done) {
if (menuTimeline) { menuTimeline.kill(); }
menuPanel.classList.add('is-masked');
gsap.to(menuLabel, { scrambleText: { text: menuLabel.getAttribute('data-open'), speed: 0.5, chars: CHARS }, duration: 0.4 });
var n = 1;
var m = 'power4.out';
menuTimeline = gsap.timeline({ onComplete: done });
menuTimeline.to(menuPanel, { xPercent: 101, duration: n, ease: m }, 0)
.to(primary, { yPercent: 100, duration: n * 0.9, ease: m, stagger: { amount: n * 0.1 } }, 0)
.to(titles[0], { scrambleText: { text: '' }, duration: n * 0.7 }, 0)
.to(secondary, { yPercent: 100, duration: n * 0.5 }, 0)
.to(titles[1], { scrambleText: { text: '' }, duration: n * 0.6 }, n * 0.4)
.to(contacts, { yPercent: 100, duration: n * 0.5, stagger: { amount: n * 0.1 } }, n * 0.4)
.to(rules, { scaleX: 0, transformOrigin: 'left', duration: n * 0.4, stagger: { amount: n * 0.4 } }, n * 0.2);
};
secondary.concat(contacts).forEach(function (el) {
var text = el.textContent;
if (el.tagName !== 'A') { return; }
el.addEventListener('mouseenter', function () {
if (el.hoverTween) { el.hoverTween.kill(); }
el.hoverTween = gsap.to(el, { scrambleText: { text: text, speed: text.length * 0.1, chars: CHARS }, duration: 0.5, onComplete: exact(el, text) });
});
});
}
$$('[data-type], .label-row > span').forEach(function (el) {
var text = el.textContent;
if (!text.trim() || el.children.length) { return; }
var bottom = !!el.closest('footer');
var tl = reveal(el, function (tl) {
tl.fromTo(el, { scrambleText: { text: '_' } }, { scrambleText: { text: text, speed: 2, chars: CHARS }, duration: 2, onComplete: exact(el, text) });
}, { start: bottom ? 'top bottom' : 'top 80%' });
(el.closest('a, button') || el).addEventListener('focus', function () { tl.progress(1); });
});
navLinks.concat($$('footer a').filter(function (a) { return !a.closest('.footer-credits'); })).forEach(function (a) {
var text = a.ownText;
var isNav = a.hasAttribute('data-nav-link');
a.addEventListener('mouseenter', function () {
if (isNav && (!navIn || (navIntro && navIntro.isActive()))) { return; }
if (a.hoverTween) { a.hoverTween.kill(); }
a.hoverTween = gsap.to(a, { scrambleText: { text: text, speed: 1, chars: CHARS }, duration: 0.5, ease: 'power4.inOut', onComplete: exact(a, text) });
});
});
var heroLines = $$('[data-hero-line]');
if (heroLines.length) {
reveal(heroLines[0], function (tl) {
tl.from(heroLines, { scaleY: 0, transformOrigin: 'top center', duration: 0.6, stagger: 0.1, ease: 'power4.out', delay: 0.3 });
}, { start: 'top 100%', trigger: $('#hero') });
}
$$('[data-drift]').forEach(function (wrap) {
var img = $('img', wrap);
if (!img || !window.matchMedia('(hover: hover)').matches) { return; }
var tx = 0, ty = 0, cx = 0, cy = 0;
var zone = wrap.parentElement || wrap;
gsap.set(img, { scale: 1.06 });
zone.addEventListener('pointermove', function (e) {
var r = wrap.getBoundingClientRect();
tx = (Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) - 0.5) * 0.04 * r.width;
ty = (Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) - 0.5) * 0.04 * r.height;
});
zone.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
gsap.ticker.add(function () {
if (Math.abs(tx - cx) < 0.05 && Math.abs(ty - cy) < 0.05) { return; }
cx += (tx - cx) * 0.1;
cy += (ty - cy) * 0.1;
gsap.set(img, { x: cx, y: cy });
});
});
$$('[data-stairs]').forEach(function (stairs) {
gsap.from($$('.stair', stairs), {
scaleX: 0,
transformOrigin: 'left',
stagger: { each: 0.1, from: 'end', ease: 'power2.inOut' },
scrollTrigger: { trigger: stairs, start: 'bottom bottom', end: 'bottom 30%', scrub: true }
});
});
var accordionTimer = null;
accordionHooks.onToggle = function (item, open) {
var inner = $('[data-accordion-body]', item);
if (open && inner) { gsap.fromTo(inner, { opacity: 0 }, { opacity: 1, ease: 'power4.inOut', delay: 0.2, duration: 0.6, overwrite: true }); }
clearTimeout(accordionTimer);
accordionTimer = setTimeout(function () { ScrollTrigger.refresh(); }, 850);
};
$$('[data-cards]').forEach(function (section) {
var cards = $$('[data-card]', section);
var tween = null;
var build = function () {
if (tween) { tween.kill(); gsap.set(cards, { clearProps: 'all' }); }
var lg = isLg();
tween = gsap.from(cards, {
x: function (i) { return (i + 1) * (lg ? 150 : 75); },
y: function (i) { return (i + 1) * (lg ? 200 : 100); },
rotate: function (i) { return gsap.utils.wrap([-1, 1], i) * gsap.utils.random(10, 25); },
stagger: { each: 0.1, ease: 'power2.out' },
scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom ' + (lg ? '50%' : 'bottom'), scrub: true }
});
};
build();
resizeFns.push(build);
});
$$('[data-cases]').forEach(function (container) {
var cards = $$('[data-case]', container);
var tweens = [];
var build = function () {
tweens.forEach(function (t) { t.kill(); });
tweens = [];
gsap.set(cards, { clearProps: 'y' });
if (!isLg()) { return; }
var top = 30, half = 15;
cards.forEach(function (card, i) {
var odd = i % 2 === 1;
var v = odd ? gsap.utils.random(0, half) : gsap.utils.random(half, top);
var d = gsap.utils.random(10, 15);
var h = odd ? Math.min(v + d, top) : Math.max(v - d, 0);
tweens.push(gsap.fromTo(card, { y: v + 'vh' }, { y: h + 'vh', ease: 'none', scrollTrigger: { trigger: container, start: 'top bottom', end: 'bottom top', scrub: true } }));
});
};
build();
resizeFns.push(build);
});
$$('[data-tiles-grid]').forEach(function (grid) {
var tiles = $$('.span-1[data-tile-parallax]', grid);
var tweens = [];
var build = function () {
tweens.forEach(function (t) { t.kill(); });
tweens = [];
gsap.set(tiles, { clearProps: 'y' });
if (!isLg()) { return; }
tiles.filter(function (tile) { return !tile.hidden; }).forEach(function (tile, i) {
var g = grid.getBoundingClientRect().bottom - tile.getBoundingClientRect().bottom;
var even = i % 2 === 0;
tweens.push(gsap.fromTo(tile, { y: even ? g : 0 }, { y: even ? 0 : g, ease: 'none', scrollTrigger: { trigger: grid, start: 'top bottom', end: 'bottom top', scrub: true } }));
});
};
build();
resizeFns.push(build);
filterHooks.swap = function (el, apply) {
gsap.to(el, { opacity: 0, duration: 0.4, ease: 'power4.out', overwrite: true, onComplete: function () {
apply();
build();
ScrollTrigger.refresh();
gsap.to(el, { opacity: 1, duration: 0.5, ease: 'power4.out', delay: 0.1 });
} });
};
});
$$('[data-rows]').forEach(function (list) {
var bar = $('[data-rows-bar]', list);
var rows = $$('[data-row]', list);
if (!bar) { return; }
gsap.set(bar, { scaleX: 1.03, scaleY: 0, transformOrigin: 'top center' });
rows.forEach(function (row) {
var btn = $('.offer-row-button', row);
if (!btn) { return; }
gsap.set(btn, { opacity: 0 });
var show = function (on) { return function () { gsap.to(btn, { opacity: on ? 1 : 0, duration: 0.2, overwrite: true }); }; };
row.addEventListener('mouseenter', show(true));
row.addEventListener('mouseleave', function () { if (!row.contains(doc.activeElement)) { show(false)(); } });
row.addEventListener('focusin', show(true));
row.addEventListener('focusout', function () { if (!row.matches(':hover')) { show(false)(); } });
});
});
var rowTimer = null;
var rowPlaced = false;
rowHooks.enter = function (list, bar, i) {
clearTimeout(rowTimer);
var state = rowPlaced ? Flip.getState(bar) : null;
gsap.set(bar, { gridRowStart: i + 1, scaleY: 1, transformOrigin: 'top center' });
if (state) { Flip.from(state, { duration: 0.3, ease: 'power1.inOut', scale: true }); } else { gsap.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: 0.3, ease: 'power1.inOut', overwrite: true }); }
rowPlaced = true;
};
rowHooks.leave = function (list, bar, clear) {
clearTimeout(rowTimer);
rowTimer = setTimeout(function () {
clear();
var state = Flip.getState(bar);
gsap.set(bar, { scaleY: 0 });
Flip.from(state, { duration: 0.3, ease: 'power1.inOut', scale: true });
rowPlaced = false;
}, 200);
};
$$('[data-tiles]').forEach(function (section) {
var tiles = $$('[data-tile]', section);
var fill = $('[data-tile-fill]', section);
var corner = $('[data-tile-corner]', section);
var arrow = $('[data-tile-arrow]', section);
if (!fill) { return; }
var m = 0.5, p = 'power4.out';
var shown = false;
var pulsing = false;
gsap.set([corner, arrow], { scale: 0 });
tiles.forEach(function (tile) {
tile.addEventListener('mouseenter', function () {
if (fill.parentNode !== tile) {
var state = Flip.getState(fill);
tile.insertBefore(fill, tile.firstChild);
Flip.from(state, { duration: m, absolute: true, ease: p });
}
if (!shown) {
shown = true;
gsap.timeline().to(corner, { scale: 1, ease: p, duration: 0.5 }).to(arrow, { scale: 1, ease: p, duration: 0.4 }, 0.1);
} else if (!pulsing) {
pulsing = true;
gsap.to(arrow, { keyframes: { scale: [1, 0, 1] }, duration: 0.5, ease: p, onComplete: function () { pulsing = false; } });
}
});
});
section.addEventListener('mouseleave', function () {
shown = false;
gsap.timeline().to(corner, { scale: 0, duration: 0.5, ease: p }).to(arrow, { scale: 0, duration: 0.4, ease: p }, 0);
});
});
$$('[data-bracket]').forEach(function (link) {
var inner = $('.bracket-inner', link);
var text = $('.bracket-text', link);
var arrow2 = $('.icon-arrow', inner);
if (!inner || !text || !arrow2) { return; }
var arrow1 = arrow2.cloneNode(true);
arrow1.classList.add('is-parked');
inner.insertBefore(arrow1, text);
gsap.set(arrow1, { xPercent: -100 });
var label = text.textContent;
link.addEventListener('mouseenter', function () {
var state = Flip.getState(text);
text.style.gridColumn = '2';
Flip.from(state, { duration: 0.5, ease: 'power4.out', scale: true });
gsap.to(arrow1, { xPercent: 0, duration: 0.5, ease: 'power4.out' });
gsap.to(arrow2, { xPercent: 100, duration: 0.5, ease: 'power4.out' });
if (text.hoverTween) { text.hoverTween.kill(); }
text.hoverTween = gsap.to(text, { scrambleText: { text: label, speed: 1, chars: CHARS }, duration: 0.5, ease: 'power4.inOut', onComplete: exact(text, label) });
});
link.addEventListener('mouseleave', function () {
var state = Flip.getState(text);
text.style.gridColumn = '1';
Flip.from(state, { duration: 0.5, ease: 'power4.out', scale: true });
gsap.to(arrow1, { xPercent: -100, duration: 0.5, ease: 'power4.out' });
gsap.to(arrow2, { xPercent: 0, duration: 0.5, ease: 'power4.out' });
});
});
if (body.getAttribute('data-page') === 'contact' && header) {
var content = $('[data-contact]');
if (content) {
ScrollTrigger.create({
trigger: content,
start: 'top top',
onEnter: function () { header.classList.replace('surface-accent', 'surface'); },
onLeaveBack: function () { header.classList.replace('surface', 'surface-accent'); }
});
}
}
if (preloader && firstLoad) {
playPreloader();
} else {
if (preloader) { preloader.hidden = true; }
fadeIn();
}
ScrollTrigger.refresh();
})();
