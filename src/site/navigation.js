import { createSite } from './catalog.js';
import { icon } from '../game/interface.js';

export function setupSite(card, getScene, redraw) {
  const site = createSite();
  site.visit(location.hash.slice(1));
  const active = () => !!card.querySelector('.title-screen') && !!getScene();
  window.addEventListener('hashchange', () => {
    if (!active()) return;
    site.visit(location.hash.slice(1));
    redraw();
  });

  function action(name) {
    if (!active()) return false;
    if (['home', 'world', 'bestiary'].includes(name)) {
      if (site.page !== name) history.pushState(null, '', '#' + name);
      site.visit(name);
    } else if (name === 'prev' || name === 'next') {
      site.step(name === 'prev' ? -1 : 1);
    } else if (name === 'navigation') {
      const button = card.querySelector('[aria-controls="navigation"]');
      const show = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(show));
      button.innerHTML = icon(show ? 'close' : 'menu');
      if (show) card.querySelector('nav a').focus();
      else button.focus();
      return true;
    } else return false;
    const focus = document.activeElement?.matches(':focus-visible');
    redraw();
    if (focus) card.querySelector(`[data-action="${name}"]`)?.focus();
    return true;
  }

  function keydown(event) {
    if (!active()) return false;
    if (event.code === 'Escape') {
      if (card.querySelector('[aria-expanded=true]')) return action('navigation');
      if (site.page !== 'home') return action('home');
    }
    if (['ArrowRight', 'ArrowLeft'].includes(event.code)) {
      event.preventDefault();
      return action(event.code === 'ArrowRight' ? 'next' : 'prev');
    }
    return false;
  }

  let drag = null;
  card.addEventListener('pointerdown', e => {
    if (!active() || !e.isPrimary || e.button !== 0 || e.target.closest('button, a, nav')) return;
    if (card.querySelector('[aria-expanded=true]')) action('navigation');
    drag = { id: e.pointerId, x: e.clientX };
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointermove', e => {
    if (!e.isPrimary || !active()) return;
    const scene = getScene();
    if (drag?.id === e.pointerId) {
      scene.rotate((e.clientX - drag.x) / innerWidth);
      drag.x = e.clientX;
    } else if (e.pointerType === 'mouse') {
      scene.pan(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5);
    }
  });
  card.addEventListener('lostpointercapture', () => { drag = null; });
  return { site, action, keydown };
}
