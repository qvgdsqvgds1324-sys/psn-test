import FLEET from './fleet.json';

document.documentElement.classList.add('js');

/* ---------- прокси заявок (Bitrix24 + Telegram, тот же оператор) ---------- */
const API_ENDPOINT = 'https://api.familycampers.ru/lead.php';

const PHONE_HREF = 'tel:+74996382405';
const PHONE_TEXT = '+7 (499) 638-24-05';
const WA_HREF = 'https://wa.me/74996382405';

/* ---------- мобильное меню ---------- */
const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobileMenu');
if (burger && mobileMenu) {
  const setOpen = (open) => {
    mobileMenu.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setOpen(mobileMenu.hidden));
  mobileMenu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
}

/* ---------- появление блоков ---------- */
const revealEls = document.querySelectorAll('.reveal');
if (revealEls.length) {
  if (!('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  }
}

/* ---------- год в подвале ---------- */
document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

/* ---------- предзаполнение модели из ссылки ?model=fc430 ---------- */
const requestedModel = new URLSearchParams(location.search).get('model');

/* ---------- расчёт стоимости ---------- */
const TIERS = [
  { min: 1, max: 3, index: 0 },
  { min: 4, max: 6, index: 1 },
  { min: 7, max: 13, index: 2 },
  { min: 14, max: Infinity, index: 3 },
];

const money = (n) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' ₽';

const rateFor = (modelId, nights) => {
  const model = FLEET.find((m) => m.id === modelId);
  if (!model || nights < 1) return null;
  const tier = TIERS.find((t) => nights >= t.min && nights <= t.max);
  return model.rates[tier.index];
};

const nightsBetween = (from, to) => {
  if (!from || !to) return 0;
  const a = new Date(from + 'T00:00:00');
  const b = new Date(to + 'T00:00:00');
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.round((b - a) / 86400000);
};

const quoteForm = document.getElementById('leadForm');
if (quoteForm) {
  const modelSel = quoteForm.querySelector('#fModel');
  const fromInput = quoteForm.querySelector('#fFrom');
  const toInput = quoteForm.querySelector('#fTo');
  const calcBox = document.getElementById('calcResult');
  const okBox = document.getElementById('formOk');
  const errBox = document.getElementById('formErr');

  /* прошедшие даты выбрать нельзя */
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  if (fromInput) fromInput.min = iso(today);
  if (toInput) toInput.min = iso(today);

  if (requestedModel && modelSel) modelSel.value = requestedModel;

  const recalc = () => {
    if (!calcBox) return;
    const modelId = modelSel ? modelSel.value : '';
    const nights = nightsBetween(fromInput && fromInput.value, toInput && toInput.value);
    const rate = rateFor(modelId, nights);
    const model = FLEET.find((m) => m.id === modelId);

    if (!modelId || nights < 1 || rate === null) {
      calcBox.innerHTML =
        'Стоимость посчитаем здесь: выберите караван и даты. <span class="text-muted">Залог — ' +
        money(FLEET[0].deposit) +
        ', возвращается после сдачи.</span>';
      return;
    }

    const total = nights * rate;
    calcBox.innerHTML =
      `<b>${money(total)}</b> за ${nights} ${plural(nights, 'сутки', 'суток', 'суток')}` +
      `<br><span class="text-muted">${model.name}: ${money(rate)} / сутки · залог ${money(
        model.deposit
      )} · оценка без доп. услуг</span>`;
  };

  const plural = (n, one, few, many) => {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  };

  modelSel && modelSel.addEventListener('change', recalc);
  fromInput && fromInput.addEventListener('change', recalc);
  toInput && toInput.addEventListener('change', recalc);

  /* дата возврата не раньше даты выдачи */
  fromInput &&
    fromInput.addEventListener('change', () => {
      if (toInput && fromInput.value) toInput.min = fromInput.value;
      if (toInput && toInput.value && toInput.value <= fromInput.value) toInput.value = '';
      recalc();
    });

  recalc();

  const show = (node, text) => {
    if (!node) return;
    if (text) node.textContent = text;
    node.hidden = false;
  };
  const hide = (node) => {
    if (node) node.hidden = true;
  };

  quoteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hide(okBox);
    hide(errBox);

    if (quoteForm.botcheck && quoteForm.botcheck.checked) return;

    const name = (quoteForm.name?.value || '').trim();
    const phone = (quoteForm.phone?.value || '').trim();
    const comment = (quoteForm.comment?.value || '').trim();
    const modelId = modelSel ? modelSel.value : '';
    const dateFrom = fromInput ? fromInput.value : '';
    const dateTo = toInput ? toInput.value : '';
    const nights = nightsBetween(dateFrom, dateTo);
    const model = FLEET.find((m) => m.id === modelId);

    if (quoteForm.consent && !quoteForm.consent.checked) {
      show(errBox, 'Отметьте согласие на обработку персональных данных.');
      return;
    }
    if (name.length < 2 || phone.length < 6) {
      show(errBox, 'Укажите имя и телефон.');
      return;
    }
    if (!modelId || nights < 1) {
      show(errBox, 'Выберите караван и даты аренды.');
      return;
    }

    const rate = rateFor(modelId, nights);
    const total = rate * nights;
    const btn = quoteForm.querySelector('button[type="submit"]');
    const prev = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Отправляем…';
    }

    const utm = (window.fcUtm && window.fcUtm()) || {};
    const srcText = ['Сайт проката', utm.LANDING ? 'страница: ' + utm.LANDING : '']
      .filter(Boolean)
      .join(' | ');

    const summary = [
      `Караван: ${model.name}`,
      `Даты: ${dateFrom} — ${dateTo} (${nights})`,
      `Оценка: ${money(total)} + залог ${money(model.deposit)}`,
    ].join('; ');

    const payload = {
      type: 'lead',
      fields: {
        TITLE: `Прокат: ${model.name}, ${nights} сут.`,
        NAME: name,
        PHONE: [{ VALUE: phone, VALUE_TYPE: 'WORK' }],
        COMMENTS: [summary, comment ? 'Комментарий: ' + comment : ''].filter(Boolean).join(' | ').slice(0, 1000),
        SOURCE_ID: 'WEB',
        SOURCE_DESCRIPTION: srcText.slice(0, 255),
        UTM_SOURCE: utm.UTM_SOURCE || '',
        UTM_MEDIUM: utm.UTM_MEDIUM || '',
        UTM_CAMPAIGN: utm.UTM_CAMPAIGN || '',
        UTM_CONTENT: utm.UTM_CONTENT || '',
        UTM_TERM: utm.UTM_TERM || '',
        EMAIL: [{ VALUE: 'familycampers@ya.ru', VALUE_TYPE: 'WORK' }],
      },
      tg_text: [
        'Запрос аренды каравана',
        '',
        `Караван: ${model.name}`,
        `Даты: ${dateFrom} — ${dateTo} (${nights} сут.)`,
        `Оценка: ${money(total)} + залог ${money(model.deposit)}`,
        `Имя: ${name}`,
        `Телефон: ${phone}`,
        `Комментарий: ${comment || '—'}`,
        `Время: ${new Date().toLocaleString('ru-RU')}`,
      ].join('\n'),
    };

    let sent = false;
    for (let attempt = 0; attempt < 2 && !sent; attempt++) {
      try {
        const res = await fetch(API_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        sent = res.ok && data && data.ok === true;
      } catch (err) {
        sent = false;
      }
      if (!sent && attempt === 0) {
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
    if (btn) {
      btn.disabled = false;
      btn.textContent = prev;
    }

    if (sent) {
      if (window.fcGoal) window.fcGoal('form_lead_rent');
      quoteForm.reset();
      if (requestedModel && modelSel) modelSel.value = requestedModel;
      recalc();
      show(okBox, 'Заявка отправлена. Свяжемся в рабочее время и подтвердим даты.');
    } else {
      errBox.innerHTML =
        'Не удалось отправить заявку. Позвоните: <a class="link link-primary" href="' +
        PHONE_HREF +
        '">' +
        PHONE_TEXT +
        '</a> или <a class="link link-primary" href="' +
        WA_HREF +
        '" target="_blank" rel="noopener">напишите в WhatsApp</a>.';
      errBox.hidden = false;
    }
  });
}

/* ---------- модалка согласия ---------- */
const consentModal = document.getElementById('consentModal');
if (consentModal) {
  const openConsent = () => {
    consentModal.hidden = false;
    document.body.style.overflow = 'hidden';
    consentModal.querySelector('[data-consent-accept]')?.focus();
  };
  const closeConsent = () => {
    consentModal.hidden = true;
    document.body.style.overflow = '';
  };
  document.querySelectorAll('[data-consent-open]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      openConsent();
    });
  });
  consentModal.querySelectorAll('[data-consent-close]').forEach((el) => el.addEventListener('click', closeConsent));
  consentModal.addEventListener('click', (e) => {
    if (e.target === consentModal) closeConsent();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !consentModal.hidden) closeConsent();
  });
  consentModal.querySelector('[data-consent-accept]')?.addEventListener('click', () => {
    const cb = document.querySelector('#leadForm input[name="consent"]');
    if (cb) cb.checked = true;
    closeConsent();
  });
}
