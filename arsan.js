(() => {
  'use strict';

  const pages = new Map();
  for (const template of document.querySelectorAll('template[data-arsan-page]')) {
    pages.set(template.dataset.arsanPage, {
      content:template.content,
      title:template.dataset.title,
      bodyClass:template.dataset.bodyClass
    });
    template.remove();
  }

  const home = document.createDocumentFragment();
  for (const child of document.body.childNodes) {
    home.append(child.cloneNode(true));
  }
  pages.set('inicio', {content:home,title:document.title,bodyClass:document.body.className});

  const aliases = new Map(Object.entries({"arquitectura-y-espacios": "servicios/arquitectura-y-espacios", "equipamiento-y-bioseguridad": "servicios/equipamiento-y-bioseguridad", "gestion-clinica": "servicios/gestion-clinica", "mision": "nosotros/mision", "normativa-y-permisos": "servicios/normativa-y-permisos", "valores": "nosotros/valores", "vision": "nosotros/vision"}));
  let current = 'inicio';
  let menu, navigation;

  function setMenu(open) {
    if (!menu || !navigation) return;
    menu.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('open', open);
  }

  function connectPage() {
    navigation = document.querySelector('#navigation');
    menu = document.querySelector('.menu');
    if (menu && navigation) {
      menu.hidden = false;
      menu.addEventListener('click', () => {
        setMenu(menu.getAttribute('aria-expanded') === 'false');
      });
    }

    const contactForm = document.querySelector('#contact-message');

    if (contactForm) {
      const nameField = contactForm.querySelector('#nombre');
      const emailField = contactForm.querySelector('#correo');
      const messageField = contactForm.querySelector('#mensaje');
      const outgoingMessage = contactForm.querySelector('[name="text"]');

      contactForm.hidden = false;

      for (const field of [nameField, messageField]) {
        field.addEventListener('input', () => field.setCustomValidity(''));
      }

      contactForm.addEventListener('submit', (event) => {
        const name = nameField.value.trim();
        const email = emailField.value.trim();
        const message = messageField.value.trim();
        const emptyField = !name ? nameField : !message ? messageField : null;

        if (emptyField) {
          event.preventDefault();
          emptyField.setCustomValidity('Completa este campo.');
          emptyField.reportValidity();
          return;
        }

        const lines = [`Hola, ArSan Go. Soy ${name}.`];
        if (email) lines.push(`Mi correo es ${email}.`);
        lines.push('', message);
        outgoingMessage.value = lines.join('\n');
      });
    }
  }

  function selectPlan(tab) {
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    const current = tab.parentElement.querySelector('[aria-selected="true"]');
    if (current === tab) return panel;

    current.setAttribute('aria-selected', 'false');
    current.tabIndex = -1;
    document.getElementById(current.getAttribute('aria-controls')).hidden = true;

    tab.setAttribute('aria-selected', 'true');
    tab.tabIndex = 0;
    panel.hidden = false;
    return panel;
  }

  function activatePlan(tab) {
    selectPlan(tab);
    const fragment = `#planes/${tab.id}`;
    if (location.hash !== fragment) {
      history.replaceState(history.state, '', fragment);
    }
  }

  function moveBetweenPlans(event, tab) {
    const options = [...tab.parentElement.querySelectorAll('.catalogue-tab')];
    const index = options.indexOf(tab);
    let next;
    switch (event.key) {
      case 'ArrowUp': next = (index + options.length - 1) % options.length; break;
      case 'ArrowDown': next = (index + 1) % options.length; break;
      case 'Home': next = 0; break;
      case 'End': next = options.length - 1; break;
      default: return;
    }
    event.preventDefault();
    activatePlan(options[next]);
    options[next].focus();
  }

  function scrollToSection(anchor) {
    let section = anchor && document.getElementById(anchor);
    if (section) {
      if (section.matches('.catalogue-tab')) section = selectPlan(section);
      if (!section.hasAttribute('tabindex')) section.setAttribute('tabindex', '-1');
      section.focus({preventScroll:true});
      section.scrollIntoView({block: 'start'});
    } else {
      document.querySelector('main')?.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }

  function navigate() {
    const fragment = location.hash.slice(1);
    const [page, anchor] = (aliases.get(fragment) || fragment || 'inicio').split('/');
    const next = pages.has(page) ? page : 'inicio';
    const section = pages.has(page) ? anchor : fragment;
    const changed = next !== current;

    if (changed) {
      const data = pages.get(next);
      document.body.textContent = '';
      document.body.appendChild(data.content.cloneNode(true));
      document.body.className = data.bodyClass;
      document.body.toggleAttribute('data-home',next === 'inicio');
      document.title = data.title;
      current = next;
      connectPage();
    }
    setMenu(false);
    scrollToSection(section);
  }

  document.documentElement.classList.add('interactive');
  connectPage();
  window.addEventListener('hashchange', navigate);
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const plan = event.target.closest('.catalogue-tab');
    if (plan) {
      activatePlan(plan);
      if (event.detail > 0 && matchMedia('(max-width: 48rem)').matches) {
        document.querySelector('.catalogue-detail').scrollIntoView({block: 'start'});
      }
    }
    const link = event.target.closest('a[href]');
    if (menu && navigation && (link || (!menu.contains(event.target) && !navigation.contains(event.target)))) {
      setMenu(false);
    }
    if (link && link.getAttribute('href') === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      navigate();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
      return;
    }
    if (event.target instanceof Element && event.target.matches('.catalogue-tab')) {
      moveBetweenPlans(event, event.target);
    }
  });
  const compact = matchMedia('(max-width: 55rem)');
  if (compact.addEventListener) compact.addEventListener('change', () => setMenu(false));
  else compact.addListener(() => setMenu(false));
  if (location.hash) navigate();
})();
