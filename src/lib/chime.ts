let audio: AudioContext | undefined;
/** Browsers let a page make a sound only after a press: starting the clock is that press. */
export const allowSound = () => {
  if (typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext();
  void audio.resume();
};
/** Three soft bells, going up after work and down after a break. */
export const chime = (isWorkOver: boolean) => {
  if (audio?.state !== 'running') return;
  const notes = isWorkOver ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25];
  for (const [index, pitch] of notes.entries()) {
    const at = audio.currentTime + index * 0.28;
    const voice = audio.createOscillator();
    const level = audio.createGain();
    voice.frequency.value = pitch;
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(0.22, at + 0.02);
    level.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
    voice.connect(level).connect(audio.destination);
    voice.start(at);
    voice.stop(at + 1.5);
  }
};
