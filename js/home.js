const savedCity = readStorage('wirdan_city', 'Cairo');
document.querySelector('[data-city]').textContent = savedCity;
