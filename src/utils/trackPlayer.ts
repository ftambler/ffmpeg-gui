import { AudioBufferSink, BlobSource, Input, MATROSKA, MP4, QTFF, WEBM, type WrappedAudioBuffer } from "mediabunny";

const LOOKAHEAD = 2; // seconds of sound prepared in advance
const MAX_DRIFT = 0.04; // seconds the sound may be off before it is realigned
const DRIFT_CHECK_MS = 100;
const DRIFT_SAMPLES = 5;

export type TrackPlayer = {
  setSelected: (tracks: number[]) => void;
  dispose: () => void;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Plays the chosen audio tracks of a local file in time with its video element,
 * since browsers only play the first one. Rejects when the browser can't decode them.
 * The video keeps its own sound until this player is ready to replace it.
 */
export async function createTrackPlayer(
  video: HTMLVideoElement,
  file: File,
  onFailure: () => void
): Promise<TrackPlayer> {
  const input = new Input({
    source: new BlobSource(file),
    formats: [MP4, QTFF, MATROSKA, WEBM],
  });

  let sinks: AudioBufferSink[];

  try {
    const tracks = await input.getAudioTracks();
    const decodable = await Promise.all(tracks.map((t) => t.canDecode()));

    if (!tracks.length || decodable.includes(false)) {
      throw new Error("This browser can't decode the audio tracks");
    }

    sinks = tracks.map((t) => new AudioBufferSink(t));
  } catch (error) {
    input.dispose();
    throw error;
  }

  const context = new AudioContext();
  const master = context.createGain();
  // Several loud tracks together would distort without a limiter
  const limiter = new DynamicsCompressorNode(context, { threshold: -1, knee: 0, ratio: 20, attack: 0.001 });
  master.connect(limiter).connect(context.destination);

  const trackGains = sinks.map(() => {
    const gain = new GainNode(context, { gain: 0 });
    gain.connect(master);
    return gain;
  });

  let videoGain: GainNode | null = null; // set once the video's own sound is replaced
  let hasFailed = false;
  let session = 0; // changes on every stop, so older loops know they are outdated
  let driftTimer: ReturnType<typeof setInterval> | undefined;
  const playing = new Set<AudioBufferSourceNode>();

  function stop() {
    session++;
    clearInterval(driftTimer);
    playing.forEach((node) => node.stop());
    playing.clear();
  }

  function fail(error: unknown) {
    console.warn("Track preview failed, using the video's own sound.", error);
    hasFailed = true;
    stop();
    if (videoGain) videoGain.gain.value = 1;
    onFailure();
  }

  async function start() {
    stop();
    if (!videoGain || hasFailed || video.paused || video.seeking || video.ended) return;

    const current = session;
    const rate = video.playbackRate;
    const streams = sinks.map((sink) => sink.buffers(video.currentTime));

    try {
      const first = await Promise.all(streams.map((stream) => stream.next()));
      if (current !== session) return;

      // From here on, the sound at mediaStart is heard at contextStart
      const mediaStart = video.currentTime;
      const contextStart = context.currentTime;
      const latency = context.outputLatency || context.baseLatency || 0;

      const timeFor = (timestamp: number) =>
        contextStart - latency + (timestamp - mediaStart) / rate;

      const schedule = ({ buffer, timestamp }: WrappedAudioBuffer, output: GainNode) => {
        const time = timeFor(timestamp);
        const skipped = Math.max(0, context.currentTime - time) * rate;
        if (skipped >= buffer.duration) return;

        const node = new AudioBufferSourceNode(context, { buffer, playbackRate: rate });
        node.connect(output);
        node.onended = () => playing.delete(node);
        node.start(Math.max(time, context.currentTime), skipped);
        playing.add(node);
      };

      watchDrift(() => video.currentTime - mediaStart - (context.currentTime - contextStart) * rate);

      await Promise.all(streams.map(async (stream, i) => {
        let next = first[i];

        while (!next.done) {
          schedule(next.value, trackGains[i]);

          while (current === session && timeFor(next.value.timestamp) > context.currentTime + LOOKAHEAD) {
            await sleep(100);
          }
          if (current !== session) return;

          next = await stream.next();
          if (current !== session) return;
        }
      }));
    } catch (error) {
      if (current === session) fail(error);
    } finally {
      streams.forEach((stream) => void stream.return());
    }
  }

  function watchDrift(getDrift: () => number) {
    let samples: number[] = [];

    driftTimer = setInterval(() => {
      // Averaged, because browsers report the video position in small jumps
      samples = [...samples, getDrift()].slice(-DRIFT_SAMPLES);
      const average = samples.reduce((sum, s) => sum + s, 0) / samples.length;

      if (samples.length === DRIFT_SAMPLES && Math.abs(average) > MAX_DRIFT) void start();
    }, DRIFT_CHECK_MS);
  }

  // Keeps the volume and mute buttons of the video working
  function syncVolume() {
    master.gain.value = video.muted ? 0 : video.volume;
  }

  // Browsers may only allow sound after a click, so this waits until they do
  function replaceVideoSound() {
    if (videoGain || context.state !== "running") return;

    videoGain = new GainNode(context, { gain: 0 });
    context.createMediaElementSource(video).connect(videoGain).connect(context.destination);
    void start();
  }

  const resume = () => void context.resume().catch(() => {});
  const restart = () => void start();

  const listeners: [keyof HTMLMediaElementEventMap, () => void][] = [
    ["play", resume],
    ["playing", restart],
    ["seeked", restart],
    ["ratechange", restart],
    ["pause", stop],
    ["seeking", stop],
    ["waiting", stop],
    ["ended", stop],
    ["volumechange", syncVolume],
  ];

  listeners.forEach(([event, listener]) => video.addEventListener(event, listener));
  context.onstatechange = replaceVideoSound;
  syncVolume();
  replaceVideoSound();
  resume();

  return {
    setSelected(tracks) {
      trackGains.forEach((gain, i) => {
        gain.gain.value = tracks.includes(i) ? 1 : 0;
      });
    },
    dispose() {
      stop();
      context.onstatechange = null;
      listeners.forEach(([event, listener]) => video.removeEventListener(event, listener));
      void context.close();
      input.dispose();
    },
  };
}
