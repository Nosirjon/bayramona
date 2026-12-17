"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Crop,
  Eye,
  Heart,
  Image as ImageIcon,
  Link as LinkIcon,
  MapPin,
  PenLine,
  Share2,
  Sparkles,
  Type,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/modules/auth/auth-context";
import { PhoneFrame } from "@/modules/workspace/invitations-landing";
import { InvitationCoverPhoto } from "@/modules/workspace/invitation-cover-photo";
import { InvitationPhotoEditor } from "@/modules/workspace/invitation-photo-editor";
import { InvitationMapPicker } from "@/modules/workspace/invitation-map-picker";
import { InvitationVenueSearch } from "@/modules/workspace/invitation-venue-search";
import { InvitationTemplateCard } from "@/modules/workspace/invitation-template-card";
import { useInvitationCatalog } from "@/modules/workspace/use-invitation-catalog";
import { EventIcon } from "@/modules/workspace/invitation-event-icon";
import { InvitationMusicPicker } from "@/modules/workspace/invitation-music-picker";
import { InvitationShareSheet } from "@/modules/workspace/invitation-share";
import { InvitationStory } from "@/modules/workspace/invitation-story";
import {
  getInvitationTemplate,
  normalizeInvitationTemplateId,
  invitationCoverOptions,
  invitationPhotoFrame,
  invitationTemplates,
  templateFitsEvent,
  templatesForEvent,
  type InvitationTemplateId,
} from "@/modules/workspace/invitation-templates";
import { getInvitationEvent, invitationEvents, invitationHeadline, invitationNameRequired, invitationWhoStep, type InvitationEventType } from "@/modules/workspace/invitation-events";
import { invitationMusicPresets, isPlayableAudioUrl } from "@/modules/workspace/invitation-music";
import { createInvitation, updateInvitation, uploadInvitationImage } from "@/modules/workspace/invitations.api";
import { InvitationMusicPlayer, coordsFromMapUrl, invitationMapEmbedSrc, invitationMapQuery, mapUrlForCoords } from "@/modules/workspace/invitation-widgets";
import type { Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { uzText } from "@/shared/i18n/uzbek";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { Button, Container } from "@/shared/ui/primitives";
import type { Invitation, InvitationScheduleItem } from "@/domain/types";

const fieldClass = "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-base outline-none transition focus:border-brand";

const STEPS = ["template", "couple", "place", "cover", "details", "finish"] as const;
type StepId = (typeof STEPS)[number];

type StudioForm = {
  title: string;
  brideName: string;
  groomName: string;
  date: string;
  locationName: string;
  address: string;
  city: string;
  mapUrl: string;
  dressCode: string;
  message: string;
};

type Draft = {
  eventType?: InvitationEventType;
  template: InvitationTemplateId;
  coverImage: string;
  form: StudioForm;
  schedule: InvitationScheduleItem[];
  musicUrl: string;
  step: StepId;
};

const draftKey = (locale: string) => `bayramona.invitation.draft.${locale}`;

function toDatetimeLocal(iso?: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 16);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function sampleDate() {
  const date = new Date();
  date.setMonth(date.getMonth() + 3);
  date.setHours(17, 0, 0, 0);
  return date.toISOString();
}

function readDraft(locale: string): Draft | null {
  try {
    const raw = window.localStorage.getItem(draftKey(locale));
    if (!raw) return null;
    const draft = JSON.parse(raw) as Draft;
    if (!draft?.form || !normalizeInvitationTemplateId(draft.template)) return null;
    // Blob previews from a previous session are gone; fall back to the template cover.
    if (draft.coverImage?.startsWith("blob:")) draft.coverImage = "";
    return draft;
  } catch {
    return null;
  }
}

export function InvitationStudio({
  locale,
  mode,
  slug,
  initial,
}: {
  locale: Locale;
  mode: "create" | "edit";
  slug?: string;
  initial?: Invitation;
}) {
  const dictionary = getDictionary(locale);
  const copy = dictionary.invitations;
  const catalog = useInvitationCatalog();
  const { token } = useAuth();
  const creating = mode === "create";
  const startingTemplate = normalizeInvitationTemplateId(initial?.template) ?? "botanica";
  const demoFor = (type: InvitationEventType) => {
    const demo = getInvitationEvent(type).demo;
    return {
      message: demo.message[locale],
      dressCode: demo.dressCode[locale],
      schedule: demo.schedule.map((item) => ({ time: item.time, title: item.title[locale], description: "" })) as InvitationScheduleItem[],
    };
  };
  const startingEvent = (invitationEvents.some((item) => item.id === initial?.eventType) ? initial?.eventType : "wedding") as InvitationEventType;

  const [step, setStep] = useState<StepId>(creating ? "template" : "couple");
  const [eventType, setEventType] = useState<InvitationEventType>(startingEvent);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [template, setTemplate] = useState<InvitationTemplateId>(startingTemplate);
  const [coverImage, setCoverImage] = useState(initial?.coverImage || getInvitationTemplate(startingTemplate).coverImage);
  const [coverUrlDraft, setCoverUrlDraft] = useState("");
  const [showCoverLink, setShowCoverLink] = useState(false);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [editorFile, setEditorFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [coverError, setCoverError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [showMapLink, setShowMapLink] = useState(() => Boolean(initial?.mapUrl && !coordsFromMapUrl(initial.mapUrl)));
  const [mapPreviewKey, setMapPreviewKey] = useState("");
  const [countdownEnabled, setCountdownEnabled] = useState(initial?.countdownEnabled !== false);
  const [rsvpEnabled, setRsvpEnabled] = useState(initial?.rsvpEnabled !== false);
  const [isPublished, setIsPublished] = useState(initial?.isPublished !== false);
  // New invitations start with a sample so the preview looks finished from the first second.
  const [musicUrl, setMusicUrl] = useState(creating ? invitationMusicPresets[0]?.src ?? "" : initial?.musicUrl || "");
  const [schedule, setSchedule] = useState<InvitationScheduleItem[]>(creating ? demoFor("wedding").schedule : initial?.schedule?.length ? initial.schedule : []);
  const [form, setForm] = useState<StudioForm>({
    title: initial?.title && initial.title !== invitationHeadline(initial, false) ? initial.title : "",
    brideName: initial?.brideName || "",
    groomName: initial?.groomName || "",
    date: toDatetimeLocal(initial?.date),
    locationName: initial?.locationName || "",
    address: initial?.address || "",
    city: initial?.city || (locale === "en" ? "Tashkent" : locale === "uz" ? uzText("Toshkent") : "Ташкент"),
    mapUrl: initial?.mapUrl || "",
    dressCode: creating ? demoFor("wedding").dressCode : initial?.dressCode || "",
    message: creating ? demoFor("wedding").message : initial?.message || "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Invitation | null>(initial ?? null);
  const [shareOpen, setShareOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [fallbackDate] = useState(sampleDate);
  // State, not a ref: the autosave must wait for the render that carries the restored draft.
  const [hydrated, setHydrated] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const currentSlug = saved?.slug ?? slug;

  // Restore an unfinished draft and apply ?theme= from the landing page (client-only).
  useEffect(() => {
    if (!creating) return;
    const draft = readDraft(locale);
    const themeParam = normalizeInvitationTemplateId(new URLSearchParams(window.location.search).get("theme"));
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from localStorage / URL */
    if (draft) {
      setTemplate(draft.template);
      if (draft.eventType) setEventType(draft.eventType);
      setForm(draft.form);
      setSchedule(draft.schedule ?? []);
      setMusicUrl(draft.musicUrl ?? "");
      setCoverImage(draft.coverImage || getInvitationTemplate(draft.template).coverImage);
      setStep(themeParam ? "couple" : draft.step || "template");
      setToast(copy.wizDraftRestored);
    }
    if (themeParam) {
      // A style made for one occasion (e.g. New Year) brings that occasion and its sample texts with it.
      const theme = getInvitationTemplate(themeParam);
      if (!draft?.eventType && theme.events !== "all" && !theme.events.includes(startingEvent)) {
        const next = demoFor(theme.events[0]);
        setEventType(theme.events[0]);
        setForm((current) => ({ ...current, message: next.message, dressCode: next.dressCode, groomName: getInvitationEvent(theme.events[0]).pair ? current.groomName : "" }));
        setSchedule(next.schedule);
      }
      setTemplate(themeParam);
      setCoverImage((current) => (draft?.coverImage && !invitationTemplates.some((t) => t.coverImage === current) ? current : getInvitationTemplate(themeParam).coverImage));
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once; demoFor only reads the locale
  }, [creating, locale, copy.wizDraftRestored, startingEvent]);

  // Keep the draft in localStorage so a closed tab does not lose the work.
  useEffect(() => {
    if (!creating || !hydrated || saved) return;
    const draft: Draft = { eventType, template, coverImage: coverImage.startsWith("blob:") ? "" : coverImage, form, schedule, musicUrl, step };
    try {
      window.localStorage.setItem(draftKey(locale), JSON.stringify(draft));
    } catch {
      // Storage may be unavailable (private mode); the draft just is not kept.
    }
  }, [creating, hydrated, saved, locale, eventType, template, coverImage, form, schedule, musicUrl, step]);

  // Keep the active step pill visible when the stepper scrolls horizontally on phones.
  useEffect(() => {
    const pill = document.querySelector<HTMLElement>('[aria-current="step"]');
    const rail = pill?.closest("ol");
    if (!pill || !rail) return;
    // Scroll only the rail itself: scrollIntoView would also drag the page sideways.
    rail.scrollTo({ left: pill.offsetLeft - (rail.clientWidth - pill.offsetWidth) / 2, behavior: "smooth" });
  }, [step]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const previewInvitation = useMemo(
    () => ({
      title: form.title,
      eventType,
      brideName: form.brideName || (locale === "en" ? "Zarina" : "Зарина"),
      groomName: form.groomName || (getInvitationEvent(eventType).pair ? (locale === "en" ? "Timur" : "Тимур") : ""),
      date: form.date || fallbackDate,
      locationName: form.locationName || copy.wizDemoVenue,
      address: form.address,
      city: form.city,
      message: form.message,
      template,
      coverImage,
      dressCode: form.dressCode,
      mapUrl: form.mapUrl,
      schedule,
      countdownEnabled,
      rsvpEnabled,
    }),
    [form, eventType, template, coverImage, schedule, countdownEnabled, rsvpEnabled, fallbackDate, locale, copy.wizDemoVenue],
  );

  const theme = getInvitationTemplate(template);
  const photoFrame = invitationPhotoFrame(theme);
  const isOwnCover = Boolean(coverImage && /\/storage\/invitations\//.test(coverImage));
  const stepIndex = STEPS.indexOf(step);
  const event = getInvitationEvent(eventType);
  const namesOk = Boolean(form.brideName.trim() && (!event.pair || form.groomName.trim()));
  const nameError = event.pair ? copy.namesRequired : invitationNameRequired[locale];
  const mapQuery = invitationMapQuery(form);
  const mapCoords = coordsFromMapUrl(form.mapUrl);
  const mapIsPin = Boolean(mapCoords && form.mapUrl === mapUrlForCoords(mapCoords));

  // The guest-side map preview reloads only after typing pauses, not on every keystroke.
  useEffect(() => {
    const next = form.mapUrl ? `u:${form.mapUrl}` : `q:${mapQuery}`;
    const id = window.setTimeout(() => setMapPreviewKey(next), 900);
    return () => window.clearTimeout(id);
  }, [form.mapUrl, mapQuery]);
  // For a couple the title defaults to the names already typed ("Иванова и Иванов"); otherwise the event's sample.
  const joiner = locale === "uz" ? " va " : locale === "en" ? " & " : " и ";
  const titlePlaceholder =
    event.pair && form.brideName.trim() && form.groomName.trim()
      ? `${form.brideName.trim()}${joiner}${form.groomName.trim()}`
      : event.subtitlePlaceholder[locale];

  function selectEvent(id: InvitationEventType) {
    const previous = demoFor(eventType);
    const next = demoFor(id);
    setEventType(id);
    // Sample text follows the event type as long as the user has not written their own.
    setForm((current) => ({
      ...current,
      message: !current.message.trim() || current.message === previous.message ? next.message : current.message,
      dressCode: !current.dressCode.trim() || current.dressCode === previous.dressCode ? next.dressCode : current.dressCode,
      groomName: getInvitationEvent(id).pair ? current.groomName : "",
    }));
    setSchedule((current) => (current.length === 0 || current.every((item, i) => item.title === previous.schedule[i]?.title) ? next.schedule : current));
    // A style made for another occasion gives way to the first one that fits this event.
    const current = getInvitationTemplate(template);
    const { tailored, universal } = templatesForEvent(id, catalog);
    const nextTemplate = templateFitsEvent(current, id) ? current.id : (tailored[0] ?? universal[0]).id;
    if (nextTemplate !== template) selectTemplate(nextTemplate);
    // A default cover that fits the occasion, unless the user already picked their own.
    setCoverImage((current) => {
      const defaults = [...invitationTemplates.map((item) => item.coverImage), ...invitationEvents.map((item) => item.cover).filter(Boolean)];
      if (current && !defaults.includes(current)) return current;
      return getInvitationEvent(id).cover ?? getInvitationTemplate(nextTemplate).coverImage;
    });
  }

  function openPreview() {
    setView("preview");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goTo(next: StepId) {
    setStep(next);
    setError("");
    setView("edit");
    topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function goNext() {
    if (step === "couple" && !namesOk) {
      setError(nameError);
      return;
    }
    goTo(STEPS[Math.min(STEPS.length - 1, stepIndex + 1)]);
  }

  function goBack() {
    goTo(STEPS[Math.max(0, stepIndex - 1)]);
  }

  function pickFile(file: File | undefined | null) {
    if (!file) return;
    setCoverError("");
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setCoverError(copy.coverBadType);
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setCoverError(copy.coverTooBig);
      return;
    }
    setSourceFile(file);
    setEditorFile(file);
  }

  async function uploadCropped(blob: Blob, previewUrl: string) {
    setEditorFile(null);
    if (!token) return;
    setUploading(true);
    setCoverError("");
    const previous = coverImage;
    setCoverImage(previewUrl);
    const result = await uploadInvitationImage(blob, token);
    setUploading(false);
    if (!result.ok) {
      setCoverImage(previous);
      setCoverError(result.message || copy.coverUploadError);
      return;
    }
    setCoverImage(result.url);
    setCoverUrlDraft("");
  }

  function selectTemplate(id: InvitationTemplateId) {
    setTemplate(id);
    setCoverImage((current) => {
      const defaults = invitationTemplates.map((item) => item.coverImage);
      if (!current || defaults.includes(current)) return getInvitationEvent(eventType).cover ?? getInvitationTemplate(id).coverImage;
      return current;
    });
  }

  function set<K extends keyof StudioForm>(key: K) {
    return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((current) => ({ ...current, [key]: event.target.value }));
  }

  function startOver() {
    try {
      window.localStorage.removeItem(draftKey(locale));
    } catch {
      // ignore
    }
    window.location.assign(localizedPath(locale, "/invitations/new"));
  }

  async function save(publish: boolean) {
    if (!token) return;
    if (!namesOk) {
      goTo("couple");
      setError(nameError);
      return;
    }
    setSubmitting(true);
    setError("");
    setIsPublished(publish);
    const payload = {
      eventType,
      title: form.title,
      brideName: form.brideName,
      groomName: form.groomName,
      date: form.date,
      locationName: form.locationName,
      address: form.address,
      city: form.city,
      mapUrl: form.mapUrl || undefined,
      dressCode: form.dressCode || undefined,
      message: form.message,
      template,
      coverImage: coverImage.startsWith("blob:") ? getInvitationTemplate(template).coverImage : coverImage,
      musicUrl: isPlayableAudioUrl(musicUrl) ? musicUrl : undefined,
      schedule: schedule
        .map((item) => ({ time: item.time?.trim() || undefined, title: item.title.trim(), description: item.description?.trim() || undefined }))
        .filter((item) => item.title),
      rsvpEnabled,
      countdownEnabled,
      isPublished: publish,
    };
    const result = currentSlug ? await updateInvitation(currentSlug, payload, token) : await createInvitation(payload, token);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setSaved(result.invitation);
    try {
      window.localStorage.removeItem(draftKey(locale));
    } catch {
      // ignore
    }
    setToast(copy.savedToast);
    setShareOpen(true);
  }

  const steps: Array<{ id: StepId; icon: LucideIcon; title: string; lead: string; done: boolean }> = [
    { id: "template", icon: Sparkles, title: copy.wizStepTemplate, lead: copy.wizLeadTemplate, done: true },
    { id: "couple", icon: Heart, title: event.pair ? copy.wizStepCouple : invitationWhoStep[locale], lead: copy.wizLeadCouple, done: namesOk && Boolean(form.date) },
    { id: "place", icon: MapPin, title: copy.wizStepPlace, lead: copy.wizLeadPlace, done: Boolean(form.locationName.trim()) },
    { id: "cover", icon: ImageIcon, title: copy.wizStepCover, lead: copy.wizLeadCover, done: isOwnCover || Boolean(sourceFile) },
    { id: "details", icon: Type, title: copy.wizStepDetails, lead: copy.wizLeadDetails, done: STEPS.indexOf("details") < stepIndex },
    { id: "finish", icon: Check, title: copy.wizStepFinish, lead: copy.wizLeadFinish, done: Boolean(saved) },
  ];
  const current = steps[stepIndex];
  const isLast = step === "finish";

  const headerTitle = namesOk ? invitationHeadline(form, false) : creating ? copy.newInvitation : copy.edit;

  return (
    <Container className="py-5 sm:py-8">
      <div ref={topRef} className="scroll-mt-20 flex items-center gap-2">
        <Link href={localizedPath(locale, "/invitations")} className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-sm text-ink-soft hover:bg-black/5 hover:text-ink">
          <ChevronLeft className="h-4 w-4" aria-hidden />
          {copy.my}
        </Link>
        <span className={cn("ml-auto rounded-full px-3 py-1 text-xs", saved && isPublished ? "bg-[#e9f3e4] text-[#3f6b2f]" : "bg-champagne text-ink-soft")}>
          {saved && isPublished ? copy.published : copy.draft}
        </span>
        {currentSlug ? (
          <button type="button" onClick={() => setShareOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm hover:bg-brand-soft">
            <Share2 className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{copy.share}</span>
          </button>
        ) : null}
        {!creating ? (
          <div className="hidden lg:block">
            <Button type="button" onClick={() => save(isPublished)} disabled={submitting} className="px-5 py-2.5">
              {copy.saveChanges}
            </Button>
          </div>
        ) : null}
      </div>
      <h1 className="mt-3 font-display text-2xl text-ink sm:text-3xl">{headerTitle}</h1>

      {/* Stepper */}
      <ol className="mt-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={copy.wizStepOf.replace("{n}", String(stepIndex + 1)).replace("{total}", String(STEPS.length))}>
        {steps.map((item, index) => {
          const active = item.id === step;
          const passed = index < stepIndex;
          return (
            <li key={item.id} className="shrink-0">
              <button
                type="button"
                onClick={() => goTo(item.id)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center gap-2 rounded-full pl-1.5 pr-3.5 text-sm transition",
                  active ? "bg-ink text-white" : "bg-white/80 text-ink-soft ring-1 ring-line/80 hover:text-ink",
                )}
              >
                <span className={cn("grid h-6 w-6 place-items-center rounded-full text-[11px]", active ? "bg-white/20" : passed || item.done ? "bg-brand text-white" : "bg-black/5")}>
                  {(passed || item.done) && !active ? <Check className="h-3.5 w-3.5" aria-hidden /> : index + 1}
                </span>
                {item.title}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(21rem,23rem)]">
        <div className={cn("min-w-0 pb-28 lg:pb-0", view === "preview" && "hidden lg:block")}>
          <section className="min-w-0 overflow-hidden rounded-[1.6rem] bg-white/85 p-4 ring-1 ring-line/80 shadow-[0_18px_40px_-30px_rgba(140,106,56,0.45)] sm:p-6">
            <p className="text-[11px] uppercase tracking-[0.24em] text-gold">{copy.wizStepOf.replace("{n}", String(stepIndex + 1)).replace("{total}", String(STEPS.length))}</p>
            <h2 className="mt-1.5 font-display text-2xl text-ink sm:text-3xl">{current.title}</h2>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-ink-soft">{current.lead}</p>
            <div className="mt-5 min-w-0">{renderStep(step)}</div>
            {error ? (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-[#fbe9e7] px-3.5 py-2.5 text-sm text-[#8a3b3b]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {error}
              </p>
            ) : null}

            {/* Desktop navigation; the mobile bar below mirrors it. */}
            <div className="mt-6 hidden items-center gap-2 lg:flex">
              {stepIndex > 0 ? (
                <button type="button" onClick={goBack} className="inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-sm text-ink-soft hover:bg-black/5 hover:text-ink">
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                  {copy.wizBack}
                </button>
              ) : null}
              <div className="ml-auto flex items-center gap-2">
                {creating && step === "template" ? (
                  <button type="button" onClick={startOver} className="min-h-11 rounded-full px-4 text-sm text-ink-soft hover:text-ink">
                    {copy.wizStartOver}
                  </button>
                ) : null}
                {isLast ? (
                  creating ? (
                    <>
                      <button type="button" onClick={() => save(false)} disabled={submitting} className="min-h-11 rounded-full border border-line bg-white px-5 text-sm hover:bg-brand-soft disabled:opacity-50">
                        {copy.wizSaveDraftBtn}
                      </button>
                      <Button type="button" onClick={() => save(true)} disabled={submitting} className="px-6 py-3">
                        {copy.wizPublishNow}
                      </Button>
                    </>
                  ) : (
                    <Button type="button" onClick={() => save(isPublished)} disabled={submitting} className="px-6 py-3">
                      {copy.saveChanges}
                    </Button>
                  )
                ) : (
                  <Button type="button" onClick={goNext} className="px-6 py-3">
                    {copy.wizNext}
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </Button>
                )}
              </div>
            </div>
          </section>
        </div>

        <aside className={cn("pb-28 lg:sticky lg:top-20 lg:pb-0", view === "edit" && "hidden lg:block")}>
          <p className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-gold">
            <Eye className="h-3.5 w-3.5" aria-hidden />
            {copy.previewLabel}
          </p>
          <PhoneFrame scroll screenClass={theme.pageClass} className="max-w-[21rem]">
            <InvitationStory invitation={previewInvitation} locale={locale} dictionary={dictionary} preview />
            {musicUrl ? (
              <InvitationMusicPlayer src={musicUrl} playLabel={copy.play} pauseLabel={copy.pause} appearance={theme.layout === "nikoh" ? "seal" : "dot"} positionClass="sticky bottom-4 z-10 ml-auto mr-4 w-fit" />
            ) : null}
          </PhoneFrame>
        </aside>
      </div>

      {/* Mobile bar: preview toggle + step navigation */}
      <div className="fixed inset-x-0 bottom-11 z-40 border-t border-line/70 bg-white/95 p-3 pb-8 backdrop-blur md:bottom-0 md:pb-3 lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <button
            type="button"
            onClick={() => setView((value) => (value === "edit" ? "preview" : "edit"))}
            aria-pressed={view === "preview"}
            className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm transition", view === "preview" ? "bg-ink text-white" : "bg-black/5 text-ink")}
          >
            {view === "preview" ? <PenLine className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            {view === "preview" ? copy.viewEditor : copy.viewPreview}
          </button>
          {stepIndex > 0 ? (
            <button type="button" onClick={goBack} aria-label={copy.wizBack} className="grid h-11 w-11 place-items-center rounded-full bg-black/5 text-ink">
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
          ) : null}
          {isLast ? (
            <Button type="button" onClick={() => save(creating ? true : isPublished)} disabled={submitting} className="min-h-11 flex-1 whitespace-nowrap px-4">
              {creating ? copy.wizPublishShort : copy.saveChanges}
            </Button>
          ) : (
            <Button type="button" onClick={goNext} className="min-h-11 flex-1 px-4">
              {copy.wizNext}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          )}
        </div>
      </div>

      {toast ? (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-[90] flex justify-center px-4">
          <span className="rounded-full bg-ink px-4 py-2 text-center text-sm text-white shadow-glow">{toast}</span>
        </div>
      ) : null}

      {mapPickerOpen ? (
        <InvitationMapPicker
          initial={mapCoords}
          initialQuery={mapQuery}
          locale={locale}
          dictionary={dictionary}
          onApply={(coords) => {
            setForm((current) => ({ ...current, mapUrl: mapUrlForCoords(coords) }));
            setShowMapLink(false);
            setMapPickerOpen(false);
          }}
          onCancel={() => setMapPickerOpen(false)}
        />
      ) : null}

      {editorFile ? (
        <InvitationPhotoEditor file={editorFile} frame={photoFrame} dictionary={dictionary} onApply={(result) => uploadCropped(result.blob, result.previewUrl)} onCancel={() => setEditorFile(null)} />
      ) : null}

      {shareOpen && saved ? (
        <InvitationShareSheet invitation={{ ...saved, isPublished }} locale={locale} dictionary={dictionary} onClose={() => setShareOpen(false)} onContinue={() => setShareOpen(false)} />
      ) : null}
    </Container>
  );

  function renderStep(id: StepId): ReactNode {
    switch (id) {
      case "template":
        return (
          <div>
            <div className="mb-5 flex flex-wrap gap-2" role="radiogroup" aria-label={event.name[locale]}>
              {invitationEvents.map((item) => {
                const active = item.id === eventType;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => selectEvent(item.id)}
                    className={cn("inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm transition", active ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-line/80 hover:ring-brand/50")}
                  >
                    <EventIcon id={item.id} className={cn("h-4 w-4", active ? "text-brand-soft" : "text-brand")} />
                    {item.name[locale]}
                  </button>
                );
              })}
            </div>
          {[
            { key: "tailored", label: copy.wizStylesFor, items: templatesForEvent(eventType, catalog).tailored },
            { key: "universal", label: copy.wizStylesAll, items: templatesForEvent(eventType, catalog).universal },
          ].map((group) =>
            group.items.length === 0 ? null : (
          <div key={group.key} className="mb-5">
          <p className="mb-2 text-[11px] uppercase tracking-[0.22em] text-ink-soft">{group.label}</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
            {group.items.map((item) => {
              const selected = template === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTemplate(item.id)}
                  aria-pressed={selected}
                  className={cn("relative overflow-hidden rounded-2xl text-left ring-1 transition", selected ? "ring-2 ring-brand" : "ring-line/80 hover:ring-brand/40")}
                >
                  <span className="relative block">
                    <InvitationTemplateCard template={item} locale={locale} />
                    {selected ? (
                      <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-white text-brand shadow">
                        <Check className="h-3.5 w-3.5" aria-hidden />
                      </span>
                    ) : null}
                  </span>
                  <span className="flex items-center justify-between gap-2 bg-white px-2.5 py-2">
                    <span className="truncate font-display text-[15px] leading-none text-ink">{item.name[locale]}</span>
                    <span className={cn("h-1.5 w-10 shrink-0 rounded-full bg-gradient-to-r", item.swatch)} />
                  </span>
                </button>
              );
            })}
          </div>
          </div>
            ),
          )}

          {/* Without the side panel (phones, tablets) the chosen style is shown live right here. */}
          <div className="mt-6 lg:hidden">
            <p className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-gold">
              <Eye className="h-3.5 w-3.5" aria-hidden />
              {copy.wizDemoPeek}
            </p>
            {/* A div, not a button: the story inside has its own RSVP buttons and buttons must not nest. */}
            <div
              role="button"
              tabIndex={0}
              onClick={openPreview}
              onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && openPreview()}
              aria-label={copy.wizDemoOpen}
              className="group relative mx-auto block w-full max-w-[17rem] cursor-pointer text-left"
            >
              <span className="relative block rounded-[2.6rem] bg-ink p-2.5 shadow-[0_40px_80px_-40px_rgba(60,40,10,0.55)]">
                <span aria-hidden className="pointer-events-none absolute left-1/2 top-3.5 z-10 h-1.5 w-16 -translate-x-1/2 rounded-full bg-white/15" />
                <div className={cn("pointer-events-none relative h-[22rem] overflow-hidden rounded-[2.1rem] bg-white", theme.pageClass)}>
                  <InvitationStory invitation={previewInvitation} locale={locale} dictionary={dictionary} preview />
                  <span className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent" />
                  <span className="absolute inset-x-0 bottom-4 flex justify-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-medium text-ink shadow transition group-active:scale-95">
                      <Eye className="h-3.5 w-3.5" aria-hidden />
                      {copy.wizDemoOpen}
                    </span>
                  </span>
                </div>
              </span>
            </div>
          </div>
          </div>
        );
      case "couple":
        return (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={event.nameLabels[0][locale]} className={event.pair ? "" : "sm:col-span-2"}>
              <input required autoFocus value={form.brideName} onChange={set("brideName")} className={fieldClass} />
            </Field>
            {event.pair && event.nameLabels[1] ? (
              <Field label={event.nameLabels[1][locale]}>
                <input required value={form.groomName} onChange={set("groomName")} className={fieldClass} />
              </Field>
            ) : null}
            <Field label={copy.fieldDate}>
              <input type="datetime-local" value={form.date} onChange={set("date")} className={fieldClass} />
            </Field>
            <Field label={`${event.subtitleLabel[locale]} (${copy.optional.toLowerCase()})`}>
              <input value={form.title} onChange={set("title")} placeholder={titlePlaceholder} className={fieldClass} />
            </Field>
          </div>
        );
      case "place":
        return (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <InvitationVenueSearch
                locale={locale}
                dictionary={dictionary}
                onPick={(hit) => {
                  setForm((current) => ({
                    ...current,
                    locationName: hit.name || current.locationName,
                    city: hit.city || current.city,
                    address: hit.address || current.address,
                    mapUrl: mapUrlForCoords(hit.coords),
                  }));
                  setShowMapLink(false);
                }}
              />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-3 sm:col-span-2 sm:grid-cols-2">
              <Field label={copy.fieldPlace}>
                <input value={form.locationName} onChange={set("locationName")} placeholder={copy.wizDemoVenue} className={fieldClass} />
              </Field>
              <Field label={copy.fieldCity}>
                <input value={form.city} onChange={set("city")} className={fieldClass} />
              </Field>
            </div>
            <Field label={copy.fieldAddress} className="sm:col-span-2">
              <input value={form.address} onChange={set("address")} className={fieldClass} />
            </Field>
            <div className="sm:col-span-2">
              <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                <MapPin className="h-4 w-4 text-brand" aria-hidden />
                {copy.mapSectionTitle}
              </p>
              <div className="mt-2 overflow-hidden rounded-2xl bg-paper-2 ring-1 ring-line/80">
                {mapPreviewKey && (mapCoords || mapQuery) ? (
                  <iframe
                    key={mapPreviewKey}
                    title={copy.map}
                    src={invitationMapEmbedSrc(mapQuery, locale, form.mapUrl)}
                    className="pointer-events-none h-40 w-full border-0 sm:h-52"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="grid h-32 place-items-center px-6 text-center text-xs text-ink-soft">{copy.mapPreview}</div>
                )}
              </div>
              <p className="mt-2 text-xs text-ink-soft">
                {mapIsPin ? (
                  <>
                    <span className="text-[#3f6b2f]">{copy.mapPinned}.</span>{" "}
                    <button type="button" onClick={() => setForm((current) => ({ ...current, mapUrl: "" }))} className="underline underline-offset-4 hover:text-ink">
                      {copy.mapReset}
                    </button>
                  </>
                ) : mapCoords ? (
                  <span className="text-[#3f6b2f]">{copy.mapLinkParsed}</span>
                ) : form.mapUrl ? (
                  copy.mapLinkOpaque
                ) : mapQuery ? (
                  copy.mapAuto
                ) : (
                  copy.mapPreview
                )}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
                <button type="button" onClick={() => setMapPickerOpen(true)} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-brand-grad px-3 text-[13px] text-white shadow-glow hover:brightness-105 sm:px-4 sm:text-sm">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="sm:hidden">{copy.mapPickShort}</span>
                  <span className="hidden sm:inline">{copy.mapPick}</span>
                </button>
                <button type="button" onClick={() => setShowMapLink((value) => !value)} className={cn("inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-white px-3 text-[13px] hover:bg-brand-soft sm:px-4 sm:text-sm", showMapLink && "border-brand bg-brand-soft")}>
                  <LinkIcon className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="sm:hidden">{copy.mapPasteLinkShort}</span>
                  <span className="hidden sm:inline">{copy.mapPasteLink}</span>
                </button>
              </div>
              {showMapLink ? (
                <Field label={copy.fieldMapUrl} className="mt-3">
                  <input type="url" value={form.mapUrl} onChange={set("mapUrl")} placeholder="https://yandex.uz/maps/…" className={fieldClass} />
                  <span className="mt-1 block text-xs text-ink-soft">{copy.mapLinkHint}</span>
                </Field>
              ) : null}
            </div>
          </div>
        );
      case "cover":
        return (
          <div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,11rem)_1fr]">
              {/* The frame itself is masked to the template's shape, so nothing shows behind an arch or a circle. */}
              <div className={cn("relative mx-auto w-full max-w-[11rem] overflow-hidden bg-paper-2", photoFrame.shapeClass)} style={{ aspectRatio: String(photoFrame.aspect) }}>
                {coverImage ? <InvitationCoverPhoto src={coverImage} sizes="176px" /> : null}
                {uploading ? <div className="absolute inset-0 grid place-items-center bg-white/70 text-xs text-ink">{copy.coverUploading}</div> : null}
              </div>

              <div className="flex flex-col justify-center gap-2.5">
                <label
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragOver(false);
                    pickFile(event.dataTransfer.files?.[0]);
                  }}
                  className={cn(
                    "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[1.2rem] border border-dashed px-4 py-5 text-center transition",
                    dragOver ? "border-brand bg-brand-soft" : "border-brand/50 bg-white hover:bg-brand-soft/60",
                  )}
                >
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => pickFile(event.target.files?.[0])} />
                  <span className="inline-flex items-center gap-2 rounded-full bg-brand-grad px-4 py-2 text-sm text-white shadow-glow">
                    <Upload className="h-4 w-4" aria-hidden />
                    {sourceFile || isOwnCover ? copy.coverReplace : copy.coverUpload}
                  </span>
                  <span className="text-xs text-ink-soft sm:hidden">{copy.coverTap}</span>
                  <span className="hidden text-xs text-ink-soft sm:inline">{copy.coverDrop}</span>
                  <span className="text-[11px] text-ink-soft/80">{copy.coverFormats}</span>
                </label>
                {coverError ? <p className="text-sm text-red-700">{coverError}</p> : null}
                <div className="flex flex-wrap gap-2 text-sm">
                  {sourceFile ? (
                    <button type="button" onClick={() => setEditorFile(sourceFile)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 hover:bg-brand-soft">
                      <Crop className="h-4 w-4" aria-hidden />
                      {copy.coverRecrop}
                    </button>
                  ) : null}
                  <button type="button" onClick={() => setShowCoverLink((value) => !value)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 hover:bg-brand-soft">
                    <LinkIcon className="h-4 w-4" aria-hidden />
                    {copy.coverLinkToggle}
                  </button>
                </div>
                {showCoverLink ? (
                  <input
                    type="url"
                    value={coverUrlDraft}
                    placeholder={copy.coverUrl}
                    onChange={(event) => {
                      const value = event.target.value;
                      setCoverUrlDraft(value);
                      if (/^https?:\/\//i.test(value.trim())) {
                        setCoverImage(value.trim());
                        setSourceFile(null);
                      }
                    }}
                    className={fieldClass}
                  />
                ) : null}
              </div>
            </div>

            <p className="mt-5 text-xs uppercase tracking-[0.2em] text-ink-soft">{copy.coverGallery}</p>
            <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
              {invitationCoverOptions.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => {
                    setCoverImage(src);
                    setSourceFile(null);
                    setCoverUrlDraft("");
                  }}
                  className={cn("relative aspect-[4/5] overflow-hidden rounded-lg ring-1 transition", coverImage === src ? "ring-2 ring-brand" : "ring-line/80 hover:ring-brand/40")}
                >
                  <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                </button>
              ))}
            </div>
          </div>
        );
      case "details":
        return (
          <div className="space-y-6">
            <div className="grid gap-3">
              <Field label={copy.fieldMessage}>
                <textarea rows={4} value={form.message} onChange={set("message")} className={fieldClass} />
              </Field>
              <Field label={copy.fieldDressCode}>
                <input value={form.dressCode} onChange={set("dressCode")} className={fieldClass} />
              </Field>
            </div>

            <div>
              <p className="text-sm font-medium text-ink">{copy.secSchedule}</p>
              <div className="mt-2 space-y-2">
                {schedule.map((item, index) => (
                  <div key={index} className="grid grid-cols-[5.5rem_1fr_auto] gap-2 rounded-xl bg-brand-soft/40 p-2 sm:grid-cols-[5.5rem_1fr_1fr_auto]">
                    <input value={item.time || ""} placeholder={copy.scheduleTime} onChange={(event) => setSchedule((current) => current.map((row, i) => (i === index ? { ...row, time: event.target.value } : row)))} className={fieldClass} />
                    <input value={item.title} placeholder={copy.scheduleTitle} onChange={(event) => setSchedule((current) => current.map((row, i) => (i === index ? { ...row, title: event.target.value } : row)))} className={fieldClass} />
                    <input
                      value={item.description || ""}
                      placeholder={copy.scheduleDescription}
                      onChange={(event) => setSchedule((current) => current.map((row, i) => (i === index ? { ...row, description: event.target.value } : row)))}
                      className={cn(fieldClass, "col-span-2 sm:col-span-1")}
                    />
                    <button type="button" className="rounded-xl px-3 text-lg text-ink-soft hover:text-ink" onClick={() => setSchedule((current) => current.filter((_, i) => i !== index))} aria-label="Remove">
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="mt-3 inline-flex items-center gap-1.5 text-sm text-brand" onClick={() => setSchedule((current) => [...current, { time: "", title: "", description: "" }])}>
                <CalendarDays className="h-4 w-4" aria-hidden />
                {copy.addSchedule}
              </button>
            </div>

            <div>
              <p className="text-sm font-medium text-ink">{copy.secMusic}</p>
              <div className="mt-2">
                <InvitationMusicPicker value={musicUrl} onChange={setMusicUrl} token={token} locale={locale} dictionary={dictionary} />
              </div>
            </div>
          </div>
        );
      case "finish": {
        const issues: Array<{ text: string; step: StepId }> = [];
        if (!namesOk) issues.push({ text: copy.namesRequired, step: "couple" });
        if (!form.date) issues.push({ text: copy.wizDateMissing, step: "couple" });
        if (!form.locationName.trim()) issues.push({ text: copy.wizPlaceMissing, step: "place" });
        return (
          <div className="space-y-5">
            <div className="grid min-w-0 gap-3 rounded-2xl bg-brand-soft/50 p-4 sm:grid-cols-2">
              <Summary label={copy.wizStepTemplate} value={theme.name[locale]} onEdit={() => goTo("template")} />
              <Summary label={event.name[locale]} value={[namesOk ? invitationHeadline(form, false) : copy.notSet, form.date ? formatDate(form.date, locale) : ""].filter(Boolean).join(" · ")} onEdit={() => goTo("couple")} />
              <Summary label={copy.wizStepPlace} value={[form.locationName, form.city].filter(Boolean).join(", ") || copy.notSet} onEdit={() => goTo("place")} />
              <Summary label={copy.wizStepDetails} value={form.message.trim() ? form.message.trim().slice(0, 70) : copy.notSet} onEdit={() => goTo("details")} />
            </div>

            {issues.length ? (
              <ul className="space-y-2">
                {issues.map((issue) => (
                  <li key={issue.text} className="flex items-start gap-2 rounded-xl bg-[#fff4e5] px-3.5 py-2.5 text-sm text-[#7a4b12]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <span className="flex-1">{issue.text}</span>
                    <button type="button" onClick={() => goTo(issue.step)} className="shrink-0 underline underline-offset-4">
                      {copy.wizFixIt}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 rounded-xl bg-[#e9f3e4] px-3.5 py-2.5 text-sm text-[#3f6b2f]">
                <Check className="h-4 w-4" aria-hidden />
                {copy.wizAllGood}
              </p>
            )}

            <div className="space-y-2">
              {!creating ? <Toggle title={copy.publishToggle} lead={copy.publishToggleLead} checked={isPublished} onChange={setIsPublished} /> : null}
              <Toggle title={copy.countdownToggle} lead={copy.countdownToggleLead} checked={countdownEnabled} onChange={setCountdownEnabled} />
              <Toggle title={copy.rsvpToggle} lead={copy.rsvpToggleLead} checked={rsvpEnabled} onChange={setRsvpEnabled} />
            </div>
          </div>
        );
      }
      default:
        return null;
    }
  }
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block text-sm", className)}>
      <span className="mb-1 block text-xs text-ink-soft">{label}</span>
      {children}
    </label>
  );
}

function Summary({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <div className="flex min-w-0 items-start gap-3 overflow-hidden rounded-xl bg-white/80 px-3.5 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-[0.18em] text-ink-soft">{label}</p>
        <p className="mt-0.5 truncate text-sm text-ink">{value}</p>
      </div>
      <button type="button" onClick={onEdit} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-black/5 hover:text-ink" aria-label={label}>
        <PenLine className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

function Toggle({ title, lead, checked, onChange }: { title: string; lead: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-white px-3.5 py-3 text-left">
      <span>
        <span className="block text-sm font-medium text-ink">{title}</span>
        <span className="mt-0.5 block text-xs text-ink-soft">{lead}</span>
      </span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-brand" : "bg-line")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition", checked ? "left-5" : "left-0.5")} />
      </span>
    </button>
  );
}
