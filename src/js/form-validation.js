const localized = new WeakMap();

const getMessage = (control) => {
  const { validity } = control;
  if (validity.valueMissing) {
    if (control.type === 'checkbox') {
      return control.name === 'consent'
        ? 'Подтвердите согласие на обработку персональных данных.'
        : 'Установите этот флажок.';
    }
    if (control.type === 'radio' || control instanceof HTMLSelectElement) {
      return 'Выберите один из вариантов.';
    }
    return 'Заполните это поле.';
  }
  if (validity.typeMismatch) {
    return control.type === 'email'
      ? 'Введите корректный адрес электронной почты.'
      : 'Введите корректный URL, например https://example.com.';
  }
  if (validity.patternMismatch) {
    if (control.inputMode === 'decimal') return 'Введите число, например 12 или 12,5.';
    if (control.inputMode === 'numeric') return 'Введите целое число.';
    return control.title || 'Введите значение в указанном формате.';
  }
  if (validity.tooShort) return `Введите не менее ${control.minLength} символов.`;
  if (validity.tooLong) return `Введите не более ${control.maxLength} символов.`;
  if (validity.rangeUnderflow) return `Введите значение не меньше ${control.min}.`;
  if (validity.rangeOverflow) return `Введите значение не больше ${control.max}.`;
  if (validity.stepMismatch) return 'Введите значение с допустимым шагом.';
  if (validity.badInput) return 'Введите корректное значение.';
  return '';
};

/** Localize native form validation without replacing browser tooltips or custom rules. */
export const initFormValidation = () => {
  document.querySelectorAll('form').forEach((form) => {
    const clearMessages = () => {
      Array.from(form.elements).forEach((control) => {
        if (!localized.has(control)) return;
        if (control.validationMessage === localized.get(control)) control.setCustomValidity('');
        localized.delete(control);
      });
    };

    // The invalid event does not bubble; update the message before the browser displays it.
    form.addEventListener(
      'invalid',
      ({ target: control }) => {
        if (localized.has(control)) {
          if (control.validationMessage === localized.get(control)) control.setCustomValidity('');
          localized.delete(control);
        }
        if (control.validity.customError) return;
        const message = getMessage(control);
        if (!message) return;
        control.setCustomValidity(message);
        localized.set(control, message);
      },
      true
    );
    // Clear the entire group as choosing a radio also validates its sibling controls.
    form.addEventListener('input', clearMessages);
    form.addEventListener('change', clearMessages);
    form.addEventListener('reset', clearMessages);
  });
};
