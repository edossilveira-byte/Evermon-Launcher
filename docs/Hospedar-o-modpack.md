# Publicar o modpack do Evermon no GitHub

O launcher lê o modpack de um arquivo `canal.json` e baixa cada arquivo do pack a partir do mesmo endereço. Aqui o endereço é a raiz do repositório **edossilveira-byte/Evermon-mods**, branch **main**:

```
https://raw.githubusercontent.com/edossilveira-byte/Evermon-mods/main/canal.json
```

O repositório precisa ser **público**, senão os jogadores não conseguem baixar.

## 1. Monte o ZIP do jogador

Use os arquivos de **cliente** do pack (NeoForge 1.21.1). Ao abrir o ZIP você deve ver as pastas direto na raiz, sem pasta intermediária:

```
Evermon.zip
├── mods/            ← obrigatório, pelo menos um .jar
├── config/          ← opcional
├── defaultconfigs/  ← opcional
├── resourcepacks/   ← opcional (.zip)
└── shaderpacks/     ← opcional (.zip)
```

Não coloque mundos, logs, `options.txt`, contas, senhas, o Java nem o Minecraft. Configs com campos como senha, token ou IP de servidor são puladas por segurança; o gerador avisa quantos itens ficaram de fora.

## 2. Gere os arquivos de hospedagem

Na pasta do projeto do launcher (precisa de Node.js 24 e `npm ci` uma vez):

- Windows: dois cliques em **Preparar-hospedagem.cmd**, escolha o ZIP e digite a versão (ex.: `1.0.0`).
- Terminal: `npm run publicar -- "C:\Packs\Evermon.zip" 1.0.0 "C:\Packs\Evermon-Hospedagem-1.0.0"`

A pasta gerada tem:

- **`*.bin`**: o conteúdo de cada mod/config, com o nome igual ao SHA-256. Não renomeie.
- **`canal.json`**: versão, caminhos reais, tamanhos e hashes. Não edite os hashes à mão.

## 3. Envie para o GitHub

1. Abra o repositório `Evermon-mods` no GitHub.
2. **Add file → Upload files**, arraste **todos os `.bin`** e confirme o commit na branch `main`. Se forem muitos arquivos, envie em lotes.
3. Depois envie o **`canal.json`** (substituindo o antigo, se houver).
4. Teste: abra o link do `canal.json` acima numa aba anônima. Deve aparecer o JSON.

Limites do GitHub: cada arquivo precisa ter **menos de 100 MB** e não use Git LFS (o link raw de um arquivo LFS não entrega o conteúdo). O repositório fica saudável até cerca de 1 GB.

Se preferir a linha de comando:

```sh
git clone https://github.com/edossilveira-byte/Evermon-mods.git
copy Evermon-Hospedagem-1.0.0\* Evermon-mods\
cd Evermon-mods
git add .
git commit -m "Modpack 1.0.0"
git push
```

## 4. Atualizar o modpack

1. Mude o pack, refaça o ZIP e gere a próxima versão (ex.: `1.0.1`), passando o `canal.json` atual como 4º argumento para manter os mods opcionais:
   `npm run publicar -- "Evermon.zip" 1.0.1 "Evermon-Hospedagem-1.0.1" "Evermon-mods\canal.json"`
2. Envie primeiro os `.bin` novos e por último o `canal.json`.
3. Não apague `.bin` antigos enquanto alguém ainda puder estar na versão anterior. Dá para limpar depois.

O GitHub guarda o `canal.json` em cache por alguns minutos; a atualização aparece para os jogadores em até ~5 minutos. A versão precisa sempre subir (1.0.0 → 1.0.1); o launcher recusa voltar para uma versão menor.

## Mods opcionais

No `canal.json`, cada `.jar` em `mods/` pode ter:

```json
{"path":"mods/xaerominimap.jar","size":123,"sha256":"...","url":"....bin",
 "optional":true,"modId":"xaerominimap","name":"Xaero's Minimap","reason":"Minimapa no canto da tela","clientOnly":true}
```

Com `"optional": true` e um `modId` fixo, o jogador pode ligar e desligar o mod na aba **Mods**. Ao mudar só essa classificação, suba a `version` do pack e publique o `canal.json` de novo.
