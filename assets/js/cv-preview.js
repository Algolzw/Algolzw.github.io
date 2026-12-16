(() => {
  const trigger = document.querySelector('.contacts .cv');
  const dialog = document.getElementById('cv-preview');
  if (!trigger || !dialog?.showModal) return;

  const reader = document.getElementById('cv-reader');
  const pages = document.getElementById('cv-pages');
  const status = reader.querySelector('[role=status]');
  const zoom = document.getElementById('cv-zoom');
  const lib = '/assets/pdfjs/6.5.438/';
  let session;

  // The canvas and link rectangles resize with the page. Keep text selection in sync.
  const resize = new ResizeObserver(entries => {
    for (const {target, contentRect} of entries) {
      target.style.setProperty('--total-scale-factor', contentRect.width / target.dataset.width);
    }
  });

  function addLinks(sheet, viewport, annotations) {
    for (const {url, rect} of annotations) {
      if (!url || !/^(https?:|mailto:)/i.test(url)) continue;
      const [x1, y1] = viewport.convertToViewportPoint(rect[0], rect[1]);
      const [x2, y2] = viewport.convertToViewportPoint(rect[2], rect[3]);
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', url.replace(/^mailto:/i, ''));
      Object.assign(link.style, {
        left: Math.min(x1, x2) / viewport.width * 100 + '%',
        top: Math.min(y1, y2) / viewport.height * 100 + '%',
        width: Math.abs(x2 - x1) / viewport.width * 100 + '%',
        height: Math.abs(y2 - y1) / viewport.height * 100 + '%'
      });
      sheet.append(link);
    }
  }

  async function preview(current) {
    const pdfjs = await import(lib + 'pdf.min.js');
    if (current !== session) return;
    pdfjs.GlobalWorkerOptions.workerSrc = lib + 'pdf.worker.min.js';
    // XeLaTeX's embedded Fandol fonts need the Adobe GB1 character map.
    current.task = pdfjs.getDocument({
      url: trigger.href,
      cMapUrl: new URL(lib + 'cmaps/', document.baseURI).href,
      cMapPacked: true
    });
    const pdf = await current.task.promise;
    const pixels = Math.min(1920, Math.max(1280, reader.clientWidth * window.devicePixelRatio));

    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      if (current !== session) return;
      const viewport = page.getViewport({scale: 1});
      const sheet = document.createElement('div');
      sheet.className = 'cv-page';
      sheet.dataset.width = viewport.width;
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      const renderView = page.getViewport({scale: pixels / viewport.width});
      canvas.width = Math.ceil(renderView.width);
      canvas.height = Math.ceil(renderView.height);
      const [annotations] = await Promise.all([
        page.getAnnotations(),
        page.render({canvas, viewport: renderView}).promise
      ]);
      if (current !== session) return;
      const text = document.createElement('div');
      text.className = 'cv-text';
      sheet.append(canvas, text);
      addLinks(sheet, viewport, annotations);
      pages.append(sheet);
      resize.observe(sheet);
      status.textContent = '';
      const layer = new pdfjs.TextLayer({
        container: text, viewport, textContentSource: page.streamTextContent()
      });
      await layer.render();
      if (current !== session) return;
      page.cleanup();
    }
  }

  trigger.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const current = session = {};
    status.textContent = status.dataset.loading;
    dialog.showModal();
    reader.scrollTo(0, 0);
    preview(current).catch(error => {
      if (current !== session) return;
      console.error('CV preview failed', error);
      status.textContent = status.dataset.error;
    });
  });

  zoom.onclick = () => {
    const top = reader.scrollTop / reader.scrollHeight;
    const enlarge = zoom.getAttribute('aria-pressed') === 'false';
    zoom.setAttribute('aria-pressed', enlarge);
    reader.scrollTo(0, top * reader.scrollHeight);
  };
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  dialog.onclose = () => {
    const previous = session;
    session = null;
    resize.disconnect();
    pages.replaceChildren();
    zoom.setAttribute('aria-pressed', 'false');
    previous?.task?.destroy();
  };
})();
