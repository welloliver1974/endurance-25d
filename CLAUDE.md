# CLAUDE.md — Endurance 25D

Instruções para o agente. Leia antes de tocar em qualquer arquivo.

## Regra número um: prove, não afirme

Nunca diga que algo está "pronto", "completo" ou "funcionando" sem colar a saída do comando que prova. Vale para código, testes, build e artefatos.

```bash
npm run verify     # tsc --noEmit + npm test + npm run build
```

Se você não rodou, escreva "não verificado". **Uma afirmação sem saída de terminal é opinião, e este projeto já perdeu dias por causa disso.**

## Antes de começar qualquer tarefa

```bash
git fetch origin
git log --oneline origin/main -15
git merge-base --is-ancestor origin/main HEAD && echo "em dia" || echo "BRANCH ATRASADA"
```

Se a branch estiver atrasada em relação à `main`, **avise antes de escrever código**. Uma feature que nasceu de uma base velha gera conflito em arquivos que você não conhece e desfaz consertos silenciosamente.

## Verificação obrigatória por tipo de mudança

| Você mexeu em | Rode antes de dizer "pronto" |
|---|---|
| `src/**` (TypeScript/React) | `npx tsc --noEmit` |
| Lógica de jogo (`src/game/**`) | `npm test` |
| Qualquer coisa visual | `npm run build` + pedir ao humano para jogar |
| `package.json` versão | conferir os 6 lugares da seção Versionamento |

**Não filtre a saída.** Cole inteira. `tsc --noEmit | grep '^src/'` esconde erros em `tests/` — foi assim que 149 erros passaram por uma revisão.

## Não diga que existe o que não existe

Antes de escrever em documentação, changelog ou relatório que uma feature está ativa:

```bash
grep -rn "<NomeDoComponente" src/ | grep -v "export function"
```

Componente exportado e nunca montado **não está no jogo**. `ParallaxLayer` e `NeonFog` estão nesse estado: existem no código, não aparecem na tela. Não os descreva como parte do jogo.

## Performance: teto de luzes

A cena é renderização direta (forward). Cada luz custa em **todo pixel iluminado**.

- Máximo absoluto: **5 luzes** na cena.
- **Nunca** coloque `pointLight`/`spotLight` dentro de um loop de pool (`TRAFFIC_POOL` é 40). Já aconteceu: 40 luzes ativas, jogo travado.
- Brilho de objeto (farol, lanterna, neon) se faz com **material não-iluminado** (`meshBasicMaterial` + textura aditiva), não com luz.
- Em `useFrame`, saia cedo quando não houver nada para animar.

## Versionamento: seis lugares, sempre os seis

```
package.json                        "version"
src/utils/version.ts                APP_VERSION e CACHE_VERSION
android/app/build.gradle            versionCode (+1) e versionName
public/sw.js                        CACHE
src-tauri/tauri.conf.json           version
src-tauri/Cargo.toml                version
```

`versionCode` **tem que incrementar**. Android recusa instalar APK com o mesmo código do que já está no aparelho — o build passa, a instalação falha, e parece bug do jogo.

## Build: não compile no notebook

O CI faz isso. Ao terminar uma tarefa:

```bash
git add -A
git commit -m "tipo(escopo): descrição"
git push
```

O GitHub Actions roda `verify` → APK → MSI/EXE e publica os artefatos. **Você não precisa de Java nem de Android SDK** para entregar um APK.

Nunca escreva "rode `build-all-v2.sh`" — esse script não funciona (usa `gradlew.bat` fora do CMD e espera artefatos que nada produz). Se precisar de build local, o caminho é:

```bash
npm run android:debug    # exige JAVA_HOME apontando para JDK 17+
npm run collect          # copia para dist-builds/ com nome versionado
```

## Artefatos: confira a data antes de anunciar

Um binário só é válido se for **mais novo que o código-fonte**. `Copy-Item` e `cp` preservam a data do original: renomear um APK antigo faz ele parecer novo.

```bash
ls -la android/app/build/outputs/apk/debug/app-debug.apk
stat -c '%y' src/game/engine.ts
```

Se o binário for mais velho que o `src/`, **não é o build da versão atual**.

## Git

- Trabalhe em `feature/*`, nunca direto na `main`.
- Feature com mais de 2 dias: rebase na `main` **todos os dias**.
- Antes de mergear, leia os dois lados de cada conflito. Aceitar "theirs" por ser o lado novo já desfez um conserto de guardrail.
- Não force-push em `main`.

## Testes

`npm test` roda `src/game/**` com `node` + `assert` — sem Jest.

Os três arquivos `tests/v2-*.test.ts` usam `describe/it/expect` e **não rodam** (não há Jest instalado). Estão excluídos de `tsconfig.json` e `tsconfig.tests.json`. Se for mexer neles, instale Jest e configure `moduleNameMapper` para `@/` → `src/` **antes** — e então remova as exclusões.

Não adicione teste novo nesses arquivos sem fazer isso: ele nunca vai executar, e vai dar a impressão de cobertura que não existe.

## Documentação

Separe **comando** de **resultado**.

- ✅ "Para buildar: `npm run build`"
- ❌ "O build foi executado com sucesso e gerou 4 artefatos em dist-builds/"

Só o segundo tipo exige prova, e sem prova ele é mentira. Changelog e `docs/BUILD.md` descrevem comandos e caminhos; resultados vão apenas com log colado.

## Estilo de trabalho

- Mudanças pequenas e jogáveis, não overhauls de 25 arquivos. Um sistema por vez.
- Se a tarefa envolver mais de 5 arquivos, **pare e confirme o escopo** antes.
- Ao terminar, diga o que mudou, o que foi verificado (com a saída) e o que ficou pendente.
