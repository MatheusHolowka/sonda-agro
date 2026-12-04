# Deploy gratuito — Sonda Agro (Render + Neon PostgreSQL)

O **Sonda Agro** já está configurado para rodar **Frontend (Angular 22) + Backend (NestJS 12)** juntos em um único serviço Docker, com persistência em **PostgreSQL** (`DATABASE_URL`).

---

## Passo 1 — Criar o banco PostgreSQL gratuito no Neon

1. Acesse **[neon.tech](https://neon.tech)** e entre com sua conta GitHub ou Google (plano **Free**, sem cartão).
2. Crie um projeto chamado `sonda-agro` (região **AWS South America — São Paulo** ou **US East**).
3. Na tela inicial do projeto, clique em **Connect** e copie a **Connection String** (ela começa com `postgresql://...` e termina com `?sslmode=require`).

> Na primeira vez que a API subir, ela cria automaticamente a tabela `radar_state` no banco e carrega os dados iniciais dos 5 concorrentes.

---

## Passo 2 — Subir o projeto para o GitHub

No PowerShell, dentro da pasta `C:\Loucuras da minha mente\Sonda Agro` (substitua `<SEU_USUARIO>` pelo seu usuário do GitHub após criar um repositório vazio lá chamado `sonda-agro`):

```powershell
cd "C:\Loucuras da minha mente\Sonda Agro"
git add .
git commit -m "Sonda Agro pronto para deploy"
git branch -M main
git remote add origin https://github.com/<SEU_USUARIO>/sonda-agro.git
git push -u origin main
```

> O arquivo `api/.env` (com sua chave) e a pasta `api/data/` estão protegidos no `.gitignore` e **não** serão enviados ao GitHub.

---

## Passo 3 — Publicar no Render (plano Free)

1. Acesse **[dashboard.render.com](https://dashboard.render.com)** e entre com sua conta do GitHub.
2. Clique em **New +** → **Blueprint** (ou **Web Service** se preferir manual).
3. Selecione o repositório `sonda-agro`. O Render lerá automaticamente o arquivo `render.yaml`.
4. Preencha as duas variáveis solicitadas:
   - **`DATABASE_URL`**: cole a string do Neon copiada no Passo 1.
   - **`GEMINI_API_KEY`**: cole sua chave do Google AI Studio.
5. Clique em **Apply** e aguarde ~3 a 5 minutos o build Docker concluir.

Ao finalizar, o Render gera sua URL pública (ex.: `https://sonda-agro.onrender.com`).

---

## Dica opcional — Evitar hibernação (Render Free)

No plano gratuito, o Render hiberna após 15 minutos sem acesso (voltando em ~30–50s no primeiro acesso). Se quiser mantê-lo acordado no horário comercial sem custo:
- Crie um monitor gratuito no **[uptimerobot.com](https://uptimerobot.com)** apontando para `https://SUA-URL.onrender.com/api/health` a cada 10–14 minutos.
