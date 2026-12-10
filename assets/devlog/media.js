(() => {
  'use strict';

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  function setupComparison(figure) {
    const control = figure.querySelector('.devlog-compare-control');
    const range = control?.querySelector('input');
    const image = figure.querySelector('.devlog-before img');
    if (!range || !image) return;
    const width = image.getAttribute('width');
    const height = image.getAttribute('height');
    if (!Number(width) || !Number(height)) return;
    figure.style.setProperty('--devlog-ratio', width + ' / ' + height);
    const refresh = () => figure.style.setProperty('--devlog-split', range.valueAsNumber + '%');
    range.addEventListener('input', refresh);
    refresh();
    figure.classList.add('is-interactive');
    control.hidden = false;
  }

  function setupGif(panel) {
    const image = panel.querySelector('img');
    const button = panel.querySelector('button');
    const animation = panel.dataset.devlogGif;
    if (!image || !button || !animation) return;
    const still = image.getAttribute('src');
    let playing = false;
    const update = (play) => {
      playing = play;
      image.loading = play ? 'eager' : 'lazy';
      image.src = playing ? animation : still;
      button.setAttribute('aria-pressed', String(playing));
      button.textContent = playing ? 'Pausar GIF' : 'Reproduzir GIF';
    };
    button.hidden = false;
    button.addEventListener('click', () => update(!playing));
    image.addEventListener('error', () => { if (playing) update(false); });
  }

  function setupYouTube(panel) {
    const button = panel.querySelector('button');
    const video = panel.dataset.devlogYoutube;
    if (!button || !/^[\w-]{11}$/.test(video ?? '')) return;
    button.hidden = false;
    button.addEventListener('click', () => {
      const player = element('iframe');
      player.title = panel.dataset.title || 'Vídeo do YouTube';
      player.allow = 'autoplay; encrypted-media; picture-in-picture';
      player.allowFullscreen = true;
      player.referrerPolicy = 'strict-origin-when-cross-origin';
      player.src = 'https://www.youtube-nocookie.com/embed/' + video + '?autoplay=1&playsinline=1';
      button.replaceWith(player);
      const fallback = panel.querySelector('a');
      if (fallback) {
        fallback.classList.add('devlog-video-link');
        panel.after(fallback);
      }
      player.focus();
    }, { once: true });
  }

  let lightbox;
  function createLightbox() {
    const dialog = element('dialog', 'devlog-lightbox');
    dialog.setAttribute('aria-label', 'Galeria ampliada');
    if (typeof dialog.showModal !== 'function') return null;
    const controls = element('div', 'devlog-lightbox-controls');
    const previous = element('button', '', 'Anterior');
    const next = element('button', '', 'Próxima');
    const close = element('button', 'devlog-lightbox-close', 'Fechar');
    const count = element('span', 'devlog-lightbox-count');
    count.setAttribute('aria-live', 'polite');
    [previous, next, close].forEach((button) => { button.type = 'button'; });
    close.autofocus = true;
    const photo = element('img');
    const caption = element('figcaption');
    const figure = element('figure');
    figure.append(photo, caption);
    controls.append(previous, count, next, close);
    dialog.append(controls, figure);
    document.body.append(dialog);

    let photos = [];
    let index = 0;
    let opener;
    function showPhoto(position) {
      index = (position + photos.length) % photos.length;
      const link = photos[index];
      photo.alt = link.dataset.alt || link.querySelector('img')?.alt || '';
      photo.src = link.href;
      caption.textContent = link.dataset.caption || '';
      caption.hidden = !caption.textContent;
      count.textContent = (index + 1) + ' / ' + photos.length;
    }
    previous.addEventListener('click', () => showPhoto(index - 1));
    next.addEventListener('click', () => showPhoto(index + 1));
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', (event) => {
      if (photos.length <= 1 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      showPhoto(index + (event.key === 'ArrowLeft' ? -1 : 1));
    });
    dialog.addEventListener('close', () => {
      photo.removeAttribute('src');
      if (opener?.isConnected) opener.focus();
      photos = [];
      opener = null;
    });
    return {
      open(links, position, trigger) {
        photos = links;
        previous.disabled = next.disabled = links.length < 2;
        opener = trigger;
        showPhoto(position);
        dialog.showModal();
        close.focus();
      },
    };
  }

  function boot() {
    document.querySelectorAll('[data-devlog-compare]').forEach(setupComparison);
    document.querySelectorAll('[data-devlog-gif]').forEach(setupGif);
    document.querySelectorAll('[data-devlog-youtube]').forEach(setupYouTube);
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest('a[data-devlog-photo]');
      const post = link?.closest('[data-devlog-post]');
      if (!post) return;
      const links = Array.from(post.querySelectorAll('a[data-devlog-photo]'));
      lightbox ??= createLightbox();
      if (!lightbox) return;
      event.preventDefault();
      lightbox.open(links, links.indexOf(link), link);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
