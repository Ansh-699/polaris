"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { guestKey, readPlayDraft } from "@/features/playground/draft";
import { paths } from "@/features/playground/lessons";
import { SaveProject } from "@/features/playground/save-project";
import { Workspace } from "@/features/playground/workspace";

// This route is inside the signed-in gate. Only carry over the selected guest draft.
export default function KeepPlayground() {
  const { key } = useParams<{ key: string }>();
  const { user } = useUser();
  const selected = paths.map(path => guestKey + "." + path).find(storageKey => readPlayDraft(storageKey)?.key === key);
  const draft = selected && readPlayDraft(selected);
  return (
    <Workspace title="Save your playground" note="Private project">
      <section className="mx-auto w-full max-w-2xl space-y-5 overflow-y-auto p-6">
        {selected && draft ? <>
          <h2 className="text-xl font-semibold">Keep both files in {user?.firstName ? user.firstName + "’s" : "your"} workspace?</h2>
          <p className="text-sm text-[#b8c9e3]">Review this tab’s guest edits. Saving creates a new project and leaves your existing projects untouched.</p>
          <pre className="max-h-72 overflow-auto rounded-lg bg-[#101b31] p-4 text-sm">{draft.app}</pre>
          <details>
            <summary>styles.css</summary>
            <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-[#101b31] p-4 text-sm">{draft.css}</pre>
          </details>
          <SaveProject storageKey={selected} draft={draft} />
        </> : <p role="status">No matching guest draft remains in this tab. Open the playground to check your edits.</p>}
        <Link href="/play" className="block w-fit text-sm text-sky-200 underline">Back to playground</Link>
      </section>
    </Workspace>
  );
}
