/* =========================================================
   OYA-LABO  main.js
   ・スマホのメニュー開閉
   ・ページ先頭へ戻るボタンの表示切り替え
   （ページ内リンクのなめらかなスクロールは CSS の scroll-behavior で行っています）
   ========================================================= */
(function () {
  'use strict';

  // ---------- スマホのメニュー ----------
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('is-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    // メニューの項目を押したら閉じる
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    // Esc キーで閉じる
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    // メニューの外側を押したら閉じる
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.site-header')) setMenu(false);
    });
  }

  // ---------- ページ先頭へ戻るボタン ----------
  var toTop = document.querySelector('.to-top');
  if (toTop) {
    var onScroll = function () {
      toTop.classList.toggle('is-visible', window.scrollY > 600);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------- メールの件名・本文のひな形 ----------
  // <a class="js-mail" data-subject="…" data-body="…"> の内容で mailto リンクを作る
  document.querySelectorAll('a.js-mail').forEach(function (a) {
    var base = a.getAttribute('href').split('?')[0];
    var params = [];
    var subject = a.getAttribute('data-subject');
    var body = a.getAttribute('data-body');
    if (subject) params.push('subject=' + encodeURIComponent(subject));
    if (body) params.push('body=' + encodeURIComponent(body.replace(/\r\n?/g, '\n')));
    if (params.length) a.href = base + '?' + params.join('&');
  });

  // ---------- コピーボタン ----------
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      // 断られたら古い方法で再挑戦
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  // 古いブラウザ向け
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    var label = btn.textContent;
    var timer;
    btn.addEventListener('click', function () {
      copyText(btn.getAttribute('data-copy')).then(function () {
        btn.textContent = 'コピーしました';
        btn.classList.add('is-done');
      }, function () {
        // どうしてもコピーできないときは、アドレスを選択状態にして手でコピーしてもらう
        btn.textContent = '選択しました';
        var target = btn.parentNode.querySelector('.contact-info__address');
        if (target && window.getSelection) {
          var range = document.createRange();
          range.selectNodeContents(target);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }).then(function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = label;
          btn.classList.remove('is-done');
        }, 2000);
      });
    });
  });
})();
