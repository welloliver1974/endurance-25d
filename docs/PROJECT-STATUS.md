# Endurance 25D — registro consolidado do projeto

> **Documento único de referência.** Reúne objetivo, decisões, arquitetura, ajustes, builds, verificação e pendências da versão **1.2.0-V2**.
> Projeto: `E:\Apps\enduro\enduro-25d-hd` · Nome: **Endurance 25D** · appId: `com.endurance25d.hd` · Versão: `1.2.0-V2`
> Plano mestre original: `C:\Users\welld\.opencode\plan\PLAN_V1_MESTRE_enduro.md`

---

## 1. Objetivo

Criar o remaster 2.5D **Endurance 25D** do clássico de corrida, no padrão de produção de Aurora Drift / Canyon Strike / Pitfall 25D HD:

- Visual de **diorama low-poly 2.5D**, dia claro e noite escura.
- Carro do jogador visto de trás, estilo F1, branco/vermelho, número **#12**.
- Adversários coloridos, acostamentos **amarelo/preto**, colinas arredondadas, HUD itálico minimalista.
- Campanha de **5 dias**; o relógio é o único inimigo; colisão nunca encerra a corrida.
- Plataformas: **Web/PWA**, **Android** (paisagem, Capacitor 8) e **Windows** (Tauri 2).

## 2. Regras de jogo

| Dia | Meta | Tempo | Tráfego | Cenário |
|---|---|---|---|---|
| 1 | 150 carros | 85 s | 30–55 km/h | Costa Azul: litoral, praia, oceano, dia claro |
| 2 | 220 carros | 90 s | 35–60 km/h | Red Ridge, floresta ao pôr do sol |
| 3 | 220 carros | 90 s | 35–65 km/h | Frost Peak, alpes com neve ao pôr do sol |
| 4 | 220 carros | 90 s | 40–70 km/h | Cidade neon, subúrbio → centro, crepúsculo/noite |
| 5 | 220 carros | 90 s | 35–65 km/h | Tempestade de neve final, noite |

- **Modos:** Campanha, Infinito (libera após o troféu) e Treino (dias liberados, sem recordes).
- **Meta:** recordes locais top-5, 6 conquistas, tela de troféu, menus PT-BR/EN.
- **Áudio:** 100% procedural via Web Audio (motor de 5 marchas, derrapagem, colisões, passagens, fanfarra).
- **Colisão:** nunca encerra a corrida; raspão mantém 86% da velocidade, batida traseira mantém 68%, cooldown de 0,85 s, sem empurrão/teleporte.
- **Teclado:** esquema selecionável em Ajustes → Teclado (`KeyScheme`): **WASD** (padrão; A/D vira, W/S acelera/freia), **Direcionais** (←/→ vira, ↑/↓ acelera/freia) e **Híbrido** (←/→ vira, W/S acelera/freia). A escolha é persistida e aplicada em tempo real via `input.setKeyScheme`.
- **Modo de velocidade:** selecionável em Ajustes → Velocidade (`SpeedMode`): **Inércia** (padrão; soltar os pedais reduz a velocidade em `COAST_DRAG_KMH_S`) ou **Segurar** (soltar mantém a velocidade atual; acelerar/frear parte dela). Aplicado via `engine.setSpeedMode`, sem alterar colisão, acostamento ou velocidade máxima.

## 3. Decisões técnicas

- **Iluminação dinâmica V2 (v1.2):** Sistema completo de luzes dinâmicas (implementada 2026-12-09)
  - Faróis que reagem à curva da estrada (`fx.curve`) e intensidade da escuridão (`light`)
  - Luzes de tráfego com brilho de lanternas que pulsa com a noite (`night × (1 + |curve| × 0.2)`)
  - Configuração centralizada em `src/game/v2-lighting.ts` com parâmetros ajustáveis (sensitivity: 0.4, bias: 0.15)
  - Componente `DynamicLight` em R3F com `THREE.SpotLight` para cones baseados na direção das curvas
  - Atenuação por superfície (road: 150m, ice: 100m, wet: 140m, offroad: 120m)
  - Pulse animado para vida nas luzes (1 ± 0.1 × animationScale Hz)
  - Governado por FASE 2, 2.1 do plano de melhorias V2 (ver `docs/IMPROVEMENT_PLAN_V2.md`)

