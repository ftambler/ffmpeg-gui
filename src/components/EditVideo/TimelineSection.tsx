import { useRef, type ChangeEvent } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { restrictToHorizontalAxis } from "@dnd-kit/modifiers";
import type { MediaDraft } from "../../types/MediaDraft";
import { SortableClip } from "./SortableClip";

type TimelineSectionProps = {
  clips: MediaDraft[];
  selectedId: string | null;
  disabled: boolean;
  onFiles: (files: File[]) => void;
  onSelect: (id: string) => void;
  onContext: (e: React.MouseEvent, id: string) => void;
  onReorder: (activeId: string, overId: string) => void;
};

export function TimelineSection({ clips, selectedId, disabled, onFiles, onSelect, onContext, onReorder }: TimelineSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    onFiles(files);
    e.currentTarget.value = "";
  }

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <h2 className="font-semibold mb-4 tracking-widest">
        TIMELINE
      </h2>

      <DndContext collisionDetection={closestCenter}
        modifiers={[restrictToHorizontalAxis]}
        onDragEnd={(e: DragEndEvent) => {
          if (!e.over) return;
          if (e.active.id === e.over.id) return;
          onReorder(
            String(e.active.id),
            String(e.over.id)
          );
        }}
      >
        <SortableContext items={clips.map((c) => c.id)} strategy={horizontalListSortingStrategy} >
          <div className="flex gap-4 overflow-x-auto scroll-bar items-start py-2">
            {clips.map((clip) => (
              <SortableClip key={clip.id} clip={clip} isSelected={clip.id === selectedId}
              disabled={disabled}
                onSelect={() => onSelect(clip.id)}
                onContext={(e) => {
                  e.preventDefault()
                  onContext(e, clip.id)
                }}
              />
            ))}
          </div>
        </SortableContext>

      </DndContext>

      <div className="flex flex-col gap-3 mt-4">
        {/* Hidden native input */}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="video/*"
          disabled={disabled}
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Custom button */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-md text-sm font-semibold disabled:opacity-50"
        >
          Add Video File
        </button>

        <p className="text-xs text-slate-400">
          Supported formats: MP4, MOV, MKV
        </p>
      </div>
    </section>
  );
}