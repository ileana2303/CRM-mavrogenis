"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { MutationForm, MutationSubmit } from "@/components/mutation-form";
import { useDeleteProjectMutation } from "@/hooks/mutations/projects";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";

const iconBtn = "btn-ghost min-h-9 min-w-9 px-2 text-sm";

export function DeleteProjectButton({
  doctorId,
  projectId,
  title,
  className,
  variant = "icon",
  onDeleted,
}: {
  doctorId: string;
  projectId: string;
  title: string;
  className?: string;
  variant?: "icon" | "button";
  /** list row: refresh in place; detail omits → redirect from API */
  onDeleted?: () => void;
}) {
  const deleteMutation = useDeleteProjectMutation(doctorId, projectId);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const done = () => {
    setOpen(false);
    if (onDeleted) {
      router.refresh();
      onDeleted();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? `${iconBtn} text-danger-600`}
        aria-label={el.projects.delete}
        title={el.projects.delete}
      >
        {variant === "button" ? (
          <>
            <Icon.trash size={18} />
            {el.projects.delete}
          </>
        ) : (
          <Icon.trash size={18} />
        )}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={el.projects.deleteTitle}>
        <MutationForm
          mutation={deleteMutation}
          buildBody={() => ({})}
          onDone={done}
          className="flex flex-col gap-4 px-5 pb-5 pt-2 text-left"
        >
          <p className="font-medium text-slate-900 line-clamp-3">{title}</p>
          <p className="text-sm text-red-800">{el.projects.deleteWarn}</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
              Άκυρο
            </button>
            <MutationSubmit className="btn-danger">{el.projects.deleteConfirm}</MutationSubmit>
          </div>
        </MutationForm>
      </Modal>
    </>
  );
}