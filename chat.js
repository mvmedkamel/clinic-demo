/* محادثة واتساب — مساعد العيادة */
const ChatUI = (function () {
  const $ = (id) => document.getElementById(id);
  const box = $("messages"), chipsEl = $("chips"), input = $("text"), form = $("composer"), status = $("waStatus");
  const st = { step: "idle", d: {}, booked: null };
  let busy = false;

  const clock = () => {
    const d = new Date(), h = d.getHours() % 12 || 12;
    return arNum(h) + ":" + arNum(String(d.getMinutes()).padStart(2, "0")) + (d.getHours() < 12 ? " ص" : " م");
  };
  const scroll = () => requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function bubble(html, who, cls) {
    const row = document.createElement("div");
    row.className = "row " + who;
    const b = document.createElement("div");
    b.className = "bubble" + (cls ? " " + cls : "");
    b.innerHTML = html + '<span class="time">' + clock() + (who === "me" ? ' <span class="ticks">✓✓</span>' : "") + "</span>";
    row.appendChild(b); box.appendChild(row); scroll();
    return b;
  }
  function showTyping() {
    status.textContent = "بيكتب…"; status.classList.add("typing");
    const row = document.createElement("div");
    row.className = "row bot";
    row.innerHTML = '<div class="bubble typing-bubble"><i></i><i></i><i></i></div>';
    box.appendChild(row); scroll();
    return () => { status.textContent = "متصل دلوقتي"; status.classList.remove("typing"); row.remove(); };
  }
  async function say(text, ms) {
    const dur = ms ?? Math.min(1600, 380 + String(text).length * 10);
    const done = showTyping(); await wait(dur); done();
    bubble(esc(text).replace(/\n/g, "<br>"), "bot");
  }
  function divider(text) {
    const d = document.createElement("div");
    d.className = "wa-divider"; d.textContent = text;
    box.appendChild(d); scroll();
  }
  function chips(list) {
    chipsEl.innerHTML = "";
    list.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (c.primary ? " primary" : "");
      b.textContent = c.label;
      b.onclick = () => send(c.value ?? c.label);
      chipsEl.appendChild(b);
    });
    scroll();
  }

  async function sayPrices() {
    const rows = SERVICES.map((s) => `<li><span>${s.label}</span><b>${s.price}</b></li>`).join("");
    const done = showTyping(); await wait(850); done();
    bubble(`<div class="rich"><h4>الأسعار — بالجنيه</h4><ul>${rows}</ul><div class="note">تقديرية وبتتأكد بعد الكشف. الكشف ٣٠٠ جنيه، وبيتخصم من العلاج لو حجزت نفس اليوم.</div></div>`, "bot", "richbox");
    chips([{ label: "أحجز موعد", value: "أحجز", primary: true }, { label: "العنوان والمواعيد", value: "العنوان" }, { label: "سؤال تاني" }]);
  }
  async function sayAddress() {
    await say("العنوان: ٢٧ شارع جمال عبد الناصر، سموحة، الإسكندرية.\nالدور التاني، فوق صيدلية النور — فيه مكان للعربية قدام العيادة.");
    bubble(`<div class="rich"><h4>المواعيد</h4><ul><li><span>السبت – الخميس</span><b>١٠ ص – ٦ م</b></li><li><span>الجمعة</span><b>مقفول</b></li></ul><div class="note"><a href="https://www.google.com/maps/search/?api=1&query=Smouha+Alexandria" target="_blank" rel="noopener">افتح الموقع على الخريطة</a></div></div>`, "bot", "richbox");
    chips([{ label: "أحجز موعد", value: "أحجز", primary: true }, { label: "الأسعار", value: "الأسعار" }]);
  }

  /* ---------- الحجز ---------- */
  async function askService() {
    st.step = "service";
    await say("تمام، نحجز. الخدمة إيه؟");
    chips(BOOKABLE.map((s) => ({ label: s.label, value: s.label })).concat([{ label: "حاجة تانية" }]));
  }
  async function askDay() {
    st.step = "day";
    st.d.days = openDays(4);
    await say("أقرب أيام متاحة:");
    chips(st.d.days.map((d) => ({ label: shortDay(d), value: shortDay(d) })));
  }
  async function askTime() {
    st.step = "time";
    st.d.slots = freeSlots(st.d.date);
    await say("المواعيد الفاضية يوم " + dayLabel(st.d.date) + ":");
    chips(st.d.slots.map((s) => ({ label: hhmm(s), value: hhmm(s) })));
  }
  async function askName() {
    st.step = "name";
    await say("اسم حضرتك إيه؟");
    chips([]);
  }
  async function askPhone() {
    st.step = "phone";
    await say("وممكن رقم الموبايل عشان نأكد عليه؟");
  }
  async function askConfirm() {
    st.step = "confirm";
    const d = st.d;
    await say("خلاص كده:\n\n" + d.serviceLabel + "\n" + dayLabel(d.date) + " — " + hhmm(d.time) + "\nالاسم: " + d.name + "\nالموبايل: " + d.phone);
    await say("أأكد الحجز؟");
    chips([{ label: "أكد الحجز", value: "أكد", primary: true }, { label: "غيّر اليوم", value: "غيّر" }]);
  }
  async function finalize() {
    const d = st.d;
    const booking = {
      id: "bk" + Math.random().toString(36).slice(2, 9),
      name: d.name, phone: d.phone,
      service: d.serviceLabel, serviceKey: d.service,
      day: dateKey(d.date), dayLabel: dayLabel(d.date),
      time: d.time, timeLabel: hhmm(d.time)
    };
    st.booked = booking; st.step = "idle"; st.d = {};
    await say("تم الحجز ✓ الاستقبال استلم الحجز دلوقتي.");
    await say("هيوصلك تذكير هنا قبل الموعد بـ ٢٤ ساعة. لو حبيت تغيّر أو تلغي، ابعت «إلغاء».");
    Sync.publish(Object.assign({ type: "booking" }, booking));
    chips([{ label: "العنوان والمواعيد", value: "العنوان" }, { label: "الأسعار", value: "الأسعار" }, { label: "حجز تاني", value: "أحجز" }]);
  }

  const SERVICE_WORDS = {
    clean: ["تنظيف", "جير", "تلميع"],
    fill: ["حشو", "حشوه", "تسوس"],
    root: ["عصب", "جذور"],
    ortho: ["تقويم", "تقويم اسنان"],
    white: ["تبييض", "تبيض"],
    implant: ["زرع", "زرعه", "امبلانت", "implant"],
    crown: ["تركيبه", "تلبيسه", "زيركون"],
    extract: ["خلع", "اشيل ضرس"],
    kids: ["اطفال", "طفل", "بنتي", "ابني", "لبني"],
    xray: ["اشعه", "بانوراما"],
    exam: ["كشف", "استشاره", "فحص"]
  };
  function findService(t) {
    for (const key in SERVICE_WORDS) {
      if (SERVICE_WORDS[key].some((w) => t.includes(w))) {
        const s = serviceByKey(key);
        return { key, label: key === "exam" ? "كشف واستشارة" : s.label };
      }
    }
    if (t.includes("تقويم")) return { key: "ortho", label: "استشارة تقويم" };
    return null;
  }
  function matchDay(t, days) {
    for (let i = 0; i < days.length; i++) {
      const dd = days[i];
      if (t.includes(AR_DAYS[dd.getDay()]) || t.includes(arNum(dd.getDate())) || t.includes(String(dd.getDate()))) return i;
    }
    return -1;
  }
  function matchSlot(t, slots) {
    for (const s of slots) {
      const lbl = norm(hhmm(s));
      const h = String(+s.split(":")[0]);
      if (t.includes(lbl) || t.includes(h) || t.includes(arNum(h))) return s;
    }
    return null;
  }

  async function stepHandler(t, raw) {
    const d = st.d;
    if (st.step === "service") {
      const svc = findService(t);
      if (svc) { d.service = svc.key; d.serviceLabel = svc.label; return askDay(); }
      st.step = "idle";
      return intents(t, raw, true);
    }
    if (st.step === "day") {
      const i = matchDay(t, d.days || []);
      if (i >= 0) { d.date = d.days[i]; return askTime(); }
      if (t.includes("جمعه")) return say("الجمعة إحنا مقفولين. تحب يوم تاني؟");
      return askDay();
    }
    if (st.step === "time") {
      const s = matchSlot(t, d.slots || []);
      if (s) { d.time = s; return askName(); }
      return askTime();
    }
    if (st.step === "name") {
      const name = raw.trim().replace(/^(انا|أنا|اسمي|إسمي)\s+/, "").trim();
      if (name.length < 2) return say("معلش، اكتب الاسم تاني من فضلك.");
      d.name = name; return askPhone();
    }
    if (st.step === "phone") {
      const digits = (raw.match(/[0-9٠-٩]/g) || []).map((c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c) >= 0 ? "٠١٢٣٤٥٦٧٨٩".indexOf(c) : +c).join("").replace(/^20/, "0");
      if (!/^01[0125][0-9]{8}$/.test(digits)) return say("الرقم شكله ناقص. اكتبه كده: 01xxxxxxxxx");
      d.phone = digits; return askConfirm();
    }
    if (st.step === "confirm") {
      if (t.includes("اكد") || t.includes("تمام") || t.includes("ايوه") || t.includes("ماشي")) return finalize();
      if (t.includes("غير") || t.includes("تعديل")) { st.step = "day"; return askDay(); }
      return say("أأكد الحجز ولا نغيّر اليوم؟");
    }
    st.step = "idle";
    return intents(t, raw, true);
  }

  /* ---------- الردود العامة ---------- */
  async function intents(t, raw, fromStep) {
    if (t.includes("الغاء") || t.includes("الغي")) {
      if (st.booked) {
        const b = st.booked; st.booked = null;
        Sync.publish({ type: "cancel", id: b.id });
        await say("تم إلغاء حجز " + b.dayLabel + " الساعة " + b.timeLabel + ". لو حبيت تحجز تاني أنا موجود.");
      } else {
        await say("مفيش حجز مسجل عندي على الرقم ده. لو عايز تحجز، اكتب «أحجز».");
      }
      return;
    }
    if (t.includes("سعر") || t.includes("اسعار") || t.includes("بكام") || t.includes("كام") || t.includes("تكلفه") || t.includes("تمن")) {
      const svc = findService(t);
      if (svc && !(svc.key === "exam" && t.includes("استشار"))) {
        const s = serviceByKey(svc.key);
        await say(svc.label + ": " + s.price + " جنيه.\n" + s.note + ".");
        chips([{ label: "أحجز " + svc.label, value: svc.label, primary: true }, { label: "باقي الأسعار", value: "الأسعار" }]);
        return;
      }
      return sayPrices();
    }
    if (t.includes("عنوان") || t.includes("فين") || t.includes("مكان") || t.includes("فرع") || t.includes("لوكيشن") || t.includes("اوصل")) return sayAddress();
    if (t.includes("مواعيد") || t.includes("بتفتح") || t.includes("بتقفل") || t.includes("ساعات") || t.includes("فاتح") || t.includes("جمعه")) return sayAddress();
    if (t.includes("احجز") || t.includes("حجز") || t.includes("ميعاد") || t.includes("موعد")) {
      const svc = findService(t);
      if (svc) { st.d = { service: svc.key, serviceLabel: svc.label }; return askDay(); }
      return askService();
    }
    if (t.includes("وجع") || t.includes("الم") || t.includes("بيوجع") || t.includes("مورم") || t.includes("نزيف") || t.includes("كسر")) {
      await say("لو في ألم قوي أو تورم أو نزيف، محتاج تشوفنا بسرعة. أقرب ميعاد فاضي عندي بكرة.");
      await say("لو الألم مش محتمل دلوقتي، روح أقرب طوارئ أسنان. لو ممكن تستنى للصبح، احجز بكرة وأنا هجهزلك موعد بدري.");
      st.d = { service: "exam", serviceLabel: "كشف — ألم" };
      return askDay();
    }
    if (t.includes("تامين") || t.includes("شركه")) {
      await say("مش متعاقدين مع شركات تأمين حاليًا، بس بنطلع فاتورة مفصّلة تقدر تقدمها لشركتك.");
      return chips([{ label: "أحجز موعد", value: "أحجز", primary: true }, { label: "الأسعار", value: "الأسعار" }]);
    }
    if (t.includes("فيزا") || t.includes("كاش") || t.includes("دفع") || t.includes("انستاباي") || t.includes("تقسيط") || t.includes("فودافون")) {
      await say("الدفع كاش أو فيزا/ماستركارد أو إنستاباي.\nالتقويم والزرع بنقسمهم على دفعات.");
      return chips([{ label: "أحجز موعد", value: "أحجز", primary: true }]);
    }
    if (t.includes("دكتور") || t.includes("دكتوره") || t.includes("مين بيعالج")) {
      await say("العيادة بتاعت " + CLINIC.doctor + "، أخصائية علاج جذور وتجميل أسنان.\nفي دكتور أطفال معاها يومين في الأسبوع.");
      return chips([{ label: "أحجز موعد", value: "أحجز", primary: true }, { label: "الأسعار", value: "الأسعار" }]);
    }
    if (t.includes("اطفال") || t.includes("طفل") || t.includes("ابني") || t.includes("بنتي")) {
      await say("بنستقبل أطفال من ٤ سنين. الحشو اللبني ٦٠٠ جنيه، والكشف ٣٠٠.");
      return chips([{ label: "أحجز للأطفال", value: "أحجز", primary: true }]);
    }
    if (t.includes("شكرا") || t.includes("متشكر") || t.includes("تسلم")) {
      await say("العفو. لو احتجت أي حاجة أنا هنا.");
      return chips([{ label: "أحجز موعد", value: "أحجز" }, { label: "الأسعار", value: "الأسعار" }]);
    }
    if (t.includes("السلام") || t.includes("اهلا") || t.includes("هاي") || t.includes("صباح") || t.includes("مساء") || t.includes("ازيك")) {
      await say("أهلاً بيك. تحب أحجزلك موعد ولا تعرف الأسعار الأول؟");
      return chips([{ label: "أحجز موعد", value: "أحجز", primary: true }, { label: "الأسعار", value: "الأسعار" }]);
    }
    if (t.includes("حد يرد") || t.includes("موظف") || t.includes("استقبال") || t.includes("اكلم")) {
      Sync.publish({ type: "handoff", text: raw.slice(0, 140) });
      await say("بعت رسالتك للاستقبال وهيترد عليك في أقرب وقت. لو مستعجل، اتصل بالعيادة على " + CLINIC.phonePretty + ".");
      return chips([{ label: "أحجز موعد", value: "أحجز", primary: true }]);
    }
    await say("معلش مش متأكد إني فهمت. أقدر أساعدك في:");
    return chips([
      { label: "أحجز موعد", value: "أحجز", primary: true },
      { label: "الأسعار", value: "الأسعار" },
      { label: "العنوان والمواعيد", value: "العنوان" },
      { label: "عندي وجع", value: "عندي وجع" }
    ]);
  }

  async function handle(raw) {
    const t = norm(raw);
    if (st.step !== "idle") return stepHandler(t, raw);
    return intents(t, raw, false);
  }

  const queue = [];
  async function send(text) {
    const t = (text || "").trim();
    if (!t) return;
    chipsEl.innerHTML = "";
    bubble(esc(t).replace(/\n/g, "<br>"), "me");
    input.value = "";
    queue.push(t);
    if (busy) return;
    busy = true;
    while (queue.length) {
      const next = queue.shift();
      try { await handle(next); } catch (e) { console.error(e); }
    }
    busy = false;
    input.focus();
  }

  form.addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { /* noop */ }
  });

  Sync.on((ev) => {
    if (ev.type === "confirm" && st.booked && ev.id === st.booked.id) {
      say("الاستقبال أكد حجزك ✓ لو حصل أي تغيير هنبلغك هنا.", 700);
    }
  });

  async function greet() {
    await wait(400);
    divider("النهاردة");
    await say("أهلاً بيك في عيادة النخيل للأسنان.\nمعاك مساعد العيادة — برد عليك في أي وقت، حتى بعد ما نقفل.");
    await say("تحب أساعدك في إيه؟");
    chips([
      { label: "أحجز موعد", value: "أحجز", primary: true },
      { label: "الأسعار", value: "الأسعار" },
      { label: "العنوان والمواعيد", value: "العنوان" },
      { label: "عندي وجع", value: "عندي وجع" }
    ]);
  }

  return { greet, send };
})();
