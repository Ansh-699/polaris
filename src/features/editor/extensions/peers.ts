import { StateEffect, StateField } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView, WidgetType } from "@codemirror/view";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { position, reportCursor, type Location } from "./location";

type Peer = Location & { name: string; fileId: string };

class Caret extends WidgetType {
  name: string;
  constructor(name: string) {
    super();
    this.name = name;
  }
  eq(other: Caret) { return other.name === this.name; }
  toDOM() {
    const caret = document.createElement("span");
    caret.className = "relative inline-block h-[1.2em] w-0 align-text-bottom";
    const marker = document.createElement("span");
    marker.title = this.name;
    marker.className = "absolute inset-y-0 -left-px w-0.5 bg-teal-300 outline outline-teal-900";
    const tag = document.createElement("span");
    tag.className = "absolute -top-1 left-0 h-1.5 w-1.5 rounded-r bg-teal-300 outline outline-teal-900";
    marker.append(tag);
    caret.append(marker);
    return caret;
  }
}

const replace = StateEffect.define<DecorationSet>();
export const peerCarets = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(replace)) return effect.value;
    return value.map(transaction.changes);
  },
  provide: field => EditorView.decorations.from(field),
});

export function watchPeers(view: EditorView, file: Doc<"files">) {
  function receive(event: Event) {
    const { peers, projectId } = (event as CustomEvent<{ peers: Peer[]; projectId: string }>).detail;
    if (projectId !== file.projectId) return;
    const cursors = peers.filter(peer => peer.fileId === file._id).map(peer =>
      Decoration.widget({ widget: new Caret(peer.name), side: 1 }).range(position(view.state.doc, peer))
    );
    view.dispatch({ effects: replace.of(Decoration.set(cursors, true)) });
  }
  window.addEventListener("polaris:peers", receive);
  reportCursor(view.state, file.projectId, file._id);
  return () => window.removeEventListener("polaris:peers", receive);
}
