// ============================================================================
// ملف: js/prayer-times.js
// الوظيفة: جلب مواقيت الصلاة اليومية حسب المدينة المختارة من AlAdhan API،
// عرض الصلوات الخمس، حساب الصلاة القادمة والوقت المتبقي لها، وتحديث العد التنازلي كل دقيقة.
// ============================================================================

// 1. البيانات الثابتة (المدن المتاحة وأسماء الصلوات بالعربية)
const cities = {
  Cairo: 'Egypt',
  Alexandria: 'Egypt',
  Giza: 'Egypt',
  Mansoura: 'Egypt',
  Aswan: 'Egypt'
};

// ربط اسم كل صلاة (كما يأتي من الـ API) باسمها بالعربية وبنفس ترتيبها في اليوم
const prayerNames = {
  Fajr: 'الفجر',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء'
};

// مصفوفة بترتيب الصلوات الخمس: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
const prayerOrder = Object.keys(prayerNames);

// 2. جلب عناصر الصفحة (DOM Elements)
const cityDropdown = document.querySelector('#city');
const updateCityButton = document.querySelector('#update-city');
const statusMessage = document.querySelector('#status');
const countdownContainer = document.querySelector('#countdown');
const timingsContainer = document.querySelector('#timings');

// متغير لحفظ مواقيت اليوم بعد جلبها من الـ API
let todayTimings = {};

// 3. تجهيز قائمة اختيار المدينة عند فتح الصفحة
for (const cityName of Object.keys(cities)) {
  cityDropdown.add(new Option(cityName, cityName));
}
// اختيار المدينة المحفوظة مسبقاً (أو القاهرة كافتراضي)
cityDropdown.value = readStorage('wirdan_city', 'Cairo');

// ============================================================================
// دوال مساعدة لتنسيق وحساب الوقت
// ============================================================================

/**
 * تنظيف الوقت القادم من الـ API (مثلاً '04:35 (EET)' تصبح '04:35').
 */
function formatTime(rawTime) {
  return rawTime.split(' ')[0];
}

/**
 * تحويل الوقت من 'HH:MM' إلى إجمالي الدقائق منذ منتصف الليل لتسهيل المقارنة والطرح.
 */
function convertToMinutes(timeText) {
  const cleanText = formatTime(timeText);
  const parts = cleanText.split(':');
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);

  return hours * 60 + minutes;
}

// ============================================================================
// دوال عرض المواقيت وحساب الصلاة القادمة
// ============================================================================

/**
 * رسم بطاقات الصلوات الخمس داخل الصفحة.
 */
function displayPrayerCards(timings) {
  let cardsHtml = '';

  for (const prayerKey of prayerOrder) {
    const arabicName = prayerNames[prayerKey];
    const prayerTime = formatTime(timings[prayerKey]);

    cardsHtml += `
      <article class="card prayer" data-prayer="${prayerKey}">
        <p>${arabicName}</p>
        <strong>${prayerTime}</strong>
      </article>
    `;
  }

  timingsContainer.innerHTML = cardsHtml;
}

/**
 * تحديد الصلاة القادمة وحساب الوقت المتبقي عليها وتمييز بطاقتها.
 */
function updateCountdown() {
  // لو المواقيت لسه متحملتش نخرج من الدالة
  if (!todayTimings.Fajr) return;

  // حساب الوقت الحالي بالدقائق
  const currentTime = new Date();
  const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();

  // البحث عن أول صلاة لم يحن وقتها بعد؛ لو انتهت صلوات اليوم فالصلاة القادمة هي الفجر
  let nextPrayerKey = 'Fajr';
  for (const prayerKey of prayerOrder) {
    const prayerMinutes = convertToMinutes(todayTimings[prayerKey]);
    if (prayerMinutes > currentMinutes) {
      nextPrayerKey = prayerKey;
      break;
    }
  }

  // حساب الدقائق المتبقية حتى الصلاة القادمة
  let remainingMinutes = convertToMinutes(todayTimings[nextPrayerKey]) - currentMinutes;

  // لو الناتج صفر أو سالب (أي ننتظر فجر اليوم التالي)، نضيف 24 ساعة (1440 دقيقة)
  if (remainingMinutes <= 0) {
    remainingMinutes += 1440;
  }

  // تحويل الدقائق المتبقية إلى ساعات ودقائق
  const remainingHours = Math.floor(remainingMinutes / 60);
  const remainingMins = remainingMinutes % 60;

  // تمييز بطاقة الصلاة القادمة وإزالة التمييز عن الباقي
  const allPrayerCards = document.querySelectorAll('.prayer');
  for (const card of allPrayerCards) {
    const isNextPrayer = card.dataset.prayer === nextPrayerKey;
    card.classList.toggle('active', isNextPrayer);
  }

  // عرض النتيجة في صندوق العد التنازلي
  const nextPrayerName = prayerNames[nextPrayerKey];
  const nextPrayerTime = formatTime(todayTimings[nextPrayerKey]);

  countdownContainer.innerHTML = `
    الصلاة القادمة: <strong>${nextPrayerName} — ${nextPrayerTime}</strong>
    متبقي تقريبًا ${remainingHours} ساعة و${remainingMins} دقيقة
  `;
}

// ============================================================================
// جلب مواقيت الصلاة من الـ API
// ============================================================================

/**
 * تحميل مواقيت الصلاة للمدينة المختارة من AlAdhan API وتحديث الواجهة.
 */
async function loadPrayerTimes() {
  const selectedCity = cityDropdown.value;
  const selectedCountry = cities[selectedCity];

  // حفظ المدينة المختارة لاستخدامها لاحقاً
  writeStorage('wirdan_city', selectedCity);

  // إظهار رسالة التحميل وإزالة أي كلاس خطأ سابق
  statusMessage.textContent = 'جارٍ تحميل مواقيت اليوم…';
  statusMessage.className = 'status';

  try {
    // method=5 تشير إلى طريقة حساب الهيئة المصرية العامة للمساحة
    const apiUrl = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(selectedCity)}&country=${selectedCountry}&method=5`;
    const response = await fetch(apiUrl);

    if (!response.ok) {
      throw new Error('فشل الاتصال بالخادم');
    }

    const result = await response.json();
    todayTimings = result.data.timings;

    displayPrayerCards(todayTimings);
    updateCountdown();

    statusMessage.textContent = 'تم تحديث مواقيت اليوم.';
  } catch {
    statusMessage.textContent = 'تعذر تحميل المواقيت الآن. حاول مرة أخرى.';
    statusMessage.className = 'status error';
  }
}

// ============================================================================
// تشغيل الأحداث والمؤقت
// ============================================================================

// عند الضغط على زر التحديث نجلب مواقيت المدينة المختارة
updateCityButton.addEventListener('click', loadPrayerTimes);

// تحميل المواقيت تلقائياً عند فتح الصفحة، وتحديث العد التنازلي كل دقيقة (60000 مللي ثانية)
loadPrayerTimes();
setInterval(updateCountdown, 60000);
