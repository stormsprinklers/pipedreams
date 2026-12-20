// Lossless sprite packing. Run with the folder of original 4 × 2 sheets.
import sharp from "sharp";
import { join } from "node:path";

const folder = process.argv[2];
if (!folder)
  throw new Error("Provide the directory containing the six bay sheets");
const cells = [
  // Two profile steps, then a closing step and a planted pose.
  "side0",
  "pass0",
  "side5",
  "side2",
  "reach0",
  "reach1",
  "reach2",
  "forward0",
  "forward5",
  "forward6",
  "side6",
  "reach4",
  "reach5",
  "reach6",
  "pass5",
  "pass7",
  // Approach and retreat. Pouch stays on the same hip.
  "depth2",
  "depth0",
  "depth3",
  "return0",
  "return1",
  "depth1",
  "depth6",
  "depth4",
  "depth5",
  "return4",
  "return5",
  "depth7",
];
const layers = await Promise.all(
  cells.map(async (name, index) => {
    const pose = Number(name.slice(-1));
    const input = await sharp(join(folder, "bay-" + name.slice(0, -1) + ".png"))
      .extract({
        left: (pose % 4) * 384,
        top: (pose >> 2) * 512,
        width: 384,
        height: 512,
      })
      .png()
      .toBuffer();
    return { input, left: (index % 4) * 384, top: (index >> 2) * 512 };
  }),
);
await sharp({
  create: { width: 1536, height: 3584, channels: 4, background: "#00000000" },
})
  .composite(layers)
  .png()
  .toFile("public/assets/tiles/bay-walk.png");
