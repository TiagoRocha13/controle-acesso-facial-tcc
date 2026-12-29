# SmartAccess | Controle de acesso por reconhecimento facial

Protótipo de TCC em desenvolvimento para a ETEC e a FATEC de Carapicuíba. O sistema reúne cadastro de pessoas, verificação facial e histórico de acessos. A equipe está preparando a apresentação para o primeiro semestre de 2027.

## Fluxo de acesso

A secretaria cadastra pessoas e registra a biometria. A API compara a captura facial com os vetores armazenados. A portaria acompanha as entradas e saídas e a administração consulta relatórios e gerencia usuários.

| Diretório | Responsabilidade | Tecnologias |
| --- | --- | --- |
| frontend | Telas de administração, secretaria e portaria | React, Vite, Nginx |
| backend | API, autenticação e verificação facial | Python, FastAPI, DeepFace, OpenCV |
| database | Tabelas, índices e relacionamentos | PostgreSQL |

## Execução local

Com o Docker Compose instalado, copie o arquivo .env.example para .env na raiz. Defina POSTGRES_PASSWORD com uma senha aleatória longa, usando letras e números para manter a compatibilidade com a URL de conexão. Execute na raiz do projeto

~~~sh
docker compose up --build
~~~

Abra a [interface](http://localhost:5173) ou a [documentação da API](http://localhost:8000/docs). A inicialização do banco ocorre na criação do volume. Para criar o primeiro administrador em um banco novo, execute o comando abaixo e escolha uma senha local no prompt.

~~~sh
docker compose exec backend python -m app.criar_admin
~~~

O envio de e-mails exige configuração SMTP no backend. A captura exige permissão para usar a câmera. A primeira execução do reconhecimento pode baixar os pesos do modelo.

## Escopo e autoria

Projeto acadêmico em grupo com participação de Tiago Rocha de Souza. Esta cópia de portfólio deriva do [repositório da equipe](https://github.com/lucasbastos05/sistema-leitor-facial). A versão publicada contém o esquema vazio, sem cadastros, senhas ou registros biométricos. Use apenas em ambiente local de demonstração com dados de teste.
