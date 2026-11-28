/** Keep a tap on the sticky header from scrolling the page back to the top. */
export function holdScrollPosition() {
  const x = window.scrollX;
  const y = window.scrollY;
  const restore = () => {
    if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
  };
  requestAnimationFrame(restore);
  window.setTimeout(restore, 50);
  window.setTimeout(restore, 150);
}
