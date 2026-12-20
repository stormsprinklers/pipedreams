export type Song = "title" | "yard" | "garage" | "supply";

// Scene changes can happen faster than a fetch/decode. A return to the same
// location is a new request, even when both requests share the same buffer.
export class Soundtrack {
  private buffers = new Map<Song, Promise<AudioBuffer>>();
  private request = 0;
  private source?: AudioBufferSourceNode;
  private fade: GainNode;
  private ctx: AudioContext;
  private silentAt = 0;
  song?: Song;

  constructor(ctx: AudioContext, output: GainNode) {
    this.ctx = ctx;
    this.fade = ctx.createGain();
    this.fade.connect(output);
  }

  private async load(song: Song) {
    const url =
      song === "yard"
        ? "/music/yard.wav?v=long-shadows"
        : "/music/" + song + ".wav";
    const response = await fetch(url);
    if (!response.ok) throw new Error("Music unavailable");
    return this.ctx.decodeAudioData(await response.arrayBuffer());
  }

  async switchTo(song?: Song) {
    if (this.song === song) return;
    const ticket = ++this.request;
    this.song = song;
    const ctx = this.ctx;
    const gain = this.fade.gain;
    if (this.source) {
      const now = ctx.currentTime;
      const volume = gain.value;
      gain.cancelScheduledValues(now);
      const queued = now < this.silentAt;
      if (!queued) this.silentAt = now + 0.065;
      gain
        .setValueAtTime(volume, now)
        .linearRampToValueAtTime(0, this.silentAt);
      this.source.stop(queued ? now : this.silentAt);
      this.source = undefined;
    }
    if (!song) return;
    const pending = this.buffers.get(song) ?? this.load(song);
    this.buffers.set(song, pending);
    try {
      const buffer = await pending;
      if (ticket !== this.request || ctx.state === "closed") return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(this.fade);
      source.onended = () => source.disconnect();
      const start = Math.max(ctx.currentTime, this.silentAt);
      gain.setValueAtTime(0, start).linearRampToValueAtTime(1, start + 0.28);
      source.start(start);
      this.source = source;
    } catch {
      if (this.buffers.get(song) === pending) this.buffers.delete(song);
      if (ticket === this.request) this.song = undefined;
    }
  }
}
