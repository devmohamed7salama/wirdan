// ============================================================================
// ملف: js/adhkar.js
// الوظيفة: إدارة قائمة الأذكار (الصباح أو المساء)، وتفعيل زر "تم" لكل ذكر،
// وحفظ حالة الأذكار المكتملة في localStorage بحيث تفضل محفوظة بعد تحديث الصفحة.
// ============================================================================

// جلب عنصر القائمة الرئيسية للأذكار من الصفحة
const list = document.querySelector('#adhkar-list');

// قراءة اسم مفتاح التخزين من السمة data-storage الموجودة على العنصر
// (مثلاً: 'wirdan_morning' لأذكار الصباح أو 'wirdan_evening' لأذكار المساء)
const storageKey = list.dataset.storage;

// جلب مصفوفة أرقام (indices) الأذكار التي تم إتمامها مسبقاً، أو مصفوفة فارغة [] لو أول مرة
const completed = readStorage(storageKey, []);

// المرور على كل بطاقة ذكر (.dhikr) داخل القائمة مع معرفة رقم ترتيبها (index)
list.querySelectorAll('.dhikr').forEach((item, index) => {
  // عند تحميل الصفحة: نضيف كلاس 'done' للذكر لو رقمه موجود في مصفوفة المكتملين
  // toggle(className, condition) بتضيف الكلاس لو الشرط true وبتشيله لو false
  item.classList.toggle('done', completed.includes(index));

  // إضافة مستمع حدث (Event Listener) على زر الإتمام (.done-btn) داخل كل ذكر
  item.querySelector('.done-btn').addEventListener('click', () => {
    // نقرأ أحدث نسخة من مصفوفة الأذكار المكتملة من التخزين المحلي
    const next = readStorage(storageKey, []);

    // نبحث عن مكان رقم الذكر الحالي داخل المصفوفة (-1 يعني غير موجود)
    const position = next.indexOf(index);

    // لو غير موجود (-1): نضيفه للمصفوفة (كده اتعلم إنه تم)
    // لو موجود بالفعل: نحذفه من المصفوفة باستخدام splice (إلغاء علامة التمام)
    position === -1 ? next.push(index) : next.splice(position, 1);

    // حفظ المصفوفة المحدثة في localStorage
    writeStorage(storageKey, next);

    // تحديث شكل البطاقة في الواجهة بإضافة أو إزالة كلاس 'done'
    item.classList.toggle('done', position === -1);
  });
});