- **Névoa Neon V2 (v1.2):** Shader volumétrico para Dia 4 (Cidade Neon)
  - Névoa com ruído simplex para movimento orgânico
  - Reflexos de luzes neon na névoa (vermelho ao pôr do sol, ciano à noite)
  - Pulso de intensidade sincronizado com ritmo ambiente
  - Falloff natural nas bordas
  - Implementado em `src/shaders/neon-fog.tsx`

- **Parallax de Velocidade V2 (v1.2):** Camadas de paralaxe ativadas > 180 km/h
  - 4 camadas: terreno (0.3x), vegetação (0.5x), cidade (0.7x - Dia 4), chuva/vento (1.0x - Dias 3,5)
  - Multiplicador até 1.5x na velocidade máxima
  - Reciclagem automática de objetos
  - Configuração em `src/game/v2-parallax.ts`, componente `ParallaxLayer.tsx`

- **Áudio Retro V2 (v1.2):** Motor 8-bit procedural com sintetizador
  - Waveform sawtooth autêntico, frequência baseada em marcha/RPM
  - Filtro lowpass que abre em RPM alto
  - SFX retro: trocas de marcha (square wave), colisões, ultrapassagens, contagem regressiva
  - Implementado em `src/audio/synth-engine.ts`

- **Ambiente de Vento V2 (v1.2):** Áudio ambiental por dia/clima
  - Dia 2: Brisa suave (névoa)
  - Dia 3: Vento oco frio (neve)
  - Dia 4: Vento túnel urbano (névoa cidade)
  - Dia 5: Rumble de tempestade (nevasca)
  - Rajadas aleatórias dinâmicas
  - Implementado em `src/audio/wind-ambience.ts`

- **Mecânicas de Gameplay V2 (v1.2):**
  - **Drift**: >80 km/h + curva + fora do centro >0.5s = pontos (+10 por drift, +20/s, +10 mudança direção)
  - **Bônus Velocidade**: +10% (160-199), +25% (200-239), +50% (240+) por ultrapassagem
  - **Conquistas Dinâmicas**: DRIFT_MASTER (5 drifts), SPEED_DEMON (3x 240km/h), NIGHT_RUNNER (campanha à noite), CLEAN_RACER (3 dias sem colisão)
  - Implementado em `src/game/v2-gameplay.ts`, integrado em `engine.ts`

