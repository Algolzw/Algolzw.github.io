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

  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit'
  });
  const updateClock = () => { $('#clock').textContent = clock.format(new Date()); };
  updateClock();
  setInterval(updateClock, 15000);

  const links = [...document.querySelectorAll('nav a')];
  const language = $('#language');
  const sections = [...document.querySelectorAll('main > section[id]')];
  function highlight() {
    const section = sections.filter(el => el.getBoundingClientRect().top <= 120).pop();
    const hash = section && section.id !== 'about' ? '#' + section.id : '';
    if (language.hash !== hash) language.hash = hash;
    const active = links.filter(a => $(a.hash).getBoundingClientRect().top <= 120).pop() || links[0];
    for (const a of links) {
      if (a === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', highlight, {passive: true});
  highlight();

  const news = $('#news-toggle');
  const allNews = news.textContent;
  function showNews(expanded) {
    const updates = [...$('#updates').children];
    news.hidden = updates.length <= 5;
    news.textContent = expanded ? news.dataset.less : allNews;
    news.setAttribute('aria-expanded', expanded);
    updates.slice(5).forEach(item => item.hidden = !expanded);
  }
  news.onclick = () => showNews(news.getAttribute('aria-expanded') !== 'true');
  showNews(false);

  const papers = [...$('#papers').children];
  const filters = [...$('#topics').children];
  const more = $('#more');
  const limit = 5;
  let topic = filters[0].dataset.topic;
  const matches = key => papers.filter(p => key === 'all' || p.dataset.topics.split(' ').includes(key));
  function showPapers(expanded) {
    const selection = matches(topic);
    const showAll = topic === 'all' || expanded;
    papers.forEach(p => p.hidden = true);
    selection.slice(0, showAll ? selection.length : limit).forEach(p => p.hidden = false);
    more.hidden = topic === 'all' || selection.length <= limit;
    more.setAttribute('aria-expanded', showAll);
    more.textContent = showAll ? more.dataset.less : more.dataset.more.replace('{count}', selection.length - limit);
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

  const dialog = $('#figure-preview');
  if (dialog.showModal) {
    for (const link of document.querySelectorAll('.figure')) {
      link.onclick = e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const image = dialog.querySelector('img');
        image.src = link.href;
        image.alt = link.querySelector('img').alt;
        dialog.showModal();
      };
    }
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  }
  window.addEventListener('resize', highlight);
})();
