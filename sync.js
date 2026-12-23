/* مزامنة النسخة التجريبية بين المحادثة وشاشة الاستقبال.
   محليًا: BroadcastChannel + localStorage (بيشتغل على نفس الجهاز/المتصفح).
   عن بعد: قناة MQTT عامة مجانية (broker.emqx.io) عشان الحجز يوصل لجهاز تاني في نفس اللحظة.
   ده بتاع الديمو بس — في التشغيل الحقيقي بيبقى سيرفر العيادة وقاعدة بياناتها. */
const Sync = (function () {
  const ROOT = "nakheel-demo/" + SYNC_TOPIC;
  const listeners = [];
  const seen = new Set();
  let live = false;
  let client = null;
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("nakheel-clinic-demo") : null;

  function keyOf(ev) { return (ev.type || "?") + ":" + ev.id; }
  function emit(ev) {
    if (ev.id) {
      const k = keyOf(ev);
      if (seen.has(k)) return;
      seen.add(k);
    }
    listeners.forEach((fn) => { try { fn(ev); } catch (e) {} });
  }
  function on(fn) { listeners.push(fn); }

  function setLive(v) {
    if (live === v) return;
    live = v;
    document.dispatchEvent(new CustomEvent("sync:status", { detail: v }));
  }

  function topicFor(ev) {
    if (ev.type === "booking") return ROOT + "/b/" + ev.id;
    if (ev.type === "cancel") return ROOT + "/b/" + ev.id;
    if (ev.type === "confirm") return ROOT + "/c/" + ev.id;
    if (ev.type === "handoff") return ROOT + "/h/" + ev.id;
    return null;
  }

  function publish(ev) {
    ev.at = ev.at || Date.now();
    if (!ev.id) ev.id = "e" + Math.random().toString(36).slice(2, 9);
    emit(ev);
    if (bc) { try { bc.postMessage(ev); } catch (e) {} }
    const topic = topicFor(ev);
    if (client && topic) {
      const payload = ev.type === "cancel" ? "" : JSON.stringify(ev);
      client.publish(topic, payload, { retain: true, qos: 0 });
    }
  }

  function handlePayload(topic, payload) {
    if (!topic || topic.indexOf(ROOT) !== 0) return;
    if (!payload) {
      const m = topic.match(/\/b\/([^/]+)$/);
      if (m) emit({ type: "cancel", id: m[1] });
      return;
    }
    let ev;
    try { ev = JSON.parse(payload); } catch (e) { return; }
    emit(ev);
  }

  function start() {
    if (bc) bc.onmessage = (m) => emit(m.data);
    if (typeof mqtt === "undefined") return;
    try {
      client = mqtt.connect("wss://broker.emqx.io:8084/mqtt", {
        clientId: "nakheel-" + Math.random().toString(16).slice(2, 10),
        connectTimeout: 8000,
        reconnectPeriod: 5000,
        keepalive: 30,
        clean: true
      });
      client.on("connect", () => {
        setLive(true);
        ["/b/#", "/c/#", "/h/#"].forEach((s) => client.subscribe(ROOT + s, { qos: 0 }));
      });
      client.on("message", (t, m) => handlePayload(t, m.toString()));
      client.on("close", () => setLive(false));
      client.on("error", () => setLive(false));
    } catch (e) { setLive(false); }
  }

  return { on, publish, start, isLive: () => live };
})();
