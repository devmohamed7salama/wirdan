// ============================================================================
// ملف: js/daily-ayah.js
// الوظيفة: جلب آية قرآنية عشوائية من API خارجي، وعرضها مع اسم السورة ورقم الآية،
// وتخزينها ليوم واحد في localStorage عشان متتغيرش مع كل تحديث إلا لو المستخدم طلب آية جديدة.
// ============================================================================

// جلب عناصر واجهة المستخدم الخاصة بعرض الآية والمرجع وحالة التحميل
const ayahText = document.querySelector('#ayah-text');
const ayahRef = document.querySelector('#ayah-ref');
const ayahStatus = document.querySelector('#ayah-status');

// الحصول على تاريخ اليوم بصيغة YYYY-MM-DD (مثلاً: '2026-12-11')
// لاستخدامه في معرفة هل الآية المخزنة خاصة باليوم الحالي أم بيوم سابق
const today = new Date().toISOString().slice(0, 10);

/**
 * عرض نص الآية ومرجعها (اسم السورة ورقم الآية) داخل الصفحة.
 *
 * @param {Object} ayah - كائن بيانات الآية القادم من الـ API أو من التخزين المحلي.
 */
function showAyah(ayah) {
  ayahText.textContent = ayah.text;
  ayahRef.textContent = `${ayah.surah.name} — الآية ${ayah.numberInSurah}`;
}

/**
 * تحميل آية اليوم: إما من التخزين المحلي لو كانت محملة اليوم بالفعل،
 * أو جلب آية عشوائية جديدة من AlQuran Cloud API.
 *
 * @param {boolean} [force=false] - لو true يتم تجاهل الكاش وجلب آية جديدة فوراً.
 */
async function loadAyah(force = false) {
  // محاولة قراءة الآية المخزنة مسبقاً
  const saved = readStorage('wirdan_ayah', null);

  // لو مش طالبين تحديث إجباري (!force) وتاريخ الآية المخزنة هو نفس تاريخ اليوم:
  // نعرضها مباشرة بدون إرسال طلب للشبكة ونخرج من الدالة
  if (!force && saved?.date === today) {
    showAyah(saved.data);
    return;
  }

  // إظهار رسالة للمستخدم بأن التحميل جارٍ
  ayahStatus.textContent = 'جارٍ تحميل الآية…';

  try {
    // إرسال طلب HTTP غير متزامن لجلب آية عشوائية بالرسم العثماني
    const response = await fetch('https://api.alquran.cloud/v1/ayah/random/quran-uthmani');

    // التأكد من نجاح الاستجابة (HTTP status 200-299)، وإلا نرمي خطأ ينتقل للـ catch
    if (!response.ok) throw new Error('Request failed');

    // استخراج بيانات الآية من جسم الاستجابة الـ JSON
    const data = (await response.json()).data;

    // حفظ الآية مع تاريخ اليوم في localStorage ثم عرضها ومسح رسالة الحالة
    writeStorage('wirdan_ayah', { date: today, data });
    showAyah(data);
    ayahStatus.textContent = '';
  } catch {
    // في حالة انقطاع الإنترنت أو فشل الـ API نعرض رسالة خطأ واضحة للمستخدم
    ayahStatus.textContent = 'تعذر تحميل الآية الآن. حاول مرة أخرى.';
    ayahStatus.className = 'status error';
  }
}

// عند الضغط على زر "آية أخرى" (#new-ayah) نستدعي الدالة مع force = true لجلب آية جديدة
document.querySelector('#new-ayah').addEventListener('click', () => loadAyah(true));

// تشغيل تحميل الآية تلقائياً عند فتح الصفحة
loadAyah();
