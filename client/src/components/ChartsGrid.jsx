import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy } from "@dnd-kit/sortable";
import ChartCard from "./ChartCard";

/**
 * Drag-and-drop chart grid. Re-orders cards via DnD Kit.
 */
export default function ChartsGrid({ charts, chartOrder, setChartOrder, favorites, onPin, onRetry }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const orderedCharts = chartOrder
    .map((id) => charts.find((c) => c.id === id))
    .filter(Boolean);

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    setChartOrder((order) =>
      arrayMove(order, order.indexOf(active.id), order.indexOf(over.id))
    );
  };

  if (!orderedCharts.length) return null;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={chartOrder} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orderedCharts.map((chart) => (
            <ChartCard
              key={chart.id}
              chart={chart}
              isPinned={favorites.some((f) => f.id === chart.id)}
              onPin={onPin}
              onRetry={onRetry}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
