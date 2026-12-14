/* Envio automático dos avisos do calendário.
   Roda a cada 15 minutos e manda, uma vez por dia e a partir das 7h no horário de cada aparelho,
   a notificação com os partos, secagens e desmames de hoje, de amanhã e atrasados.
   A notificação chega mesmo com o app fechado. */
import type { Config } from "@netlify/functions";
import { rodadaDiaria } from "../../lib/avisos.ts";

export default async () => {
  const r = await rodadaDiaria();
  console.log(`Avisos: ${r.contas} contas conferidas, ${r.enviados} notificações enviadas, ${r.pendentes} para a próxima rodada.`);
};

export const config: Config = {
  schedule: "*/15 * * * *",
};
