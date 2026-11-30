/* =========================================================
   OYA-LABO  reports.js
   「活動レポート」：data/reports.json のアメブロ記事を写真付きカードで表示します。
   ・日付の新しい順に SHOW_COUNT 件まで表示（それより古い記事は「ブログをもっと見る」から）
   ・カードを押すとアメブロの記事が新しいタブで開きます
   ========================================================= */
(function () {
  'use strict';

  var REPORTS_URL = 'data/reports.json';
  var SHOW_COUNT = 6;

  var listEl = document.getElementById('report-list');
  if (!listEl) return;

  function parseDate(str) {
    var m = String(str || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
  }
  function dateKey(p) { return p ? p.y * 10000 + p.m * 100 + p.d : 0; }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildCard(item) {
    var li = el('li', 'report-card');
    var a = el('a', 'report-card__link');
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener';

    var media = el('div', 'report-card__media media');
    media.setAttribute('data-label', item.image || '画像なし');
    if (item.image) {
      var img = el('img');
      img.src = item.image;
      img.alt = '';
      img.loading = 'lazy';
      img.width = 800;
      img.height = 600;
      img.onerror = function () { media.classList.add('is-missing'); };
      media.appendChild(img);
    } else {
      media.classList.add('is-missing');
    }
    a.appendChild(media);

    var body = el('div', 'report-card__body');
    if (item.date) {
      var t = el('time', 'report-card__date', item.date.y + '.' + item.date.m + '.' + item.date.d);
      t.setAttribute('datetime', item.date.y + '-' + String(item.date.m).padStart(2, '0') + '-' + String(item.date.d).padStart(2, '0'));
      body.appendChild(t);
    }
    body.appendChild(el('h3', 'report-card__title', item.title));
    body.appendChild(el('span', 'report-card__more', 'ブログで読む'));
    a.appendChild(body);

    li.appendChild(a);
    return li;
  }

  fetch(REPORTS_URL, { cache: 'no-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (data) {
      var items = (Array.isArray(data) ? data : [])
        .filter(function (r) { return r && r.title && /^https?:\/\//.test(r.url || ''); })
        .map(function (r) {
          return { title: String(r.title), url: String(r.url), image: r.image ? String(r.image) : '', date: parseDate(r.date) };
        })
        .sort(function (a, b) { return dateKey(b.date) - dateKey(a.date); })
        .slice(0, SHOW_COUNT);
      items.forEach(function (item) { listEl.appendChild(buildCard(item)); });
    })
    .catch(function (err) {
      // 読み込めなくても「ブログをもっと見る」ボタンからアメブロへ行けるので、一覧だけ出さない
      console.error('活動レポートの読み込みに失敗しました:', err);
    });
})();
