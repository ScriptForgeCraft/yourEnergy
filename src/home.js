import { config } from './main.js';
import { initHomeMotion } from './ui/home-motion.js';

// Bind the first-screen calculator without waiting for a second module request.
initHomeMotion({ config });

// The horizontal rail is below the hero. Native lazy loading may request its
// entire first row while the visitor is still entering consumption.
const renderPicture = (card) => {
  const frame = card.querySelector('template[data-card-picture]');
  if (frame) frame.replaceWith(frame.content.cloneNode(true));
};
const cards = document.querySelectorAll('.portfolio-project-card__media');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        renderPicture(target);
      }
    },
    { rootMargin: '220px 100px' }
  );
  cards.forEach((card) => observer.observe(card));
} else cards.forEach(renderPicture);
