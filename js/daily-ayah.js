
const ayahText = document.querySelector('#ayah-text');
const ayahRef = document.querySelector('#ayah-ref');


const today = new Date().toISOString().slice(0, 10);


function showAyah(ayah) {
  ayahText.textContent = ayah.text;
  ayahRef.textContent = `${ayah.surah.name} — الآية ${ayah.numberInSurah}`;
}


async function loadAyah(force = false) {
  const saved = readStorage('wirdan_ayah', null);

  if (!force && saved?.date === today) {
    showAyah(saved.data);
    return;
  }



  try {
    const response = await fetch('https://api.alquran.cloud/v1/ayah/random/quran-uthmani');

    if (!response.ok) throw new Error('Request failed');

    const data = (await response.json()).data;

    writeStorage('wirdan_ayah', { date: today, data });
    showAyah(data);
  } catch {
    return;
  }
}

document.querySelector('#new-ayah').addEventListener('click', () => loadAyah(true));

// تشغيل تحميل الآية تلقائياً عند فتح الصفحة
loadAyah();
