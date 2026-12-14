import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, badgeTones, BackLink, DoctorLine, Empty, PageTitle } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { NewTaskButton } from "@/components/new-task-button";
import { kindMeta } from "@/components/kind-icon";
import { fmtDate } from "@/lib/format";
import { doctorFullName, getDoctor } from "@/server/services/customer-service";
import { pendingForDoctor } from "@/server/services/task-service";
import { TaskTitle } from "@/components/task-title";
import { TaskActions } from "@/components/task-actions";
import { requireUser } from "@/server/auth/current-user";
import { ACTION_OBJECT } from "@/server/data/softone/mappers";
import { NEXT_ACTION_KINDS } from "@/server/domain/types";
import { addTaskAction } from "../../actions";

export const metadata = { title: el.pending.title };

type Filter = "open" | "overdue" | "done" | "all";

const filterBadgeClass = "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 font-medium";

const statusBadges = {
  OPEN: { tone: "blue", label: el.pending.statusOpen },
  OVERDUE: { tone: "red", label: el.pending.statusOverdue },
  DONE: { tone: "green", label: el.pending.statusDone },
} as const;

const objectTypes = (["TASK", ...NEXT_ACTION_KINDS] as const).map((kind) => ({
  kind,
  object: ACTION_OBJECT[kind],
}));

export default async function PendingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ filter?: string; object?: string }> }) {
  const session = await requireUser();
  const meId = session.s1Prsn ?? session.userId;
  const { id } = await params;
  const sp = await searchParams;
  const filter = (["open", "overdue", "done", "all"].includes(sp.filter ?? "") ? sp.filter : "open") as Filter;
  const object = objectTypes.find((option) => option.object === sp.object)?.object;
  const filterQuery = (status: Filter, type?: (typeof objectTypes)[number]["object"]) =>
    `?filter=${status}${type ? `&object=${type}` : ""}`;
  const back = `/customers/${id}/pending${filterQuery(filter, object)}`;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  const { tasks, counts, projects } = await pendingForDoctor(id);
  const projectById = new Map(projects.map((p) => [p.id, p]));
  // only selectable (isActive) projects are offered for new tasks; existing links show whatever SoftOne has
  const projectOptions = projects.filter((p) => p.active).map((p) => ({ value: p.id, label: p.title, hint: p.code }));
  const offerProjects = projects.filter((p) => p.active).map((p) => ({ id: p.id, title: p.title, code: p.code }));
  const editProjects = projects.map((p) => ({ id: p.id, title: p.title, code: p.code, active: p.active }));
  const shown = tasks.filter((t) => {
    if (object && ACTION_OBJECT[t.kind ?? "TASK"] !== object) return false;
    return filter === "all" || (filter === "open" ? t.status === "OPEN" : filter === "overdue" ? t.view === "OVERDUE" : t.view === "DONE");
  });

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/customers/${id}`} />
      <PageTitle right={<NewTaskButton action={addTaskAction} doctorId={id} projects={projectOptions} />}>{el.pending.title}</PageTitle>
      <DoctorLine name={doctorFullName(doctor)} />

      <div className="grid grid-cols-3 gap-3">
        <Counter label={el.pending.open} value={counts.open} tone="text-brand-700" />
        <Counter label={el.pending.overdue} value={counts.overdue} tone="text-danger-600" />
        <Counter label={el.pending.done} value={counts.done} tone="text-ok-500" />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-[var(--muted)] font-semibold mr-1">{el.pending.filters}:</span>
        {(
          [
            ["open", el.pending.open, statusBadges.OPEN.tone],
            ["overdue", el.pending.overdue, statusBadges.OVERDUE.tone],
            ["done", el.pending.done, statusBadges.DONE.tone],
          ] as const
        ).map(([f, label, tone]) => (
          <Link
            key={f}
            href={filterQuery(f, object)}
            aria-current={filter === f || undefined}
            className={`${filterBadgeClass} hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 ${badgeTones[tone]} ${filter === f ? "ring-2 ring-inset ring-current" : ""}`}
          >
            {filter === f ? "● " : "○ "}
            {label}
          </Link>
        ))}
        <Link href={filterQuery("all", object)} aria-current={filter === "all" || undefined} className={`chip ${filterBadgeClass} ${filter === "all" ? "bg-brand-600 text-white border-brand-600" : ""}`}>
          {filter === "all" ? "● " : "○ "}
          {el.pending.all}
        </Link>
      </div>

      <div role="group" aria-label={el.pending.objectType} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-1 font-semibold text-[var(--muted)]">{el.pending.objectType}:</span>
        <Link href={filterQuery(filter)} aria-current={!object || undefined} className={`chip ${filterBadgeClass} ${!object ? "bg-brand-600 text-white border-brand-600" : ""}`}>
          {el.pending.allTypes}
        </Link>
        {objectTypes.map(({ kind, object: value }) => {
          const { icon: Kind, bubble } = kindMeta(kind);
          const selected = object === value;
          return (
            <Link
              key={value}
              href={filterQuery(filter, value)}
              aria-current={selected || undefined}
              className={`${filterBadgeClass} hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 ${bubble} ${selected ? "ring-2 ring-inset ring-current" : ""}`}
            >
              <span aria-hidden="true"><Kind size={16} /></span>
              {el.timeline.kinds[kind]}
            </Link>
          );
        })}
      </div>

      <div className="card overflow-x-auto">
        {shown.length === 0 ? (
          <Empty>{el.pending.empty}</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{el.pending.action}</th>
                <th>{el.pending.due}</th>
                <th>{el.pending.status}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t.id}>
                  <td>
                    <TaskTitle task={{ ...t, projectName: t.projectName ?? (t.projectId ? projectById.get(t.projectId)?.title : undefined) }} meId={meId} />
                  </td>
                  <td className="tabular-nums whitespace-nowrap">
                    {fmtDate(t.dueDate)}
                    {t.time && <span className="block text-xs text-[var(--muted)]">{t.time}</span>}
                  </td>
                  <td>
                    <Badge tone={statusBadges[t.view].tone}>{statusBadges[t.view].label}</Badge>
                  </td>
                  <td className="text-right">
                    <TaskActions task={t} meId={meId} back={back} projects={offerProjects} editProjects={editProjects} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function Counter({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="card p-3 text-center">
      <div className={`text-3xl font-bold tabular-nums ${tone}`}>{value}</div>
      <div className="text-xs text-[var(--muted)]">{label}</div>
    </div>
  );
}
