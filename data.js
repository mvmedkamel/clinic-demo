/* بيانات النسخة التجريبية — عيادة النخيل للأسنان (عيادة خيالية) */
const CLINIC = {
  name: "عيادة النخيل للأسنان",
  doctor: "د. مروة سليم",
  address: "٢٧ شارع جمال عبد الناصر، سموحة، الإسكندرية — الدور التاني، فوق صيدلية النور",
  phone: "034255570",
  phonePretty: "03 4255 5570",
  hours: "السبت للخميس: ١٠ الصبح – ٦ المغرب\nالجمعة: مقفول",
  closedDay: 5 /* Friday (JS: 5 = الجمعة) */,
  mapQuery: "Smouha, Alexandria, Egypt"
};

const SERVICES = [
  { key: "exam",  label: "كشف واستشارة",        price: "٣٠٠",    note: "بيتخصم من تكلفة العلاج لو حجزت في نفس الزيارة" },
  { key: "clean", label: "تنظيف الجير والتلميع",  price: "١٬٢٠٠",  note: "الجلسة ٤٠ دقيقة" },
  { key: "fill",  label: "حشو تجميلي (كومبوزيت)", price: "٩٠٠",   note: "للضرس الواحد" },
  { key: "root",  label: "حشو عصب (علاج جذور)",   price: "٣٬٥٠٠",  note: "بيختلف حسب عدد الجذور" },
  { key: "white", label: "تبييض في العيادة",      price: "٤٬٥٠٠",  note: "جلسة واحدة، النتيجة بتظهر فورًا" },
  { key: "ortho", label: "تقويم أسنان",           price: "١٨٬٠٠٠", note: "شامل المتابعة الشهرية لمدة سنة ونص" },
  { key: "implant", label: "زرع سن (إمبلانت)",    price: "١٥٬٠٠٠", note: "الزرعة السويسرية، من غير التركيبة" },
  { key: "crown", label: "تركيبة زيركون",         price: "٤٬٠٠٠",  note: "للسن الواحد" },
  { key: "extract", label: "خلع بسيط",            price: "٧٠٠",    note: "خلع ضرس عقل بيبدأ من ٢٬٥٠٠" },
  { key: "kids",  label: "أسنان أطفال",           price: "٦٠٠",    note: "بنستقبل من ٤ سنين" },
  { key: "xray",  label: "أشعة بانوراما",         price: "٤٠٠",    note: "بتتعمل في العيادة" }
];

const BOOKABLE = [
  { key: "exam",  label: "كشف واستشارة" },
  { key: "clean", label: "تنظيف الجير" },
  { key: "fill",  label: "حشو تجريبي" },
  { key: "ortho", label: "استشارة تقويم" }
];

const SLOTS = ["10:00", "11:30", "13:00", "14:30", "16:00", "17:30"];

const AR_DAYS = ["الأحد", "الاتنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

function arNum(n) {
  return String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
}
function hhmm(t) {
  const [h, m] = t.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return arNum(h12) + ":" + (m ? arNum(String(m).padStart(2, "0")) : "٠٠") + (h < 12 ? " ص" : " م");
}
function dayLabel(d) {
  return AR_DAYS[d.getDay()] + " " + arNum(d.getDate()) + " " + AR_MONTHS[d.getMonth()];
}
function shortDay(d) {
  return AR_DAYS[d.getDay()] + " " + arNum(d.getDate()) + "/" + arNum(d.getMonth() + 1);
}
function dateKey(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
/* الأيام المتاحة للحجز: بكرة وطالع، مع تخطي الجمعة */
function openDays(count) {
  const out = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  while (out.length < count) {
    if (d.getDay() !== CLINIC.closedDay) out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}
/* مواعيد فاضية بشكل ثابت لكل يوم (عشان تبان حقيقية ومتتغيرش كل ثانية) */
function freeSlots(d) {
  const seed = d.getDate() + d.getMonth() * 31;
  return SLOTS.filter((_, i) => (seed + i * 7) % 3 !== 0);
}
function norm(s) {
  return (s || "")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
function serviceByKey(k) {
  return SERVICES.find((s) => s.key === k) || SERVICES[0];
}
function priceOf(k) {
  const s = serviceByKey(k);
  return s.price + " جنيه";
}
/* قناة المزامنة بين المحادثة وشاشة الاستقبال (خدمة مجانية عامة للنسخة التجريبية) */
const SYNC_TOPIC = "nakheel-clinic-9f2x7c4m";
