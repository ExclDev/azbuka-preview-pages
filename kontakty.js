/* «О компании и контакты» (/kontakty/): карта и поздняя загрузка кадров первого экрана. Движение — CSS (kontakty.css), скрипта на прокрутке для него нет.
   Кадры 2 и 3 карточки первого экрана (img[data-ok-src], декоративные) получают src при первой прокрутке, касании или нажатии клавиши: до этого грузится только портрет (LCP).
   Карта: в разметке картинка, Яндекс Карта (адрес в data-map-src) встаёт на её место по нажатию. До нажатия Яндексу ничего не уходит и его рекламы на странице нет (10.12.2026). */
(function () {
  'use strict';

  var late = document.querySelectorAll('img[data-ok-src]');
  function loadLate() {
    ['scroll', 'touchstart', 'keydown', 'wheel'].forEach(function (t) { window.removeEventListener(t, loadLate); });
    Array.prototype.forEach.call(late, function (img) { img.src = img.getAttribute('data-ok-src'); });
  }
  if (late.length) ['scroll', 'touchstart', 'keydown', 'wheel'].forEach(function (t) { window.addEventListener(t, loadLate, { passive: true }); });

  var box = document.querySelector('[data-ok-map]');
  if (!box) return;
  var btn = box.querySelector('.ok-shield');
  var src = box.getAttribute('data-map-src');
  if (!btn || !src) return;
  btn.addEventListener('click', function () {
    var img = box.querySelector('img');
    var frame = document.createElement('iframe');
    frame.title = img ? img.alt : 'Карта';
    frame.src = src;
    box.replaceChildren(frame);
    frame.focus({ preventScroll: true });
    if (window.azGoal) window.azGoal('map_open');
  });
})();
