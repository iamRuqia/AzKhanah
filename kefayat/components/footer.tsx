import Link from "next/link";
import { FACEBOOK_URL, verifiedBranch } from "@/lib/content";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <section>
          <h2>کفایت سوپرمارکت</h2>
          <p>از سال ۲۰۱۲، با کفایت گروپ و نبی‌زاده گروپ.</p>
          <p>این صفحه نمایش ویترین است. قیمت‌ها نمونه و فقط به افغانی (؋ / AFN) نوشته شده.</p>
        </section>
        <nav aria-label="پایین صفحه">
          <h2>بخش‌ها</h2>
          <ul>
            <li><Link href="/categories">دسته‌ها</Link></li>
            <li><Link href="/offers">پیشنهادها</Link></li>
            <li><Link href="/about">درباره</Link></li>
            <li><Link href="/news">اخبار</Link></li>
            <li><Link href="/contact">تماس</Link></li>
          </ul>
        </nav>
        <section>
          <h2>شعبه و فیسبوک</h2>
          <p>نشانی تأییدشده: {verifiedBranch.line}.</p>
          <p>
            <a href={FACEBOOK_URL} rel="noopener noreferrer" target="_blank">
              صفحه فیسبوک کفایت
            </a>
          </p>
        </section>
      </div>
      <p className="legal">قیمت نمونه است. از این صفحه سفارش ثبت نمی‌شود و پرداختی انجام نمی‌شود.</p>
    </footer>
  );
}
