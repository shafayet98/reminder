// Run before the stylesheet loads so a saved preference applies on first paint.
;(() => {
  let preference
  try {
    preference = localStorage.getItem('reminder.theme')
  } catch {
    // Private browsing can disable storage.
  }
  const dark =
    preference === 'dark' ||
    (preference !== 'light' && window.matchMedia?.('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
})()
