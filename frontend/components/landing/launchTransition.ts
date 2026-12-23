import { languages } from '../../languages';
import type { AppLanguage } from '../../routes';
import gsap from 'gsap';

interface LaunchOptions {
  name: string;
  lang: AppLanguage;
  returning?: boolean;
  reduced: boolean;
  navigate: () => void;
}

const MAX_WAIT_MS = 2500;
let running = false;

// The clicked file grows to fill the screen, the app swaps in behind it, then the cover lifts.
// The cover lives on body because the landing page unmounts underneath it.
export function playLaunchTransition(origin: HTMLElement, { name, lang, reduced, navigate, returning }: LaunchOptions) {
  if (reduced || running) {
    if (!running) navigate();
    return;
  }
  running = true;


  const cover = document.createElement('div');
  cover.setAttribute('aria-hidden', 'true');
  cover.style.cssText = `position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:${languages[lang].color};color:${lang !== 'javascript' ? '#fff' : '#0f172a'};border-bottom:2px solid #0f172a;`;

  const label = document.createElement('div');
  label.textContent = name;
  label.style.cssText = "font-family:'JetBrains Mono',ui-monospace,monospace;font-size:clamp(2.6rem,9vw,7rem);font-weight:700;letter-spacing:-0.05em;line-height:1;";
  const note = document.createElement('div');
  note.textContent = returning ? 'Back to AlgoViz' : 'Opening workbench';
  note.style.cssText = 'font-family:Inter,system-ui,sans-serif;font-size:1rem;font-weight:800;';
  cover.append(label, note);
  document.body.append(cover);

  const box = origin.getBoundingClientRect();
  const from = `inset(${box.top}px ${window.innerWidth - box.right}px ${window.innerHeight - box.bottom}px ${box.left}px)`;

  const finish = () => {
    gsap.to(cover, {
      yPercent: returning ? 101 : -101,
      duration: 0.5,
      ease: 'expo.inOut',
      onComplete: () => {
        cover.remove();
        running = false;
      },
    });
  };

  gsap.from([label, note], { y: 24, autoAlpha: 0, duration: 0.35, delay: returning ? 0 : 0.2, stagger: 0.05, ease: 'power3.out' });
  gsap.fromTo(
    cover,
    { clipPath: returning ? 'inset(0px 0px 0px 0px)' : from },
    {
      clipPath: 'inset(0px 0px 0px 0px)',
      duration: returning ? 0.32 : 0.55,
      ease: 'expo.inOut',
      onComplete: () => {
        cover.style.clipPath = 'none';
        navigate();
        const started = performance.now();
        const wait = setInterval(() => {
          const ready = returning ? document.querySelector('.lp-launchers') : !document.querySelector('.lp') && document.querySelector('header');
          if (ready || performance.now() - started > MAX_WAIT_MS) {
            clearInterval(wait);
            finish();
          }
        }, 50);
      },
    },
  );
}
