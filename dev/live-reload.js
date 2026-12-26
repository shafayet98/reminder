// Only injected by the development server. Keep the current page and form
// values for CSS changes, and reload if any other asset changed.
const stream = new EventSource('/__changes')
let previous = document.currentScript.dataset.version
stream.onmessage = ({ data }) => {
  if (data === previous) return
  const [app, css] = data.split(':')
  if (app !== previous.split(':')[0]) {
    stream.close()
    location.reload()
    return
  }
  previous = data
  const link = document.querySelector('link[href^="/main.css"]')
  const next = link.cloneNode()
  next.href = '/main.css?v=' + css
  next.onload = () => {
    if (previous === data) link.remove()
    else next.remove()
  }
  next.onerror = () => location.reload()
  link.after(next)
}
