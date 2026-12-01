import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {FONT_FACES, mixedStack, urduStack} from './font-stack';

// Loads every bundled face from the site itself; the render waits for all of them so no frame
// is drawn with a fallback, and nothing is fetched from outside the bundle.
if (typeof document !== 'undefined' && typeof FontFace !== 'undefined') {
  const handle = delayRender('Loading bundled fonts');
  Promise.all(
    FONT_FACES.map(async ({family, file, weight}) => {
      const face = new FontFace(family, `url('${staticFile(file)}') format('truetype')`, {weight});
      document.fonts.add(await face.load());
    }),
  )
    .then(() => continueRender(handle))
    .catch((err: unknown) => cancelRender(err));
}

export const MIXED_FONT = mixedStack();
export const URDU_FONT = urduStack();
