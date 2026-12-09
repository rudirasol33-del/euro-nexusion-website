/* A single five-stop journey shared by scroll, touch, and keyboard navigation. */
(() => {
  'use strict';

  const stages = [
    {
      key: 'truck', label: ['Bedarf', 'Brief'],
      title: ['Am Anfang steht Ihr Bedarf.', 'It starts with your brief.'],
      detail: ['Welche Technik, welche Menge, welches Ziel? Diese Angaben bilden die Grundlage für Ihre Anfrage.', 'Which technology, how many units, and where to? These details form the basis of your inquiry.'],
      image: 'assets/identity/ex-truck.webp'
    },
    {
      key: 'container', label: ['Bündelung', 'Consolidation'],
      title: ['Positionen zusammenführen.', 'Bring the order together.'],
      detail: ['Wir stimmen Produktpositionen und Lieferfenster aufeinander ab. Ob sich eine Sammelsendung anbietet, prüfen wir für Ihr Projekt.', 'We align your line items and delivery windows, and check whether a consolidated shipment suits your project.'],
      image: 'assets/images/containers.svg'
    },
    {
      key: 'plane', label: ['Transport', 'Transport'],
      title: ['Ein Weg zum Ziel.', 'A route to your destination.'],
      detail: ['Zielland, Termin und Art der Ware bestimmen den Transportweg. Bei zeitkritischen Projekten prüfen wir auch Luftfracht.', 'Destination, timing and the goods determine the route. For time-sensitive projects we also assess air freight.'],
      image: 'assets/identity/ex-plane-still.webp'
    },
    {
      key: 'server', label: ['Infrastruktur', 'Infrastructure'],
      title: ['Passend für Ihren Betrieb.', 'Built around your operation.'],
      detail: ['Rechenleistung, Speicher und Anschlüsse stimmen wir mit den Anforderungen Ihrer bestehenden Infrastruktur ab.', 'We match compute, storage and connectivity to the requirements of your existing infrastructure.'],
      image: 'assets/images/server-rack.webp'
    },
    {
      key: 'security', label: ['Sicherheit', 'Security'],
      title: ['Sicherheit mitplanen.', 'Plan for security.'],
      detail: ['Für vernetzte Standorte betrachten wir auch Firewalls, Segmentierung und Zugriffsschutz. Den Umfang halten wir im Angebot fest.', 'For connected sites, we also consider firewalls, segmentation and access control. The quotation sets out the agreed scope.'],
      image: 'assets/images/firewall.webp'
    }
  ];
  const lang = () => document.documentElement.lang === 'en' ? 1 : 0;
  const sticky = window.matchMedia('(min-width: 900px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)');

  function mount() {
    const anchor = document.querySelector('.reference-facts');
    if (document.body.dataset.page !== 'home' || !anchor || document.querySelector('#technology-journey')) return;
    const section = document.createElement('section');
    section.id = 'technology-journey';
    section.className = 'cargo-journey';
    section.innerHTML = `
      <div class="cargo-stage">
        <div class="wrap cargo-inner">
          <div class="cargo-stops"></div>
          <div class="cargo-spread" id="cargo-panel" role="region" aria-labelledby="cargo-heading">
            <div class="cargo-copy">
              <p class="cargo-position"></p>
              <h3 class="cargo-heading" id="cargo-heading"></h3>
              <p class="cargo-description"></p>
              <div class="cargo-actions"><a class="cargo-request" href="contact.html">
                <span data-de="Projekt anfragen" data-en="Discuss a project">Projekt anfragen</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
              </a></div>
            </div>
            <div class="cargo-scene" aria-hidden="true"><img class="cargo-art" alt="" decoding="async" loading="lazy"></div>
          </div>
        </div>
      </div>`;
    anchor.insertAdjacentElement('afterend', section);
    const toggle = document.querySelector('button.cargo-toggle');
    if (toggle) section.querySelector('.cargo-actions').appendChild(toggle);
    const scene = section.querySelector('.cargo-scene');
    const art = scene.querySelector('img');
    const controls = section.querySelector('.cargo-stops');
    const stage = section.querySelector('.cargo-stage');
    const position = section.querySelector('.cargo-position');
    const heading = section.querySelector('.cargo-heading');
    const description = section.querySelector('.cargo-description');
    const request = section.querySelector('.cargo-request');
    let active = 0;
    let visible = false;
    let frame = 0;

    const buttons = stages.map((step, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-controls', 'cargo-panel');
      const marker = document.createElement('span');
      marker.className = 'cargo-marker';
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = String(index + 1).padStart(2, '0');
      const name = document.createElement('span');
      button.append(marker, name);
      button.addEventListener('click', () => select(index));
      controls.appendChild(button);
      return button;
    });

    function render() {
      const step = stages[active];
      const language = lang();
      section.setAttribute('aria-label', language ? 'Project journey' : 'Projektverlauf');
      buttons.forEach((button, index) => {
        button.lastElementChild.textContent = stages[index].label[language];
        if (index === active) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      position.textContent = language ? `Step ${active + 1} of 5` : `Schritt ${active + 1} von 5`;
      heading.textContent = step.title[language];
      description.textContent = step.detail[language];
      request.href = language ? 'contact.html?lang=en' : 'contact.html';
      request.firstElementChild.textContent = language ? 'Discuss a project' : 'Projekt anfragen';
      scene.dataset.subject = step.key;
      if (art.getAttribute('src') !== step.image) art.src = step.image;
    }

    function scrollGeometry() {
      const bounds = section.getBoundingClientRect();
      const stageHeight = stage.getBoundingClientRect().height;
      const inset = parseFloat(window.getComputedStyle(stage).top) || 0;
      const span = Math.max(1, bounds.height - stageHeight);
      return {offset: inset - bounds.top, span};
    }

    function select(index) {
      active = index;
      render();
      if (sticky.matches) {
        const {offset, span} = scrollGeometry();
        const target = span * (index + 0.5) / stages.length;
        window.scrollBy({top: target - offset, behavior: 'instant'});
      }
    }

    function updateOnScroll() {
      frame = 0;
      if (!visible || !sticky.matches) return;
      const {offset, span} = scrollGeometry();
      const next = Math.max(0, Math.min(stages.length - 1, Math.floor(offset / span * stages.length)));
      if (next !== active) {
        active = next;
        render();
      }
    }
    function schedule() {
      if (visible && sticky.matches && !frame) frame = requestAnimationFrame(updateOnScroll);
    }
    function updateVisibility(inView) {
      visible = inView;
      section.classList.toggle('cargo-in-view', visible && !document.hidden);
      if (visible) {
        render();
        schedule();
      }
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => updateVisibility(entry.isIntersecting));
      observer.observe(stage);
    } else {
      updateVisibility(true);
    }
    document.addEventListener('visibilitychange', () => updateVisibility(visible));
    new MutationObserver(render).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule, {passive: true});
    sticky.addEventListener('change', schedule);
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