- **Engine pura e determinística:** passo fixo de 60 Hz, RNG `mulberry32`, seed por dia; `retryDay` reutiliza a mesma seed.
- **Separação de estado:** a engine escreve no `simBus` mutável a 60 Hz; o Zustand só recebe eventos discretos (sem re-render por frame).
- **Tráfego:** pool de 40 carros, spawn por intervalo de tempo, fade-in, sem sobreposição na mesma faixa.
- **Fluxo de tráfego (1.1.3):** velocidade **constante por dia** (`avgTrafficKmh`: 42,5 / 47,5 / 50 / 55 / 50 km/h) para que o campo não se comprima no referencial do jogador. Bandas: D1 30–55, D2 35–60, D3 35–65, D4 40–70, D5 35–65 km/h; margens 1,15 / 1,08 / 1,08 / 1,06 / 1,06. Metas 150 (D1) e 220 (D2–5), o que eleva o espaçamento para ~27 m / ~20 m e reduz ~25–30% dos carros na tela.
- **Regras anti-paredão:** largada limpa de **40 m**; no máximo 2 faixas ocupadas numa janela de **6 m**; pelo menos 1 faixa livre a cada **20 m** (`canPlace` verifica janela de 20 m).
- **Trocas de faixa:** zero nos Dias 1–2; nos Dias 3–5 raras e só a mais de **45 m** do jogador (20 m atrás).
- **Física:** `MAX_SPEED_KMH = 255`, `ACCEL = 105`, `BRAKE = 145`, `COAST_DRAG = 34`, `ROLLING_START = 110`, `ROAD_HALF_WIDTH = 5.0`, `LANE_X = [-2.7, 0, 2.7]`, `STEER_RATE = 9.2`, `CENTRIFUGAL = 5.0`, `FIXED_DT = 1/60`, `MAX_SUBSTEPS = 4`, `DRAW_DISTANCE = 200`.
- **Colisão suave:** `COLLISION_COOLDOWN = 0.85`, `SIDE_COLLISION_KEEP = 0.86`, `REAR_COLLISION_KEEP = 0.68`; sem deslocamento longitudinal.
- **Câmera:** `BASE_Y = 2.55`, `BASE_Z = 6.35`; look-at em jogo `(0, 0.72, −20)`, idle `(0, 1.05, −22)`; FOV idle 58, em jogo 62 → 68.
- **Carro do jogador:** sprite 2.7 × 2.05 em `y = 0.88`; sombra 2.55 × 1.2; lanternas em `±0.58, y = 0.70`.
- **Noite:** tint do jogador 0.75–0.80 (faróis “assados” no sprite); adversários 0.55–0.65 + brilho aditivo vermelho de lanternas; **sem luz dinâmica por carro**.
- **Árvores:** pinheiros em camadas (tronco + dois cones instanciados de 8 segmentos), escondidos na cidade; colinas e vegetação afastadas do corredor da pista.
- **Título:** diorama estático do **Dia 1** (Costa Azul) via `engine.showcase(1)`; `timeLeft = duration * 0.54`; `?showcase=N` no build de produção para inspecionar os 5 dias.
- **Biomas:** `biomes.ts` define paletas `coast`, `forest`, `alps`, `city`, `storm`; `palette.ts` mistura a paleta global com a do bioma conforme a luz. Dias 2–5 mantêm identidade por recolorização, sem geometria nova.
- **PWA:** `display: standalone` com `display_override: ["fullscreen", "standalone"]`; service worker só em produção, caminho relativo `./sw.js`, desativado em `capacitor:`, `file:`, `tauri.localhost` e `__TAURI_INTERNALS__`.
- **Arte:** sprites do protótipo mantidos; glows, sombras, nuvens, estrada, colinas, árvores, janelas, ícones e OG são procedurais/gerados por script. O spritesheet de referência fica em `docs/reference/` e não é empacotado.

## 4. Arquitetura

```
src/
  app/                 shell Next (App Router), metadata, CSS
  components/
    game/              cena R3F: estrada, cenário, jogador, tráfego, clima, HUD
    overlays/          título, menus, pausa, resultados, troféu, toasts
    GameShell.tsx      hidratação, input, orientação, registro do SW
  game/                engine pura (sem React, sem DOM)
    engine.ts          simulação fixa 60 Hz e regras
    traffic.ts         pool de 40 carros, faixas, spawn/reciclagem
    days.ts            tabela de dias e espaçamento/ritmo
    weather.ts         diretor de clima com seed
    road.ts            curvas e geometria de faixas
    palette.ts         paleta dia/pôr do sol/noite e tints
    input.ts           teclado + toque
  store/gameStore.ts   Zustand: estado discreto + persistência sanitizada
  utils/
    simBus.ts          bus mutável 60 Hz
    soundEngine.ts     Web Audio procedural
    textures.ts        texturas procedurais
android/               projeto Capacitor 8
src-tauri/             shell desktop Tauri 2
scripts/               testes, geração de arte, servidor estático
docs/                  builds, QA, referência, screenshots
out/                   build web estático (ignorado no git)
dist-builds/           artefatos de release (ignorado no git)
```

## 5. O que foi construído (linha do tempo)

