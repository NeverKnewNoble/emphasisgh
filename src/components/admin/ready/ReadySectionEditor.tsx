"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useReadySectionWrites } from "@/hooks/useReadySections";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { readySectionsCollection } from "@/queries/admin";
import type { ReadySectionEditorProps, ReadySectionFormProps } from "@/types/admin";
import type { ReadySection } from "@/types/site";
import { isNotFound, saveFailure } from "@/utils/adminContent";
import { adminError, adminInput, adminLabel, adminPanel } from "@/utils/adminUi";
import { slugify } from "@/utils/format";
import { isPendingPicture } from "@/utils/pictures";
import { blankSection, sectionGroups, toReadySectionInput } from "@/utils/readyItems";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import ItemNotFound from "@/components/empty-state/admin/ItemNotFound";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";
import { AddedNote, ItemPage, QueryErrorNote } from "../collection/ItemPage";
import { TileFallback } from "../collection/AdminTiles";
import ImagePicker from "../ImagePicker";
import Switch from "../Switch";

const BACK = { href: "/admin/ready-made/sections", label: "All Shop sections" };

function ReadySectionForm({ initial, isNew, all }: ReadySectionFormProps) {
  const id = useId();
  const router = useRouter();
  const writes = useReadySectionWrites();
  const pictures = usePendingPictures("ready_image");
  const toastId = `${id}-save`;
  const [section, setSection] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = isNew || JSON.stringify(section) !== JSON.stringify(saved);
  const groups = sectionGroups(all).map((g) => g.group);

  const set = (patch: Partial<ReadySection>) => {
    setSection((s) => ({ ...s, ...patch }));
    setMessage(null);
  };

  /* A picture chosen since the last save goes to storage first. Its address goes back into the
     form (and into `ready`, which "Try again" saves), so a failed save never uploads it twice. */
  const save = async (draft: ReadySection) => {
    let ready = draft;
    try {
      if (isPendingPicture(draft.picture)) {
        notify.loading("Uploading picture…", { id: toastId });
        ready = { ...ready, picture: await pictures.upload(draft.picture, draft.slug || "section") };
        const done = ready;
        setSection((s) => (s.picture === draft.picture ? { ...s, picture: done.picture } : s));
      }
      const body = toReadySectionInput(ready);
      const result = isNew ? await writes.create.mutateAsync(body) : await writes.update.mutateAsync({ id: ready.id, patch: body });
      notify.success(isNew ? "Section added" : "Changes saved", {
        id: toastId,
        description: result.visible ? `${result.group}: ${result.name}` : `${result.name} is hidden from the Shop page`,
      });
      if (isNew) return router.replace(`/admin/ready-made/sections/${result.id}?added=1`);
      setSaved(result);
      setSection(result);
      setMessage(result.visible ? "Saved. The Shop page shows this section now." : "Saved. This section is hidden from the Shop page.");
    } catch (err) {
      const failed = saveFailure(err);
      setErrors(failed.fields);
      setMessage(failed.message);
      const first = Object.keys(failed.fields)[0];
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      if (first) notify.error(err, { id: toastId, title: "Check the highlighted fields" });
      else notify.error(err, { id: toastId, title: isNew ? "Couldn’t add the section" : "Couldn’t save your changes", retry: () => void save(ready) });
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pictures.isUploading || writes.create.isPending || writes.update.isPending) return;
    const next = { ...section, name: section.name.trim(), group: section.group.trim(), slug: slugify(section.slug || section.name) };
    const errs: Record<string, string> = {};
    if (!next.name) errs.name = "Enter the section name.";
    if (!next.group) errs.group = "Enter the group heading, such as Clothing.";
    if (next.slug && all.some((s) => s.id !== next.id && s.slug === next.slug)) errs.slug = "Another section already uses this web address.";
    setErrors(errs);
    setSection(next);
    if (Object.keys(errs).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(errs)[0]}`)?.focus();
      notify.warning("Check the highlighted fields", { id: "admin-form-check" });
      return;
    }
    await save(next);
  };

  /* no Undo: the server deletes its picture from storage; its products stay without a section */
  const remove = () => {
    const gone = saved;
    writes.remove.mutate(gone.id, {
      onSuccess: () => {
        notify.success("Section deleted", { description: `${gone.name}. Its products are still in Products for sale.` });
        router.push(BACK.href);
      },
      onError: (err) => notify.error(err, { title: "Couldn’t delete the section", retry: remove }),
    });
  };

  return (
    <ItemPage
      back={BACK}
      noun="section"
      title={isNew ? "Add a Shop section" : saved.name || "Untitled section"}
      description={isNew ? "A picture tile on the Shop page, such as T-shirts under Clothing." : undefined}
      actions={
        !isNew &&
        saved.visible && (
          <Link href={`/ready-made/c/${saved.slug}`} target="_blank" className={textLink}>
            View on the site
          </Link>
        )
      }
      dirty={dirty}
      busy={pictures.isUploading ? `Uploading picture… ${Math.round(pictures.progress)}%` : writes.create.isPending || writes.update.isPending ? "Saving…" : null}
      message={message}
      onSubmit={onSubmit}
      onDiscard={() => {
        if (isNew) return router.push(BACK.href);
        setSection(saved);
        setErrors({});
        setMessage(null);
      }}
      onDelete={isNew ? undefined : remove}
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <section aria-labelledby={`${id}-details`} className={`${adminPanel} p-5`}>
          <h2 id={`${id}-details`} className="text-[17px] font-bold">
            Section
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-name`} className={adminLabel}>
                Name
              </label>
              <input
                id={`${id}-name`}
                value={section.name}
                maxLength={80}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="T-shirts"
                aria-invalid={!!errors.name || undefined}
                className={adminInput}
              />
              {errors.name && <p className={adminError}>{errors.name}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-group`} className={adminLabel}>
                Group heading
              </label>
              <input
                id={`${id}-group`}
                value={section.group}
                maxLength={60}
                onChange={(e) => set({ group: e.target.value })}
                placeholder="Clothing"
                list={`${id}-groups`}
                aria-invalid={!!errors.group || undefined}
                className={adminInput}
              />
              <datalist id={`${id}-groups`}>
                {groups.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
              {errors.group ? (
                <p className={adminError}>{errors.group}</p>
              ) : (
                <p className="mt-1.5 text-[14px] text-graphite">Pick one in use, or type a new heading to start a group.</p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-slug`} className={adminLabel}>
                Web address
              </label>
              <div className="flex items-center">
                <span className="flex h-11 items-center rounded-l-md border border-r-0 border-line bg-paper px-3 text-[15px] text-graphite">
                  /ready-made/c/
                </span>
                <input
                  id={`${id}-slug`}
                  value={section.slug}
                  onChange={(e) => set({ slug: e.target.value })}
                  placeholder={slugify(section.name) || "from-the-name"}
                  aria-invalid={!!errors.slug || undefined}
                  className={`${adminInput} rounded-l-none`}
                />
              </div>
              {errors.slug && <p className={adminError}>{errors.slug}</p>}
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-[15px] font-semibold sm:col-span-2">
              <Switch checked={section.visible} onChange={(visible) => set({ visible })} label="Show on the Shop page" />
              Show on the Shop page
            </label>
          </div>
        </section>

        <section aria-label="Picture" className={`${adminPanel} p-5`}>
          <ImagePicker
            kind="ready_image"
            label="Tile picture"
            hint="Shown on the Shop page tile. Square works best. Any size works:"
            value={section.picture}
            onChange={(picture) => set({ picture })}
            width={800}
            height={800}
            placeholder={<TileFallback label={section.name || "Section"} />}
          />
        </section>
      </div>
    </ItemPage>
  );
}

/* The admin page of one Shop section; leave out sectionId to add a new one */
export default function ReadySectionEditor({ sectionId, added, group }: ReadySectionEditorProps) {
  const queryClient = useQueryClient();
  /* every section, so web addresses stay unique and the group headings can be offered */
  const list = useQuery(readySectionsCollection.list());
  const detail = useQuery({ ...readySectionsCollection.detail(sectionId ?? "", queryClient), enabled: !!sectionId });
  const all = list.data;

  if (list.error && !all) return <QueryErrorNote error={list.error} />;
  if (!all) return <ItemEditorSkeleton label="Loading section" />;
  if (!sectionId) return <ReadySectionForm initial={blankSection(group)} isNew all={all} />;

  const section = detail.data;
  if (!section && detail.error && !isNotFound(detail.error)) return <QueryErrorNote error={detail.error} />;
  if (!section && detail.isPending) return <ItemEditorSkeleton label="Loading section" />;
  if (!section) return <ItemNotFound back={BACK} title="This section wasn't found" linkLabel="See all Shop sections" />;
  return (
    <>
      <AddedNote show={added} noun="section" />
      <ReadySectionForm key={section.id} initial={section} isNew={false} all={all} />
    </>
  );
}
