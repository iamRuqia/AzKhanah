"use client";

import Link from "next/link";
import { ActionForm, Field, Input, Select, SubmitButton, Switch, Textarea } from "./form";
import { ImageUploader } from "./image-uploader";
import { Card, btn } from "./ui";
import { t } from "@/i18n";
import type { FormState } from "@/lib/form-state";

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  categories: { id: string; nameFa: string }[];
  initial?: {
    title: string;
    description: string | null;
    price: number;
    costPrice: number | null;
    stock: number;
    categoryId: string | null;
    available: boolean;
    images: string[];
  };
};

export function ProductForm({ action, categories, initial }: Props) {
  const P = t.products;
  return (
    <ActionForm action={action} className="space-y-6">
      {initial && <input type="hidden" name="stockBasis" defaultValue={initial.stock} />}
      <Card className="space-y-5 p-5 sm:p-6">
        <ImageUploader name="images" label={P.photos} initial={initial?.images} multiple max={6} shape="square" maxDim={1280} hint={P.photosHint} />
      </Card>

      <Card className="space-y-5 p-5 sm:p-6">
        <Field label={P.fieldTitle} name="title" hint={P.fieldTitleHint}>
          <Input name="title" defaultValue={initial?.title} />
        </Field>
        <Field label={P.fieldDesc} name="description" hint={P.fieldDescHint} optional>
          <Textarea name="description" defaultValue={initial?.description ?? ""} rows={5} />
        </Field>
        <Field label={P.fieldCategory} name="categoryId" optional>
          <Select name="categoryId" defaultValue={initial?.categoryId ?? ""}>
            <option value="">{P.chooseCategory}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameFa}
              </option>
            ))}
          </Select>
        </Field>
      </Card>

      <Card className="space-y-5 p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={P.fieldPrice} name="price">
            <Input name="price" inputMode="numeric" ltr defaultValue={initial?.price ?? ""} placeholder="۰" />
          </Field>
          <Field label={P.fieldStock} name="stock">
            <Input name="stock" inputMode="numeric" ltr defaultValue={initial?.stock ?? "1"} />
          </Field>
        </div>
        <Field label={P.fieldCost} name="costPrice" hint={P.fieldCostHint} optional>
          <Input name="costPrice" inputMode="numeric" ltr defaultValue={initial?.costPrice ?? ""} />
        </Field>
        <Switch name="available" label={P.fieldAvailable} description={P.availableOn} defaultChecked={initial?.available ?? true} />
      </Card>

      <div className="flex flex-wrap gap-3">
        <SubmitButton size="lg" className="min-w-40">
          {t.common.save}
        </SubmitButton>
        <Link href="/dashboard/products" className={btn("outline", "lg")}>
          {t.common.cancel}
        </Link>
      </div>
    </ActionForm>
  );
}
