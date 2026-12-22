export const StatsGrades = () => {
  return (
    <div className="w-full flex item-center bg-card border-[0.5] border-card-border px-4 py-2.5 rounded-2xl justify-between">
      <div className="w-full flex flex-col item-center">
        <span className="text-2xl text-center font-bold">4,25</span>
        <span className="text-center text-xs text-foreground/80 text-medium">Средний балл</span>
      </div>
      <div className="w-full flex flex-col item-center">
        <span className="text-2xl text-center font-bold">45</span>
        <span className="text-center text-xs text-foreground/80 text-medium">Пропусков</span>
      </div>
      <div className="w-full flex flex-col item-center">
        <span className="text-2xl text-center font-bold">40</span>
        <span className="text-center text-xs text-foreground/80 text-medium">Оценок</span>
      </div>
    </div>
  );
};
