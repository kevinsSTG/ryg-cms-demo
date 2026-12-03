import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import type { ReactNode } from "react";
import { moveItem } from "./document-edits";

// A vertical list whose order an editor changes by dragging a handle (or, with
// the handle focused, Space to pick up, arrow keys to move, Space to drop and
// Escape to cancel; dnd-kit announces each step to screen readers). Array
// order is display order, so reordering is just a new array.

/** Attach to the element that starts a drag. */
export type DragHandleRef = (element: Element | null) => void;

export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  label,
  renderItem,
}: {
  items: T[];
  onReorder: (items: T[]) => void;
  /** Names the list for screen readers. */
  label: string;
  renderItem: (item: T, index: number, handleRef: DragHandleRef) => ReactNode;
}) {
  return (
    <DragDropProvider
      onDragEnd={(event) => {
        if (event.canceled) return;
        const { source } = event.operation;
        if (isSortable(source) && source.initialIndex !== source.index) {
          onReorder(moveItem(items, source.initialIndex, source.index));
        }
      }}
    >
      <ul aria-label={label} className="space-y-2">
        {items.map((item, index) => (
          <SortableRow key={item.id} id={item.id} index={index}>
            {(handleRef) => renderItem(item, index, handleRef)}
          </SortableRow>
        ))}
      </ul>
    </DragDropProvider>
  );
}

function SortableRow({
  id,
  index,
  children,
}: {
  id: string;
  index: number;
  children: (handleRef: DragHandleRef) => ReactNode;
}) {
  const { ref, handleRef, isDragging } = useSortable({ id, index });
  return (
    <li ref={ref} className={isDragging ? "relative z-10 rounded-md shadow-lg" : undefined}>
      {children(handleRef)}
    </li>
  );
}
