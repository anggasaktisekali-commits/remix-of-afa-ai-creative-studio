import { describe, expect, it } from "vitest";
import { checkModeRefs, VIDEO_MODELS } from "@/lib/studio";

const gemini = VIDEO_MODELS.find((model) => model.id === "gemini-omni-1.2-flash")!;
const images = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `image-${index}`, kind: "image" as const, name: `${index}.png` }));

describe("Gemini Omni 1.2 Flash, Server 1", () => {
  it("limits the prompt to 4,500 characters", () => {
    expect(gemini.maxPromptChars).toBe(4500);
  });

  it("offers Text, Frame and Reference to Video", () => {
    expect(gemini.modes?.map((mode) => mode.id)).toEqual(["text-to-video", "frame-to-video", "reference-to-video"]);
  });

  it("requires exactly one starting image in Frame to Video", () => {
    const frame = gemini.modes?.find((mode) => mode.id === "frame-to-video")!;
    expect(checkModeRefs(frame, [], {}, 5)).toEqual({ key: "ref_min_images", n: 1 });
    expect(checkModeRefs(frame, images(1), {}, 5)).toBeNull();
    expect(checkModeRefs(frame, images(2), {}, 5)).toEqual({ key: "ref_max_images", n: 1 });
  });

  it("accepts up to 5 reference images in Reference to Video", () => {
    const reference = gemini.modes?.find((mode) => mode.id === "reference-to-video")!;
    expect(checkModeRefs(reference, images(5), {}, 5)).toBeNull();
    expect(checkModeRefs(reference, images(6), {}, 5)).toEqual({ key: "ref_max_images", n: 5 });
  });

  it.each(["gemini-omni-1.2-flash-server-2", "gemini-omni-1.2-flash-server-3"])("leaves %s unchanged", (id) => {
    const card = VIDEO_MODELS.find((model) => model.id === id)!;
    expect(card.maxPromptChars).toBe(15000);
    expect(card.modes).toBeUndefined();
    expect(card.refLimits?.maxImages).toBe(10);
  });
});
