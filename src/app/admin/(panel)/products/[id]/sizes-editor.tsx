"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { MoveButtons } from "../../form-bits";
import { Icon } from "../../icons";
import { inputClass } from "../../ui";
import type { SizeRow } from "@/lib/admin/product-input";

type Row = SizeRow & { key: string };

const blank = (): Row => ({ key: crypto.randomUUID(), id: "", sizeLabel: "", price: "", mrp: "", stock: "0", weight: "" });

/**
 * The sizes a piece is sold in, each with its own price and stock. Sent to the server as JSON in
 * one hidden field; errors come back keyed "size-<row>-<field>".
 */
export function SizesEditor({ initial, errors }: { initial: SizeRow[]; errors?: Partial<Record<string, string>> }) {
  const [rows, setRows] = useState<Row[]>(() => (initial.length ? initial : [blank()]).map((row) => ({ ...row, key: row.id || crypto.randomUUID() })));
  const single = rows.length === 1;

  const update = (index: number, field: keyof SizeRow, value: string) => setRows((current) => current.map((row, at) => (at === index ? { ...row, [field]: value } : row)));
  const move = (index: number, direction: "up" | "down") =>
    setRows((current) => {
      const next = [...current];
      const swap = direction === "up" ? index - 1 : index + 1;
      [next[index], next[swap]] = [next[swap], next[index]];
      return next;
    });

  const cell = (index: number, field: keyof SizeRow, label: string, options: { placeholder?: string; mode?: "decimal" | "numeric"; className?: string } = {}) => {
    const id = `size-${index}-${field}`;
    const message = errors?.[id];
    return (
      <label className={cn("flex min-w-0 flex-col gap-1 text-xs text-cream/70", options.className)}>
        {label}
        <input
          id={id}
          value={rows[index][field]}
          onChange={(event) => update(index, field, event.target.value)}
          inputMode={options.mode}
          placeholder={options.placeholder}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? `${id}-error` : undefined}
          className={cn(inputClass, "min-h-10 px-2.5 text-sm", message && "border-saffron")}
        />
        {message ? (
          <span id={`${id}-error`} className="text-xs text-saffron">
            {message}
          </span>
        ) : null}
      </label>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="sizes" value={JSON.stringify(rows.map((row) => ({ id: row.id, price: row.price, mrp: row.mrp, stock: row.stock, weight: row.weight, sizeLabel: single && row.sizeLabel === "One size" ? "" : row.sizeLabel })))} />
      <p className="text-sm text-cream/75">
        {single
          ? "One size for now. Add more if the same piece comes in other sizes, each with its own price and stock."
          : "Customers pick a size on the product page. The shop shows the lowest price as “From ₹…”."}
      </p>
      {errors?.sizes ? <p className="text-sm text-saffron">{errors.sizes}</p> : null}
      <ol className="flex flex-col gap-2.5">
        {rows.map((row, index) => (
          <li key={row.key} className="rounded-[4px] border border-line bg-ground/40 p-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(0,1fr))]">
              {cell(index, "sizeLabel", single ? "Size (optional)" : "Size", { placeholder: 'e.g. 8 inch', className: "col-span-2 sm:col-span-1" })}
              {cell(index, "price", "Price (₹)", { mode: "decimal", placeholder: "2499" })}
              {cell(index, "mrp", "MRP (₹)", { mode: "decimal", placeholder: "Optional" })}
              {cell(index, "stock", "In stock", { mode: "numeric" })}
              {cell(index, "weight", "Weight (g)", { mode: "numeric", placeholder: "Optional" })}
            </div>
            {single ? null : (
              <div className="mt-2 flex items-center justify-between gap-2">
                <MoveButtons first={index === 0} last={index === rows.length - 1} label={row.sizeLabel || `size ${index + 1}`} onMove={(direction) => move(index, direction)} />
                <button
                  type="button"
                  onClick={() => setRows((current) => current.filter((_, at) => at !== index))}
                  className="inline-flex min-h-9 items-center gap-1.5 text-sm text-cream/70 hover:text-saffron"
                >
                  <Icon name="trash" className="size-4" />
                  Remove {row.sizeLabel || "this size"}
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => setRows((current) => [...current, { ...blank(), price: current.at(-1)?.price ?? "" }])}
        className="inline-flex min-h-10 items-center gap-1.5 self-start rounded-[3px] border border-gold px-3 text-sm text-gold hover:bg-gold hover:text-ground"
      >
        <Icon name="plus" className="size-4" />
        Add a size
      </button>
      {!single ? <p className="text-xs text-cream/60">Removing a size takes it out of customers’ carts. Past orders keep its name.</p> : null}
    </div>
  );
}
