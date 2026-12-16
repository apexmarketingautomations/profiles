import React, { useState } from "react";
import { ArrowsOutSimple, X } from "@phosphor-icons/react";
import { Image, Dialog } from "./Elements";
import { references } from "./presets";
export default function Reference({ id, onRemove }) {
  const [open, setOpen] = useState(false);
  if (!Object.hasOwn(references, id)) return null;
  const { title } = references[id];
  return (
    <div className="reference">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={"View gallery reference " + title}
      >
        <Image id={id} alt="" sizes="64px" />
        <span>
          Gallery reference{" "}<strong>{title}</strong>
        </span>
        <ArrowsOutSimple size={18} />
      </button>
      {onRemove && (
        <button
          type="button"
          aria-label="Remove gallery reference"
          onClick={onRemove}
        >
          <X size={17} />
        </button>
      )}
      {open && (
        <Dialog
          label={"Gallery reference, " + title}
          extra="reference-full"
          onClose={() => setOpen(false)}
        >
          <Image id={id} sizes="(max-width:620px) 96vw,560px" />
        </Dialog>
      )}
    </div>
  );
}
