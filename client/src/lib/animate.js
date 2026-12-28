import { useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const motionAllowed = (enabled) => enabled !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Elements opt in with data-hero, data-reveal or data-stagger.
export function useAnimations(root, data) {
  useLayoutEffect(() => {
    if (!data || !motionAllowed(data.appearance.animations)) return;

    const ctx = gsap.context((self) => {
      const all = self.selector;
      gsap.from(all('[data-hero]'), { y: 28, opacity: 0, duration: 0.7, stagger: 0.1, ease: 'power3.out' });

      const onScroll = (trigger) => ({ scrollTrigger: { trigger, start: 'top 88%', once: true } });
      all('[data-reveal]').forEach((el) =>
        gsap.from(el, { y: 32, opacity: 0, duration: 0.6, ease: 'power2.out', ...onScroll(el) }));
      all('[data-stagger]').forEach((el) =>
        gsap.from(el.children, { y: 24, scale: 0.95, opacity: 0, duration: 0.45, stagger: 0.08, ease: 'back.out(1.4)', ...onScroll(el) }));

      gsap.fromTo(all('[data-progress]'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
    }, root);

    // Images that load late move things down, so measure again.
    const refresh = () => ScrollTrigger.refresh();
    addEventListener('load', refresh);
    document.addEventListener('load', refresh, true);
    return () => {
      removeEventListener('load', refresh);
      document.removeEventListener('load', refresh, true);
      ctx.revert();
    };
  }, [root, data]);
}

// Soft light that follows the mouse across a card.
export function spotlight(e) {
  const card = e.target.closest('.card');
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty('--x', `${e.clientX - box.left}px`);
  card.style.setProperty('--y', `${e.clientY - box.top}px`);
}
