// URLから "?spot=〇〇" を読み取る
export function getSpotFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get('spot');
}

// リロードで再取得されるのを防ぐため、URLから "?spot=〇〇" だけを消す
export function cleanURLParam() {
  if (window.location.search) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}
