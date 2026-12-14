CREATE TABLE "registros" (
	"user_id" text,
	"colecao" text,
	"id" text,
	"dados" jsonb DEFAULT '{}' NOT NULL,
	"versao" integer DEFAULT 1 NOT NULL,
	"excluido" boolean DEFAULT false NOT NULL,
	"seq" bigserial,
	"ultima_op" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "registros_pkey" PRIMARY KEY("user_id","colecao","id")
);
--> statement-breakpoint
ALTER TABLE "registros" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "registros_user_seq_idx" ON "registros" ("user_id","seq");--> statement-breakpoint
CREATE POLICY "registros_somente_da_conta" ON "registros" AS PERMISSIVE FOR ALL TO public USING ("registros"."user_id" = current_setting('app.user_id', true)) WITH CHECK ("registros"."user_id" = current_setting('app.user_id', true));