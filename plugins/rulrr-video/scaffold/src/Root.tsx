import React from 'react';
import {Composition} from 'remotion';
import {FORMAT_IDS, FORMATS, compositionId, type Format} from './lib/safe-zones';
import {videoSchema, type VideoInput} from './lib/schema';
import {FPS, timeline} from './lib/timing';
import {script} from './script';
import {Video} from './Video';

// One composition per format, all fed by src/script.ts. Render the one whose format the script
// names (video_render takes its id, such as Video-9x16).
export const Root: React.FC = () => (
  <>
    {FORMAT_IDS.map((format: Format) => {
      const props: VideoInput = {...script, format};
      return (
        <Composition
          key={format}
          id={compositionId(format)}
          component={Video}
          schema={videoSchema}
          defaultProps={props}
          calculateMetadata={({props: p}) => ({durationInFrames: timeline(p.scenes, {fps: FPS}).total})}
          durationInFrames={timeline(props.scenes, {fps: FPS}).total}
          fps={FPS}
          width={FORMATS[format].width}
          height={FORMATS[format].height}
        />
      );
    })}
  </>
);
