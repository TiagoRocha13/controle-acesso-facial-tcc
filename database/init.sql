\restrict OMMUELE6eC5P0aVPvKQvcQnfv05aV1E0Q4o3cUOsgPDITIXzTYtrhp2CHZM7lQo

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

CREATE TABLE public.admins (
    id bigint NOT NULL,
    email text NOT NULL,
    senha_hash text NOT NULL,
    nome text,
    ativo boolean DEFAULT true,
    is_admin boolean DEFAULT true,
    token_recuperacao text,
    token_expiracao timestamp without time zone,
    criado_em timestamp without time zone DEFAULT now(),
    atualizado_em timestamp without time zone DEFAULT now()
);

ALTER TABLE public.admins OWNER TO postgres;

CREATE SEQUENCE public.admins_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.admins_id_seq OWNER TO postgres;

ALTER SEQUENCE public.admins_id_seq OWNED BY public.admins.id;

CREATE TABLE public.dispositivos_acesso (
    id bigint NOT NULL,
    nome text NOT NULL,
    localizacao text NOT NULL,
    token_hash text NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE public.dispositivos_acesso OWNER TO postgres;

CREATE SEQUENCE public.dispositivos_acesso_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.dispositivos_acesso_id_seq OWNER TO postgres;

ALTER SEQUENCE public.dispositivos_acesso_id_seq OWNED BY public.dispositivos_acesso.id;

CREATE TABLE public.embeddings_faciais (
    id bigint NOT NULL,
    pessoa_id bigint CONSTRAINT embeddings_faciais_registro_biometrico_id_not_null NOT NULL,
    modelo character varying(50) DEFAULT 'Facenet512'::character varying NOT NULL,
    embedding jsonb NOT NULL,
    pose character varying(30),
    origem_imagem character varying(100),
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_embedding_pose CHECK (((pose IS NULL) OR ((pose)::text = ANY ((ARRAY['frontal'::character varying, 'esquerda'::character varying, 'direita'::character varying, 'baixo'::character varying])::text[]))))
);

ALTER TABLE public.embeddings_faciais OWNER TO postgres;

CREATE SEQUENCE public.embeddings_faciais_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.embeddings_faciais_id_seq OWNER TO postgres;

ALTER SEQUENCE public.embeddings_faciais_id_seq OWNED BY public.embeddings_faciais.id;

CREATE TABLE public.funcionarios (
    id bigint NOT NULL,
    nome text NOT NULL,
    cpf character varying(14) NOT NULL,
    setor text,
    cargo text,
    unidade text DEFAULT 'FATEC Carapicuíba'::text NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE public.funcionarios OWNER TO postgres;

CREATE SEQUENCE public.funcionarios_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.funcionarios_id_seq OWNER TO postgres;

ALTER SEQUENCE public.funcionarios_id_seq OWNED BY public.funcionarios.id;

CREATE TABLE public.logs_acesso (
    id bigint NOT NULL,
    pessoa_id bigint,
    nome_detectado text,
    tipo_vinculo character varying(20),
    resultado character varying(20) NOT NULL,
    distancia numeric(10,6),
    dispositivo text,
    observacao text,
    criado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_log_resultado CHECK (((resultado)::text = ANY ((ARRAY['Liberado'::character varying, 'Negado'::character varying, 'Erro'::character varying, 'Manual'::character varying])::text[]))),
    CONSTRAINT chk_log_tipo_vinculo CHECK (((tipo_vinculo IS NULL) OR ((tipo_vinculo)::text = ANY ((ARRAY['Aluno'::character varying, 'Professor'::character varying, 'Funcionário'::character varying])::text[]))))
);

ALTER TABLE public.logs_acesso OWNER TO postgres;

CREATE SEQUENCE public.logs_acesso_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.logs_acesso_id_seq OWNER TO postgres;

ALTER SEQUENCE public.logs_acesso_id_seq OWNED BY public.logs_acesso.id;

CREATE TABLE public.matriculados (
    id bigint NOT NULL,
    nome text NOT NULL,
    ra character varying(13) NOT NULL,
    cpf character varying(14),
    curso text,
    periodo text,
    unidade text DEFAULT 'FATEC Carapicuíba'::text NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE public.matriculados OWNER TO postgres;

CREATE SEQUENCE public.matriculados_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.matriculados_id_seq OWNER TO postgres;

ALTER SEQUENCE public.matriculados_id_seq OWNED BY public.matriculados.id;

CREATE TABLE public.pessoas (
    id bigint NOT NULL,
    nome text NOT NULL,
    tipo text,
    documento text,
    unidade text DEFAULT 'FATEC Carapicuíba'::text NOT NULL,
    acesso text DEFAULT 'Bloqueado'::text NOT NULL,
    biometria text DEFAULT 'Pendente'::text NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp without time zone DEFAULT now(),
    atualizado_em timestamp without time zone DEFAULT now(),
    ra text,
    cpf text,
    tipo_vinculo character varying(20) NOT NULL,
    vinculo_id bigint NOT NULL,
    CONSTRAINT chk_pessoas_acesso CHECK ((acesso = ANY (ARRAY['Liberado'::text, 'Bloqueado'::text]))),
    CONSTRAINT chk_pessoas_biometria CHECK ((biometria = ANY (ARRAY['Pendente'::text, 'Cadastrada'::text]))),
    CONSTRAINT chk_pessoas_tipo_vinculo CHECK (((tipo_vinculo)::text = ANY ((ARRAY['Aluno'::character varying, 'Professor'::character varying, 'Funcionário'::character varying])::text[])))
);

ALTER TABLE public.pessoas OWNER TO postgres;

CREATE SEQUENCE public.pessoas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.pessoas_id_seq OWNER TO postgres;

ALTER SEQUENCE public.pessoas_id_seq OWNED BY public.pessoas.id;

CREATE TABLE public.professores (
    id bigint NOT NULL,
    nome text NOT NULL,
    ra character varying(13) NOT NULL,
    cpf character varying(14),
    area text,
    unidade text DEFAULT 'FATEC Carapicuíba'::text NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE public.professores OWNER TO postgres;

CREATE SEQUENCE public.professores_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.professores_id_seq OWNER TO postgres;

ALTER SEQUENCE public.professores_id_seq OWNED BY public.professores.id;

CREATE TABLE public.registros_biometricos (
    id bigint NOT NULL,
    tipo_vinculo character varying(20) NOT NULL,
    vinculo_id bigint NOT NULL,
    nome text NOT NULL,
    ra character varying(13),
    cpf character varying(14),
    matricula_funcional character varying(30),
    unidade text DEFAULT 'FATEC Carapicuíba'::text NOT NULL,
    acesso character varying(20) DEFAULT 'Bloqueado'::character varying NOT NULL,
    biometria character varying(20) DEFAULT 'Pendente'::character varying NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_registros_acesso CHECK (((acesso)::text = ANY ((ARRAY['Liberado'::character varying, 'Bloqueado'::character varying])::text[]))),
    CONSTRAINT chk_registros_biometria CHECK (((biometria)::text = ANY ((ARRAY['Pendente'::character varying, 'Cadastrada'::character varying])::text[]))),
    CONSTRAINT chk_registros_tipo_vinculo CHECK (((tipo_vinculo)::text = ANY ((ARRAY['Aluno'::character varying, 'Professor'::character varying, 'Funcionário'::character varying])::text[])))
);

ALTER TABLE public.registros_biometricos OWNER TO postgres;

CREATE SEQUENCE public.registros_biometricos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.registros_biometricos_id_seq OWNER TO postgres;

ALTER SEQUENCE public.registros_biometricos_id_seq OWNED BY public.registros_biometricos.id;

CREATE TABLE public.usuarios_sistema (
    id bigint NOT NULL,
    nome text NOT NULL,
    email text NOT NULL,
    senha_hash text,
    perfil_acesso text NOT NULL,
    nivel_acesso integer NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    primeiro_acesso boolean DEFAULT true NOT NULL,
    token_ativacao text,
    token_expiracao timestamp without time zone,
    criado_em timestamp without time zone DEFAULT now(),
    atualizado_em timestamp without time zone DEFAULT now(),
    senha_provisoria text
);

ALTER TABLE public.usuarios_sistema OWNER TO postgres;

CREATE SEQUENCE public.usuarios_sistema_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.usuarios_sistema_id_seq OWNER TO postgres;

ALTER SEQUENCE public.usuarios_sistema_id_seq OWNED BY public.usuarios_sistema.id;

CREATE TABLE public.visitantes (
    id bigint NOT NULL,
    nome character varying(150) NOT NULL,
    documento character varying(30) NOT NULL,
    tipo_documento character varying(30) NOT NULL,
    tipo_visitante character varying(60) NOT NULL,
    responsavel_nome character varying(150) NOT NULL,
    responsavel_tipo character varying(50),
    setor character varying(100),
    motivo_visita text,
    entrada_permitida_de timestamp without time zone NOT NULL,
    entrada_permitida_ate timestamp without time zone NOT NULL,
    saida_permitida_ate timestamp without time zone NOT NULL,
    entrada_real timestamp without time zone,
    saida_real timestamp without time zone,
    status character varying(30) DEFAULT 'Aguardando'::character varying NOT NULL,
    autorizado_por character varying(150),
    autorizado_em timestamp without time zone,
    negado_por character varying(150),
    negado_em timestamp without time zone,
    motivo_negacao text,
    observacao text,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp without time zone DEFAULT now(),
    atualizado_em timestamp without time zone DEFAULT now(),
    CONSTRAINT chk_visitante_janela_entrada CHECK ((entrada_permitida_ate >= entrada_permitida_de)),
    CONSTRAINT chk_visitante_limite_saida CHECK ((saida_permitida_ate >= entrada_permitida_de)),
    CONSTRAINT chk_visitante_saida_real CHECK (((saida_real IS NULL) OR (entrada_real IS NOT NULL))),
    CONSTRAINT chk_visitante_status CHECK (((status)::text = ANY ((ARRAY['Aguardando'::character varying, 'Autorizado'::character varying, 'Negado'::character varying, 'Entrada registrada'::character varying, 'Saida registrada'::character varying, 'Expirado'::character varying, 'Cancelado'::character varying, 'Atrasado'::character varying])::text[]))),
    CONSTRAINT chk_visitante_tipo_documento CHECK (((tipo_documento)::text = ANY ((ARRAY['CPF'::character varying, 'RG'::character varying, 'CNH'::character varying, 'PASSAPORTE'::character varying, 'RNE'::character varying, 'OUTRO'::character varying])::text[])))
);

ALTER TABLE public.visitantes OWNER TO postgres;

CREATE SEQUENCE public.visitantes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.visitantes_id_seq OWNER TO postgres;

ALTER SEQUENCE public.visitantes_id_seq OWNED BY public.visitantes.id;

ALTER TABLE ONLY public.admins ALTER COLUMN id SET DEFAULT nextval('public.admins_id_seq'::regclass);

ALTER TABLE ONLY public.dispositivos_acesso ALTER COLUMN id SET DEFAULT nextval('public.dispositivos_acesso_id_seq'::regclass);

ALTER TABLE ONLY public.embeddings_faciais ALTER COLUMN id SET DEFAULT nextval('public.embeddings_faciais_id_seq'::regclass);

ALTER TABLE ONLY public.funcionarios ALTER COLUMN id SET DEFAULT nextval('public.funcionarios_id_seq'::regclass);

ALTER TABLE ONLY public.logs_acesso ALTER COLUMN id SET DEFAULT nextval('public.logs_acesso_id_seq'::regclass);

ALTER TABLE ONLY public.matriculados ALTER COLUMN id SET DEFAULT nextval('public.matriculados_id_seq'::regclass);

ALTER TABLE ONLY public.pessoas ALTER COLUMN id SET DEFAULT nextval('public.pessoas_id_seq'::regclass);

ALTER TABLE ONLY public.professores ALTER COLUMN id SET DEFAULT nextval('public.professores_id_seq'::regclass);

ALTER TABLE ONLY public.registros_biometricos ALTER COLUMN id SET DEFAULT nextval('public.registros_biometricos_id_seq'::regclass);

ALTER TABLE ONLY public.usuarios_sistema ALTER COLUMN id SET DEFAULT nextval('public.usuarios_sistema_id_seq'::regclass);

ALTER TABLE ONLY public.visitantes ALTER COLUMN id SET DEFAULT nextval('public.visitantes_id_seq'::regclass);

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_email_key UNIQUE (email);

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.dispositivos_acesso
    ADD CONSTRAINT dispositivos_acesso_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.dispositivos_acesso
    ADD CONSTRAINT dispositivos_acesso_token_hash_key UNIQUE (token_hash);

ALTER TABLE ONLY public.embeddings_faciais
    ADD CONSTRAINT embeddings_faciais_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.funcionarios
    ADD CONSTRAINT funcionarios_cpf_key UNIQUE (cpf);

ALTER TABLE ONLY public.funcionarios
    ADD CONSTRAINT funcionarios_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.logs_acesso
    ADD CONSTRAINT logs_acesso_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.matriculados
    ADD CONSTRAINT matriculados_cpf_key UNIQUE (cpf);

ALTER TABLE ONLY public.matriculados
    ADD CONSTRAINT matriculados_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.matriculados
    ADD CONSTRAINT matriculados_ra_key UNIQUE (ra);

ALTER TABLE ONLY public.pessoas
    ADD CONSTRAINT pessoas_documento_key UNIQUE (documento);

ALTER TABLE ONLY public.pessoas
    ADD CONSTRAINT pessoas_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.professores
    ADD CONSTRAINT professores_cpf_key UNIQUE (cpf);

ALTER TABLE ONLY public.professores
    ADD CONSTRAINT professores_matricula_funcional_key UNIQUE (ra);

ALTER TABLE ONLY public.professores
    ADD CONSTRAINT professores_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.professores
    ADD CONSTRAINT professores_ra_key UNIQUE (ra);

ALTER TABLE ONLY public.registros_biometricos
    ADD CONSTRAINT registros_biometricos_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.pessoas
    ADD CONSTRAINT uq_pessoas_vinculo UNIQUE (tipo_vinculo, vinculo_id);

ALTER TABLE ONLY public.registros_biometricos
    ADD CONSTRAINT uq_registro_vinculo UNIQUE (tipo_vinculo, vinculo_id);

ALTER TABLE ONLY public.usuarios_sistema
    ADD CONSTRAINT usuarios_sistema_email_key UNIQUE (email);

ALTER TABLE ONLY public.usuarios_sistema
    ADD CONSTRAINT usuarios_sistema_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.visitantes
    ADD CONSTRAINT visitantes_pkey PRIMARY KEY (id);

CREATE INDEX idx_embeddings_pose ON public.embeddings_faciais USING btree (pose);

CREATE INDEX idx_embeddings_registro ON public.embeddings_faciais USING btree (pessoa_id);

CREATE INDEX idx_funcionarios_cpf ON public.funcionarios USING btree (cpf);

CREATE INDEX idx_funcionarios_nome ON public.funcionarios USING btree (nome);

CREATE INDEX idx_logs_criado_em ON public.logs_acesso USING btree (criado_em);

CREATE INDEX idx_logs_registro ON public.logs_acesso USING btree (pessoa_id);

CREATE INDEX idx_logs_resultado ON public.logs_acesso USING btree (resultado);

CREATE INDEX idx_matriculados_cpf ON public.matriculados USING btree (cpf);

CREATE INDEX idx_matriculados_nome ON public.matriculados USING btree (nome);

CREATE INDEX idx_matriculados_ra ON public.matriculados USING btree (ra);

CREATE UNIQUE INDEX idx_pessoas_tipo_vinculo_vinculo_id_ativo ON public.pessoas USING btree (tipo_vinculo, vinculo_id) WHERE (ativo = true);

CREATE INDEX idx_professores_cpf ON public.professores USING btree (cpf);

CREATE INDEX idx_professores_matricula ON public.professores USING btree (ra);

CREATE INDEX idx_professores_nome ON public.professores USING btree (nome);

CREATE INDEX idx_registros_acesso ON public.registros_biometricos USING btree (acesso);

CREATE INDEX idx_registros_biometria ON public.registros_biometricos USING btree (biometria);

CREATE INDEX idx_registros_nome ON public.registros_biometricos USING btree (nome);

CREATE INDEX idx_registros_tipo_vinculo ON public.registros_biometricos USING btree (tipo_vinculo);

CREATE INDEX idx_registros_vinculo ON public.registros_biometricos USING btree (tipo_vinculo, vinculo_id);

ALTER TABLE ONLY public.embeddings_faciais
    ADD CONSTRAINT fk_embedding_pessoa FOREIGN KEY (pessoa_id) REFERENCES public.pessoas(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.logs_acesso
    ADD CONSTRAINT fk_logs_acesso_pessoa FOREIGN KEY (pessoa_id) REFERENCES public.pessoas(id) ON DELETE SET NULL;

\unrestrict OMMUELE6eC5P0aVPvKQvcQnfv05aV1E0Q4o3cUOsgPDITIXzTYtrhp2CHZM7lQo
