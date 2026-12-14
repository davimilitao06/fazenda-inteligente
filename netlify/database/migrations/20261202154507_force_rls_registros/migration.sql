-- O dono da tabela (usado pelo servidor) também precisa obedecer à política de segurança.
-- Sem isto, o Postgres deixaria o dono ler todas as linhas, de todas as contas.
ALTER TABLE "registros" FORCE ROW LEVEL SECURITY;
