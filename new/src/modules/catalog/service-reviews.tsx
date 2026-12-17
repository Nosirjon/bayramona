"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import type { ServiceReview } from "@/domain/types";
import { useAuth } from "@/modules/auth/auth-context";
import { loadReviews, submitReview, type RatingBreakdown } from "@/modules/catalog/catalog.api";
import { FoldToggle, ServicePanel } from "@/modules/catalog/service-panel";
import type { Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";
import { formatCount, formatDate } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { Button } from "@/shared/ui/primitives";

const LIST_CHUNK = 3;
const BREAKDOWN_MIN = 10;

function Stars({ value, onChange, size = "md" }: { value: number; onChange?: (value: number) => void; size?: "sm" | "md" }) {
  const icon = size === "sm" ? "h-3.5 w-3.5" : "h-6 w-6";
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((item) => {
        const filled = item <= value;
        const star = <Star className={cn(icon, filled ? "fill-gold text-gold" : "text-line")} />;
        if (!onChange) {
          return (
            <span key={item} aria-hidden>
              {star}
            </span>
          );
        }
        return (
          <button key={item} type="button" onClick={() => onChange(item)} className="rounded-full p-0.5" aria-label={`${item}`}>
            {star}
          </button>
        );
      })}
    </div>
  );
}

export function ServiceReviews({
  locale,
  slug,
  initialReviews,
  initialCount,
  initialRating,
  initialBreakdown,
}: {
  locale: Locale;
  slug: string;
  initialReviews: ServiceReview[];
  initialCount: number;
  initialRating: number;
  initialBreakdown?: RatingBreakdown;
}) {
  const dictionary = getDictionary(locale);
  const { user, token, ready } = useAuth();
  const [open, setOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [shown, setShown] = useState(LIST_CHUNK);
  const [filter, setFilter] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [reviews, setReviews] = useState(initialReviews);
  const [count, setCount] = useState(initialCount);
  const [rating, setRating] = useState(initialRating);
  const [breakdown, setBreakdown] = useState<RatingBreakdown>(
    initialBreakdown ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  );
  const [mine, setMine] = useState<ServiceReview | null>(null);
  const [formRating, setFormRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    loadReviews(slug, token).then((data) => {
      if (cancelled || !data) return;
      setReviews(data.reviews);
      setCount(data.reviewsCount);
      setRating(data.rating);
      setBreakdown(data.breakdown);
      setMine(data.myReview);
      if (data.myReview) {
        setFormRating(data.myReview.rating);
        setComment(data.myReview.comment);
        if (data.myReview.status === "pending" || data.myReview.status === "rejected") {
          setFormOpen(true);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug, token, ready]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await submitReview(slug, { rating: formRating, comment: comment.trim() }, token, locale);
      if (!result.ok) {
        setError(result.code === "own_service" ? dictionary.service.reviewOwn : dictionary.service.reviewError);
        return;
      }
      setReviews(result.reviews);
      setCount(result.reviewsCount);
      setRating(result.rating);
      setBreakdown(result.breakdown);
      setMine(result.myReview);
      setMessage(dictionary.service.reviewSaved);
    } catch {
      setError(dictionary.service.reviewError);
    } finally {
      setBusy(false);
    }
  }

  const canWrite = Boolean(user && token);
  const needsPasswordLogin = Boolean(user && !token);
  const latest = reviews[0];
  const filtered = filter ? reviews.filter((item) => item.rating === filter) : reviews;
  const visible = filtered.slice(0, shown);
  const hidden = Math.max(0, filtered.length - shown);
  const nextChunk = Math.min(LIST_CHUNK, hidden);
  const showBreakdown = count >= BREAKDOWN_MIN;

  function expand(nextForm = false) {
    setOpen(true);
    if (nextForm) setFormOpen(true);
  }

  return (
    <ServicePanel
      id="reviews"
      title={dictionary.service.reviews}
      extra={
        <FoldToggle
          open={open}
          moreLabel={count ? dictionary.service.more : dictionary.service.writeReview}
          lessLabel={dictionary.service.less}
          onClick={() => {
            if (open) {
              setOpen(false);
              setFormOpen(false);
              setShown(LIST_CHUNK);
              setFilter(null);
              return;
            }
            expand(count === 0);
          }}
        />
      }
    >
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5 text-ink">
          <Star className="h-4 w-4 fill-gold text-gold" />
          <span className="font-medium">{rating}</span>
        </span>
        <span className="text-ink-soft">
          {formatCount(count, locale, dictionary.common.reviewsOne, dictionary.common.reviewsFew, dictionary.common.reviews)}
        </span>
      </div>

      {!open ? (
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-ink-soft">
          {mine?.status === "pending"
            ? dictionary.service.reviewPending
            : mine?.status === "rejected"
              ? dictionary.service.reviewRejected
              : latest
                ? `${latest.author}: «${latest.comment}»`
                : dictionary.service.reviewsEmpty}
        </p>
      ) : (
        <div className="mt-4 border-t border-line/70 pt-4">
          {showBreakdown ? (
            <ul className="mb-4 space-y-1.5">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const n = breakdown[star];
                const pct = count ? Math.round((n / count) * 100) : 0;
                const active = filter === star;
                return (
                  <li key={star}>
                    <button
                      type="button"
                      onClick={() => {
                        setFilter(active ? null : star);
                        setShown(LIST_CHUNK);
                      }}
                      className={cn(
                        "grid w-full grid-cols-[1.25rem_1fr_1.5rem] items-center gap-2 rounded-lg px-1 py-0.5 text-left text-xs transition",
                        active ? "bg-brand-soft text-ink" : "text-ink-soft hover:bg-[#fbf6ef]",
                      )}
                    >
                      <span>{star}★</span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-[#f3ebe1]">
                        <span className="block h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="tabular-nums text-right">{n}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}

          {filter ? (
            <button
              type="button"
              className="mb-3 text-xs text-ink-soft underline-offset-2 hover:text-ink hover:underline"
              onClick={() => {
                setFilter(null);
                setShown(LIST_CHUNK);
              }}
            >
              {dictionary.service.reviewsAll}
            </button>
          ) : null}

          {filtered.length === 0 ? (
            <p className="text-sm text-ink-soft">{dictionary.service.reviewsEmpty}</p>
          ) : (
            <ul className="space-y-4">
              {visible.map((item) => (
                <li key={item.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars value={item.rating} size="sm" />
                    <span className="text-sm font-medium text-ink">{item.author}</span>
                    <span className="text-xs text-ink-soft">{formatDate(item.createdAt, locale)}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-4 text-sm leading-6 text-ink-soft">{item.comment}</p>
                </li>
              ))}
            </ul>
          )}

          {hidden > 0 ? (
            <button
              type="button"
              className="mt-3 text-sm text-ink-soft underline-offset-2 hover:text-ink hover:underline"
              onClick={() => setShown((value) => value + LIST_CHUNK)}
            >
              {dictionary.service.reviewsMore} {nextChunk}
            </button>
          ) : null}

          <div className="mt-5">
            {!formOpen ? (
              <button
                type="button"
                className="text-sm font-medium text-ink underline-offset-2 hover:underline"
                onClick={() => setFormOpen(true)}
              >
                {mine ? dictionary.service.updateReview : dictionary.service.writeReview}
              </button>
            ) : !ready ? null : !user ? (
              <p className="text-sm text-ink-soft">
                {dictionary.service.reviewNeedLogin}{" "}
                <a href={localizedPath(locale, "/auth/login")} className="text-ink underline-offset-2 hover:underline">
                  {dictionary.service.reviewLogin}
                </a>
              </p>
            ) : needsPasswordLogin ? (
              <p className="text-sm text-ink-soft">
                {dictionary.service.reviewNeedPassword}{" "}
                <a href={localizedPath(locale, "/auth/login")} className="text-ink underline-offset-2 hover:underline">
                  {dictionary.service.reviewLogin}
                </a>
              </p>
            ) : canWrite ? (
              <form className="space-y-3" onSubmit={onSubmit}>
                {mine?.status === "pending" ? (
                  <p className="text-sm text-ink-soft">{dictionary.service.reviewPending}</p>
                ) : null}
                {mine?.status === "rejected" ? (
                  <p className="text-sm text-red-700">{dictionary.service.reviewRejected}</p>
                ) : null}
                <div>
                  <p className="mb-1.5 text-sm">{dictionary.service.yourRating}</p>
                  <Stars value={formRating} onChange={setFormRating} />
                </div>
                <label className="block text-sm">
                  {dictionary.service.yourComment}
                  <textarea
                    required
                    minLength={8}
                    maxLength={2000}
                    rows={3}
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder={dictionary.service.reviewPlaceholder}
                    className="mt-1.5 w-full rounded-2xl border border-line bg-[#fbf6ef] px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-brand/40 focus:ring-2 focus:ring-brand/15"
                  />
                </label>
                {error ? <p className="text-sm text-red-700">{error}</p> : null}
                {message ? <p className="text-sm text-ink-soft">{message}</p> : null}
                <Button type="submit" disabled={busy || comment.trim().length < 8} className="px-5 py-2.5">
                  {mine ? dictionary.service.updateReview : dictionary.service.submitReview}
                </Button>
              </form>
            ) : null}
          </div>
        </div>
      )}
    </ServicePanel>
  );
}
