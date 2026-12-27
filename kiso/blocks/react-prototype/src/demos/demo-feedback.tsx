export function DemoFeedback({ message }: { message: string }) {
  return (
    <p className="muted t-label" role="status">
      {message}
    </p>
  );
}
