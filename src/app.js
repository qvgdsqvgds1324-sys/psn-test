document.documentElement.classList.add('js');

/* ---------- прокси заявок (Bitrix24 + Telegram) ---------- */
const API_ENDPOINT = 'https://api.familycampers.ru/lead.php';

const PHONE_HREF = 'tel:+74996382405';
const PHONE_TEXT = '+7 (499) 638-24-05';
const WA_HREF = 'https://wa.me/74996382405';

/* соответствие id -> человекочитаемое название для заявки */
const INTERESTS = {
  'psn-tech': 'Перевозка техники — ПСН-Тех 3500',
  'psn-van': 'Закрытый фургон — ПСН-Фургон 4000',
  'psn-master': 'Мастерская — ПСН-Мастер 4500',
  'psn-ref': 'Рефрижератор — ПСН-Реф 3000',
  boat: 'Лодки и гидроциклы',
  custom: 'Под задачу — нужна консультация',
};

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

/* ---------- форма: заявка на смету ---------- */
const form = document.getElementById('leadForm');
if (form) {
  const okBox = document.getElementById('formOk');
  const errBox = document.getElementById('formErr');
  const modelSel = form.querySelector('#fModel');

  /* предзаполнение модели из ссылки ?model=psn-tech */
  const requested = new URLSearchParams(location.search).get('model');
  if (requested && modelSel && INTERESTS[requested]) modelSel.value = requested;

  const show = (node, text) => {
    if (!node) return;
    if (text) node.textContent = text;
    node.hidden = false;
  };
  const hide = (node) => {
    if (node) node.hidden = true;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hide(okBox);
    hide(errBox);

    if (form.botcheck && form.botcheck.checked) return;

    const name = (form.name?.value || '').trim();
    const phone = (form.phone?.value || '').trim();
    const cargo = (form.cargo?.value || '').trim();
    const comment = (form.comment?.value || '').trim();
    const interestId = modelSel ? modelSel.value : 'custom';
    const interest = INTERESTS[interestId] || 'Не указано';

    if (form.consent && !form.consent.checked) {
      show(errBox, 'Отметьте согласие на обработку персональных данных.');
      return;
    }
    if (name.length < 2 || phone.length < 6) {
      show(errBox, 'Укажите имя и телефон.');
      return;
    }
    if (cargo.length < 2) {
      show(errBox, 'Напишите, что планируете перевозить.');
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    const prev = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Отправляем…';
    }

    const utm = (window.fcUtm && window.fcUtm()) || {};
    const srcText = ['Сайт ПСН', utm.LANDING ? 'страница: ' + utm.LANDING : ''].filter(Boolean).join(' | ');

    const payload = {
      type: 'lead',
      fields: {
        TITLE: `Заявка ПСН: ${interest}`,
        NAME: name,
        PHONE: [{ VALUE: phone, VALUE_TYPE: 'WORK' }],
        COMMENTS: [`Интерес: ${interest}`, `Груз: ${cargo}`, comment ? 'Комментарий: ' + comment : '']
          .filter(Boolean)
          .join(' | ')
          .slice(0, 1000),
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
        'Заявка на прицеп специального назначения',
        '',
        `Интерес: ${interest}`,
        `Груз: ${cargo}`,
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
      if (window.fcGoal) window.fcGoal('form_lead_psn');
      form.reset();
      if (requested && modelSel && INTERESTS[requested]) modelSel.value = requested;
      show(okBox, 'Заявка отправлена. Свяжемся в рабочее время и пришлём смету.');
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
