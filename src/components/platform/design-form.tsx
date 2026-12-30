"use client";

import type { Language } from "@prisma/client";
import Image from "next/image";
import { useState, useTransition, type ReactNode } from "react";
import { saveDesign, uploadImage } from "@/app/(platform)/actions";
import { getPlatformText, type PlatformError } from "@/i18n/platform";
import {
  FONT_IDS,
  getTextColor,
  THEME_IDS,
  type Design,
  type FontId,
  type ThemeId,
} from "@/lib/design";

type Props = {
  siteId: string;
  siteName: string;
  lang: Language;
  saved: Design;
  fontClasses: Record<FontId, string>;
};

const COLOURS = [
  "#0f766e",
  "#1d4ed8",
  "#6d28d9",
  "#be123c",
  "#c2410c",
  "#a16207",
  "#15803d",
  "#171717",
];

export function DesignForm({ siteId, siteName, lang, saved, fontClasses }: Props) {
  const t = getPlatformText(lang);
  const [design, setDesign] = useState(saved);
  const [lastSaved, setLastSaved] = useState(saved);
  const [message, setMessage] = useState<{ error: PlatformError } | { text: string } | null>(null);
  const [isPending, start] = useTransition();
  const hasChanges = JSON.stringify(design) !== JSON.stringify(lastSaved);

  function change(part: Partial<Design>) {
    setDesign((current) => ({ ...current, ...part }));
    setMessage(null);
  }

  const save = (publish: boolean) =>
    start(async () => {
      const result = await saveDesign(siteId, design, publish);
      if ("error" in result) return setMessage(result);
      setLastSaved(design);
      setMessage({ text: publish ? t.published : t.saved });
    });

  function move(index: number, by: number) {
    const sections = [...design.sections];
    const [section] = sections.splice(index, 1);
    sections.splice(index + by, 0, section);
    change({ sections });
  }

  const text = (
    key: "tagline" | "announcement" | "facebook" | "instagram" | "whatsapp",
    maxLength: number,
  ) => ({
    value: design[key],
    maxLength,
    onChange: (event: { target: { value: string } }) => change({ [key]: event.target.value }),
  });
  const contact = (key: keyof Design["contact"], maxLength: number) => ({
    value: design.contact[key],
    maxLength,
    onChange: (event: { target: { value: string } }) =>
      change({ contact: { ...design.contact, [key]: event.target.value } }),
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        save(button?.value === "publish");
      }}
    >
      <div className="space-y-6">
        <Section title={t.theme}>
          <div className="grid gap-4 sm:grid-cols-2">
            {THEME_IDS.map((id) => (
              <label
                key={id}
                className="cursor-pointer rounded-lg border-2 border-rule p-3 has-checked:border-khata has-focus-visible:outline-3"
              >
                <ThemeSketch id={id} colour={design.primaryColor} name={siteName} />
                <span className="mt-3 flex items-start gap-3">
                  <input
                    type="radio"
                    name="theme"
                    checked={design.theme === id}
                    onChange={() => change({ theme: id })}
                    className="mt-1.5 size-4 accent-khata"
                  />
                  <span>
                    <span className="block text-lg font-bold">{t.themes[id].name}</span>
                    <span className="text-ink/70">{t.themes[id].text}</span>
                  </span>
                </span>
              </label>
            ))}
          </div>
          <fieldset>
            <legend className="mb-2 font-medium">{t.colour}</legend>
            <div className="flex flex-wrap items-center gap-2">
              {COLOURS.map((colour) => (
                <button
                  key={colour}
                  type="button"
                  aria-label={colour}
                  aria-pressed={design.primaryColor === colour}
                  onClick={() => change({ primaryColor: colour })}
                  style={{ backgroundColor: colour }}
                  className="size-11 rounded-full ring-ink ring-offset-2 aria-pressed:ring-3"
                />
              ))}
              <input
                type="color"
                aria-label={t.colour}
                value={design.primaryColor}
                onChange={(event) => change({ primaryColor: event.target.value })}
                className="h-11 w-16 cursor-pointer rounded border border-ink/40 bg-white p-1"
              />
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-medium">{t.font}</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {FONT_IDS.map((id) => (
                <label
                  key={id}
                  className="flex cursor-pointer items-center gap-3 rounded-md border border-ink/30 px-4 py-2 has-checked:border-khata has-checked:ring-1 has-checked:ring-khata"
                >
                  <input
                    type="radio"
                    name="font"
                    checked={design.font === id}
                    onChange={() => change({ font: id })}
                    className="size-4 accent-khata"
                  />
                  <span>
                    <span className={`block text-xl ${fontClasses[id]}`}>আমার দোকান Shop</span>
                    <span className="text-sm text-ink/70">{t.fonts[id]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <ImageField
            siteId={siteId}
            lang={lang}
            label={t.logo}
            hint={t.logoHint}
            imageId={design.logoId}
            onChange={(logoId) => change({ logoId })}
          />
        </Section>

        <Section title={t.homeSections} hint={t.homeSectionsHint}>
          <ol className="divide-y divide-rule rounded-md border border-ink/30">
            {design.sections.map(({ id, visible }, index) => (
              <li key={id} className="flex items-center gap-2 px-4">
                <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() =>
                      change({
                        sections: design.sections.map((section) =>
                          section.id === id ? { id, visible: !visible } : section,
                        ),
                      })
                    }
                    className="size-4 accent-khata"
                  />
                  {t.sections[id]}
                </label>
                <button
                  type="button"
                  aria-label={`${t.moveUp}: ${t.sections[id]}`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                  className="size-11 text-xl disabled:opacity-25"
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`${t.moveDown}: ${t.sections[id]}`}
                  disabled={index === design.sections.length - 1}
                  onClick={() => move(index, 1)}
                  className="size-11 text-xl disabled:opacity-25"
                >
                  ↓
                </button>
              </li>
            ))}
          </ol>
        </Section>

        <Section title={t.banner}>
          <TextField
            label={t.bannerTitle}
            hint={t.bannerTitleHint}
            value={design.banner.title}
            maxLength={80}
            onChange={(event) =>
              change({ banner: { ...design.banner, title: event.target.value } })
            }
          />
          <TextField
            label={t.bannerText}
            value={design.banner.text}
            maxLength={200}
            onChange={(event) => change({ banner: { ...design.banner, text: event.target.value } })}
          />
          <ImageField
            siteId={siteId}
            lang={lang}
            label={t.bannerImage}
            imageId={design.banner.imageId}
            onChange={(imageId) => change({ banner: { ...design.banner, imageId } })}
          />
        </Section>

        <Section title={t.aboutText}>
          <TextField label={t.shopTagline} hint={t.shopTaglineHint} {...text("tagline", 120)} />
          <TextField
            label={t.announcement}
            hint={t.announcementHint}
            {...text("announcement", 160)}
          />
          <label className="block font-medium">
            {t.aboutText}
            <textarea
              rows={5}
              maxLength={1500}
              value={design.about}
              onChange={(event) => change({ about: event.target.value })}
              className="khata-input mt-1"
            />
          </label>
        </Section>

        <Section title={t.contact}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={t.phone} type="tel" {...contact("phone", 30)} />
            <TextField label={t.email} type="email" {...contact("email", 120)} />
          </div>
          <TextField label={t.shopAddress} {...contact("address", 200)} />
          <TextField
            label={t.whatsApp}
            hint={t.whatsAppHint}
            type="tel"
            {...text("whatsapp", 30)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Facebook"
              type="url"
              pattern="https://.*"
              placeholder="https://facebook.com/…"
              {...text("facebook", 300)}
            />
            <TextField
              label="Instagram"
              type="url"
              pattern="https://.*"
              placeholder="https://instagram.com/…"
              {...text("instagram", 300)}
            />
          </div>
        </Section>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-ink/20 bg-page px-4 py-3">
        <button value="publish" disabled={isPending} className="khata-button">
          {t.publish}
        </button>
        <button value="draft" disabled={isPending || !hasChanges} className="khata-button-plain">
          {t.saveDraft}
        </button>
        {hasChanges ? (
          <span className="text-sm">{t.previewHint}</span>
        ) : (
          <a
            href={`/dashboard/${siteId}/preview`}
            target="_blank"
            className="px-2 py-2 font-semibold underline underline-offset-4"
          >
            {t.preview}
          </a>
        )}
        <p role="status" className="w-full font-medium sm:w-auto">
          {isPending
            ? t.wait
            : message &&
              ("error" in message ? (
                <span className="text-khata">{t.errors[message.error]}</span>
              ) : (
                message.text
              ))}
        </p>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-5 rounded-lg bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        {hint && <p className="text-ink/70">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

type TextFieldProps = { label: string; hint?: string } & React.ComponentProps<"input">;

function TextField({ label, hint, ...input }: TextFieldProps) {
  return (
    <label className="block font-medium">
      {label}
      <input {...input} className="khata-input mt-1" />
      {hint && <span className="mt-1 block text-sm font-normal text-ink/70">{hint}</span>}
    </label>
  );
}

type ImageFieldProps = {
  siteId: string;
  lang: Language;
  label: string;
  hint?: string;
  imageId: string | null;
  onChange: (id: string | null) => void;
};

function ImageField({ siteId, lang, label, hint, imageId, onChange }: ImageFieldProps) {
  const t = getPlatformText(lang);
  const [error, setError] = useState<PlatformError | null>(null);
  const [isPending, start] = useTransition();

  const upload = (file: File) =>
    start(async () => {
      // Checked here too: a much larger request would be cut off without a clear answer
      if (file.size > 2 * 1024 * 1024) return setError("image");
      const form = new FormData();
      form.set("file", file);
      const result = await uploadImage(siteId, form);
      setError("error" in result ? result.error : null);
      if ("id" in result) onChange(result.id);
    });

  return (
    <div>
      <p className="font-medium">{label}</p>
      {hint && <p className="text-sm text-ink/70">{hint}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-4">
        {imageId && (
          <Image
            src={`/media/${imageId}`}
            alt=""
            width={240}
            height={96}
            className="h-24 w-auto rounded border border-rule object-contain"
          />
        )}
        <label className="khata-button-plain cursor-pointer has-focus-visible:outline-3">
          {isPending ? t.uploading : t.chooseImage}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={isPending}
            onChange={(event) => {
              const file = event.target.files?.[0];
              // Allows choosing the same file again
              event.target.value = "";
              if (file) upload(file);
            }}
            className="sr-only"
          />
        </label>
        {imageId && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="min-h-11 underline underline-offset-4"
          >
            {t.removeImage}
          </button>
        )}
      </div>
      <p role="alert" className="font-medium text-khata">
        {error && t.errors[error]}
      </p>
    </div>
  );
}

/** Small drawing of a theme's home page in the chosen colour. */
function ThemeSketch({ id, colour, name }: { id: ThemeId; colour: string; name: string }) {
  const tint = { backgroundColor: `color-mix(in oklab, ${colour} 14%, white)` };
  const main = { backgroundColor: colour, color: getTextColor(colour) };
  if (id === "classic")
    return (
      <div aria-hidden className="aspect-[4/3] overflow-hidden border border-rule bg-white">
        <div className="flex h-[12%] items-center gap-2 px-2 text-[10px] font-bold">
          <span className="max-w-24 truncate">{name}</span>
          <span className="h-2.5 flex-1 border border-neutral-400" />
        </div>
        <div style={main} className="flex h-[34%] items-center px-3 text-base font-bold">
          <span className="truncate">{name}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 p-2">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="rounded-sm border border-neutral-300 p-0.5">
              <div style={tint} className="aspect-square" />
              <div className="my-1 h-1 w-3/4 bg-neutral-400" />
            </div>
          ))}
        </div>
      </div>
    );
  return (
    <div aria-hidden className="aspect-[4/3] overflow-hidden border border-rule bg-white">
      <div className="flex h-[12%] items-center justify-center text-xs font-semibold">
        <span className="max-w-32 truncate">{name}</span>
      </div>
      <div style={tint} className="flex h-[48%] items-end p-3 text-3xl leading-none font-semibold">
        <span className="truncate">{name}</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-px">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} style={tint} className="aspect-[3/4]" />
        ))}
      </div>
    </div>
  );
}
