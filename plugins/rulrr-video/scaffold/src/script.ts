import type {VideoInput} from './lib/schema';

// The video's script: edit this file. One scene per spoken line.
// 1. Write headline (Roman Urdu on screen), caption (Roman Urdu of what is said) and spoken
//    (the same line in Urdu script, for the voice).
// 2. Voice each scene with voice_generate, save the clip as public/voice/<id>.mp3, set clip to
//    'voice/<id>.mp3' and speechEndMs to the speech end the tool reports.
// 3. For a moving shot or a talking character, download the Lobby clip (video_clip or video_avatar)
//    to public/clips/<name>.mp4 and set video to 'clips/<name>.mp4'. A talking avatar carries the
//    voice: set videoSound to true and clip to null, and speechEndMs from its voice_generate line.
// The example below is a placeholder until it is voiced: clips are null and speech ends are
// estimates, so the Studio plays it silent with roughly the right timing.

export const script: VideoInput = {
  format: '9:16',
  captions: true,
  scenes: [
    {
      id: 'hook',
      headline: 'Dukaan aap chalate hain. Instagram kaun chalaye?',
      caption: 'Dukaan aap chalate hain. Instagram kaun chalaye?',
      spoken: 'دکان آپ چلاتے ہیں۔ انسٹاگرام کون چلائے؟',
      clip: null,
      speechEndMs: 2980,
      minFrames: 90,
    },
    {
      id: 'cta',
      headline: 'Abhi sign up karein',
      caption: 'Abhi sign up karein, rulrr.com',
      spoken: 'ابھی سائن اپ کریں، رولر ڈاٹ کام۔',
      clip: null,
      speechEndMs: 2400,
      minFrames: 90,
      holdMs: 1100,
    },
  ],
};
