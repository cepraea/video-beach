let ytApiPromise = null;

export function loadYouTubeAPI() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.YT && window.YT.Player) return Promise.resolve(true);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      resolve(true);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.onerror = () => resolve(false);
    document.head.appendChild(tag);

    setTimeout(() => {
      if (!(window.YT && window.YT.Player)) resolve(false);
    }, 5000);
  });

  return ytApiPromise;
}
