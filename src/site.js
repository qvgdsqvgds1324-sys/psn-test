/* ПСН — интерактив публичного сайта: меню, фильтры каталога и конструктор заявки. */

/* ---------- мобильное меню ---------- */
const menuBtn = document.getElementById('menuToggle');
const menu = document.getElementById('mobileMenu');
const setMenu = (open) => {
  if (!menuBtn || !menu) return;
  menuBtn.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
};
if (menuBtn && menu) {
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!menu.hidden && !event.target.closest('.site-head')) setMenu(false);
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 1140) setMenu(false); });
}

/* ---------- фильтр каталога ---------- */
const filters = document.querySelector('[data-catalog-filters]');
if (filters) {
  const buttons = [...filters.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('#catalogGrid [data-group]')];
  const count = document.getElementById('catalogCount');
  const apply = (value) => {
    let shown = 0;
    cards.forEach((card) => {
      const visible = value === 'all' || card.dataset.group === value;
      card.classList.toggle('is-filtered', !visible);
      if (visible) shown += 1;
    });
    buttons.forEach((button) => {
      const active = button.dataset.filter === value;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (count) count.textContent = value === 'all' ? `Показаны все ${shown} моделей` : `Показано ${shown} из ${cards.length} моделей`;
  };
  buttons.forEach((button) => button.addEventListener('click', () => apply(button.dataset.filter)));
  apply('all');
}

/* ---------- конструктор заявки ---------- */
/* Данные не отправляются на сервер сайта. Браузер формирует готовый текст,
   а пользователь отправляет его сам через WhatsApp или почту. */
const form = document.getElementById('leadForm');
if (form) {
  const result = document.getElementById('leadResult');
  const error = document.getElementById('leadError');
  const status = document.getElementById('leadStatus');
  const waLink = document.getElementById('leadWhatsapp');
  const mailLink = document.getElementById('leadMail');
  const invalid = (el, on) => el.setAttribute('aria-invalid', on ? 'true' : 'false');

  const showError = (message, field) => {
    if (error) {
      error.textContent = message;
      error.hidden = false;
    }
    field?.focus();
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (error) error.hidden = true;
    if (result) result.hidden = true;
    const name = form.elements.name;
    const phone = form.elements.phone;
    const task = form.elements.task;
    const model = form.elements.model;
    const consent = form.elements.consent;
    invalid(name, false);
    invalid(phone, false);

    const cleanName = name.value.trim().replace(/\s+/g, ' ');
    const cleanPhone = phone.value.trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (cleanName.length < 2) {
      invalid(name, true);
      return showError('Пожалуйста, укажите имя — как к вам обращаться.', name);
    }
    if (digits.length < 10 || digits.length > 15 || !/^[+\d\s()\-]+$/.test(cleanPhone)) {
      invalid(phone, true);
      return showError('Укажите телефон в формате +7 (999) 000-00-00.', phone);
    }
    if (!consent.checked) {
      return showError('Подтвердите согласие на обработку персональных данных.', consent);
    }
    if (form.elements.website && form.elements.website.checked) return;

    const selected = model.options[model.selectedIndex]?.textContent || 'Подберите модель за меня';
    const cleanTask = (task.value.trim() || 'Нужна консультация по выбору и стоимости.').slice(0, 900);
    const subject = `Заявка с сайта ПСН — ${selected}`;
    const text = [
      'Здравствуйте! Хочу обсудить покупку прицепа ПСН.',
      `Модель: ${selected}`,
      `Имя: ${cleanName}`,
      `Телефон: ${cleanPhone}`,
      `Задача: ${cleanTask}`,
      'Заявка сформирована на сайте ПСН.',
    ].join('\n');
    const waHref = `${form.dataset.whatsapp}?text=${encodeURIComponent(text)}`;
    const mailHref = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    if (waLink) waLink.href = waHref;
    if (mailLink) mailLink.href = mailHref;
    if (status) status.textContent = `Черновик для модели «${selected}» готов. Осталось отправить его в удобном мессенджере или почте.`;
    if (result) result.hidden = false;

    // Первый шаг — открыть WhatsApp с готовым текстом. Сообщение отправит сам пользователь.
    window.open(waHref, '_blank', 'noopener,noreferrer');
    if (result) result.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  });

  form.querySelectorAll('input, textarea').forEach((field) => field.addEventListener('input', () => {
    field.removeAttribute('aria-invalid');
    if (error) error.hidden = true;
  }));
}

window.__PSN_SITE__ = { leadMode: 'whatsapp-or-email-draft', year: 2026 };
