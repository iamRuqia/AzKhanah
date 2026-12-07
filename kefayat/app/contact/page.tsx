import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { FACEBOOK_URL, verifiedBranch } from "@/lib/content";

export const metadata: Metadata = {
  title: "تماس",
  description: "فیسبوک کفایت سوپرمارکت و نشانی شعبه شهرنو. فرم این صفحه پیام را نمی‌فرستد.",
};

export default function ContactPage() {
  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>تماس</h1>
        <p>راه عمومی که برای این صفحه تأیید شده، صفحه فیسبوک و نشانی شعبه است.</p>
      </header>
      <div className="checkout-grid">
        <section className="panel">
          <h2>راه‌های عمومی</h2>
          <p>
            <a href={FACEBOOK_URL} rel="noopener noreferrer" target="_blank">
              فیسبوک کفایت سوپرمارکت
            </a>
          </p>
          <p>شعبه: {verifiedBranch.line}</p>
        </section>
        <ContactForm />
      </div>
    </div>
  );
}
