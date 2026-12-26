export const productFromDeepLink = (productById, fallbackProduct = null, search = '') =>
  productById.get(new URLSearchParams(search).get('product')) ?? fallbackProduct;

export const initEquipmentShowroom = () => {
  const root = document.querySelector('[data-equipment-showroom]');
  if (!root) return;
  const models = new Map(
    [...root.querySelectorAll('[data-product-id]')].map((link) => [link.dataset.productId, link])
  );
  const url = new URL(location.href);
  if (url.searchParams.has('product')) {
    const requested = productFromDeepLink(models, null, url.search);
    url.searchParams.delete('product');
    if (requested && requested.pathname !== url.pathname) {
      url.pathname = requested.pathname;
      location.replace(url.href);
      return;
    }
    history.replaceState(history.state, '', url.href);
  }
  const menu = root.querySelector('.equipment-menu');
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  root.querySelector('[data-product-select]')?.addEventListener('change', (event) => {
    const link = models.get(event.target.value);
    if (link) location.assign(link.href);
  });
  const image = root.querySelector('[data-product-image]');
  const open = root.querySelector('[data-fullscreen-open]');
  const dialog = document.querySelector('[data-product-explorer]');
  const zoom = dialog.querySelector('[data-zoom]');
  const large = zoom.querySelector('img');
  const viewport = dialog.querySelector('.product-zoom');
  const unavailable = () => {
    open.hidden = true;
    root.querySelector('[data-product-image-missing]').hidden = false;
  };
  image.addEventListener('error', unavailable);
  if (image.complete && !image.naturalWidth) unavailable();
  large.addEventListener('error', () => {
    if (large.src !== image.currentSrc) large.src = image.currentSrc;
  });
  open.addEventListener('click', () => {
    if (!large.src) large.src = large.dataset.src;
    zoom.setAttribute('aria-pressed', 'false');
    dialog.showModal();
  });
  zoom.addEventListener('click', (event) => {
    const expand = zoom.getAttribute('aria-pressed') !== 'true';
    const bounds = zoom.getBoundingClientRect();
    const x = event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5;
    const y = event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5;
    zoom.setAttribute('aria-pressed', String(expand));
    if (expand)
      viewport.scrollTo(
        zoom.clientWidth * x - viewport.clientWidth / 2,
        zoom.clientHeight * y - viewport.clientHeight / 2
      );
  });
  dialog.querySelector('[data-fullscreen-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
};
