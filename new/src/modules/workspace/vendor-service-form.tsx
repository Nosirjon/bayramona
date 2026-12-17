"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { loadCategories, loadCities } from "@/modules/catalog/catalog.api";
import { cityLabel, cityValue, fallbackCities } from "@/modules/catalog/city";
import {
  createVendorService,
  deleteVendorService,
  updateVendorService,
  type VendorServicePayload,
} from "@/modules/workspace/vendor-services.api";
import type { BookingMethod, CatalogCity, Category, Service, ServiceType } from "@/domain/types";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { Button } from "@/shared/ui/primitives";

const fieldClass =
  "mt-1.5 w-full rounded-2xl border border-line bg-[#fbf6ef] px-4 py-3 text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-brand/40 focus:ring-2 focus:ring-brand/15";

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;
const TYPES: ServiceType[] = ["piece", "daily", "hourly", "per_guest", "custom"];
const BOOKING: BookingMethod[] = ["form", "phone", "both"];

type MediaItem = { key: string; url: string; file?: File };

function toMedia(urls: string[] = [], keys: string[] = []): MediaItem[] {
  return urls.map((url, index) => ({ url, key: keys[index] || url }));
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl bg-white p-5 ring-1 ring-line">
      <h2 className="font-display text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export function VendorServiceForm({
  locale,
  dictionary,
  token,
  service,
}: {
  locale: Locale;
  dictionary: Dictionary;
  token: string;
  service?: Service;
}) {
  const router = useRouter();
  const copy = dictionary.vendor;
  const bookingLabel = { form: copy.bookingForm, phone: copy.bookingPhone, both: copy.bookingBoth };
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<CatalogCity[]>(fallbackCities);
  const [title, setTitle] = useState(service?.title[locale] || service?.title.ru || "");
  const [description, setDescription] = useState(service?.description[locale] || service?.description.ru || "");
  const [extra, setExtra] = useState(service?.additionalInfo?.[locale] || service?.additionalInfo?.ru || "");
  const [category, setCategory] = useState(service?.categorySlug || service?.categoryId || "");
  const [city, setCity] = useState(service?.city || "Ташкент");
  const [price, setPrice] = useState(service?.price ? String(service.price) : "");
  const [negotiable, setNegotiable] = useState(Boolean(service?.priceNegotiable));
  const [serviceType, setServiceType] = useState<ServiceType>(service?.serviceType || "piece");
  const [booking, setBooking] = useState<BookingMethod>(service?.bookingMethod || "form");
  const [minQty, setMinQty] = useState(String(service?.minQuantity || 1));
  const [maxQty, setMaxQty] = useState(service?.maxQuantity ? String(service.maxQuantity) : "");
  const [requiresDate, setRequiresDate] = useState(Boolean(service?.requiresDate));
  const [advanceDays, setAdvanceDays] = useState(String(service?.advanceBookingDays ?? 1));
  const [days, setDays] = useState<number[]>(service?.availableDays?.length ? service.availableDays : [0, 1, 2, 3, 4, 5, 6]);
  const [timeFrom, setTimeFrom] = useState(service?.availableFrom || "");
  const [timeTo, setTimeTo] = useState(service?.availableTo || "");
  const [phone, setPhone] = useState(service?.phone || "");
  const [instagram, setInstagram] = useState(service?.instagram || "");
  const [telegram, setTelegram] = useState(service?.telegram || "");
  const [whatsapp, setWhatsapp] = useState(service?.whatsapp || "");
  const [latitude, setLatitude] = useState(service?.latitude ? String(service.latitude) : "");
  const [longitude, setLongitude] = useState(service?.longitude ? String(service.longitude) : "");
  const [photos, setPhotos] = useState<MediaItem[]>(() => toMedia(service?.images, service?.imageKeys));
  const [videos, setVideos] = useState<MediaItem[]>(() => toMedia(service?.videos, service?.videoKeys));
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [newVideos, setNewVideos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadCategories().then((items) => {
      setCategories(items);
      setCategory((current) => current || items[0]?.slug || "");
    });
    loadCities().then((items) => {
      if (items.length) setCities(items);
    });
  }, []);

  const priceRequired = !negotiable && serviceType !== "custom";
  const priceLabel = copy.priceByType[serviceType];

  const photoPreviews = useMemo(
    () => [...photos, ...newPhotos.map((file) => ({ key: file.name, url: URL.createObjectURL(file), file }))],
    [photos, newPhotos],
  );
  const videoPreviews = useMemo(
    () => [...videos, ...newVideos.map((file) => ({ key: file.name, url: URL.createObjectURL(file), file }))],
    [videos, newVideos],
  );

  function toggleDay(day: number) {
    setDays((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort()));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const payload: VendorServicePayload = {
      title: title.trim(),
      description: description.trim(),
      additional_info: extra.trim() || undefined,
      category,
      city,
      price: negotiable ? 0 : Number(price) || 0,
      price_negotiable: negotiable,
      service_type: serviceType,
      booking_method: booking,
      min_quantity: Number(minQty) || 1,
      max_quantity: maxQty ? Number(maxQty) : null,
      requires_date: requiresDate,
      advance_booking_days: Number(advanceDays) || 0,
      available_days: requiresDate ? days : [],
      available_from: requiresDate && timeFrom ? timeFrom : null,
      available_to: requiresDate && timeTo ? timeTo : null,
      phone: phone.trim() || undefined,
      instagram: instagram.trim() || undefined,
      telegram: telegram.trim() || undefined,
      whatsapp: whatsapp.trim() || undefined,
      latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null,
      keep_images: photos.map((item) => item.key),
      keep_videos: videos.map((item) => item.key),
      images: photos.map((item) => item.key),
    };
    const files = { images: newPhotos, videos: newVideos };
    const result = service
      ? await updateVendorService(service.slug, payload, token, files)
      : await createVendorService(payload, token, files);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.push(localizedPath(locale, "/vendor/services"));
  }

  async function onDelete() {
    if (!service || busy || !confirm(copy.confirmDelete)) return;
    setBusy(true);
    const result = await deleteVendorService(service.slug, token);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.push(localizedPath(locale, "/vendor/services"));
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-5">
      {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}

      <Section title={copy.sectionBasics}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            {copy.serviceTitle}
            <input required value={title} onChange={(event) => setTitle(event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-sm">
            {copy.category}
            <select required value={category} onChange={(event) => setCategory(event.target.value)} className={fieldClass}>
              {categories.map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name[locale]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            {dictionary.common.city}
            <select required value={city} onChange={(event) => setCity(event.target.value)} className={fieldClass}>
              {cities.map((item) => (
                <option key={item.slug} value={cityValue(item)}>
                  {cityLabel(item, locale)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm">
          {copy.serviceDescription}
          <textarea required rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm">
          {copy.extraInfo}
          <textarea rows={3} value={extra} onChange={(event) => setExtra(event.target.value)} className={fieldClass} />
        </label>
      </Section>

      <Section title={copy.sectionPricing}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            {copy.serviceKind}
            <select value={serviceType} onChange={(event) => setServiceType(event.target.value as ServiceType)} className={fieldClass}>
              {TYPES.map((item) => (
                <option key={item} value={item}>
                  {copy.typeHint[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            {copy.bookingMethod}
            <select value={booking} onChange={(event) => setBooking(event.target.value as BookingMethod)} className={fieldClass}>
              {BOOKING.map((item) => (
                <option key={item} value={item}>
                  {bookingLabel[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={negotiable} onChange={(event) => setNegotiable(event.target.checked)} />
            {copy.negotiable}
          </label>
          <label className="block text-sm">
            {priceLabel}
            <input
              type="number"
              min={0}
              required={priceRequired}
              disabled={negotiable}
              value={negotiable ? "" : price}
              onChange={(event) => setPrice(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm">
            {copy.minQty}
            <input type="number" min={1} required value={minQty} onChange={(event) => setMinQty(event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-sm">
            {copy.maxQty}
            <input type="number" min={1} value={maxQty} onChange={(event) => setMaxQty(event.target.value)} className={fieldClass} />
          </label>
        </div>
      </Section>

      <Section title={copy.sectionCalendar}>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={requiresDate} onChange={(event) => setRequiresDate(event.target.checked)} />
          {copy.requiresDate}
        </label>
        {requiresDate ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-sm">
                {copy.advanceDays}
                <input type="number" min={0} value={advanceDays} onChange={(event) => setAdvanceDays(event.target.value)} className={fieldClass} />
              </label>
              <label className="block text-sm">
                {copy.timeFrom}
                <input type="time" value={timeFrom} onChange={(event) => setTimeFrom(event.target.value)} className={fieldClass} />
              </label>
              <label className="block text-sm">
                {copy.timeTo}
                <input type="time" value={timeTo} onChange={(event) => setTimeTo(event.target.value)} className={fieldClass} />
              </label>
            </div>
            <fieldset>
              <legend className="text-sm">{copy.days}</legend>
              <p className="mt-1 text-xs text-ink-soft">{copy.daysHint}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {DAYS.map((day) => (
                  <label key={day} className={`cursor-pointer rounded-full px-3 py-1.5 text-sm ring-1 ${days.includes(day) ? "chip-on" : "ring-line text-ink-soft"}`}>
                    <input type="checkbox" className="sr-only" checked={days.includes(day)} onChange={() => toggleDay(day)} />
                    {copy.weekDays[day]}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        ) : null}
      </Section>

      <Section title={copy.sectionContacts}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            {dictionary.service.phone}
            <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+998 90 123 45 67" className={fieldClass} />
          </label>
          <label className="block text-sm">
            {copy.instagram}
            <input value={instagram} onChange={(event) => setInstagram(event.target.value)} placeholder="@studio" className={fieldClass} />
          </label>
          <label className="block text-sm">
            {copy.telegram}
            <input value={telegram} onChange={(event) => setTelegram(event.target.value)} placeholder="@username" className={fieldClass} />
          </label>
          <label className="block text-sm">
            {copy.whatsapp}
            <input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="+998 90 123 45 67" className={fieldClass} />
          </label>
          <label className="block text-sm">
            {copy.latitude}
            <input value={latitude} onChange={(event) => setLatitude(event.target.value)} placeholder="41.3111" className={fieldClass} />
          </label>
          <label className="block text-sm">
            {copy.longitude}
            <input value={longitude} onChange={(event) => setLongitude(event.target.value)} placeholder="69.2797" className={fieldClass} />
          </label>
        </div>
      </Section>

      <Section title={copy.sectionMedia}>
        <label className="block text-sm">
          {copy.photos}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className={fieldClass}
            onChange={(event) => setNewPhotos(Array.from(event.target.files ?? []))}
          />
          <span className="mt-1 block text-xs text-ink-soft">{copy.photoHint}</span>
        </label>
        {photoPreviews.length > 0 ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {photoPreviews.map((item) => (
              <figure key={item.key} className="relative overflow-hidden rounded-2xl bg-[#eadfd4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt="" className="h-24 w-full object-cover" />
                <button
                  type="button"
                  className="absolute inset-x-0 bottom-0 bg-black/55 py-1 text-xs text-white"
                  onClick={() => {
                    if (item.file) setNewPhotos((current) => current.filter((file) => file !== item.file));
                    else setPhotos((current) => current.filter((photo) => photo.key !== item.key));
                  }}
                >
                  {copy.removeMedia}
                </button>
              </figure>
            ))}
          </div>
        ) : null}
        <label className="block text-sm">
          {copy.videos}
          <input
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            multiple
            className={fieldClass}
            onChange={(event) => setNewVideos(Array.from(event.target.files ?? []))}
          />
          <span className="mt-1 block text-xs text-ink-soft">{copy.videoHint}</span>
        </label>
        {videoPreviews.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {videoPreviews.map((item) => (
              <figure key={item.key} className="relative overflow-hidden rounded-2xl bg-[#eadfd4]">
                <video src={item.url} muted className="h-28 w-full object-cover" />
                <button
                  type="button"
                  className="absolute inset-x-0 bottom-0 bg-black/55 py-1 text-xs text-white"
                  onClick={() => {
                    if (item.file) setNewVideos((current) => current.filter((file) => file !== item.file));
                    else setVideos((current) => current.filter((video) => video.key !== item.key));
                  }}
                >
                  {copy.removeMedia}
                </button>
              </figure>
            ))}
          </div>
        ) : null}
      </Section>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button type="submit" className="px-5 py-2" disabled={busy}>
          {service ? copy.saveService : copy.createService}
        </Button>
        <Button href={localizedPath(locale, "/vendor/services")} variant="line" className="px-5 py-2">
          {dictionary.dashboard.cancel}
        </Button>
        {service ? (
          <Button type="button" variant="line" className="px-5 py-2" disabled={busy} onClick={onDelete}>
            {copy.deleteService}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
