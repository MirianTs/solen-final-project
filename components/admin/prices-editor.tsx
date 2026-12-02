"use client";

import { useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { toast } from "sonner";
import {
  createColumn,
  createService,
  deleteColumn,
  deleteService,
  saveOrder,
  updateColumn,
  updateService,
} from "@/app/admin/actions/prices";
import type { Tables } from "@/lib/supabase/database.types";
import { SortableItem, SortableList } from "./sortable";

// In the UI a price column is a "სექცია" (group on the site) and a service is a "ბარათი" (one card with a price).
type Service = Pick<Tables<"services">, "id" | "name" | "price">;
type Column = { id: string; title: string; services: Service[] };

export function PricesEditor({ initial }: { initial: Column[] }) {
  const [columns, setColumns] = useState(initial);
  const [, startTransition] = useTransition();

  function persistOrder(next: Column[], previous: Column[]) {
    setColumns(next);
    startTransition(async () => {
      const result = await saveOrder({
        columns: next.map((c) => c.id),
        services: Object.fromEntries(next.map((c) => [c.id, c.services.map((s) => s.id)])),
      });
      if (result.ok) {
        toast.success("რიგი შენახულია");
      } else {
        setColumns(previous);
        toast.error(result.error);
      }
    });
  }

  function patchColumn(id: string, fn: (c: Column) => Column) {
    setColumns((cols) => cols.map((c) => (c.id === id ? fn(c) : c)));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-card border border-line bg-card p-4 text-sm leading-relaxed text-muted">
        <p>
          <b className="text-fg">ბარათი</b> — ერთი სერვისი და მისი ფასი (მაგ. „რადიატორის მონტაჟი“ — „60₾-დან“).{" "}
          <b className="text-fg">სექცია</b> — ბარათების ჯგუფი. თუ მხოლოდ ერთი სექციაა, მისი სათაური საიტზე არ ჩანს.
        </p>
        <p className="mt-2">რიგის შესაცვლელად გადაათრიეთ ⠿ ღილაკით (ტელეფონზე — ხანგრძლივი დაჭერით). რიგი თავისით ინახება.</p>
      </div>

      {columns.length === 0 && <p className="text-muted">სექციები ჯერ არ არის. დაამატეთ ქვემოთ.</p>}

      <SortableList items={columns} onReorder={(next) => persistOrder(next, columns)}>
        <ul className="flex flex-col gap-5">
          {columns.map((column) => (
            <SortableItem
              key={column.id}
              id={column.id}
              handleLabel={`სექციის „${column.title}“ გადაადგილება`}
              className="rounded-card border border-line bg-card"
            >
              {(handle) => (
                <ColumnCard
                  handle={handle}
                  column={column}
                  onRenamed={(title) => patchColumn(column.id, (c) => ({ ...c, title }))}
                  onDeleted={() => setColumns((cols) => cols.filter((c) => c.id !== column.id))}
                  onServicesReordered={(services) =>
                    persistOrder(
                      columns.map((c) => (c.id === column.id ? { ...c, services } : c)),
                      columns,
                    )
                  }
                  onServiceAdded={(s) => patchColumn(column.id, (c) => ({ ...c, services: [...c.services, s] }))}
                  onServiceChanged={(s) =>
                    patchColumn(column.id, (c) => ({ ...c, services: c.services.map((x) => (x.id === s.id ? s : x)) }))
                  }
                  onServiceDeleted={(sid) =>
                    patchColumn(column.id, (c) => ({ ...c, services: c.services.filter((x) => x.id !== sid) }))
                  }
                />
              )}
            </SortableItem>
          ))}
        </ul>
      </SortableList>

      <AddColumnForm onAdded={(c) => setColumns((cols) => [...cols, c])} />
    </div>
  );
}

function ColumnCard({
  handle,
  column,
  onRenamed,
  onDeleted,
  onServicesReordered,
  onServiceAdded,
  onServiceChanged,
  onServiceDeleted,
}: {
  handle: ReactNode;
  column: Column;
  onRenamed: (title: string) => void;
  onDeleted: () => void;
  onServicesReordered: (services: Service[]) => void;
  onServiceAdded: (s: Service) => void;
  onServiceChanged: (s: Service) => void;
  onServiceDeleted: (id: string) => void;
}) {
  const [title, setTitle] = useState(column.title);
  const [pending, startTransition] = useTransition();
  const dirty = title.trim() !== column.title;
  // An empty title is rejected by the server, so it is not offered for saving (same as the add form).
  const canSave = dirty && title.trim() !== "";

  function save() {
    startTransition(async () => {
      const result = await updateColumn({ id: column.id, title });
      if (result.ok) {
        onRenamed(title.trim());
        toast.success("სათაური შენახულია");
      } else toast.error(result.error);
    });
  }

  function remove() {
    const n = column.services.length;
    const msg = n
      ? `წავშალო სექცია „${column.title}“ და მისი ${n} ბარათი?`
      : `წავშალო სექცია „${column.title}“?`;
    if (!window.confirm(msg)) return;
    startTransition(async () => {
      const result = await deleteColumn({ id: column.id });
      if (result.ok) {
        onDeleted();
        toast.success("სექცია წაიშალა");
      } else toast.error(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-4 p-3 sm:p-5">
      <div className="flex items-center gap-2">
        {handle}
        <label className="sr-only" htmlFor={`col-${column.id}`}>
          სექციის სათაური
        </label>
        <input
          id={`col-${column.id}`}
          value={title}
          maxLength={100}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && canSave && !pending && save()}
          className="admin-input font-bold text-accent"
        />
        {dirty && (
          <button
            type="button"
            onClick={save}
            disabled={pending || !canSave}
            aria-label={`სექცია „${column.title}“ — სათაურის შენახვა`}
            className="admin-btn-ghost shrink-0"
          >
            შენახვა
          </button>
        )}
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          aria-label={`სექცია „${column.title}“ — წაშლა`}
          className="admin-btn-danger shrink-0"
        >
          წაშლა
        </button>
      </div>

      {column.services.length > 0 ? (
        <SortableList items={column.services} onReorder={onServicesReordered}>
          <ul className="flex flex-col gap-2">
            {column.services.map((s) => (
              <SortableItem
                key={s.id}
                id={s.id}
                handleLabel={`„${s.name}“ გადაადგილება`}
                className="rounded-2xl border border-line bg-card-raised"
              >
                {(handle) => (
                  <ServiceRow
                    handle={handle}
                    service={s}
                    onChanged={onServiceChanged}
                    onDeleted={() => onServiceDeleted(s.id)}
                  />
                )}
              </SortableItem>
            ))}
          </ul>
        </SortableList>
      ) : (
        <p className="text-sm text-muted">ამ სექციაში ბარათები ჯერ არ არის.</p>
      )}

      <AddServiceForm columnId={column.id} onAdded={onServiceAdded} />
    </div>
  );
}

function ServiceRow({
  handle,
  service,
  onChanged,
  onDeleted,
}: {
  handle: ReactNode;
  service: Service;
  onChanged: (s: Service) => void;
  onDeleted: () => void;
}) {
  const [name, setName] = useState(service.name);
  const [price, setPrice] = useState(service.price);
  const [pending, startTransition] = useTransition();
  const dirty = name.trim() !== service.name || price.trim() !== service.price;
  // The server rejects an empty name, so a nameless card is not offered for saving.
  const canSave = dirty && name.trim() !== "";

  function save() {
    startTransition(async () => {
      const result = await updateService({ id: service.id, name, price });
      if (result.ok) {
        onChanged({ ...service, name: name.trim(), price: price.trim() });
        toast.success("ბარათი შენახულია");
      } else toast.error(result.error);
    });
  }

  function remove() {
    if (!window.confirm(`წავშალო „${service.name}“?`)) return;
    startTransition(async () => {
      const result = await deleteService({ id: service.id });
      if (result.ok) {
        onDeleted();
        toast.success("ბარათი წაიშალა");
      } else toast.error(result.error);
    });
  }

  // Ignore Enter while a save is running, so a quick double press does not send it twice.
  const onEnter = (e: KeyboardEvent) => e.key === "Enter" && canSave && !pending && save();

  return (
    <div className="flex items-start gap-1 p-2">
      {handle}
      {/* Phone: name on its own row, then price + buttons. Wider screens: one row. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <input
          aria-label="სერვისის სახელი"
          value={name}
          maxLength={200}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={onEnter}
          className="admin-input min-w-0 basis-full sm:basis-0 sm:flex-[1_1_0]"
        />
        <input
          aria-label="ფასი"
          value={price}
          maxLength={100}
          placeholder="ფასი"
          onChange={(e) => setPrice(e.target.value)}
          onKeyDown={onEnter}
          className="admin-input w-auto min-w-0 flex-1 sm:w-36 sm:flex-none"
        />
        {dirty && (
          <button
            type="button"
            onClick={save}
            disabled={pending || !canSave}
            aria-label={`„${service.name}“ შენახვა`}
            className="admin-btn-primary min-h-12"
          >
            შენახვა
          </button>
        )}
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          aria-label={`„${service.name}“ წაშლა`}
          className="admin-btn-danger size-12 shrink-0 px-0"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function AddServiceForm({ columnId, onAdded }: { columnId: string; onAdded: (s: Service) => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [pending, startTransition] = useTransition();
  const nameId = `new-svc-${columnId}`;
  const priceId = `new-price-${columnId}`;

  function submit(e: FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await createService({ columnId, name, price });
      if (result.ok) {
        onAdded({ id: result.data.id, name: result.data.name, price: result.data.price });
        setName("");
        setPrice("");
        toast.success("ბარათი დაემატა");
      } else toast.error(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl border border-dashed border-line p-3 sm:p-4">
      <p className="font-semibold">+ ახალი ბარათი</p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-0 basis-full flex-col gap-1 sm:basis-0 sm:flex-[1_1_0]">
          <label htmlFor={nameId} className="text-sm text-muted">
            სერვისის სახელი
          </label>
          <input
            id={nameId}
            placeholder="მაგ. რადიატორის მონტაჟი"
            value={name}
            maxLength={200}
            onChange={(e) => setName(e.target.value)}
            className="admin-input"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:w-36 sm:flex-none">
          <label htmlFor={priceId} className="text-sm text-muted">
            ფასი
          </label>
          <input
            id={priceId}
            placeholder="მაგ. 60₾-დან"
            value={price}
            maxLength={100}
            onChange={(e) => setPrice(e.target.value)}
            className="admin-input"
          />
        </div>
        <button type="submit" disabled={pending || !name.trim()} className="admin-btn-primary min-h-12 shrink-0">
          დამატება
        </button>
      </div>
    </form>
  );
}

function AddColumnForm({ onAdded }: { onAdded: (c: Column) => void }) {
  const [title, setTitle] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await createColumn({ title });
      if (result.ok) {
        onAdded({ id: result.data.id, title: result.data.title, services: [] });
        setTitle("");
        toast.success("სექცია დაემატა");
      } else toast.error(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-card border border-dashed border-line p-4">
      <label htmlFor="new-column" className="font-semibold">
        + ახალი სექცია
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          id="new-column"
          placeholder="მაგ. სანტექნიკა"
          value={title}
          maxLength={100}
          onChange={(e) => setTitle(e.target.value)}
          className="admin-input"
        />
        <button type="submit" disabled={pending || !title.trim()} className="admin-btn-primary shrink-0">
          სექციის დამატება
        </button>
      </div>
    </form>
  );
}
