/*
  리깅 커미션 상세페이지 - 아트머그 페이지용 스크립트
  - iframe 높이를 내용에 맞춰 늘려서 스크롤바를 하나로 만들어요.
  - 아트머그의 '내용 더 보기' 접힘을 풀어요.
  - 메뉴가 화면 위로 지나가면 같은 메뉴를 위쪽에 고정해서 보여 줘요.
*/
(function () {
  if (window.__rigCommissionParent) return;
  window.__rigCommissionParent = true;

  // 이 파일이 올라간 폴더를 페이지 주소로 써요. 저장소 이름이 달라도 고칠 필요가 없어요.
  var me = document.currentScript && document.currentScript.src ? new URL(".", document.currentScript.src) : new URL("https://hwibi.github.io/rigging/");
  var CHILD_ORIGIN = me.origin, CHILD_PATH = me.pathname, MIN_HEIGHT = 600;
  var layout = null, bar = null, buttons = [];

  function findFrame() {
    var frames = document.getElementsByTagName("iframe");
    for (var i = 0; i < frames.length; i++) {
      if ((frames[i].getAttribute("src") || "").indexOf(CHILD_ORIGIN + CHILD_PATH) === 0) {
        // 영상 소리와 크게 보기를 쓸 수 있게 허용해요. 허용은 다시 불러와야 적용돼서 한 번만 새로 불러와요
        if (!/autoplay/.test(frames[i].getAttribute("allow") || "")) {
          frames[i].setAttribute("allow", "autoplay; fullscreen; clipboard-write");
          frames[i].setAttribute("allowfullscreen", "");
          frames[i].src = frames[i].src;
        }
        return frames[i];
      }
    }
    return null;
  }

  function addStyle() {
    if (document.getElementById("rig-commission-style")) return;
    var st = document.createElement("style");
    st.id = "rig-commission-style";
    st.textContent =
      // 아트머그 '내용 더 보기' 접힘 풀기
      ".detailinfo,.detailinfo.showstep1,.detailinfo .showcontent{max-height:none!important;overflow:visible!important}" +
      ".detailinfo .btn_open_btn,.detailinfo .btn_open,.detailinfo .btn_close{display:none!important}" +
      // 고정 메뉴
      ".rgc-bar{position:fixed;top:0;z-index:2147483000;box-sizing:border-box;padding:8px 20px;background:var(--rgc-bg,#DBD0F4);" +
      "visibility:hidden;opacity:0;transform:translateY(-100%);transition:opacity .18s ease,transform .18s ease,visibility 0s .18s;" +
      "font-family:'NanumSquareRound','Apple SD Gothic Neo','Malgun Gothic',sans-serif}" +
      ".rgc-bar.rgc-on{visibility:visible;opacity:1;transform:none;transition:opacity .18s ease,transform .18s ease}" +
      ".rgc-bar ul{display:flex;gap:4px;max-width:1120px;margin:0 auto;padding:0;list-style:none}" +
      ".rgc-bar li{margin:0;padding:0;list-style:none}" +
      ".rgc-bar button{margin:0;padding:9px 16px;border:0;border-radius:13px;background:none;font:inherit;font-size:15px;font-weight:700;line-height:1.6;color:var(--rgc-ink,#2C2148);white-space:nowrap;cursor:pointer}" +
      ".rgc-bar button:hover{background:rgba(255,255,255,.35)}" +
      ".rgc-bar button[aria-current='true']{background:var(--rgc-on,#FBFAFF);color:var(--rgc-deep,#6A50BD)}" +
      ".rgc-bar button:focus-visible{outline:3px solid var(--rgc-deep,#6A50BD);outline-offset:-3px}" +
      "@media (max-width:760px){.rgc-bar{padding:6px 8px}.rgc-bar ul{display:grid;grid-template-columns:repeat(4,1fr)}.rgc-bar button{width:100%;padding:7px 2px;font-size:14px}}" +
      "@media (prefers-reduced-motion:reduce){.rgc-bar,.rgc-bar.rgc-on{transition:none}}";
    (document.head || document.documentElement).appendChild(st);
  }

  function unfold() {
    addStyle();
    var d = document.querySelector(".detailinfo");
    if (d) d.classList.remove("showstep1");
  }

  function send(msg) {
    var f = findFrame();
    msg.source = "rig-commission-parent";
    if (f && f.contentWindow) f.contentWindow.postMessage(msg, CHILD_ORIGIN);
  }

  function buildBar() {
    if (!layout || !layout.names.length) return;
    if (bar && bar.getAttribute("data-key") === layout.names.join("|")) return;
    if (bar) bar.remove();
    bar = document.createElement("nav");
    bar.className = "rgc-bar";
    bar.setAttribute("data-key", layout.names.join("|"));
    bar.setAttribute("aria-label", "메뉴");
    var ul = document.createElement("ul");
    buttons = layout.names.map(function (name, i) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.addEventListener("click", function () { send({ type: "select", i: i }); });
      li.appendChild(b); ul.appendChild(li);
      return b;
    });
    bar.appendChild(ul);
    document.body.appendChild(bar);
  }

  // 엑셀 ‘색상’ 탭의 색을 고정 메뉴에도 써요
  function paint(c) {
    if (!bar || !c) return;
    ["bg", "ink", "on", "deep"].forEach(function (k) { if (/^#[0-9a-f]{6}$/i.test(c[k] || "")) bar.style.setProperty("--rgc-" + k, c[k]); });
  }

  function update() {
    var f = findFrame();
    if (!f) return;
    var r = f.getBoundingClientRect();
    send({ type: "viewport", iframeTop: r.top, viewportHeight: window.innerHeight });
    if (!bar || !layout) return;
    bar.classList.toggle("rgc-on", r.top + layout.menuBottom <= 0 && r.top + layout.winBottom > 160);
    bar.style.left = r.left + "px";
    bar.style.width = r.width + "px";
    buttons.forEach(function (b, i) {
      if (i === layout.active) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== CHILD_ORIGIN) return;
    var f = findFrame(), d = e.data;
    if (!f || e.source !== f.contentWindow || !d || d.source !== "rig-commission") return;

    if (d.type === "height") {
      var h = Math.max(MIN_HEIGHT, Math.ceil(Number(d.height) || 0));
      if (Math.abs((parseInt(f.style.height, 10) || 0) - h) < 2) return;
      f.style.height = h + "px";
      f.setAttribute("height", h);
      f.setAttribute("scrolling", "no");
      f.style.display = "block";
      f.style.width = "100%";
      f.style.border = "0";
      update();
    }
    if (d.type === "layout" && d.names && d.names.length) {
      layout = {
        active: Number(d.active) || 0, menuBottom: Number(d.menuBottom) || 0, winBottom: Number(d.winBottom) || 0,
        names: d.names.slice(0, 12).map(function (n) { return String(n).slice(0, 20); })
      };
      buildBar();
      paint(d.colors);
      update();
    }
    if (d.type === "scrollTo") {
      var y = window.pageYOffset + f.getBoundingClientRect().top + (Number(d.top) || 0) - 10;
      var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: Math.max(0, y), behavior: calm ? "auto" : "smooth" });
    }
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  function start() {
    if (!document.body) return;
    unfold();
    update();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  [300, 1000, 2500].forEach(function (t) { setTimeout(start, t); });
})();
