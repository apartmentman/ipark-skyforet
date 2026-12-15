/* =========================================================================
   아이파크 무등산 스카이포레 · script.js
   - 헤더 상태 / 모바일 메뉴
   - 섹션 등장 애니메이션
   - 관심고객등록 폼 검증 · 전송(FormSubmit) · 결과 모달
   - PC 플로팅 카드 접기·펼치기 / 모바일 하단 바 가림 처리
   ========================================================================= */
(function () {
  "use strict";

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var mqDesktop = window.matchMedia("(min-width: 901px)");

  /* ---------- 1. 헤더 스크롤 상태 ---------- */
  var hdr = $("#hdr");
  var autoCollapsed = false;
  function onScroll() {
    if (hdr) hdr.classList.toggle("solid", window.scrollY > 40);
    /* 히어로를 지나면 플로팅 카드를 우측 탭으로 접어 본문을 가리지 않게 한다 */
    if (!autoCollapsed && !manualOpen && window.scrollY > 260) {
      autoCollapsed = true;
      collapseCard();
    }
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- 2. 모바일 메뉴 ---------- */
  var mnavBtn = $("#mnavBtn");
  var mnav = $("#mnav");
  function closeNav() {
    if (!mnav || !mnavBtn) return;
    mnav.hidden = true;
    mnavBtn.setAttribute("aria-expanded", "false");
    mnavBtn.setAttribute("aria-label", "메뉴 열기");
  }
  if (mnavBtn && mnav) {
    mnavBtn.addEventListener("click", function () {
      var open = mnav.hidden;
      mnav.hidden = !open;
      mnavBtn.setAttribute("aria-expanded", open ? "true" : "false");
      mnavBtn.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    });
    $$("a", mnav).forEach(function (a) { a.addEventListener("click", closeNav); });
  }
  window.addEventListener("resize", function () { if (window.innerWidth > 1080) closeNav(); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeNav();
  });

  /* ---------- 3. 등장 애니메이션 ---------- */
  var rvs = $$(".rv");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 4. 연락처 · 생년월일 자동 하이픈 ---------- */
  var phone = $("#rPhone");
  if (phone) {
    phone.addEventListener("input", function () {
      var v = phone.value.replace(/[^0-9]/g, "").slice(0, 11);
      if (v.length < 4) phone.value = v;
      else if (v.length < 8) phone.value = v.slice(0, 3) + "-" + v.slice(3);
      else phone.value = v.slice(0, 3) + "-" + v.slice(3, 7) + "-" + v.slice(7);
    });
  }

  var birth = $("#rBirth");
  if (birth) {
    birth.addEventListener("input", function () {
      birth.value = birth.value.replace(/[^0-9]/g, "").slice(0, 6);
    });
  }

  /* ---------- 5. 개인정보 내용 보기 ---------- */
  var more = $("#consentMore");
  var cbody = $("#consentBody");
  if (more && cbody) {
    more.addEventListener("click", function () {
      var open = cbody.classList.toggle("open");
      more.setAttribute("aria-expanded", open ? "true" : "false");
      more.textContent = open ? "접기" : "내용 보기";
    });
  }

  /* ---------- 6. 플로팅 카드 / 하단 바 ---------- */
  var fCard = $("#floatCard");
  var fTab = $("#floatTab");
  var fcClose = $("#fcClose");
  var manualOpen = false;

  function collapseCard() {
    if (!fCard || !fTab) return;
    fCard.hidden = true;
    fTab.hidden = false;
    if (fcClose) fcClose.setAttribute("aria-expanded", "false");
  }
  function expandCard() {
    if (!fCard || !fTab) return;
    manualOpen = true;
    fCard.hidden = false;
    fTab.hidden = true;
    if (fcClose) {
      fcClose.setAttribute("aria-expanded", "true");
      fcClose.focus({ preventScroll: true });
    }
  }
  if (fcClose) fcClose.addEventListener("click", function () { manualOpen = false; collapseCard(); });
  if (fTab) fTab.addEventListener("click", expandCard);

  /* 등록 섹션이 화면에 들어오면 플로팅 카드를 비켜 주고, 모바일 바를 숨긴다 */
  var mbar = $("#mbar");
  var reg = $("#register");
  var barTimer = null;

  function setBarHidden(hide) {
    if (!mbar) return;
    mbar.classList.toggle("is-hidden", !!hide);
    mbar.setAttribute("aria-hidden", hide ? "true" : "false");
    mbar.querySelectorAll("a").forEach(function (a) {
      if (hide) a.setAttribute("tabindex", "-1");
      else a.removeAttribute("tabindex");
    });
  }

  if (reg && "IntersectionObserver" in window) {
    var regIO = new IntersectionObserver(function (entries) {
      var on = entries[0].isIntersecting && entries[0].intersectionRatio > 0.06;
      if (fCard) fCard.classList.toggle("quiet", on);
      document.body.classList.toggle("at-form", on);
      if (mbar) setBarHidden(on);
    }, { threshold: [0, 0.06, 0.3], rootMargin: "0px 0px -8% 0px" });
    regIO.observe(reg);
  }

  /* 폼 입력 중에는 하단 바를 확실히 가린다 */
  if (reg && mbar) {
    reg.addEventListener("focusin", function () {
      if (window.innerWidth <= 900) {
        clearTimeout(barTimer);
        setBarHidden(true);
      }
    });
    reg.addEventListener("focusout", function () {
      clearTimeout(barTimer);
      barTimer = setTimeout(function () {
        var r = reg.getBoundingClientRect();
        var visible = r.top < window.innerHeight * 0.9 && r.bottom > 0;
        if (!visible) setBarHidden(false);
      }, 220);
    });
  }

  /* 플로팅 카드에서 등록 폼으로 이동 (PC에서는 이름칸 포커스) */
  $$("a[href='#register']").forEach(function (a) {
    a.addEventListener("click", function () {
      closeNav();
      if (mqDesktop.matches) {
        setTimeout(function () {
          var n = $("#rName");
          if (n) n.focus({ preventScroll: true });
        }, 620);
      }
    });
  });

  /* ---------- 7. 모달 ---------- */
  var modal = $("#modal");
  var mBox = $("#modalBox");
  var mTitle = $("#mTitle");
  var mBody = $("#mBody");
  var mRows = $("#mRows");
  var lastFocus = null;

  function openModal(o) {
    if (!modal) return;
    lastFocus = document.activeElement;
    if (mBox) mBox.classList.toggle("fail", !o.ok);
    if (mTitle) mTitle.textContent = o.title;
    if (mBody) mBody.textContent = o.body || "";
    if (mRows) {
      if (o.rows && o.rows.length) {
        mRows.hidden = false;
        mRows.innerHTML = o.rows.map(function (r) {
          return "<div><dt>" + r[0] + "</dt><dd>" + String(r[1]).replace(/</g, "&lt;") + "</dd></div>";
        }).join("");
      } else {
        mRows.hidden = true;
        mRows.innerHTML = "";
      }
    }
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var btn = $(".m-btn", modal);
    if (btn) btn.focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $$("[data-close]").forEach(function (el) { el.addEventListener("click", closeModal); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal && modal.classList.contains("open")) closeModal();
  });

  /* ---------- 8. 폼 검증 · 전송 ---------- */
  var TEL = "1800-6589";
  var MAIL = "realnest@naver.com";
  var ENDPOINT = "https://script.google.com/macros/s/AKfycbyAYxWrnKOfKm80mg0H-g2mHyw7LARbAmCsqJEgHjDoFHV6Yhil_04QSLHeY1WFv7UA6g/exec";

  var form = $("#registerForm");
  var submitBtn = $("#submitBtn");

  function fldOf(name) { return $('[data-err="' + name + '"]'); }
  function setErr(name, on) {
    var el = fldOf(name);
    if (!el) return;
    var fld = el.closest(".fld");
    if (fld) fld.classList.toggle("invalid", !!on);
  }
  function clearErrs() {
    ["name", "phone", "birth", "rank", "consent"].forEach(function (n) { setErr(n, false); });
  }
  function collect() {
    var fd = new FormData(form);
    return {
      name: (fd.get("name") || "").toString().trim(),
      phone: (fd.get("phone") || "").toString().trim(),
      birth: (fd.get("birth") || "").toString().trim(),
      rank: (fd.get("rank") || "").toString().trim(),
      consent: fd.get("consent") ? "동의" : "미동의"
    };
  }
  function birthOk(s) {
    var v = s.replace(/[^0-9]/g, "");
    if (v.length !== 6) return false;
    var m = +v.slice(2, 4), d = +v.slice(4, 6);
    if (m < 1 || m > 12) return false;
    if (d < 1 || d > 31) return false;
    return true;
  }
  function birthPretty(s) {
    var v = s.replace(/[^0-9]/g, "");
    return v.length === 6 ? v : s;
  }
  function validate(d) {
    var ok = true;
    clearErrs();
    if (d.name.length < 2) { setErr("name", true); ok = false; }
    if (!/^01[016789]-?\d{3,4}-?\d{4}$/.test(d.phone.replace(/\s/g, ""))) { setErr("phone", true); ok = false; }
    if (!birthOk(d.birth)) { setErr("birth", true); ok = false; }
    if (!d.rank) { setErr("rank", true); ok = false; }
    if (d.consent !== "동의") { setErr("consent", true); ok = false; }
    if (!ok) {
      var first = $(".fld.invalid");
      if (first) {
        var y = first.getBoundingClientRect().top + window.scrollY - 110;
        window.scrollTo({ top: y, behavior: "smooth" });
        var inp = $("input:not([type=radio]):not([type=checkbox])", first);
        if (inp) setTimeout(function () { inp.focus({ preventScroll: true }); }, 300);
      }
    }
    return ok;
  }

  if (form) {
    /* 입력을 시작하면 해당 항목의 오류 표시를 지운다 */
    ["name", "phone", "birth"].forEach(function (n) {
      var input = form.querySelector('[name="' + n + '"]');
      if (input) input.addEventListener("input", function () { setErr(n, false); });
    });
    $$('input[name="rank"]', form).forEach(function (r) {
      r.addEventListener("change", function () { setErr("rank", false); });
    });
    var ck = form.querySelector('input[name="consent"]');
    if (ck) ck.addEventListener("change", function () { setErr("consent", false); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = collect();
      if (!validate(d)) return;

      if (submitBtn) submitBtn.disabled = true;
      var label = submitBtn ? submitBtn.querySelector("span") : null;
      if (label) label.textContent = "등록 중입니다";

      var payload = {
        _subject: "아이파크 무등산 스카이포레 관심고객등록 · " + d.name,
        _template: "table",
        이름: d.name,
        연락처: d.phone,
        생년월일: birthPretty(d.birth),
        청약신청순위: d.rank,
        개인정보동의: d.consent,
        접수페이지: "ipark-mudeungsan-skyforet"
      };

      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text().then(function (raw) {
          var data = null;
          try { data = raw ? JSON.parse(raw) : null; } catch (err) { data = null; }
          if (!data || (data.success !== true && data.success !== "true")) throw new Error("SUCCESS_FALSE");
          return data;
        });
      }).then(function () {
        openModal({
          ok: true,
          title: "관심고객 등록이 완료되었습니다",
          body: d.name + "님, 모집공고 알림 신청이 정상 접수되었습니다.\n입주자모집공고가 발표되면 가장 먼저 안내드리겠습니다.",
          rows: [["이름", d.name], ["연락처", d.phone], ["생년월일", birthPretty(d.birth)], ["청약신청 순위", d.rank]]
        });
        form.reset();
        clearErrs();
      }).catch(function () {
        openModal({
          ok: false,
          title: "등록이 완료되지 않았습니다",
          body: "네트워크 또는 접수 서버 문제로 신청이 전달되지 않았습니다.\n번거로우시더라도 대표번호 " + TEL + "로 전화 주시면 바로 등록을 도와드립니다.",
          rows: [["이름", d.name], ["연락처", d.phone], ["청약신청 순위", d.rank]]
        });
      }).finally(function () {
        if (submitBtn) submitBtn.disabled = false;
        if (label) label.textContent = "모집공고 알림 · 관심고객 등록하기";
      });
    });
  }

  /* ---------- 9. 첫 화면 이벤트 팝업 ---------- */
  var evt = $("#evtPopup");
  var evtBox = $("#evtBox");
  var EVT_HIDE_KEY = "iparkSkyforetEventHide";
  var evtLastFocus = null;

  function dayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function evtHiddenToday() {
    try { return window.localStorage.getItem(EVT_HIDE_KEY) === dayKey(); } catch (e) { return false; }
  }
  function openEvt() {
    if (!evt) return;
    evtLastFocus = document.activeElement;
    evt.hidden = false;
    evt.setAttribute("aria-hidden", "false");
    document.body.classList.add("evt-lock");
    window.requestAnimationFrame(function () { evt.classList.add("open"); });
    if (evtBox) evtBox.focus({ preventScroll: true });
  }
  function closeEvt() {
    if (!evt || !evt.classList.contains("open")) return;
    evt.classList.remove("open");
    evt.setAttribute("aria-hidden", "true");
    document.body.classList.remove("evt-lock");
    window.setTimeout(function () { evt.hidden = true; }, 280);
    if (evtLastFocus && evtLastFocus.focus) evtLastFocus.focus({ preventScroll: true });
  }
  if (evt) {
    if (!evtHiddenToday()) window.setTimeout(openEvt, 220);
    $$("[data-evt-close]").forEach(function (el) { el.addEventListener("click", closeEvt); });
    var evtToday = $("#evtToday");
    if (evtToday) evtToday.addEventListener("click", function () {
      try { window.localStorage.setItem(EVT_HIDE_KEY, dayKey()); } catch (e) {}
      closeEvt();
    });
    var evtCta = $("#evtCta");
    if (evtCta) evtCta.addEventListener("click", closeEvt);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeEvt();
    });
  }

  /* ---------- 10. 연도 표기 ---------- */
  var copy = $(".foot-copy");
  if (copy) copy.textContent = copy.textContent.replace("2026", String(new Date().getFullYear()));
})();
