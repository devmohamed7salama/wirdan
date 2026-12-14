// ============================================================================
// ملف: js/storage.js
// الوظيفة: دوال مساعدة للتعامل مع التخزين المحلي في المتصفح (localStorage)
// بشكل آمن وسهل (قراءة وكتابة بيانات JSON).
// ============================================================================

/**
 * قراءة قيمة مخزنة من localStorage وتحويلها من نص JSON إلى قيمتها الأصلية.
 *
 * @param {string} key - اسم المفتاح المخزن في المتصفح (مثل: 'wirdan_city').
 * @param {*} fallback - القيمة الافتراضية التي ترجع لو المفتاح غير موجود أو حصل خطأ.
 * @returns {*} القيمة بعد تحويلها من JSON، أو القيمة الافتراضية fallback.
 */
function readStorage(key, fallback) {
  try {
    // localStorage.getItem(key) بترجع نص (أو null لو غير موجود)
    // JSON.parse بتحول النص لكائن أو مصفوفة أو قيمة، ولو طلع null أو undefined
    // عامل الـ Nullish Coalescing (??) بيرجع القيمة الافتراضية fallback
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    // لو النص المخزن تالف أو فيه مشكلة في الـ JSON بنرجع القيمة الافتراضية بدل ما الكود يقف
    return fallback;
  }
}

/**
 * حفظ قيمة في localStorage بعد تحويلها لنص JSON.
 *
 * @param {string} key - اسم المفتاح الذي سيتم الحفظ تحته.
 * @param {*} value - البيانات المراد حفظها (نص، رقم، مصفوفة، أو كائن).
 */
function writeStorage(key, value) {
  // localStorage لا يقبل غير النصوص، عشان كده بنستخدم JSON.stringify لتحويل القيمة لنص
  localStorage.setItem(key, JSON.stringify(value));
}
