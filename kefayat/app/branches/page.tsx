import type { Metadata } from "next";
import { PinIcon } from "@/components/icons";
import { verifiedBranch } from "@/lib/content";

export const metadata: Metadata = {
  title: "شعبه‌ها",
  description: "نشانی تأییدشده شعبه شهرنو کفایت سوپرمارکت در کابل.",
};

export default function BranchesPage() {
  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>شعبه‌ها</h1>
        <p>فقط یک نشانی در منبع عمومی این صفحه نام داشت.</p>
      </header>
      <article className="branch-card">
        <p className="tag">نشانی تأییدشده</p>
        <div className="pin-row">
          <PinIcon />
          <div>
            <h2>{verifiedBranch.area}</h2>
            <p>{verifiedBranch.line}</p>
            <p>
              {verifiedBranch.city}، {verifiedBranch.place}
            </p>
          </div>
        </div>
      </article>
      <p className="panel">
        برای شعبه‌هایی که نام‌شان در آن منبع خالی بود، نشانی تازه‌ای ساخته نشده است. نقشه هم به سرویس بیرونی وصل نیست.
      </p>
    </div>
  );
}
