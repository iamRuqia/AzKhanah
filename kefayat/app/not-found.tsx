import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>این صفحه پیدا نشد</h1>
        <p>نشانی را دوباره ببینید یا به خانه برگردید.</p>
      </header>
      <Link className="btn btn-primary" href="/">
        صفحه خانه
      </Link>
    </div>
  );
}
