/** Minimal horizontal distance, in pixels, that counts as a swipe. */
const SWIPE_DISTANCE = 50;

/**
 * Wires `a[data-lightbox="group"]` links to the shared `<dialog class="lightbox">`.
 * A click opens the full image from the link `href`; the group is every link with the
 * same `data-lightbox` value. Navigation: arrow buttons, ArrowLeft/ArrowRight, swipe.
 * It closes with the close button, a click outside the image or Escape.
 * Without JavaScript the links simply open the image.
 * @returns {void}
 */
export const initLightbox = () => {
  const dialog = document.querySelector('dialog.lightbox');

  if (!dialog) {
    return;
  }

  const root = document.documentElement;
  const image = dialog.querySelector('img');
  const count = dialog.querySelector('.count');
  let links = [];
  let index = 0;
  let startX = null;

  const preload = (link) => {
    new Image().src = link.href;
  };

  const show = (next) => {
    index = (next + links.length) % links.length;

    const link = links[index];

    image.src = link.href;
    image.alt = link.querySelector('img')?.alt ?? '';
    count.textContent = `${index + 1} / ${links.length}`;
    preload(links[(index + 1) % links.length]);
    preload(links[(index - 1 + links.length) % links.length]);
  };

  document.addEventListener('click', (event) => {
    const { target } = event;
    const link = target.closest('a[data-lightbox]');

    if (link) {
      event.preventDefault();
      links = [...document.querySelectorAll(`a[data-lightbox="${link.dataset.lightbox}"]`)];
      show(links.indexOf(link));
      dialog.showModal();
      root.classList.add('has-modal');
      return;
    }

    if (!dialog.open) {
      return;
    }

    if (target.closest('[data-lightbox-prev]')) {
      show(index - 1);
    } else if (target.closest('[data-lightbox-next]')) {
      show(index + 1);
    } else if (target.closest('[data-lightbox-close]') || target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => root.classList.remove('has-modal'));

  dialog.addEventListener('keydown', ({ key }) => {
    if (key === 'ArrowLeft') {
      show(index - 1);
    } else if (key === 'ArrowRight') {
      show(index + 1);
    }
  });

  dialog.addEventListener('pointerdown', ({ clientX }) => {
    startX = clientX;
  });

  dialog.addEventListener('pointerup', ({ clientX }) => {
    if (startX !== null && Math.abs(clientX - startX) > SWIPE_DISTANCE) {
      show(index + (clientX < startX ? 1 : -1));
    }

    startX = null;
  });
};