1. **Plano mestre** aprovado e copiado para `docs/reference/mockup-endurance-25d.html`.
2. **Scaffold Next.js** completo (engine, dados, renderizadores, HUD, overlays, i18n, conquistas, persistência).
3. **Correção de empilhamento do HUD** (HUD `z-10`; countdown/dia acima do canvas).
4. **Passe visual:** carro menor/reenquadrado, pinheiros em camadas, céu noturno com estrelas, postes de cidade, tinta de grama/asfalto na cidade, densidade de neve, polimento de névoa/cidade.
5. **Screenshots verificadas:** título, Dia 1, Dia 3 pôr do sol, Dia 4 cidade crepúsculo/noite, Dia 5 neve/noite.
6. **Telas de menu** capturadas: como jogar, treino, recordes, conquistas, ajustes, pausa, fim de jogo, dia limpo, troféu.
7. **PWA:** ícones, manifest, `sw.js`, metadata e imagem OG.
8. **Capacitor 8:** projeto Android, `sensorLandscape`, barras imersivas, keep-screen-on, tema `#050A14`, ícones/splash gerados.
9. **Tauri 2:** janela 1280×800 (mín. 960×600), MSI + NSIS + portátil, ícones regenerados.
10. **Verificação final:** testes, tipos, build, APK no emulador, correção do HUD de toque, docs e checksums.
11. **Pacote 1.1.0 — tráfego e litoral:**
    - Reescrita do diretor de tráfego (velocidade constante, largada limpa, regras anti-paredão, colisão suave sem teleporte) e novos testes.
    - Dia 1 reconstruído como **Costa Azul**: oceano, praia, espuma, rochas, palmeiras, guarda-sóis, farol, veleiros, colinas em camadas, vegetação mista, guardrail, placas e pórtico.
    - Passe visual global: asfalto/acostamento/chão texturizados, céu com haze, paletas de bioma para os Dias 2–5, luz e névoa por bioma.
    - Título passa a exibir o Dia 1; ilhas brancas removidas; colinas/vegetação afastadas da pista; sol redimensionado.
    - Rebuild Web/Android/Windows como **1.1.0**, hashes e docs atualizados.
12. **Pacote 1.1.1 — esquema de teclado:** opção WASD / Direcionais / Híbrido em Ajustes, persistida e aplicada ao vivo; textos de ajuda e docs atualizados; rebuild Web/Android/Windows.
13. **Pacote 1.1.2 — modo de velocidade e título centralizado:** opção Inércia / Segurar em Ajustes (persistida e aplicada à engine), menu do título centralizado no desktop com scrim simétrico, testes (18/18) e rebuild Web/Android/Windows.
14. **Pacote 1.1.3 — dificuldade:** metas 150/220 e tráfego mais lento, reduzindo ~25–30% dos carros na tela; chips de ajuda passam a ler a tabela de dias; testes e rebuild Web/Android/Windows.

## 6. Builds e artefatos

Pasta: `dist-builds/`

| Arquivo | Tamanho |
|---|---|
| `Endurance-25D-1.1.3-debug.apk` | 6,60 MB |
| `Endurance-25D-1.1.3-windows-x64.msi` | 3,69 MiB |
| `Endurance-25D-1.1.3-windows-x64-setup.exe` | 2,69 MiB |
| `Endurance-25D-1.1.3-windows-x64-portable.exe` | 10,0 MB |
| `SHA256SUMS.txt` | hashes SHA-256 |

**SHA-256 (1.1.3):**

| Arquivo | SHA-256 |
|---|---|
| `Endurance-25D-1.1.3-debug.apk` | `dd259cf5c6fa8d53185910f3e9a085c0a0fbba82c5916ea9c631643b19ea3bb7` |
| `Endurance-25D-1.1.3-windows-x64.msi` | `7fee97df9ff4159c3a848af5f637b2c23d49c9dea523ce30a74084a21661298c` |
| `Endurance-25D-1.1.3-windows-x64-portable.exe` | `8ebb84e61046ff260ca83006ddfe113bc5457d50c6a32de886f6e6ecd22fc165` |
| `Endurance-25D-1.1.3-windows-x64-setup.exe` | `03f73d79551023b2a2bb07f3618385f448752731b4530e11471fd1430c0dbdfd` |

**Web/PWA:** `out/` (export estático). Servir com `node scripts/serve-out.mjs 3010`.
**Android:** `npm run android:debug` (requer JDK 21 + SDK 36).
**Windows:** `npm run desktop:build`.

