"use client";

import { useState } from "react";
import { formatWhen } from "@/lib/format";
import { useShop } from "@/lib/shop-context";

export function ContactForm() {
  const shop = useShop();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [kept, setKept] = useState(false);
  const [error, setError] = useState("");

  return (
    <div className="stack">
      <form
        className="panel stack"
        onSubmit={(event) => {
          event.preventDefault();
          const saved = shop.saveNote({ name, message });
          if (!saved) {
            setKept(false);
            setError("متن پیام را بنویسید.");
            return;
          }
          setError("");
          setKept(true);
          setMessage("");
        }}
      >
        <h2>یادداشت روی همین دستگاه</h2>
        <p>این فرم به کفایت نمی‌رسد. متن فقط در همین مرورگر می‌ماند.</p>
        <label>
          نام
          <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={60} />
        </label>
        <label>
          پیام
          <textarea value={message} onChange={(event) => setMessage(event.target.value)} required maxLength={1000} />
        </label>
        {error ? <p role="alert">{error}</p> : null}
        {kept ? <p role="status">پیام فرستاده نشد و فقط روی همین دستگاه ماند.</p> : null}
        <button className="btn btn-primary" type="submit">
          نگه‌داشتن روی همین دستگاه
        </button>
      </form>
      {shop.notes.length > 0 ? (
        <section className="panel">
          <h2>یادداشت‌های همین دستگاه</h2>
          <ul className="stack">
            {shop.notes.map((note) => (
              <li key={note.id}>
                <strong>{note.name}</strong> · {formatWhen(note.at)}
                <br />
                {note.message}
                <br />
                <button type="button" className="linkish" onClick={() => shop.removeNote(note.id)}>
                  پاک کردن
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
