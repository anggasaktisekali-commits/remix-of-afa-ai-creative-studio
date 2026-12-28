import { Heart, Copy, Download, Trash2, RotateCcw, Play } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GENJUTSU, MOTION_CONTROL, TOOL_ROUTE, VIDEO_MODELS, videoModelLabel, expiry, type GalleryItem, type MediaKind, type UserAsset } from "@/lib/studio";
import { useI18n } from "@/lib/i18n";
import { useStudio } from "./store";

// The images, videos and audio a result was generated from; nothing when it used none.
function UsedReferences({ refs }: { refs: UserAsset[] }) {
  const { t } = useI18n();
  if (refs.length === 0) return null;
  const of = (kind: MediaKind) => refs.filter((ref) => ref.kind === kind);
  const group = (kind: MediaKind, children: React.ReactNode) => of(kind).length > 0 && (
    <div><p className="mb-2 text-xs text-muted-foreground">{t(kind)}</p>{children}</div>
  );
  return (
    <section aria-label={t("refs_used")} className="flex flex-col gap-3 rounded-xl border border-border p-3">
      <h3 className="text-sm font-medium">{t("refs_used")}</h3>
      {group("image", <div className="flex flex-wrap gap-2">{of("image").map((ref) => <img key={ref.id} src={ref.url} alt={ref.name} loading="lazy" className="h-24 w-auto max-w-full rounded-lg border border-border object-contain" />)}</div>)}
      {group("video", <div className="grid gap-2 sm:grid-cols-2">{of("video").map((ref) => <video key={ref.id} aria-label={ref.name} src={ref.url} controls playsInline preload="metadata" className="aspect-video w-full rounded-lg bg-background object-contain" />)}</div>)}
      {group("audio", <div className="flex flex-col gap-2">{of("audio").map((ref) => <div key={ref.id} className="min-w-0"><p className="truncate text-xs">{ref.name}</p><audio aria-label={ref.name} src={ref.url} controls preload="none" className="mt-1 w-full" /></div>)}</div>)}
    </section>
  );
}

export function GalleryCard({ item }: { item: GalleryItem }) {
  const { toggleFavorite, removeGallery, setRemake } = useStudio();
  const { t, n, locale, lang } = useI18n();
  const navigate = useNavigate();
  const exp = expiry(item.createdAt, Date.now());
  const model = VIDEO_MODELS.find((m) => m.id === item.modelId) ?? MOTION_CONTROL.models.find((m) => m.id === item.modelId);
  const server = item.request?.settings.server;
  const name = model ? videoModelLabel(model, lang)
    : item.request?.tool === "genjutsu" ? `${GENJUTSU.name}${server ? ` · ${t("server_number", { n: server })}` : ""}`
    : null;
  const copy = () => navigator.clipboard.writeText(item.prompt).then(() => toast.success(t("prompt_copied")));
  // Recreate opens the tool the result came from with the same model, settings, prompt and references.
  const remake = () => {
    if (item.request) {
      setRemake(item.request);
      void navigate({ to: TOOL_ROUTE[item.request.tool] });
    } else void navigate({ to: "/video", search: { prompt: item.prompt, model: item.modelId } });
  };
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="group relative aspect-video overflow-hidden rounded-xl border border-border bg-muted text-start">
          {item.kind === "video" ? <video src={item.url} preload="none" className="h-full w-full object-cover" /> : <img src={item.url} alt={item.prompt} loading="lazy" className="h-full w-full object-cover" />}
          {item.kind === "video" && <Play className="absolute start-3 top-3 h-4 w-4" />}
          {item.favorite && <Heart className="absolute end-3 top-3 h-4 w-4 fill-foreground" />}
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-background/90 p-3 text-xs text-muted-foreground">{name && `${name} · `}{new Date(item.createdAt).toLocaleDateString(locale)}</div>
        </button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-xl">
        <DialogTitle className="break-words pe-6">{name ?? t("result")}</DialogTitle>
        {/* The result keeps its own shape, and a tall one never grows past the screen. */}
        {item.kind === "video" ? <video src={item.url} controls playsInline className="mx-auto max-h-[60dvh] w-auto max-w-full rounded-lg bg-background" /> : <img src={item.url} alt={item.prompt} className="mx-auto max-h-[60dvh] w-auto max-w-full rounded-lg" />}
        <p className="whitespace-pre-wrap break-words text-sm">{item.prompt}</p>
        <p className="text-xs text-muted-foreground">{Object.entries(item.settings).map(([k, v]) => `${k}: ${v}`).join(" · ")} · {t("n_credits", { n: n(item.credits) })} · {t(exp.key, { n: exp.n })}</p>
        {item.request && <UsedReferences refs={item.request.refs} />}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={copy}><Copy /> {t("copy_prompt")}</Button>
          <Button variant="secondary" size="sm" onClick={() => toggleFavorite(item.id)}><Heart /> {item.favorite ? t("unfavorite") : t("favorite")}</Button>
          <Button variant="secondary" size="sm" asChild><a href={item.url} download><Download /> {t("download")}</a></Button>
          <Button variant="secondary" size="sm" onClick={remake}><RotateCcw /> {t("remake")}</Button>
          <Button variant="destructive" size="sm" onClick={() => confirm(t("confirm_del_result")) && removeGallery(item.id)}><Trash2 /> {t("delete")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
