import type { Metadata } from "next";
import Link from "next/link";
import { verifiedBranch } from "@/lib/content";

export const metadata: Metadata = {
  title: "درباره",
  description: "آشنایی با کفایت سوپرمارکت بر پایه معرفی عمومی آن.",
};

export default function AboutPage() {
  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>درباره کفایت سوپرمارکت</h1>
        <p className="lede">سوپرمارکتی در کابل که از سال ۲۰۱۲ کار می‌کند.</p>
      </header>
      <dl className="facts">
        <div>
          <dt>آغاز</dt>
          <dd>سال ۲۰۱۲</dd>
        </div>
        <div>
          <dt>بنیان‌گذاران</dt>
          <dd>کفایت گروپ و نبی‌زاده گروپ</dd>
        </div>
        <div>
          <dt>کالا</dt>
          <dd>بیش از ۱۵٬۰۰۰ قلم، واردشده از ترکیه، دبی، چین، روسیه و بازارهای دیگر</dd>
        </div>
        <div>
          <dt>پخت خود سوپرمارکت</dt>
          <dd>کلچه افغانی و کیک ترکی</dd>
        </div>
        <div>
          <dt>شعبه با نشانی تأییدشده</dt>
          <dd>{verifiedBranch.line}</dd>
        </div>
      </dl>
      <div className="panel">
        <h2>این وب‌سایت</h2>
        <p>
          صفحه برای نشان دادن ویترین است. قیمت‌ها نمونه و فقط به افغانی نوشته شده‌اند. سبد، حساب و فرم تماس روی همین دستگاه می‌مانند و سفارشی به سوپرمارکت فرستاده نمی‌شود.
        </p>
        <p>
          <Link href="/news">دو نوشته آشنایی</Link>
          {" · "}
          <Link href="/branches">شعبه</Link>
        </p>
      </div>
    </div>
  );
}
