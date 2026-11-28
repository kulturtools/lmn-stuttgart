(function () {
  'use strict';
  const config = window.LMNFacilityConcerts;
  if (!config?.url) return;
  const stateKey = 'lmnFacilityConcerts';
  const identity = name => Object.hasOwn(config.identities || {}, name) ? config.identities[name] : name;
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  const caretakers = new Map();
  let dialog, title, results, opener, pending;

  function show(name) {
    pending?.abort();
    pending = new AbortController();
    const request = pending;
    title.textContent = name;
    results.replaceChildren(element('p', 'Konzerte werden geladen …'));
    if (!dialog.open) dialog.showModal();
    const url = new URL(config.url, location.href);
    url.searchParams.set('venue', name);
    fetch(url, {signal:request.signal}).then(response => {
      if (!response.ok) throw Error('Archiv nicht erreichbar');
      return response.json();
    }).then(rows => {
      if (request.signal.aborted) return;
      const content = document.createDocumentFragment();
      content.append(element('p', rows.length ? 'Konzerte (' + rows.length + ')' : 'Für diese Einrichtung sind keine vergangenen Konzerte im Archiv erfasst.'));
      const years = new Map();
      rows.forEach(row => {
        const year = row.date.slice(-4);
        if (!years.has(year)) years.set(year, []);
        years.get(year).push(row);
      });
      for (const [year, concerts] of years) {
        const group = element('section','','lmn-facility-concert-year');
        group.append(element('h3', year + ' (' + concerts.length + ')'));
        concerts.forEach(row => {
        const article = element('article');
        article.append(element('strong', row.date));
        const note = row.venue.match(/\s+(\[.*\])$/u);
        if (note) article.append(' ', element('span', note[1], 'lmn-archive-venue-note'));
        if (row.carers?.length) article.append(element('div', 'Betreuung: ' + row.carers.join(' · ')));
        if (row.musicians?.length) article.append(element('div', 'Musik: ' + row.musicians.join(' · ')));
          group.append(article);
        });
        content.append(group);
      }
      results.replaceChildren(content);
      dialog.scrollTop = 0;
    }).catch(() => {
      if (!request.signal.aborted) results.replaceChildren(element('p','Die Konzerte konnten nicht geladen werden.'));
    });
  }
  function sync() {
    const name = history.state?.[stateKey];
    if (typeof name === 'string') {
      show(name);
    } else if (dialog.open) {
      pending?.abort();
      dialog.close();
      if (opener?.isConnected) opener.focus({preventScroll:true});
    }
  }
  function button(name) {
    const trigger = element('button','Konzerte anzeigen','lmn-facility-concert-button');
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-label','Konzerte anzeigen: ' + name);
    trigger.addEventListener('click', () => {
      opener = trigger;
      history.pushState({...history.state,[stateKey]:name},'');
      show(name);
    });
    return trigger;
  }
  function init() {
    dialog = element('dialog','','lmn-facility-concert-dialog');
    dialog.setAttribute('aria-labelledby','lmn-facility-concert-title');
    const head = element('div','','lmn-map-modal-head');
    title = element('strong');
    title.id = 'lmn-facility-concert-title';
    const close = element('button','×','lmn-map-modal-close');
    close.type = 'button';
    close.setAttribute('aria-label','Konzertliste schließen');
    close.addEventListener('click', () => history.back());
    dialog.addEventListener('cancel', event => {event.preventDefault(); history.back();});
    results = element('div','','lmn-facility-concert-results');
    results.setAttribute('aria-live','polite');
    const heading = element('div');
    heading.append(title,element('p','Im Archiv sind nur Konzerte ab 2014 erfasst.','lmn-facility-archive-note'));
    head.append(heading,close);
    dialog.append(head,results);
    document.body.append(dialog);
    document.querySelectorAll('.lmn-facility-list > li').forEach(item => {
      const label = item.querySelector('strong');
      const name = label?.textContent.trim();
      if (!name) return;
      const carer = item.querySelector('.lmn-facility-carer')?.textContent.trim();
      if (carer) caretakers.set(identity(name),carer);
      const info = element('div','','lmn-facility-entry-info');
      info.append(...item.childNodes);
      item.classList.add('lmn-facility-entry');
      item.append(info,button(name));
    });
    document.querySelectorAll('.lmn-facility-details').forEach(directory => {
      const groups = Array.from(directory.querySelectorAll(':scope > details')).filter(group => group.querySelector('.lmn-facility-list'));
      if (!groups.length) return;
      const grid = element('div','','lmn-facility-columns');
      const extraWide = matchMedia('(min-width: 1280px)');
      const wide = matchMedia('(min-width: 1152px)');
      const medium = matchMedia('(min-width: 1024px)');
      const narrow = matchMedia('(min-width: 768px)');
      function arrange() {
        if (!narrow.matches) {
          if (grid.isConnected) grid.replaceWith(...groups);
          return;
        }
        if (!grid.isConnected) groups[0].before(grid);
        const count = Math.min(groups.length, extraWide.matches ? 5 : wide.matches ? 4 : medium.matches ? 3 : 2);
        if (grid.childElementCount === count) return;
        const columns = Array.from({length:count}, () => element('div','','lmn-facility-column'));
        groups.forEach((group,index) => columns[Math.floor(index*count/groups.length)].append(group));
        grid.style.setProperty('--lmn-facility-columns',count);
        grid.replaceChildren(...columns);
      }
      [extraWide,wide,medium,narrow].forEach(query => query.addEventListener('change',arrange));
      arrange();
    });
    window.addEventListener('popstate',sync);
    sync();
  }
  window.LMNFacilityPopup = {
    button,
    caretaker: name => caretakers.get(identity(name)) || ''
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
