/* 유니포스트 포털 리뉴얼 C안 */

/* 모바일 메뉴 열기/닫기 */
function openNav() {
  document.getElementById('nav-area').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeNav() {
  document.getElementById('nav-area').classList.remove('open');
  document.body.style.overflow = '';
}

$(function () {
  var isMobile = function () { return window.matchMedia('(max-width: 1023px)').matches; };
  var noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 탭·클릭으로 쓸 때는 포커스 테두리 숨김, Tab 키를 쓰면 다시 표시 */
  document.addEventListener('pointerdown', function () { document.documentElement.classList.add('by-pointer'); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') document.documentElement.classList.remove('by-pointer'); }, true);

  /* 헤더 : 스크롤 시 아래 선 */
  $(window).on('scroll', function () {
    $('.header').toggleClass('scroll', $(window).scrollTop() > 0);
    $('.quick-menu').toggleClass('show-top', $(window).scrollTop() > window.innerHeight);
  }).trigger('scroll');

  /* 맨 위로 */
  $('.btn-top').on('click', function () {
    window.scrollTo({top: 0, behavior: noMotion ? 'auto' : 'smooth'});
  });

  /* 모바일 하위 메뉴 */
  $('.nav-main > li > a.hover-down').on('click', function (e) {
    if (!isMobile()) return;
    e.preventDefault();
    $(this).parent().toggleClass('open').siblings().removeClass('open');
  });

  /* 메인 상단 배경 영상 : PC·모바일 모두 재생, 동작 줄이기·데이터 절약 설정에서는 사진만 표시 */
  $('.visual-video').each(function () {
    var video = this, $sec = $(video).closest('.main-visual');
    var saveData = navigator.connection && navigator.connection.saveData;
    if (noMotion || saveData) return;
    video.muted = true;
    $(video).one('playing', function () { $sec.addClass('play'); });
    video.src = $(video).data('src');
    function start() { var p = video.play(); if (p) p.catch(function () {}); }
    start();
    /* 화면에 보일 때만 재생 (스크롤로 지나가면 쉬었다가 돌아오면 이어서 재생) */
    var inView = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        inView = e[e.length - 1].isIntersecting;
        if (inView) start(); else video.pause();
      }).observe($sec[0]);
    }
    /* 다른 탭에 다녀오면 다시 재생 */
    document.addEventListener('visibilitychange', function () { if (!document.hidden && inView) start(); });
  });

  /* 오늘의 업무 : 출퇴근 → 경비처리 → 전자결재 승인 순서로 체크, 완료 후 처음부터 반복 */
  $('.today-work').each(function () {
    if (noMotion) return;
    var $box = $(this), $li = $box.find('li'), $num = $box.find('.num'), visible = true;
    function count(n) {
      $num.addClass('swap');
      setTimeout(function () { $num.text(n).removeClass('swap'); }, 150);
    }
    function check(i) { $li.eq(i).removeClass('press').addClass('on'); count(i + 1); }
    /* [앞 단계 후 대기 시간(ms), 동작] */
    var steps = [
      [1200, function () { check(0); }],
      [1300, function () { check(1); }],
      [1700, function () { $li.eq(2).addClass('press'); }],
      [220, function () { check(2); }],
      [3600, function () { $li.removeClass('on'); count(0); }]
    ];
    function run(i) {
      setTimeout(function go() {
        if (!visible || document.hidden) { setTimeout(go, 500); return; }
        steps[i][1]();
        run((i + 1) % steps.length);
      }, steps[i][0]);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; }).observe(this);
    }
    $box.addClass('ani');
    $num.text(0);
    run(0);
  });

  /* 비회원 조회·문의 */
  $('.quick-plus > .quick-btn').on('click', function () {
    var on = $(this).parent().toggleClass('on').hasClass('on');
    $(this).attr('aria-expanded', on);
  });
  $(document).on('click keydown', function (e) {
    if (e.type === 'keydown' && e.key !== 'Escape') return;
    if (e.type === 'click' && $(e.target).closest('.quick-plus').length) return;
    $('.quick-plus').removeClass('on').children('.quick-btn').attr('aria-expanded', false);
  });

  /* 탭 : data-tab 값과 같은 .tab-group 안의 data-cont 를 보여줌 */
  /* 옆으로 넘기는 탭·메뉴 : 선택한 항목이 가운데로 오도록 이동 */
  function tabCenter(li, now) {
    var box = li && li.parentNode;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({left: li.offsetLeft - (box.clientWidth - li.offsetWidth) / 2, behavior: now || noMotion ? 'auto' : 'smooth'});
  }
  $('.tab-btn > .on').each(function () { tabCenter(this, true); });

  $('.js-tab button').on('click', function () {
    tabCenter(this.parentNode);
    var idx = $(this).parent().index();
    var target = $(this).closest('.js-tab').data('target');
    $(this).attr('aria-selected', true).parent().addClass('on')
      .siblings().removeClass('on').children().attr('aria-selected', false);
    $(target).each(function () {
      $(this).children('.js-cont').removeClass('on').eq(idx).addClass('on');
    });
  });

  /* 탭·목록에 마우스를 올리거나 누르면 그 영역의 숨은 이미지를 미리 불러옴 */
  $('.js-tab, .func-list').closest('section').each(function () {
    var $sec = $(this);
    $sec.one('mouseenter focusin touchstart', '.js-tab, .func-list, .func-chip', function () {
      $sec.find('img[loading="lazy"]').attr('loading', 'eager');
    });
  });

  /* 메인 경비처리 : 왼쪽 목록을 누르면 화면이 먼저 바뀌고, 완료 알림이 뒤따라 나타남 */
  var $svcPanel = $('.svc-step').closest('.panel-light'), $svcAlarm = $('.svc-alarm'), svcTimer;
  function svcPlay($el) {
    if (noMotion || !$el.length) return;
    $el.removeClass('play');
    void $el[0].offsetWidth; /* 애니메이션 처음부터 다시 재생 */
    $el.addClass('play');
  }
  /* 모바일·태블릿 : 각 이미지를 해당 항목의 설명 아래로 옮김 (PC는 오른쪽 한곳에 모아 둠) */
  var svcMq = window.matchMedia('(max-width: 1023px)');
  var $svcPhone = $('.panel-light > .svc-phone'), $svcPic = $svcPhone.children('picture');
  function svcMode() {
    if (svcMq.matches) {
      $svcPic.each(function (i) {
        $('<div class="svc-phone in-step"></div>').append(this).appendTo($('.svc-step > li').eq(i).children('.step-cont'));
      });
    } else {
      $svcPhone.append($svcPic);
      $('.svc-phone.in-step').remove();
    }
  }
  svcMode();
  if (svcMq.addEventListener) svcMq.addEventListener('change', function () { $svcPanel.removeClass('before'); svcMode(); });
  $('.svc-step button').on('click', function () {
    var li = $(this).parent();
    if (li.hasClass('on')) return;
    var time = noMotion ? 0 : 350, clear = function () { $(this).removeAttr('style'); };
    var startTop = this.getBoundingClientRect().top;
    /* 설명이 접히고 펼쳐지는 높이도 화면 전환과 같이 부드럽게 */
    li.siblings('.on').children('.step-cont').stop(true).css('display', 'block').slideUp(time, clear);
    li.addClass('on').siblings().removeClass('on').children('button').attr('aria-expanded', false);
    var $cont = li.children('.step-cont').stop(true).removeAttr('style');
    $cont.data('h', $cont.outerHeight()).hide().slideDown(time, clear);
    $(this).attr('aria-expanded', true);
    if (svcMq.matches) keepTop(this, startTop, li.children('.step-cont').data('h') + 80, time);
    var $img = $('.svc-phone img').removeClass('on play').eq(li.index()).addClass('on');
    svcPlay($img);
    $svcAlarm.addClass('out');
    clearTimeout(svcTimer);
    svcTimer = setTimeout(function () {
      $svcAlarm.toggleClass('pc', $img.hasClass('pc')).removeClass('out');
      $svcAlarm.find('strong').text(li.data('alarm'));
      $svcAlarm.find('em').text(li.data('alarmTxt'));
      svcPlay($svcAlarm);
    }, noMotion ? 0 : 200);
  });
  /* 처음 화면에 들어올 때 한 번 */
  if (!noMotion && $svcPanel.length && 'IntersectionObserver' in window) {
    $svcPanel.addClass('before');
    new IntersectionObserver(function (e, ob) {
      if (!e[e.length - 1].isIntersecting) return;
      ob.disconnect();
      $svcPanel.removeClass('before');
      svcPlay($('.svc-phone img.on'));
      svcPlay($svcAlarm);
      $svcPic.find('img').attr('loading', 'eager');
    }, {threshold: .3}).observe($('.svc-phone img.on').closest('.svc-phone')[0]);
  }

  /* 메인 파트너 : 영역이 화면 절반까지 올라오면 배경 반전, 다시 위로 가면 원래대로 */
  $('.main-partner').each(function () {
    if (!('IntersectionObserver' in window)) return;
    var $sec = $(this);
    new IntersectionObserver(function (e) {
      var last = e[e.length - 1];
      $sec.toggleClass('dark', last.isIntersecting || last.boundingClientRect.top < 0);
    }, {rootMargin: '0px 0px -50% 0px'}).observe(this);
  });

  /* 주요기능 : 왼쪽 목록을 누르면 오른쪽 화면 변경, 모바일은 같은 항목을 옆으로 넘기는 메뉴로 선택 */
  $('.svc-func .func-cont').each(function () {
    var $chip = $('<ul class="func-chip"></ul>');
    $(this).find('.func-list > li').each(function () {
      var on = $(this).hasClass('on');
      $('<li><button type="button"></button></li>').toggleClass('on', on).appendTo($chip)
        .children().text($(this).children('button').text()).attr('aria-pressed', on);
    });
    $(this).prepend($chip);
  });
  function funcShow($cont, n) {
    var li = $cont.find('.func-list > li').eq(n), chip = $cont.find('.func-chip > li').eq(n), box = chip.parent()[0];
    li.addClass('on').siblings().removeClass('on').children('button').attr('aria-expanded', false);
    li.children('button').attr('aria-expanded', true);
    chip.addClass('on').children().attr('aria-pressed', true).end()
      .siblings().removeClass('on').children().attr('aria-pressed', false);
    $cont.find('.func-img img').removeClass('on').eq(n).addClass('on');
    /* 선택한 항목이 가운데로 오도록 메뉴 이동 */
    if (box && box.scrollWidth > box.clientWidth) {
      box.scrollTo({left: chip[0].offsetLeft - (box.clientWidth - chip[0].offsetWidth) / 2, behavior: noMotion ? 'auto' : 'smooth'});
    }
  }
  $('.func-list button, .func-chip button').on('click', function () {
    funcShow($(this).closest('.func-cont'), $(this).parent().index());
  });

  /* 위쪽 항목이 접히면서 누른 제목이 화면 밖으로 밀려나지 않게 위치를 잡아줌
     need : 펼친 내용의 높이. 화면 아래로 넘치면 그만큼만 위로 올림 */
  function keepTop(el, from, need, time) {
    var min = $('.header').outerHeight() + 24;
    var to = Math.min(from, Math.max(min, window.innerHeight - need - 24)), t0 = performance.now();
    (function move() {
      var p = time ? Math.min(1, (performance.now() - t0) / time) : 1;
      var e = (1 - Math.cos(p * Math.PI)) / 2;
      window.scrollBy({top: el.getBoundingClientRect().top - (from + (to - from) * e), behavior: 'instant'});
      if (performance.now() - t0 < time + 60) requestAnimationFrame(move);
    })();
  }

  /* 모바일 푸터 메뉴 : 제목만 보이고 누르면 펼쳐짐 (블로그처럼 바로 이동하는 제목은 제외) */
  var $foot = $('.footer-menu dl').filter(function () { return $(this).children('dd').length; });
  var footMq = window.matchMedia('(max-width: 767px)');
  $foot.each(function () {
    $(this).children('dd').wrapAll('<div class="foot-list"></div>');
    $(this).children('dt').wrapInner('<button type="button"></button>');
  });
  function footMode() {
    $foot.removeClass('on').children('.foot-list').removeAttr('style');
    if (footMq.matches) $foot.find('dt button').attr('aria-expanded', false).removeAttr('tabindex');
    else $foot.find('dt button').removeAttr('aria-expanded').attr('tabindex', -1);
  }
  footMode();
  if (footMq.addEventListener) footMq.addEventListener('change', footMode);
  $foot.find('dt button').on('click', function () {
    if (!footMq.matches) return;
    var startTop = this.getBoundingClientRect().top;
    var $dl = $(this).closest('dl'), open = !$dl.hasClass('on'), t = noMotion ? 0 : 250;
    var $close = $foot.filter('.on');
    $close.removeClass('on').children('.foot-list').stop(true, true).slideUp(t).end().find('dt button').attr('aria-expanded', false);
    if (open) {
      $dl.addClass('on').children('.foot-list').stop(true, true).slideDown(t);
      $(this).attr('aria-expanded', true);
      if ($close.length) keepTop(this, startTop, 0, t);
    }
  });

  /* 접고 펼치기 */
  $('.acc-q').on('click', function () {
    var li = $(this).parent(), open = !li.hasClass('on');
    $(this).attr('aria-expanded', open);
    if (open) {
      li.addClass('on').children('.acc-a').hide().slideDown(noMotion ? 0 : 250);
    } else {
      li.children('.acc-a').slideUp(noMotion ? 0 : 250, function () { li.removeClass('on'); $(this).css('display', ''); });
    }
  });

  /* 상단 이미지 롤링 */
  var $roll = $('.rolling li'), $dot = $('.rolling-dot button'), now = 0, timer;
  function roll(n) {
    now = (n + $roll.length) % $roll.length;
    $roll.removeClass('on').eq(now).addClass('on');
    $dot.removeClass('on').removeAttr('aria-current').eq(now).addClass('on').attr('aria-current', true);
  }
  function play() {
    clearInterval(timer);
    if (!noMotion && $roll.length > 1) timer = setInterval(function () { roll(now + 1); }, 4000);
  }
  $dot.on('click', function () { roll($(this).index()); play(); });
  $('.rolling, .rolling-dot').on('mouseenter focusin', function () { clearInterval(timer); }).on('mouseleave focusout', play);
  play();

  /* 업데이트 공지 */
  $('.update-notice').each(function () {
    var $box = $(this), $li = $box.find('li'), i = 0;
    function show(n) {
      i = (n + $li.length) % $li.length;
      $li.removeClass('on').eq(i).addClass('on');
      $box.find('.page').text((i + 1) + ' / ' + $li.length);
    }
    $box.find('.btn-prev').on('click', function () { show(i - 1); });
    $box.find('.btn-next').on('click', function () { show(i + 1); });
  });

  /* 다른 서비스 */
  $('.svc-other').each(function () {
    var $sec = $(this), list = $sec.find('.other-list')[0];
    var $prev = $sec.find('.btn-prev'), $next = $sec.find('.btn-next');
    function state() {
      $prev.prop('disabled', list.scrollLeft < 4);
      $next.prop('disabled', list.scrollLeft > list.scrollWidth - list.clientWidth - 4);
    }
    function move(d) {
      var step = $(list).children().eq(1).offset().left - $(list).children().eq(0).offset().left;
      list.scrollBy({ left: d * step, behavior: noMotion ? 'auto' : 'smooth' });
    }
    $prev.on('click', function () { move(-1); });
    $next.on('click', function () { move(1); });
    $(list).on('scroll', state);
    $(window).on('resize', state);
    state();
  });

  /* 페이지 안 이동 */
  $('a.js-scroll').on('click', function (e) {
    e.preventDefault();
    document.querySelector(this.getAttribute('href')).scrollIntoView({ behavior: noMotion ? 'auto' : 'smooth' });
  });
});
