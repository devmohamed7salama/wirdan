const list = document.querySelector('#adhkar-list');
const storageKey = list.dataset.storage;
const completed = readStorage(storageKey, []);

list.querySelectorAll('.dhikr').forEach((item, index) => {
  item.classList.toggle('done', completed.includes(index));
  item.querySelector('.done-btn').addEventListener('click', () => {
    const next = readStorage(storageKey, []);
    const position = next.indexOf(index);
    position === -1 ? next.push(index) : next.splice(position, 1);
    writeStorage(storageKey, next);
    item.classList.toggle('done', position === -1);
  });
});
