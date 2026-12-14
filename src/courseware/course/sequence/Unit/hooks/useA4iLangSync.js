// #Manprax
import { useEffect } from 'react';
import { getConfig } from '@edx/frontend-platform';

// The a4i SDK keeps the selected language in localStorage. The unit iframe runs on the
// LMS origin, which has its own localStorage, so we pass the MFE's language to it.
// The receiving side lives in the theme's courseware-chromeless.html.
const A4I_LANG_KEY = 'translationSdk.lang';

const useA4iLangSync = ({ elementId }) => {
  useEffect(() => {
    if ([].concat(getConfig().MX_TRANSLATION_PROVIDER)[0] !== 'a4i') {
      return undefined;
    }
    const lmsOrigin = new URL(getConfig().LMS_BASE_URL).origin;
    const getFrame = () => document.getElementById(elementId);

    const sendLang = (target) => {
      const lang = localStorage.getItem(A4I_LANG_KEY);
      if (target && lang) {
        target.postMessage({ type: 'mx-lang', lang }, lmsOrigin);
      }
    };

    const handleMessage = (event) => {
      if (event.origin !== lmsOrigin || !event.data) {
        return;
      }
      if (event.data.type === 'mx-lang-request') {
        // The iframe asks for the current language once its a4i widget is ready.
        sendLang(event.source);
      } else if (event.data.type === 'mx-lang-reload') {
        // Fallback: the iframe saved the language but could not switch live.
        // Reload it from here so its document.referrer stays the MFE origin.
        const frame = getFrame();
        if (frame && event.source === frame.contentWindow) {
          frame.src = frame.src; // eslint-disable-line no-self-assign
        }
      }
    };

    // The a4i widget is a native <select>; after any change, check whether the language moved.
    let lastLang = localStorage.getItem(A4I_LANG_KEY);
    let timer;
    const handleChange = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const lang = localStorage.getItem(A4I_LANG_KEY);
        if (lang !== lastLang) {
          lastLang = lang;
          const frame = getFrame();
          sendLang(frame && frame.contentWindow);
        }
      }, 0);
    };

    window.addEventListener('message', handleMessage);
    document.addEventListener('change', handleChange, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('message', handleMessage);
      document.removeEventListener('change', handleChange, true);
    };
  }, [elementId]);
};

export default useA4iLangSync;
