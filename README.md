# Evermon Launcher

![Evermon](app/lunar/assets/evermon-logo.svg)

Launcher do **Evermon**, SMP de Cobblemon entre amigos. Ele baixa o modpack do GitHub, instala o **Minecraft 1.21.1 + NeoForge** e abre o jogo com conta Microsoft ou com um nickname offline.

Baseado no FloasSMP Launcher (licença BSD 3-Clause, veja `LICENSE`).

## O que o jogador vê

- **Entrar com Microsoft** (conta original) ou **Jogar offline com nickname**. O nick offline fica salvo no PC e volta sozinho na próxima abertura. Para o modo offline funcionar no servidor, o `server.properties` precisa de `online-mode=false`.
- **Jogar**: confere o Java 21, o Minecraft, o NeoForge e o modpack, baixa só o que falta e abre o jogo.
- **Mods**: lista os mods e deixa ligar e desligar os que você marcar como opcionais no `canal.json`.
- **Configurações**: RAM, Java (Temurin 21 ou GraalVM 21), perfil de desempenho, pastas da instância.
- **Changelog**: o que mudou a cada atualização do modpack.

## Configuração (o que você edita)

| Arquivo | Para quê |
| --- | --- |
| `app/lunar/evermon.json` | Versão do Minecraft e do NeoForge. `"neoforge": "latest"` instala o NeoForge 21.1.x mais novo na primeira vez e mantém essa versão no PC do jogador. Para travar na mesma versão do servidor, troque por exemplo para `"21.1.172"`. |
| `app/lunar/distribution.json` | Link do `canal.json` do modpack. Hoje aponta para `https://raw.githubusercontent.com/edossilveira-byte/Evermon-mods/main/canal.json`. |
| `app/lunar/microsoft-login.json` | ID do aplicativo Azure usado no login Microsoft (veja abaixo). |
| `app/lunar/assets/` | Logo (`evermon-logo.svg`), emblema (`evermon-mark.svg`) e ícone da janela. O ícone do `.exe` é `build/icon.png`. Para redesenhar, edite `tools/gerar-logo.py`. |
| `app/lunar/evermon.css` | Cores do tema Noite azul. |

Alterar qualquer um desses arquivos exige gerar um novo `.exe`. Publicar uma versão nova do **modpack** não exige.

## Publicar o modpack

Passo a passo em [docs/Hospedar-o-modpack.md](docs/Hospedar-o-modpack.md). Resumo:

1. Monte um ZIP com `mods/` (e, se quiser, `config/`, `defaultconfigs/`, `resourcepacks/`, `shaderpacks/`) na raiz.
2. Rode `Preparar-hospedagem.cmd` (ou `npm run publicar -- "Evermon.zip" 1.0.0 "Evermon-Hospedagem-1.0.0"`).
3. Envie todos os `.bin` e o `canal.json` gerados para a raiz do repositório `Evermon-mods`, branch `main`.

## Gerar o .exe

**Sem instalar nada (GitHub Actions):** suba este projeto para um repositório seu no GitHub. A cada push, a aba **Actions** roda o workflow *Evermon Launcher · Windows* e deixa o `Evermon-Launcher-Windows` para baixar em **Artifacts**.

**No seu PC (Windows, Node.js 24):**

```sh
npm ci
npm test
npm run dist:win
```

O portátil sai em `dist/Evermon-Launcher-1.0.0-Windows.exe`. Aumente `version` no `package.json` a cada versão nova do launcher.

## Login Microsoft

O `clientId` em `microsoft-login.json` ainda é o do app registrado pelo dono do launcher original. Ele funciona, mas o certo é registrar o seu: crie um app em portal.azure.com (contas pessoais Microsoft), adicione a plataforma *Mobile and desktop* com o redirect `https://login.microsoftonline.com/common/oauth2/nativeclient` e peça acesso à API do Minecraft no formulário da Mojang para apps de terceiros. Depois troque o `clientId`.

## O que foi removido em relação ao FloasSMP

Fórum, amigos e mensagens, contas centrais com senha, anúncios da staff, atualização automática do launcher e o suporte a Forge 1.20.1 / Java 17. Para atualizar o launcher, distribua o `.exe` novo para os amigos.
