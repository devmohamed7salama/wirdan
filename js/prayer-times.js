const cities = { Cairo: 'Egypt', Alexandria: 'Egypt', Giza: 'Egypt', Mansoura: 'Egypt', Aswan: 'Egypt' };
const citySelect = document.querySelector('#city');
const timingsBox = document.querySelector('#timings');
const statusBox = document.querySelector('#status');
const countdownBox = document.querySelector('#countdown');
let prayerTimes = {};

Object.keys(cities).forEach(city => citySelect.add(new Option(city, city)));
citySelect.value = readStorage('wirdan_city', 'Cairo');

function cleanTime(value) { return value.split(' ')[0]; }
function toMinutes(time) { const [h, m] = cleanTime(time).split(':').map(Number); return h * 60 + m; }

function renderTimings(timings) {
  const names = { Fajr:'الفجر', Dhuhr:'الظهر', Asr:'العصر', Maghrib:'المغرب', Isha:'العشاء' };
  timingsBox.innerHTML = Object.keys(names).map(key => `<article class="card prayer" data-prayer="${key}"><p>${names[key]}</p><strong>${cleanTime(timings[key])}</strong></article>`).join('');
}

function updateCountdown() {
  const ordered = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  if (!prayerTimes.Fajr) return;
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  let next = ordered.find(name => toMinutes(prayerTimes[name]) > minutes) || 'Fajr';
  let diff = toMinutes(prayerTimes[next]) - minutes;
  if (diff <= 0) diff += 1440;
  document.querySelectorAll('.prayer').forEach(item => item.classList.toggle('active', item.dataset.prayer === next));
  countdownBox.innerHTML = `الصلاة القادمة: <strong>${next === 'Fajr' ? 'الفجر' : {Dhuhr:'الظهر',Asr:'العصر',Maghrib:'المغرب',Isha:'العشاء'}[next]} — ${cleanTime(prayerTimes[next])}</strong>متبقي تقريبًا ${Math.floor(diff / 60)} ساعة و${diff % 60} دقيقة`;
}

async function loadTimings() {
  const city = citySelect.value;
  writeStorage('wirdan_city', city);
  statusBox.textContent = 'جارٍ تحميل مواقيت اليوم…'; statusBox.className = 'status';
  try {
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${cities[city]}&method=5`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Request failed');
    prayerTimes = (await response.json()).data.timings;
    renderTimings(prayerTimes); updateCountdown();
    statusBox.textContent = 'تم تحديث مواقيت اليوم.';
  } catch {
    statusBox.textContent = 'تعذر تحميل المواقيت الآن. حاول مرة أخرى.'; statusBox.className = 'status error';
  }
}
document.querySelector('#update-city').addEventListener('click', loadTimings);
loadTimings(); setInterval(updateCountdown, 60000);
