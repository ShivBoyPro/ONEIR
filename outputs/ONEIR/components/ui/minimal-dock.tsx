import { LiquidLens } from "./liquid-glass-tab-bar";
import React, { useState } from "react";
import {
  Orbit,
  BookOpen,
  Clock3,
  Network,
  ChartNoAxesColumn,
  FileText,
  Sparkles,
  Settings,
} from "lucide-react";
const destinations = {
  Universe: Orbit,
  Journal: BookOpen,
  Timeline: Clock3,
  Connections: Network,
  Insights: ChartNoAxesColumn,
  Reports: FileText,
  Ask: Sparkles,
  Settings,
};
interface DockItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  current: boolean;
}

interface DockItemProps {
  item: DockItem;
  isHovered: boolean;
  onHover: (id: string | null) => void;
}

const DockItemComponent: React.FC<DockItemProps> = ({
  item,
  isHovered,
  onHover,
}) => {
  return (
    <div
      className="relative group"
      onMouseEnter={() => onHover(item.id)}
      onMouseLeave={() => onHover(null)}
    >
      <button
        type="button"
        aria-label={item.label}
        data-a={item.id}
        aria-current={item.current ? "page" : undefined}
        onFocus={() => onHover(item.id)}
        onBlur={() => onHover(null)}
        className={`
          relative flex items-center justify-center
          w-11 h-11 rounded-lg
          bg-white/5 backdrop-blur-[2px]
          border border-white/10
          transition-all duration-300 ease-out
          cursor-pointer
          shadow-none
          ${
            isHovered
              ? "scale-110 bg-white/10 border-white/20 -translate-y-1 shadow-lg shadow-white/10"
              : "hover:scale-105 hover:bg-white/7 hover:-translate-y-0.5"
          }
        `}

        style={{
          boxShadow: isHovered
            ? "0 4px 24px 0 rgba(255,255,255,0.08)"
            : undefined,
          transitionProperty: "box-shadow, transform, background, border-color",
        }}
      >
        <div
          className={`
          text-white transition-all duration-300
          ${isHovered ? "scale-105 drop-shadow-[0_1px_4px_rgba(255,255,255,0.10)]" : ""}
        `}
        >
          {item.icon}
        </div>
      </button>

      {/* Tooltip */}
      <div
        aria-hidden
        className={`
        absolute -top-10 left-1/2 transform -translate-x-1/2
        px-2.5 py-1 rounded-md
        bg-black/70 backdrop-blur
        text-white text-xs font-normal
        border border-white/5
        transition-all duration-200
        pointer-events-none
        whitespace-nowrap
        ${isHovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"}
        shadow-sm
      `}
      >
        {item.label}
        <div className="absolute top-full left-1/2 transform -translate-x-1/2">
          <div className="w-2 h-2 bg-black/70 rotate-45 border-r border-b border-white/5"></div>
        </div>
      </div>
    </div>
  );
};

export default function MinimalistDock({
  page,
  labels,
}: {
  page: string;
  labels: Record<string, string>;
}) {
  const dockItems = Object.entries(destinations).map(([id, Icon]) => ({
    id,
    icon: <Icon size={20} />,
    label: labels[id],
    current: page === id,
  }));
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  return (
    <nav className="primary-nav" aria-label="Primary">
      <div className="relative">
        {/* Dock Container */}
        <div
          className={`
          lgt dock-glass flex items-end gap-3 px-6 py-4
          rounded-2xl
          bg-black/40 backdrop-blur-xl
          border border-white/10
          shadow-2xl
          transition-all duration-500 ease-out
          ${hoveredItem ? "scale-105" : ""}
        `}
        >
          <LiquidLens index={dockItems.findIndex(item=>item.current)} />
          {dockItems.map((item) => (
            <DockItemComponent
              key={item.id}
              item={item}
              isHovered={hoveredItem === item.id}
              onHover={setHoveredItem}
            />
          ))}
        </div>
      </div>
    </nav>
  );
}
