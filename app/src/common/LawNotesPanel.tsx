import type { LawContextFlag, LawNote, LawTopicId } from "../lib/lawNotes";
import {
  LAW_ABOUT_POINTER,
  LAW_CLAIM_CEILING,
  LAW_NOTES,
  LAW_PACK_POINTER,
  lawNotesHref,
  resolveLawNotes
} from "../lib/lawNotes";

function SourceLinks({ note }: { note: LawNote }) {
  if (note.links.length === 0) return null;
  return (
    <ul className="khm-law-links pf-v6-u-font-size-sm">
      {note.links.map((link) => (
        <li key={link.href}>
          <a href={link.href} target="_blank" rel="noreferrer">
            {link.label}
          </a>
          {link.note ? <span className="khm-law-link-note"> — {link.note}</span> : null}
        </li>
      ))}
    </ul>
  );
}

function NoteDetail({ note }: { note: LawNote }) {
  return (
    <li id={`law-note-${note.id}`}>
      <strong>{note.title}</strong> — {note.body}
      <SourceLinks note={note} />
    </li>
  );
}

/** About → Law notes body: index when no context; filtered detail when `?r=` / `?t=` is set. */
export function LawNotesPanel({
  flags,
  topics
}: {
  flags: LawContextFlag[];
  topics: LawTopicId[];
}) {
  const resolved = resolveLawNotes({ flags, topics });

  return (
    <div className="khm-law-notes">
      <p>{LAW_CLAIM_CEILING}</p>

      {resolved.mode === "detail" ? (
        <>
          <p className="pf-v6-u-font-size-sm">
            Showing notes that match this context
            {flags.length ? ` (${flags.join(", ")})` : ""}
            {topics.length ? ` · topics ${topics.join(", ")}` : ""}.{" "}
            <a href={lawNotesHref()}>Show full index</a>.
          </p>
          {resolved.notes.length === 0 ? (
            <p role="status">No matching law notes for this context.</p>
          ) : (
            <ul className="khm-plain-list">
              {resolved.notes.map((note) => (
                <NoteDetail key={note.id} note={note} />
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <p className="pf-v6-u-font-size-sm">
            Short index. From Read or Act, open a contextual link to expand only the matching notes.
          </p>
          <ul className="khm-plain-list khm-law-index">
            {LAW_NOTES.map((note) => (
              <li key={note.id}>
                <strong>{note.title}</strong> — {note.indexLine}{" "}
                <a href={lawNotesHref({ topics: [note.id] })} className="pf-v6-u-font-size-sm">
                  Open note
                </a>
                <SourceLinks note={note} />
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="pf-v6-u-font-size-sm">{LAW_PACK_POINTER}</p>
    </div>
  );
}

/** One-line Act / report pointer (optional contextual deep link). */
export function LawNotesPointer({ flags }: { flags?: LawContextFlag[] }) {
  const href = lawNotesHref(flags?.length ? { flags } : null);
  return (
    <p className="pf-v6-u-font-size-sm">
      {LAW_CLAIM_CEILING} {LAW_ABOUT_POINTER}: <a href={href}>{href}</a>. {LAW_PACK_POINTER}
    </p>
  );
}
