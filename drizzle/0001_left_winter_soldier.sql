CREATE TABLE "manual_sales" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"cost" integer DEFAULT 0 NOT NULL,
	"note" text,
	"sold_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "manual_sales_amount_pos" CHECK ("manual_sales"."amount" > 0),
	CONSTRAINT "manual_sales_cost_nonneg" CHECK ("manual_sales"."cost" >= 0)
);
--> statement-breakpoint
ALTER TABLE "manual_sales" ADD CONSTRAINT "manual_sales_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "manual_sales_shop_date_idx" ON "manual_sales" USING btree ("shop_id","sold_on");