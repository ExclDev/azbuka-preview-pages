/* dvideo.js: видео с объекта на странице «Проект» (blocks/video-stage.njk).
   Плеер общий (window.azChapters в base.js): кнопка «Смотреть со звуком», перемотка по карточкам-решениям, подсветка карточки текущего момента.
   Здесь только своё: на телефоне карточки стоят под плеером, и после нажатия плеер подтягивается в экран, если видна меньше чем 70 % его
   высоты под шапкой (до 14.12.2026 — только если он ушёл за край почти целиком, и ролик, видный на пару пикселей, сразу вставал на паузу).
   Наезд секции на «Листы проекта» сделан на CSS (service.css), здесь его нет. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  Array.prototype.forEach.call(document.querySelectorAll('[data-dv]'), function (box) {
    var v = box.querySelector('.dv-v');
    if (!v) return;
    window.azChapters({
      video: v,
      btn: box.querySelector('.dv-play'),
      items: Array.prototype.slice.call(box.querySelectorAll('.dv-card')),
      box: v.parentElement,
      onPick: function () {
        // видео не должно играть за кадром
        var r = v.getBoundingClientRect(), H = window.innerHeight;
        var hdr = document.querySelector('.header'), top = hdr ? Math.max(0, hdr.getBoundingClientRect().bottom) : 0;
        var seen = Math.min(r.bottom, H) - Math.max(r.top, top), need = Math.min(r.height, H - top) * 0.7;
        if (seen >= need) return false;
        v.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
        return true;
      }
    });
  });
})();
