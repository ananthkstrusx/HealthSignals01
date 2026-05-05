import React, { useState } from "react";
import { GripVertical } from "lucide-react";

interface ModuleWrapperProps {
  id: string;
  title: string;
  children: React.ReactNode;
  index: number;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDrop: (index: number) => void;
  draggable: boolean;
}

const ModuleWrapper: React.FC<ModuleWrapperProps> = ({
  id, title, children, index, onDragStart, onDragOver, onDrop, draggable
}) => (
  <div
    className="bg-white rounded-xl shadow p-4 mb-4 border relative"
    draggable={draggable}
    onDragStart={() => onDragStart(index)}
    onDragOver={(e) => { e.preventDefault(); onDragOver(index); }}
    onDrop={() => onDrop(index)}
    style={{ cursor: draggable ? "grab" : "default" }}
  >
    <div className="flex items-center mb-3 gap-2">
      <GripVertical className="text-gray-400" size={18} />
      <span className="text-base font-semibold">{title}</span>
    </div>
    <div>{children}</div>
  </div>
);

interface ModuleData {
  id: string;
  title: string;
  render: () => React.ReactNode;
  visible: boolean;
}

interface ModuleContainerProps {
  modules: ModuleData[];
  onModuleOrderChange?: (order: string[]) => void;
}

export const ModuleContainer: React.FC<ModuleContainerProps> = ({
  modules,
  onModuleOrderChange,
}) => {
  // Keep track of module order/visibility
  const [modList, setModList] = useState<ModuleData[]>(modules);

  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  const handleDragStart = (index: number) => setDraggedIdx(index);

  const handleDragOver = (index: number) => {};

  const handleDrop = (index: number) => {
    if (draggedIdx === null || draggedIdx === index) return;
    const reordered = [...modList];
    const [moved] = reordered.splice(draggedIdx, 1);
    reordered.splice(index, 0, moved);
    setModList(reordered);
    setDraggedIdx(null);
    if (onModuleOrderChange) {
      onModuleOrderChange(reordered.map((m) => m.id));
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {modList.filter(m => m.visible).map((mod, i) =>
        <ModuleWrapper
          key={mod.id}
          id={mod.id}
          title={mod.title}
          index={i}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          draggable={true}
        >
          {mod.render()}
        </ModuleWrapper>
      )}
    </div>
  );
};
