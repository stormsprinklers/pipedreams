import { dress, indoorAnchors, loadHair } from "./appearance";
import { loadFaces } from "./technician";
import type { Profile } from "./calls";

let atlas: HTMLImageElement | undefined;
export async function indoorArt(profile: Profile) {
  if (!atlas) {
    atlas = new Image();
    atlas.src = "/assets/tiles/bay-walk.png";
  }
  await Promise.all([
    atlas.decode(),
    profile.female ? loadFaces() : profile.style && loadHair(),
  ]);
  return dress(atlas, "indoor", profile);
}

// Register complete, unwarped drawings at the soles of the bay portrait.
// The profile crown sits just ahead of the body centre.
export function drawIndoor(
  c: CanvasRenderingContext2D,
  art: HTMLImageElement | HTMLCanvasElement,
  pose: number,
  left: boolean,
) {
  const [cx, top, feet] = indoorAnchors[pose];
  const scale = 466 / (feet - top + 1);
  c.clearRect(0, 0, 384, 512);
  c.save();
  c.translate(192, 490);
  if (left) c.scale(-1, 1);
  c.drawImage(
    art,
    (pose % 4) * 384,
    (pose >> 2) * 512,
    384,
    512,
    Math.round(((pose < 16 ? 11 : 0) - cx) * scale),
    -Math.round((feet + 1) * scale),
    Math.round(384 * scale),
    Math.round(512 * scale),
  );
  c.restore();
}
