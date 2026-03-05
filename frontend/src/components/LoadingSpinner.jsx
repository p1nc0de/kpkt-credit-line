export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="loading-center">
      <div className="spinner" />
      <p className="text-sm text-muted">{message}</p>
    </div>
  );
}
