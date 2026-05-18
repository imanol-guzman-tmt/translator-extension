interface ErrorStateProps {
  message: string;
}

/** Muestra un error legible para el usuario dentro de la burbuja. */
export function ErrorState({ message }: ErrorStateProps) {
  return (
    <div className="p-4 flex items-start gap-3" role="alert">
      <span className="text-red-500 flex-shrink-0 mt-0.5" aria-hidden="true">
        ⚠
      </span>
      <p className="text-sm text-gray-700 dark:text-gray-300">{message}</p>
    </div>
  );
}