## 7. Verificação (evidências)

- `npm test` → **18/18** testes.
- `npx tsc --noEmit` → limpo.
- `npm run build` → export estático, First Load JS **109 kB**.
- Passes a 240 km/h: **192 / 250 / 246 / 241 / 246** (metas 150/220/220/220/220; 128% / 114% / 112% / 110% / 112%).
- Novos testes de tráfego: largada limpa, ausência de paredão de 3 faixas, faixa livre a cada 20 m, sem sobreposição no spawn, sem troca de faixa nos Dias 1–2.
- **Android:** `npm run android:debug` → BUILD SUCCESSFUL (JDK 21 / SDK 36); APK 6,60 MB.
- **Windows:** `npm run desktop:build` → MSI 3,69 MiB, NSIS 2,69 MiB, portátil 10,0 MB.
- **Teclado (1.1.1):** `KeyScheme` persistido em `Settings`, aplicado via `input.setKeyScheme`; UI em Ajustes → Teclado (WASD / Direcionais / Híbrido).
- **Velocidade (1.1.2):** `SpeedMode` persistido em `Settings` (`coast` padrão / `hold`), aplicado via `engine.setSpeedMode`; UI em Ajustes → Velocidade (Inércia / Segurar). Teste dedicado na suíte.
- **Dificuldade (1.1.3):** metas 150/220 e bandas de tráfego mais lentas; espaçamento ~27 m (D1) e ~20 m (D2–5), ~25–30% menos carros na tela.
- **Auditoria de marca:** zero “enduro” em nomes/textos de `public/`, `src/` e nativos; classe interna `EnduranceEngine`.
- Screenshots em `docs/screenshots/` (título e Dia 1 atualizados com o novo litoral).

## 8. Correções notáveis

- HUD não fica mais atrás do canvas; countdown/dia visíveis.
- Estrada com winding corrigido (acostamentos e faixas voltados à câmera).
- Neve contida no frustum e re-spawnada à frente.
- Cidade/árvores/postes fora do corredor da pista.
- Build Android corrigido com `colors.xml` e tema de splash.
- Config Tauri corrigida (identifier, janela, alvos de bundle).
- **HUD de toque:** velocímetro movido do canto inferior esquerdo para o centro inferior em dispositivos de toque, liberando os botões de direção; desktop inalterado.
- **Pacote 1.1.0:** removido o “paredão” de tráfego (velocidade constante + regras de faixa), colisão suave sem teleporte, linha de largada alinhada ao pórtico, litoral do Dia 1 reconstruído, ilhas brancas removidas, colinas/vegetação afastadas da pista, sol redimensionado.
- **Título:** diorama do Dia 1 (Costa Azul) em vez da noite do Dia 2.
- **Título no desktop (1.1.2):** menu centralizado vertical e horizontalmente em janelas ≥900 px, com scrim radial simétrico; telas pequenas mantêm o layout compacto à esquerda.

## 9. Documentação

| Arquivo | Conteúdo |
|---|---|
| `README.md` | visão geral, controles, arquitetura, builds |
| `CHANGELOG.md` | registro das versões 1.0.0, 1.1.0, 1.1.1, 1.1.2 e 1.1.3 |
| `docs/BUILD.md` | build web/Android/Windows e assinatura |
| `docs/QA.md` | evidências de teste e limitações |
| `docs/PROJECT-STATUS.md` | **este documento consolidado** |

## 10. Limitações e próximos passos

- **APK/AAB de release assinado:** não gerado (sem keystore no repositório); passos em `docs/BUILD.md`. Não publicar o build debug em loja.
- **Playtest humano:** recomendado para afinar sensação e curva de dificuldade; a evidência atual é simulação determinística + renders.
- **Performance:** validar em Android intermediário real antes de loja (o emulador usa renderização por software).
- **V1.2 (fora do escopo):** gamepad, volante virtual, iOS, multiplayer e leaderboards online.

---

*Documento gerado para o fechamento do pacote 1.1.3. Última atualização: 2026-12-06.*
