"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>صفحه درست باز نشد</h1>
        <p>یک بار دیگر امتحان کنید.</p>
      </header>
      <button className="btn btn-primary" type="button" onClick={() => reset()}>
        تلاش دوباره
      </button>
    </div>
  );
}
