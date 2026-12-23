/* شاشة الاستقبال — الحجوزات بتوصل هنا لحظة الحجز */
const Reception = (function () {
  const $ = (id) => document.getElementById(id);
  const listEl = $("deskList"), statsEl = $("deskStats"), liveEl = $("liveBadge");
  const KEY = "nakheel.bookings.v1";
  let items = load();
  let freshId = null;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} }

  function add(b) {
    if (items.some((x) => x.id === b.id)) return;
    items.push(b);
    freshId = b.id;
    save(); render();
    setTimeout(() => { freshId = null; render(); }, 4000);
  }
  function patch(id, fields) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    Object.assign(it, fields); save(); render();
  }

  function render() {
    const bookings = items.filter((x) => x.type === "booking" || x.service).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
    const today = dateKey(new Date());
    const todays = bookings;
    const confirmed = bookings.filter((b) => b.confirmed).length;
    const msgs = items.filter((x) => x.type === "handoff").length;

    statsEl.innerHTML =
      "<div><span>كل الحجوزات</span><b>" + todays.length + "</b></div>" +
      "<div><span>مؤكدة</span><b>" + confirmed + "</b></div>" +
      "<div><span>رسايل محتاجة رد</span><b>" + msgs + "</b></div>";

    if (!items.length) {
      listEl.innerHTML = '<div class="desk-empty"><svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M8 3v3M16 3v3M3 10h18M9 15h6"/></svg>' +
        "مفيش حجوزات لسه.<br>افتح المحادثة، احجز موعد، وهتلاقيه هنا في نفس اللحظة.</div>";
      return;
    }

    const order = { booking: 0, handoff: 1 };
    const sorted = items.slice().sort((a, b) => {
      const t = (order[a.type] ?? 0) - (order[b.type] ?? 0);
      if (t) return t;
      if (a.type === "handoff") return (b.at || 0) - (a.at || 0);
      return (a.day + a.time).localeCompare(b.day + b.time);
    });

    listEl.innerHTML = "";
    sorted.forEach((it) => {
      const el = document.createElement("div");
      el.className = "appt" + (it.id === freshId ? " fresh" : "");
      if (it.type === "handoff") {
        el.innerHTML =
          '<div class="appt-time" style="background:#fdf1e7"><b style="color:#b3703c;font-size:12px">رسالة</b><span>واتساب</span></div>' +
          '<div class="appt-main"><div class="appt-name">محتاج رد من الاستقبال <em>جديد</em></div>' +
          '<div class="appt-meta">' + escapeHtml(it.text || "") + "</div></div>";
      } else {
        const isToday = it.day === dateKey(new Date());
        el.innerHTML =
          '<div class="appt-time"><b>' + escapeHtml(it.timeLabel || hhmm(it.time)) + "</b><span>" +
          (isToday ? "النهاردة" : escapeHtml((it.dayLabel || "").split(" ")[0])) + "</span></div>" +
          '<div class="appt-main">' +
          '<div class="appt-name">' + escapeHtml(it.name) + (it.confirmed ? "" : " <em>جديد</em>") + "</div>" +
          '<div class="appt-meta">' + escapeHtml(it.service) + " · " + escapeHtml(it.dayLabel || it.day) +
          "<br><a href=\"tel:" + escapeHtml(it.phone) + "\">" + escapeHtml(it.phone) + "</a></div>" +
          '<div class="appt-actions">' +
          (it.confirmed
            ? '<button disabled>مؤكد ✓</button>'
            : '<button class="solid" data-confirm="' + escapeHtml(it.id) + '">تأكيد الحجز</button>') +
          '<button data-call="' + escapeHtml(it.phone) + '">اتصال</button>' +
          "</div></div>";
      }
      listEl.appendChild(el);
    });

    listEl.querySelectorAll("[data-confirm]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-confirm");
        patch(id, { confirmed: true });
        Sync.publish({ type: "confirm", id });
      };
    });
    listEl.querySelectorAll("[data-call]").forEach((btn) => {
      btn.onclick = () => { window.location.href = "tel:" + btn.getAttribute("data-call"); };
    });
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  Sync.on((ev) => {
    if (ev.type === "booking") add(ev);
    else if (ev.type === "handoff") add({ id: "h" + Date.now(), type: "handoff", text: ev.text, at: ev.at });
    else if (ev.type === "confirm") patch(ev.id, { confirmed: true });
    else if (ev.type === "cancel") {
      const i = items.findIndex((x) => x.id === ev.id);
      if (i >= 0) { items.splice(i, 1); save(); render(); }
    }
  });

  document.addEventListener("sync:status", (e) => {
    liveEl.classList.toggle("offline", !e.detail);
    liveEl.querySelector("span").textContent = e.detail ? "متصل" : "مش متصل";
  });

  render();
  return { render };
})();
