/**
 * Wires `[data-modal="name"]` triggers to `<dialog id="modal-name">` elements.
 * Optional `data-modal-title` and `data-modal-subtitle` override the dialog copy.
 * Switching dialogs restores focus to the original page trigger on close.
 * A dialog closes with its `[data-modal-close]` button, a click on the backdrop or Escape.
 * @returns {void}
 */
export const initModals = () => {
  const root = document.documentElement;
  const dialogs = [...document.querySelectorAll('dialog.modal')];
  const openers = new WeakMap();

  dialogs.forEach((dialog) => {
    dialog.addEventListener('close', () => {
      const isOpen = dialogs.some((item) => item.open);
      root.classList.toggle('has-modal', isOpen);
      if (!isOpen) {
        openers.get(dialog)?.focus();
      }
    });
  });

  document.addEventListener('click', (event) => {
    const { target } = event;
    if (!(target instanceof Element)) {
      return;
    }
    const trigger = target.closest('[data-modal]');

    if (trigger) {
      const dialog = document.getElementById(`modal-${trigger.dataset.modal}`);

      if (dialog instanceof HTMLDialogElement) {
        event.preventDefault();
        const current = dialogs.find((item) => item.open);
        openers.set(dialog, openers.get(current) ?? trigger);
        dialogs.forEach((item) => {
          if (item.open) {
            item.classList.add('is-switching');
            item.close();
          }
        });

        const heading = dialog.querySelector('[data-modal-heading]');
        const subheading = dialog.querySelector('[data-modal-subheading]');
        if (heading) {
          heading.textContent = trigger.dataset.modalTitle ?? dialog.dataset.defaultTitle;
        }
        if (subheading) {
          subheading.textContent = trigger.dataset.modalSubtitle ?? dialog.dataset.defaultSubtitle;
          subheading.hidden = !subheading.textContent;
          if (subheading.hidden) {
            dialog.removeAttribute('aria-describedby');
          } else {
            dialog.setAttribute('aria-describedby', subheading.id);
          }
        }
        dialog.classList.remove('is-switching');
        dialog.showModal();
        dialog.focus();
        root.classList.add('has-modal');
      }
    }

    if (target.closest('[data-modal-close]') || target instanceof HTMLDialogElement) {
      target.closest('dialog')?.close();
    }
  });
};
