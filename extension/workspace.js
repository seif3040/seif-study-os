(() => {
  const id = "seif-study-pdf-workspace";
  const previous = document.getElementById(id);
  if (previous) { previous.scrollIntoView({ block: "nearest" }); return; }
  const host = document.createElement("div");
  host.id = id;
  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = ":host{all:initial;position:fixed;left:0;top:0;width:50vw;height:100vh;z-index:2147483647;background:#10201a;color:#fff;direction:rtl;display:flex;flex-direction:column;font:14px Arial}header{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px;background:#182b22}button{cursor:pointer;border:1px solid #506454;border-radius:7px;padding:7px 10px;background:#bff56b;color:#152319;font:inherit}iframe{width:100%;flex:1;min-height:0;border:0;background:white}small{font-size:11px;padding:4px 8px}";
  const header = document.createElement("header");
  const title = document.createElement("b"); title.textContent = "مساحة المذاكرة";
  const full = document.createElement("button"); full.textContent = "ملء الشاشة · الفيديو والـPDF";
  const close = document.createElement("button"); close.textContent = "إغلاق مساحة PDF";
  const frame = document.createElement("iframe"); frame.title = "ملزمة المذاكرة المحلية";
  frame.src = chrome.runtime.getURL("pdf-workspace.html");
  const help = document.createElement("small");
  help.textContent = "لو المنصة منعت العرض الداخلي، افتح الـPDF من لوحة الإضافة.";
  header.append(title, full, close);
  shadow.append(style, header, frame, help);
  const layout = document.createElement("style");
  layout.textContent = "html.seif-pdf-layout>body{box-sizing:border-box!important;width:50vw!important;max-width:50vw!important;min-width:0!important;margin-left:50vw!important;margin-right:0!important}";
  document.documentElement.append(layout, host);
  document.documentElement.classList.add("seif-pdf-layout");
  let fullscreenRequested = false;
  const fullscreenChange = () => {
    full.textContent = document.fullscreenElement === document.documentElement ? "خروج من ملء الشاشة" : "ملء الشاشة · الفيديو والـPDF";
  };
  document.addEventListener("fullscreenchange", fullscreenChange);
  full.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else { await document.documentElement.requestFullscreen(); fullscreenRequested = true; }
    } catch { help.textContent = "المتصفح منع ملء الشاشة. استخدم F11 لتكبير نافذة المتصفح."; }
  });
  close.addEventListener("click", async () => {
    if (fullscreenRequested && document.fullscreenElement === document.documentElement) await document.exitFullscreen().catch(() => {});
    document.removeEventListener("fullscreenchange", fullscreenChange);
    document.documentElement.classList.remove("seif-pdf-layout");
    layout.remove(); host.remove();
  });
})();