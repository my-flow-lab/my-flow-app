export const Subtitle = ({
  name,
  rightContent,
}: {
  name: string;
  rightContent?: React.ReactNode;
}) => {
  return (
    <div className="flex w-full justify-between items-center">
      <h2 className="text-secondary text-base font-semibold">{name}</h2>
      {rightContent && rightContent}
    </div>
  );
};
