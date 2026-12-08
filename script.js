const revealElements = document.querySelectorAll('.reveal');
const youtubeShowcase = document.getElementById('youtube-showcase');
const youtubeHint = document.getElementById('youtube-hint');

const youtubeConfig = {
  // Set mode to "latest" to show newest upload from your channel, or "selected" for one video.
  mode: 'selected',
  // Replace with your channel ID (starts with UC...).
  channelId: 'UC0tMepkUsfdbFgnVuT98wFg',
  // Used only when mode is "selected". Supports raw video ID or full YouTube URL.
  videoId: 'w-482eY0WS8'
};

function getVideoId(input) {
  const value = input.trim();

  if (!value) {
    return '';
  }

  const noParams = value.split('?')[0].split('&')[0];
  if (/^[a-zA-Z0-9_-]{11}$/.test(noParams)) {
    return noParams;
  }

  try {
    const normalized = /^(https?:)?\/\//.test(value)
      ? value
      : value.includes('youtube.com') || value.includes('youtu.be')
        ? `https://${value}`
        : value;
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.replace(/^www\./, '');

    if (hostname === 'youtu.be') {
      return parsed.pathname.replace('/', '').slice(0, 11);
    }

    if (hostname === 'youtube.com' || hostname === 'm.youtube.com') {
      const watchId = parsed.searchParams.get('v');
      if (watchId) {
        return watchId.slice(0, 11);
      }

      const parts = parsed.pathname.split('/').filter(Boolean);
      const markerIndex = parts.findIndex(part => part === 'shorts' || part === 'embed');
      if (markerIndex !== -1 && parts[markerIndex + 1]) {
        return parts[markerIndex + 1].slice(0, 11);
      }
    }
  } catch {
    return '';
  }

  return '';
}

function appendEmbedParams(baseUrl) {
  const url = new URL(baseUrl);
  url.searchParams.set('rel', '0');
  url.searchParams.set('modestbranding', '1');
  url.searchParams.set('playsinline', '1');
  if (window.location.protocol.startsWith('http')) {
    url.searchParams.set('origin', window.location.origin);
  }
  return url.toString();
}

function buildYouTubeEmbedUrl(config) {
  if (config.mode === 'selected') {
    const id = getVideoId(config.videoId);
    if (id) {
      return appendEmbedParams(`https://www.youtube.com/embed/${id}`);
    }
  }

  if (config.mode === 'latest' && config.channelId.startsWith('UC')) {
    const uploadsPlaylistId = `UU${config.channelId.slice(2)}`;
    return appendEmbedParams(`https://www.youtube.com/embed/videoseries?list=${uploadsPlaylistId}`);
  }

  return '';
}


const observer = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  },
  {
    // Trigger as soon as any part of a section enters the screen. A share-based
    // threshold never fires for sections taller than the screen (Projects on phones).
    threshold: 0,
    rootMargin: '0px 0px -8% 0px'
  }
);

revealElements.forEach((element, index) => {
  element.style.transitionDelay = `${Math.min(index, 2) * 70}ms`;
  observer.observe(element);
});

// Safety net: if anything is still hidden after a few seconds, show it.
setTimeout(() => {
  revealElements.forEach(element => element.classList.add('in-view'));
}, 3000);

if (youtubeShowcase) {
  const embedUrl = buildYouTubeEmbedUrl(youtubeConfig);
  if (embedUrl) {
    youtubeShowcase.src = embedUrl;
  }
}

if (youtubeHint && window.location.protocol === 'file:') {
  youtubeHint.hidden = false;
  youtubeHint.textContent =
    'For YouTube embeds to load reliably, open this site at http://localhost (not directly as a file).';
}

document.getElementById('year').textContent = new Date().getFullYear();

// Spec ad films: three muted clips play inside the Ad Creative card and rotate
// through the set. They only load and play while the card is on screen.
const specReel = document.querySelector('[data-spec-reel]');

if (specReel) {
  const clips = [
    ['again-vintage', 'Again Vintage'],
    ['fine-and-raw-chocolate', 'Fine & Raw Chocolate'],
    ['id-hot-yoga', 'ID Hot Yoga'],
    ['land-of-barbers', 'Land of Barbers'],
    ['nagihair', 'NAGIHAIR'],
    ['perfect-posture-pilates', 'Perfect Posture Pilates'],
    ['sisters-uptown-bookstore-and-cultural-center', 'Sisters Uptown Bookstore'],
    ['sugar-hill-creamery', 'Sugar Hill Creamery'],
    ['wonderland', 'Wonderland'],
    ['yafa-cafe', 'Yafa Cafe']
  ];
  const slots = Array.from(specReel.querySelectorAll('.spec-slot'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let next = 0;
  let started = false;

  const load = (slot, index) => {
    const [file, name] = clips[index % clips.length];
    const video = slot.querySelector('video');
    video.poster = `assets/spec-ads/${file}.jpg`;
    slot.querySelector('figcaption').textContent = `${name} · spec`;
    if (!reduceMotion) {
      video.src = `assets/spec-ads/${file}.mp4`;
    }
  };

  slots.forEach(slot => {
    load(slot, next++);
    const video = slot.querySelector('video');
    video.addEventListener('ended', () => {
      video.classList.add('is-swapping');
      setTimeout(() => {
        load(slot, next++);
        video.play().catch(() => {});
        video.classList.remove('is-swapping');
      }, 300);
    });
  });

  if (!reduceMotion) {
    const reelObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          slots.forEach((slot, i) => {
            const video = slot.querySelector('video');
            if (entry.isIntersecting) {
              if (!started) {
                // Stagger the start so the three clips don't change at the same moment.
                setTimeout(() => video.play().catch(() => {}), i * 2500);
              } else {
                video.play().catch(() => {});
              }
            } else {
              video.pause();
            }
          });
          if (entry.isIntersecting) {
            started = true;
          }
        });
      },
      { threshold: 0.25 }
    );
    reelObserver.observe(specReel);
  }
}
