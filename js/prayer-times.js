// ============================================================================
// ملف: js/prayer-times.js
// الوظيفة: جلب مواقيت الصلاة اليومية حسب المدينة المختارة من AlAdhan API،
// عرض الصلوات الخمس، حساب الصلاة القادمة والوقت المتبقي لها، وتحديث العد التنازلي كل دقيقة.
// ============================================================================

// قائمة المدن المتاحة مع الدولة التابعة لها (مطلوبة في رابط الـ API)
const cities = {
  Cairo: 'Egypt',
  Alexandria: 'Egypt',
  Giza: 'Egypt',
  Mansoura: 'Egypt',
  Aswan: 'Egypt'
};

// جلب عناصر الواجهة (قائمة اختيار المدينة، حاوية المواقيت، رسالة الحالة، والعد التنازلي)
const citySelect = document.querySelector('#city');
const timingsBox = document.querySelector('#timings');
const statusBox = document.querySelector('#status');
const countdownBox = document.querySelector('#countdown');

// كائن سيحتفظ بمواقيت الصلاة الحالية بعد جلبها من الـ API لاستخدامها في العد التنازلي
let prayerTimes = {};

// تعبئة قائمة الاختيار (<select>) بالمدن الموجودة في كائن cities
Object.keys(cities).forEach(city => citySelect.add(new Option(city, city)));

// تحديد المدينة المختارة مسبقاً من localStorage (أو القاهرة كخيار افتراضي)
citySelect.value = readStorage('wirdan_city', 'Cairo');

/**
 * تنظيف نص الوقت القادم من الـ API بإزالة أي إضافات مثل التوقيت الصيفي أو المنطقة الزمنية
 * (مثلاً: '04:35 (EET)' تصبح '04:35').
 *
 * @param {string} value - نص الوقت من الـ API.
 * @returns {string} الوقت بصيغة HH:MM فقط.
 */
function cleanTime(value) {
  return value.split(' ')[0];
}

/**
 * تحويل الوقت من صيغة 'HH:MM' إلى إجمالي الدقائق منذ منتصف الليل
 * لتسهيل المقارنة وطرح الأوقات.
 *
 * @param {string} time - الوقت بصيغة 'HH:MM'.
 * @returns {number} عدد الدقائق منذ الساعة 00:00.
 */
function toMinutes(time) {
  const [h, m] = cleanTime(time).split(':').map(Number);
  return h * 60 + m;
}

/**
 * رسم بطاقات الصلوات الخمس داخل الصفحة بناءً على كائن المواقيت.
 *
 * @param {Object} timings - كائن المواقيت القادم من الـ API.
 */
function renderTimings(timings) {
  // ربط أسماء الصلوات بالإنجليزية (كما تأتي من الـ API) بأسمائها بالعربية للعرض
  const names = {
    Fajr: 'الفجر',
    Dhuhr: 'الظهر',
    Asr: 'العصر',
    Maghrib: 'المغرب',
    Isha: 'العشاء'
  };

  // بناء كود HTML لكل صلاة ودمجه ثم وضعه داخل timingsBox
  timingsBox.innerHTML = Object.keys(names)
    .map(key => `<article class="card prayer" data-prayer="${key}"><p>${names[key]}</p><strong>${cleanTime(timings[key])}</strong></article>`)
    .join('');
}

/**
 * تحديد الصلاة القادمة، حساب الوقت المتبقي عليها بالساعات والدقائق،
 * وتمييز بطاقتها بكلاس 'active'.
 */
function updateCountdown() {
  // الترتيب الزمني للصلوات الخمس خلال اليوم
  const ordered = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

  // لو المواقيت لسه متحملتش نخرج فوراً لتجنب الأخطاء
  if (!prayerTimes.Fajr) return;

  // حساب الوقت الحالي بالدقائق منذ منتصف الليل
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();

  // البحث عن أول صلاة وقتها أكبر من الوقت الحالي؛
  // لو عدى وقت العشاء (مفيش صلاة باقية النهاردة) تبقى الصلاة القادمة هي فجر بكرة ('Fajr')
  let next = ordered.find(name => toMinutes(prayerTimes[name]) > minutes) || 'Fajr';

  // حساب الفرق بالدقائق بين وقت الصلاة القادمة والوقت الحالي
  let diff = toMinutes(prayerTimes[next]) - minutes;

  // لو الفرق صفر أو سالب (في حالة انتظار فجر اليوم التالي) نضيف 1440 دقيقة (24 ساعة)
  if (diff <= 0) diff += 1440;

  // تمييز بطاقة الصلاة القادمة وإزالة التمييز عن الباقي
  document.querySelectorAll('.prayer').forEach(item => {
    item.classList.toggle('active', item.dataset.prayer === next);
  });

  // عرض اسم الصلاة القادمة ووقتها والمدة المتبقية بالساعات والدقائق
  countdownBox.innerHTML = `الصلاة القادمة: <strong>${next === 'Fajr' ? 'الفجر' : { Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' }[next]} — ${cleanTime(prayerTimes[next])}</strong>متبقي تقريبًا ${Math.floor(diff / 60)} ساعة و${diff % 60} دقيقة`;
}

/**
 * جلب مواقيت الصلاة للمدينة المختارة من AlAdhan API وتحديث الواجهة.
 */
async function loadTimings() {
  const city = citySelect.value;

  // حفظ المدينة المختارة في localStorage لاستخدامها في الصفحة الرئيسية أو عند العودة
  writeStorage('wirdan_city', city);

  // إظهار رسالة جارٍ التحميل وإعادة تعيين كلاس الحالة (لإزالة كلاس error لو كان موجوداً)
  statusBox.textContent = 'جارٍ تحميل مواقيت اليوم…';
  statusBox.className = 'status';

  try {
    // method=5 تشير إلى طريقة حساب الهيئة المصرية العامة للمساحة
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${cities[city]}&method=5`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Request failed');

    // حفظ المواقيت في المتغير العام ثم رسمها وتحديث العد التنازلي
    prayerTimes = (await response.json()).data.timings;
    renderTimings(prayerTimes);
    updateCountdown();

    statusBox.textContent = 'تم تحديث مواقيت اليوم.';
  } catch {
    // في حالة فشل الاتصال أو وجود مشكلة في الاستجابة
    statusBox.textContent = 'تعذر تحميل المواقيت الآن. حاول مرة أخرى.';
    statusBox.className = 'status error';
  }
}

// عند الضغط على زر التحديث (#update-city) نجلب مواقيت المدينة المختارة
document.querySelector('#update-city').addEventListener('click', loadTimings);

// تحميل المواقيت فور فتح الصفحة، ثم تحديث العد التنازلي تلقائياً كل دقيقة (60000 مللي ثانية)
loadTimings();
setInterval(updateCountdown, 60000);
