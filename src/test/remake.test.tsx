import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";
import { GalleryCard } from "@/components/studio/gallery-card";
import { StudioProvider } from "@/components/studio/store";
import type { GalleryItem, GenRequest, MediaKind, UserAsset } from "@/lib/studio";
import { Route as VideoRoute } from "@/routes/video";
import { Route as GenjutsuRoute } from "@/routes/genjutsu";
import { Route as MotionRoute } from "@/routes/motion";

// jsdom cannot read media files, so reference lengths are given here.
vi.mock("@/components/studio/generator", async (original) => ({
  ...(await original<typeof import("@/components/studio/generator")>()),
  probeVideo: async () => ({ duration: 10, width: 1920, height: 1080 }),
  probeAudioDuration: async () => 5,
}));

const asset = (kind: MediaKind, name: string): UserAsset => ({ id: name, kind, name, url: `blob:${name}`, size: 1000, createdAt: 0 });
const result = (request: GenRequest): GalleryItem => ({ id: "result", kind: "video", url: "blob:result", prompt: request.prompt, modelId: request.modelId, settings: {}, credits: 200, createdAt: Date.now(), favorite: false, request });

// Opens the result's detail window inside a small app that holds the real tool pages.
async function openResult(item: GalleryItem) {
  const root = createRootRoute({ component: () => <StudioProvider initialGallery={[item]}><Outlet /></StudioProvider> });
  const home = createRoute({ getParentRoute: () => root, path: "/", component: () => <GalleryCard item={item} /> });
  const pages = [["/video", VideoRoute], ["/genjutsu", GenjutsuRoute], ["/motion", MotionRoute]] as const;
  const tools = pages.map(([path, route]) => route.update({ id: path, path, getParentRoute: () => root } as never));
  const router = createRouter({ routeTree: root.addChildren([home, ...tools]), history: createMemoryHistory({ initialEntries: ["/"] }) });
  render(<RouterProvider router={router as never} />);
  fireEvent.click(await screen.findByRole("button"));
  return within(await screen.findByRole("dialog"));
}

describe("result details and recreate", () => {
  it("shows the image, video and audio references the result was made with", async () => {
    const dialog = await openResult(result({ tool: "video", modelId: "seedance-2.5", prompt: "Naga di atas laut", refs: [asset("image", "naga.png"), asset("video", "ombak.mp4"), asset("audio", "musik.mp3")], settings: { ratio: "16:9", resolution: "720p", duration: 15 } }));
    expect(dialog.getByRole("heading", { name: "Seedance 2.5" })).toBeInTheDocument();
    const used = within(dialog.getByRole("region", { name: "Referensi yang dipakai" }));
    expect(used.getByAltText("naga.png")).toBeInTheDocument();
    expect(used.getByLabelText("ombak.mp4").tagName).toBe("VIDEO");
    expect(used.getByLabelText("musik.mp3").tagName).toBe("AUDIO");
  });

  it("shows no reference section when the result used none", async () => {
    const dialog = await openResult(result({ tool: "video", modelId: "seedance-2.5", prompt: "Tanpa referensi", refs: [], settings: {} }));
    expect(dialog.queryByRole("region", { name: "Referensi yang dipakai" })).toBeNull();
  });

  it("recreates a Video Generator result with its model, mode, settings, prompt and references", async () => {
    const dialog = await openResult(result({ tool: "video", modelId: "gemini-omni-1.2-flash", prompt: "Kucing terbang", refs: [asset("image", "kucing.png"), asset("image", "kota.png")], settings: { mode: "reference-to-video", ratio: "16:9", resolution: "1080p", duration: 10 } }));
    fireEvent.click(dialog.getByRole("button", { name: "Buat Ulang" }));
    expect(await screen.findByRole("heading", { name: "Video Generator" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gemini Omni 1.2 Flash", pressed: true })).toBeInTheDocument();
    for (const choice of ["Reference to Video", "16:9", "1080p", "10 detik"]) expect(screen.getByRole("button", { name: choice, pressed: true })).toBeInTheDocument();
    expect(screen.getByDisplayValue("Kucing terbang")).toBeInTheDocument();
    expect(await screen.findByAltText("kucing.png")).toBeInTheDocument();
    expect(screen.getByAltText("kota.png")).toBeInTheDocument();
  });

  it("recreates a Video Generator result with its video and audio references", async () => {
    const dialog = await openResult(result({ tool: "video", modelId: "seedance-2.5", prompt: "Naga di atas laut", refs: [asset("image", "naga.png"), asset("video", "ombak.mp4"), asset("audio", "musik.mp3")], settings: { ratio: "9:16", resolution: "720p", duration: 15 } }));
    fireEvent.click(dialog.getByRole("button", { name: "Buat Ulang" }));
    expect(await screen.findByRole("heading", { name: "Video Generator", level: 1 })).toBeInTheDocument();
    expect(await screen.findByAltText("naga.png")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview video1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview audio1" })).toBeInTheDocument();
    for (const choice of ["9:16", "720p", "15 detik"]) expect(screen.getByRole("button", { name: choice, pressed: true })).toBeInTheDocument();
  });

  it("recreates a Genjutsu result with its server, resolution, prompt, reference video and images", async () => {
    const dialog = await openResult(result({ tool: "genjutsu", modelId: "genjutsu", prompt: "Ganti jadi robot", refs: [asset("video", "tari.mp4"), asset("image", "robot.png")], settings: { resolution: "1080p", server: 2 } }));
    expect(dialog.getByRole("heading", { name: "Genjutsu · Server 2" })).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Buat Ulang" }));
    expect(await screen.findByRole("heading", { name: "Genjutsu", level: 1 })).toBeInTheDocument();
    expect(await screen.findByLabelText("tari.mp4")).toBeInTheDocument();
    expect(screen.getByTestId("gj-server-2")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "1080p", pressed: true })).toBeInTheDocument();
    expect(screen.getByDisplayValue("Ganti jadi robot")).toBeInTheDocument();
    expect(screen.getByAltText("robot.png")).toBeInTheDocument();
  });

  it("recreates a Motion Control result with its model, prompt, reference video and photo", async () => {
    const dialog = await openResult(result({ tool: "motion", modelId: "kling-3-pro-server-2", prompt: "Menari pelan", refs: [asset("video", "gerak.mp4"), asset("image", "foto.png")], settings: {} }));
    expect(dialog.getByRole("heading", { name: "Kling 3 Pro · Server 2" })).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Buat Ulang" }));
    expect(await screen.findByRole("heading", { name: "Motion Control", level: 1 })).toBeInTheDocument();
    expect(await screen.findByLabelText("gerak.mp4")).toBeInTheDocument();
    expect(screen.getByTestId("mc-model-kling-3-pro-server-2")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByDisplayValue("Menari pelan")).toBeInTheDocument();
    expect(screen.getByAltText("foto.png")).toBeInTheDocument();
  });
});
