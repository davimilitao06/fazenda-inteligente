import { sql } from "drizzle-orm";
import {
  bigserial, boolean, index, integer, jsonb, pgPolicy, pgTable, primaryKey, text, timestamp,
} from "drizzle-orm/pg-core";

/*
 * Todos os dados do app (rebanho, pesagens do leite, financeiro, cadastro do produtor e
 * qualquer módulo novo) ficam nesta tabela, sempre ligados ao id da conta (Netlify Identity).
 *
 * - user_id + colecao + id formam a chave: o mesmo registro nunca é duplicado na sincronização.
 * - versao aumenta a cada alteração e é usada para detectar edições simultâneas.
 * - seq é um contador global que cresce a cada gravação; os aparelhos pedem "tudo depois do seq X".
 * - excluido marca a exclusão (os outros aparelhos precisam saber que o registro saiu).
 *
 * Row Level Security: cada transação do servidor informa a conta em app.user_id e o banco
 * só deixa ler e gravar as linhas dessa conta.
 */
export const registros = pgTable.withRLS(
  "registros",
  {
    userId: text("user_id").notNull(),
    colecao: text("colecao").notNull(),
    id: text("id").notNull(),
    dados: jsonb("dados").notNull().default(sql`'{}'::jsonb`),
    versao: integer("versao").notNull().default(1),
    excluido: boolean("excluido").notNull().default(false),
    seq: bigserial("seq", { mode: "number" }).notNull(),
    ultimaOp: text("ultima_op"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.colecao, t.id] }),
    index("registros_user_seq_idx").on(t.userId, t.seq),
    pgPolicy("registros_somente_da_conta", {
      as: "permissive",
      for: "all",
      to: "public",
      using: sql`${t.userId} = current_setting('app.user_id', true)`,
      withCheck: sql`${t.userId} = current_setting('app.user_id', true)`,
    }),
  ],
);

/*
 * Aparelhos que recebem os avisos (notificações push), um por linha.
 * - endpoint é o endereço único que o navegador dá para cada aparelho.
 * - fuso é o fuso horário do aparelho: o aviso do dia sai de manhã no horário do produtor.
 * - ultimoDia guarda o dia (AAAA-MM-DD, no fuso do aparelho) do último aviso diário enviado.
 * Só o servidor usa esta tabela: o envio diário precisa passar por todas as contas.
 */
export const avisosPush = pgTable(
  "avisos_push",
  {
    endpoint: text("endpoint").primaryKey(),
    userId: text("user_id").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    fuso: text("fuso").notNull().default("America/Sao_Paulo"),
    ultimoDia: text("ultimo_dia"),
    falhas: integer("falhas").notNull().default(0),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("avisos_push_user_idx").on(t.userId)],
);

/*
 * Configurações internas do servidor, como as chaves que assinam os avisos push.
 * Geradas automaticamente no primeiro uso. Nunca são enviadas para o aparelho (só a chave pública).
 */
export const configServidor = pgTable("config_servidor", {
  nome: text("nome").primaryKey(),
  valor: jsonb("valor").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});
