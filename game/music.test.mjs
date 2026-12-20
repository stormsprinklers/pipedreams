import test from "node:test";
import assert from "node:assert/strict";
import { Soundtrack } from "./music.ts";

function setup(t) {
  t.mock.method(globalThis, "fetch", async (url) => ({
    ok: true,
    arrayBuffer: async () => url,
  }));
  const tracks = [];
  const ctx = {
    currentTime: 0,
    decodeAudioData: async (url) => url,
    createGain: () => ({
      connect() {},
      gain: {
        value: 1,
        cancelScheduledValues() {},
        setValueAtTime() {
          return this;
        },
        linearRampToValueAtTime() {
          return this;
        },
      },
    }),
    createBufferSource: () => ({
      connect() {},
      disconnect() {},
      start(time) {
        this.startTime = time;
        tracks.push(this);
      },
      stop(time) {
        this.stopTime = time;
      },
    }),
  };
  return { ctx, tracks, music: new Soundtrack(ctx, {}) };
}

test("returning before decode finishes starts only the newest request", async (t) => {
  const { ctx, tracks, music } = setup(t);
  const gate = Promise.withResolvers();
  ctx.decodeAudioData = async (url) => {
    await gate.promise;
    return url;
  };
  const requests = ["yard", "garage", "yard"].map((song) =>
    music.switchTo(song),
  );
  gate.resolve();
  await Promise.all(requests);
  await music.switchTo("yard");
  assert.equal(tracks.length, 1);
  assert.match(tracks[0].buffer, /yard/);
});

test("rapid switches never overlap loops and skip queued playback", async (t) => {
  const { ctx, tracks, music } = setup(t);
  for (const song of ["yard", "supply", "garage", "yard"]) {
    await music.switchTo(song);
    ctx.currentTime += 0.02;
  }
  assert.equal(tracks.length, 4);
  for (const track of tracks.slice(0, -1))
    assert.ok(track.stopTime <= tracks.at(-1).startTime);
  for (const track of tracks.slice(1, -1))
    assert.ok(track.stopTime <= track.startTime);
  ctx.currentTime = 1;
  await music.switchTo("supply");
  assert.ok(tracks[3].stopTime <= tracks[4].startTime);
  await music.switchTo();
  assert.ok(tracks[4].stopTime <= tracks[4].startTime);
});

test("muting while loading prevents playback until unmuted", async (t) => {
  const { tracks, music } = setup(t);
  const loading = music.switchTo("garage");
  await music.switchTo();
  await loading;
  assert.equal(tracks.length, 0);
  await music.switchTo("garage");
  assert.equal(tracks.length, 1);
});

test("failed audio loads can be retried", async (t) => {
  const { ctx, tracks, music } = setup(t);
  ctx.decodeAudioData = async () => {
    throw Error("decode failed");
  };
  await music.switchTo("supply");
  assert.equal(music.song, undefined);
  ctx.decodeAudioData = async (url) => url;
  await music.switchTo("supply");
  assert.equal(tracks.length, 1);
});
