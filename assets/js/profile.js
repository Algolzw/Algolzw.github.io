(() => {
  const $ = selector => document.querySelector(selector);
  const theme = $('#theme');
  const root = document.documentElement;
  theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
  theme.onclick = () => {
    const dark = root.dataset.theme !== 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute('aria-pressed', dark);
    try { localStorage.setItem('profile-theme', root.dataset.theme); } catch {}
  };

  // A scheduled Action publishes the latest counts independently of the site.
  // Leave the build-time values in place if the data branch is unavailable.
  const badges = $('.metrics[data-source]');
  if (badges) {
    fetch(badges.dataset.source, {cache: 'no-cache'})
      .then(response => {
        if (!response.ok) throw new Error('Metrics unavailable');
        return response.json();
      })
      .then(counts => {
        for (const badge of badges.querySelectorAll('[data-count]')) {
          const count = counts[badge.dataset.count];
          if (Number.isSafeInteger(count) && count >= 0) badge.textContent = count;
        }
      })
      .catch(() => {}); // Offline and first deployment use the static fallback.
  }

  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit'
  });
  const updateClock = () => { $('#clock').textContent = clock.format(new Date()); };
  updateClock();
  setInterval(updateClock, 15000);

  const links = [...document.querySelectorAll('nav a')];
  function highlight() {
    const active = links.filter(a => $(a.hash).getBoundingClientRect().top <= 120).pop() || links[0];
    for (const a of links) {
      if (a === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', highlight, {passive: true});
  highlight();

  const news = $('#news-toggle');
  function showNews(expanded) {
    const updates = [...$('#updates').children];
    news.hidden = updates.length <= 5;
    news.textContent = expanded ? 'Show less' : 'All news';
    news.setAttribute('aria-expanded', expanded);
    updates.slice(5).forEach(item => item.hidden = !expanded);
  }
  news.onclick = () => showNews(news.getAttribute('aria-expanded') !== 'true');
  showNews(false);

  const papers = [...$('#papers').children];
  const filters = [...$('#topics').children];
  const more = $('#more');
  const limit = 5;
  let topic = 'all';
  const matches = key => papers.filter(p => key === 'all' || p.dataset.topics.split(' ').includes(key));
  function showPapers(expanded) {
    const selection = matches(topic);
    papers.forEach(p => p.hidden = true);
    selection.slice(0, expanded ? selection.length : limit).forEach(p => p.hidden = false);
    more.hidden = selection.length <= limit;
    more.setAttribute('aria-expanded', expanded);
    more.textContent = expanded ? 'Show fewer publications ↑' : 'Show ' + (selection.length - limit) + ' more publications ↓';
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.topic === topic));
    highlight();
  }
  for (const button of filters) {
    button.querySelector('small').textContent = matches(button.dataset.topic).length;
    button.onclick = () => {
      topic = button.dataset.topic;
      showPapers(false);
    };
  }
  more.onclick = () => {
    const expanded = more.getAttribute('aria-expanded') !== 'true';
    showPapers(expanded);
    if (!expanded) $('#research').scrollIntoView();
  };
  $('#topics').hidden = false;
  showPapers(false);

  const dialog = $('dialog');
  if (dialog.showModal) {
    for (const link of document.querySelectorAll('.figure')) {
      link.onclick = e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        $('dialog img').src = link.href;
        $('dialog img').alt = link.querySelector('img').alt;
        dialog.showModal();
      };
    }
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  }
  window.addEventListener('resize', highlight);
})();
