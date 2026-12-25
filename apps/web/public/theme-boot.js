// Applies the saved or device theme before first paint.
(function () {
  var t = null;
  try { t = localStorage.getItem('routiva-theme'); } catch (e) {}
  if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.classList.toggle('dark', t === 'dark');
})();
