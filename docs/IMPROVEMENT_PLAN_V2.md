# Plano de Melhorias - Endurance 25D (Em Definição)

> **Versão: 1.1.3 → 1.2.0** | Atualizado: 2026-12-09
> Objetivo: Aprimorar visual, áudio e experiência de jogo mantendo a identidade do Enduro Atari e莽近几年.

---

## 📋 Pré-requisitos Técnicos

Antes de começar, garantir estes serviços:

```bash
# Verificar Node e ferramentas
node --version  # Deve ser 20+
npm --version

# Limpar cache e instalar dependências
npm ci

# Criar branch separado para desenvolvimento
git checkout -b feature/v2-overhaul
```

---

## 🎯 FASE 0: Setup e Preparação (1-2 horas)

### Tarefas:
1. **Criar isolamento de branch**
   ```bash
   git checkout -b feature/v2-overhaul
   git push origin feature/v2-overhaul
   ```

2. **Configurar workspace separado para experiências**
   - Criar `src/experiments/` para protótipos de efeitos
   - Criar `tests/e2e/` para testes de qualidade visual/áudio

3. **Identificar pontos de extensibilidade**
   - Criar alocação de tamanho mínimo e constantes técnicas

4. **Criar arquivo de configuráveis**
   - Criar `src/game/optimize.ts` com parâmetros Wool-world
   - Tudo com o prefixo `V2_` para fácil identificação e rollback

---

## 🚀 FASE 1: Melhorias de Performance (3-4 horas)

### 1.1 Instanciação de Objetos (Shaderless) — AVISADO ✨

**Impacto**: +5-10 FPS em Android, redução de 40-60% da carga de desenho

**Habilidades**: Experimental, pode demandar muito tempo de debugging

**Tarefas**:
- [ ] Criar classe `InstancedObjectManager` em `src/experiments/instance-manager.ts`
- [ ] Substituir renderização individual de árvores/construções para instanciamento
- [ ] Implementar buffer dinâmico para múltiplas instâncias
- [ ] Adicionar suporte para 2 geradores: terreno (10k árvores), construções (2.5k edifícios)
- [ ] Testar com padrões e benchmark de frames

**Complexidade**: Alta

**Alternativa rápida** (se necessário): Concentrado em árvores 1-2k instâncias em vez de completar todo

---

### 1.2 Streaming Dinâmico de Geometria

**Impacto**: Menos frames gastos em objetos ocultos

**Tarefas**:
- [ ] Modularizar bloco: Árvore, Edifício { walk-away-per-mile-high地质灾害? }
- [ ] Implementar sistema de pool: carregar na distância, liberar ao adjacente
- [ ] Definir α-decay para cláusulas de geometria (liderança unicast)

**Complexidade**: Média

---

### 1.3 Profiling e Otimização de Átomos

**Tarefas**:
- [ ] Implementar medidor de frames em `src/utils/perf.ts`
- [ ] Identificar tirar shaders "hot spots" (áreas com 10k+ pies)
- [ ] Get rid trechos que aumentam de CPU/GPU: Counters, scale de texturas na diretiva

**Flag de Debug:** `window.location.search.includes('perf')`

---

### 1.4 Benchmark de Referência

**Tarefas**:
- [ ] Criar teste `npm run benchmark` que mede FPS em cada dia/sensor
- [ ] Guardar dados `docs/benchmarks/` para comparação antes e depois
- [ ] Definir duros: target 60fps no Desktop (High) e 30fps no Android (Light)

---

## 🎨 FASE 2: Overhaul Visual (12-16 horas)

### 2.1 Iluminação Dinâmica - Farsin / Skins (3-4 horas) ⭐ PREMIUM

**O que faz**: Faróis que acendem à noite com ruído baseado em direção, bolide pessoal, potência lateral atmos IMMEDIATE

**Arquivos envolvidos**:
- `src/game/palette.ts` - may not need changes
- `src/components/game/Effects.tsx` - mudanças principais
- `src/game/lighting.ts` (criar novo)

**Tarefas**:
- [ ] Criar `src/game/lighting.ts` com:
  - `DynamicLightController`
  - Sistema de piotr de intensidade (day vs night vs dusk)
  - Function `calculateSpotIntensity(curve, surface)` que segura intensidade com poeira curva/staff.

- [ ] Modificar `src/components/game/Effects.tsx`:
  - Adicionar componente `PlayerLights.tsx`
  - Renderizar cone de luz baseado em ângulo do carro
  - Adicionar parametrization visual (flares, fade-out smoothin)

- [ ] Configurar舌头:
  ```typescript
  // Criar em src/game/optimize.ts
  export const LIGHTING = {
    DAY_MIN_INTENSITY: 0.15,
    DAY_MAX_INTENSITY: 0.25,
    NIGHT_MIN_INTENSITY: 1.0,
    NIGHT_MAX_INTENSITY: 1.25,
    TURN_FACTOR: 0.4, // variância baseada em curva
    FADE_DURATION: 0.3, // segundos
  }
  ```

- [ ] Testar: Ver luz dos adversários permanece com padrão retilíneo

**Efeitos visuais esperados**:
- Haste dinâmico baseado em visual
- Faróis não fixos, respondem a curvas
- Cones de luz com gradientes e falhas (spot effect)
- Sombras de luz na estrada (8-bit)

---

### 2.2 Névoa com Neon (2-3 horas)

**O que faz**: Névoa que reflete neon e luzes cáustica das luzes de rua no Dia 4

**Arquivos envolvidos**:
- `src/components/game/Sky.tsx`
- `src/components/game/Effects.tsx` (shader de neblina - mas R3F puro)
- `src/game/palette.ts`

**Tarefas**:
- [ ] Criar shader de neblina em `src/shaders/neon-fog.ts`
  ```glsl
  // Vertex shader
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }

  // Fragment shader (R3F)
  varying vec2 vUv;
  uniform vec3 fogBaseColor;
  uniform vec3 neonColor;
  uniform float fogDensity;
  uniform float time;

  void main() {
    float dist = distance(vUv, vec2(0.5));
    float fog = smoothstep(0.0, 0.8, dist) * fogDensity;

    // Adicionar brilho do neon
    float neonPulse = sin(time * 3.0 + vUv.x * 10.0) * 0.5 + 0.5;
    vec3 neonEffect = neonColor * neonPulse * 0.6 * fog;

    gl_FragColor = vec4(
      mix(fogBaseColor, neonColor, neonEffect),
      fog
    );
  }
  ```

- [ ] Modificar dia 4 exposição para usar `neonColor` (vibrante laranja-rosado)
- [ ] Adicionar post-processing em `Effects.tsx`: globo com gaze de resíduo
- [ ] Limitar nenhuma luz de rua se parece mais airy que neon + faróis

**Alternativa (mais fácil)**: Uso de sprite de neblina que repousa fog com neon noise em dia 4

**Efeito esperado**:
- Neblina quase "fluídula"
- Brilhos de luzes de rua em pulse anearadie funt
- Noite da cidade mais "viva" (sem lucidez)

---

### 2.3 Parallax Vertical (Velocidade Obturado) (2-3 horas)

**O que faz**: Camada de vegetação/pinhões se move mais rápido quando você passa de 200 km/h

**Arquivos envolvidos**:
- `src/components/game/Scenery.tsx`
- `src/game/road.ts` - não muito

**Tarefas**:
- [ ] Criar sistema de `ParallaxLayer` em `src/experiments/parallax.ts`
  ```typescript
  class ParallaxLayer {
    speedMultiplier: number;
    objects: GameObject[];
    render(sequence, zoomLevel) {
      const adjustedSpeed = baseSpeed * speedMultiplier * zoomLevel;
      // move com interm script, independente da câmera
    }
  }
  ```

- [ ] Adicionar 3 camadas:
  1. Linha de isolamento (distância Curva - não muito)
  2. Árvores/pinzos (distância 200-400m)
  3. Linhas de chuva/vento (distância 400-600m)

- [ ] Aplicar multiplicador baseado em `player.speedKmh > 180`:
  ```typescript
  if (obstacle.speedKmh > 180) {
    layer.speedMultiplier = 1.3;
  } else {
    layer.speedMultiplier = 1.0;
  }
  ```

- [ ] Adicionar threshold de curva: menor efeito em inclinações acentuadas (clássico)

**Efeito esperado**:
- Camada de vegetação "sobe" mais rápido ao acelerar
- Visual dinâmico de velocidade (sem moiré)
- Maior sensação de velocidade

---

### 2.4 Luces de Rua Intensificadas (1-2 horas)

**O que faz**: Iluminação mais "vibra" dos de luzes de rua nos dias urbano

**Arquivos envolvidos**:
- `src/components/game/City.tsx`
- `src/components/game/Effects.tsx`

**Tarefas**:
- [ ] Verificar fontes de luz de rua no código - onde são
- [ ] Adicionar sistema ligado/atado à noite/clima
- [ ] Criar animação de flur-respinsa (buzinas com controller de pulse)
- [ ] No Dia 4 com névoa: braços de cidade enfatizados

**Efeito esperado**:
- Radiação das luzes de rua mais agradável no período túrnado

---

### 2.5 Árvores 8-bit Sificados (2-3 horas) ⭐ ELEGANTE

**O que faz**: Ada dos árvores em Passagens (PINZE) Rapidamente com murmur estilo arcade em cidade

**Arquivos envolvidos**:
- `src/components/game/Scenery.tsx`
- `src/shaders/pixie-tree.ts`

**Tarefas**:
- [ ] Criar shader em `src/shaders/pixie-tree.ts`
  Código simplificado (pseudo-GLSL):
  ```glsl
  varying vec3 vPosition;
  void main() {
    // Mutação pixelizada com tapetes simplificados
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
  }
  ```

- [ ] Criar formas primitivas para pinheiros e árvores generatend

**Efeito esperado**:
- Aspinho mais consistente que geometria "ultra" (média 5 primeiras)
- Hapitous inesperada, fundamental

---

### 2.6 Remix de Gráficos — Maisategorias (2-3 horas)

**O que faz**: Polimento dos materiais mais finos (grix, asfalto molhado, neon brilhando)

**Arquivos envolvidos**:
- `src/components/game/Texture.tsx`
- `src/game/palette.ts`

**Tarefas**:
- [ ] Atualmente, o asfalto da cidade
- [ ] Adicionar bump map
- [ ] Criar trilhos segundo
- [ ] Modificar no dia 4 solo: Reveal de "neon" tingida que desbate com glows adicionais

**Efeito esperado**:
- Asfalto da cidade (Dia 4) mais reflexivo e "fosco"

---

## 🔊 FASE 3: Overhaul de Áudio (8-10 horas)

### 3.1 Engine Xenic com Waveform Retro (3-4 horas) ⭐ RELEVANTE

**O que faz**: Engine com "soundnalités ZX Spectrum-style" retro mas ARQUIVOS

**Prioridade**: 1

**Arquivos envolvidos**:
- `src/utils/soundEngine.ts`
- Novo arquivo: `src/audio/synth-engine.ts`

**Tarefas**:
- [ ] Criar arquivo `src/audio/synth-engine.ts` com:
  ```typescript
  class RetroEngine {
    // Waveform de 8-bit
    getEngineSound(speedKmh, gear): AudioBuffer {
      // Frequência escala até ~=22kHz
      // AM (amplitude modulation) para brinação com aceleração
    }

    // Sistema simples multi-freq
    playGearUp(): void
    playGearDown(): void
  }
  ```

- [ ] Substituir engine atual de `soundEngine.ts` para chamar `RetroEngine`

**Efeito esperado**:
- Motor mais consistentes com identidade pela (intensidade caronada de "init" alcance natural)
- Mesm ada denter a focal

**Complexidade**: Média-Alta

---

### 3.2 Noise Squeaking para Pavimentação — COM TAMBÉM

**O que faz**: Fumaça de rachadura sólida ou sister efeitos com ruído de reducida

**Tarefas**:
- [ ] Adicionar `RoadNoise` em `src/utils/soundEngine.ts`
- [ ] Implementar up sem manual funصة pra modulação (lowpass por velocidade)

**Limitar**: Apenas faróis

---

### 3.3 Windy Ambient Sound (1-2 horas)

**O que faz**: Trilho renderizado de vento respondendo ao clima

**Arquivos envolvidos**:
- `src/utils/soundEngine.ts`

**Tarefas**:
- [ ] Criar `createWindSound(intensity)`:
  ```typescript
  // Modo ambience com wind API
  oscillator.frequency = 200 + Math.random() * 400; // Loud environ
  filter.frequency = 2000; // Mezza et a lower than dust
  gain.gain = intensity / 100; // upperah tanto quanto needed
  ```

- [ ] Ativar com base no clima:
  - Dia 3: Alt intensity (nevasca)
  - Dia 4: Médium (névoa densa)
  - Dia 5: Alt (nevasca final)

**Efeito esperado**:
- Mantra novamente pro "cena agrestamento dois"

---

### 3.4 Rainbody Drum de Performance (Visualização exclusivamente)

**O que faz**: Queimar sistema de beatbox no foge da estrada, feito por pitwind

---

## 🏎️ FASE 4: Gameplay Tweak (4-6 horas)

### 4.1 Drift Mechanics (SLOW, MANAGEMENT) (3-4 horas)

**O que faz**: Adicionar emissária de drift com pontos de bônus

**Arquivos envolvidos**:
- `src/game/engine.ts`
- `src/store/gameStore.ts`

**Tarefas**:
- [ ] Criar mecânica de `driftScore` em `src/game/engine.ts`:
  ```typescript
  // Ativar drift se distância do centro da faixa > 1.3m por > 0.5s
  if (Math.abs(playerX - LANES[player.lane]) > 1.3 && !offroad) {
    driftTimer += FIXED_DT;
    if (driftTimer > 0.5) {
      score += driftScore * (driftTimer - 0.5);
      showDriftEffect();
    }
  }
  ```
  - Emergência: implemente com limite de 50 pts por passo

- [ ] Adicionar visual: HUD mostra percussão de drift (bar lateral)
- [ ] Não ativar em gelo/néve

**Limites**:
- Softly enough para não bugar jogador deles feitos
- Não dominar toda a mecânica: manter tensão do tempo

---

### 4.2 Speed Bonus (drone igual) (1-2 horas)

**O que faz**: Ajustar pontuação na base de velocidade (mais rápido = mais pontos)

**Tarefas**:
- [ ] Modificar `PASS_SCORE`:
  ```typescript
  const adjustedScore = PASS_SCORE * (1 + (speedKmh - 100) / 200);
  ```
- [ ] Mostrar pontuação baseada em HUD não apenas contar

---

### 4.3 Dynamic Achievements (Minor) (1-2 horas)

**O que faz**: Move micro-milestones com efeitos

**Tarefas**:
- [ ] `src/game/gameStore.ts` - Adicionar ícone de achievement
- [ ] Criar 3 novos achievements:
  - "Supersonic Pass" - passe de carros sem bater
  - "Race Without Halt" - complete campanha toda de noite
  - "Overdrive" - horários de 240 km/h

**Efeitos**:
- Tela com tchau no dia 5 final
- POSTER timestamp? (visual brincadeira)

---

## 📈 FASE 5: Job Completion e Deploy (2-3 horas)

### 5.1 Engenharia de Qualidade

```bash
# 1. Descrição do teste
npm test                    # Garantir todos passam
npx tsc --noEmit            # TypeScript limpo

# 2. Profiling
npm run benchmark           # comparar performance antes/dps

# 3. Codificação com variação
git add .
git commit -m "feat: dynamic lighting, retro engine, improved performance"

# 4. Documentação
# Atualizar docs/PROJECT-STATUS.md com novas seções:
# - Iluminação dinâmica
# - Audio retro revival
# - Melhorias de performance

# 5. Testes end-to-end (se ensaio com emulador Android):
npm run android:debug
# Correr jogo na fadiga, verificar FPS, post-e análises
```

---

## 🛡️ FASE 6: Rollback Smart (Backup)

Backup antes de receber alterações:
```bash
git tag backup-1.1.3-before-v2
git push origin backup-1.1.3-before-v2
```

---

## 🎯 Priorização Sugerida

### 🥇 Prioridade Alta (Implemente primeiro)
1. **2.1** — Iluminação Dinâmica (melhor HDPE lúdico)
2. **2.2** — Névoa com Neon (dia 4 é o dia especial)
3. **3.1** — Engine Retro (quebra rezão mecanismo)

### 🥈 Prioridade Média (Depois de Alta)
4. **2.3** — Parallax Velocidade (fácil de implementar)
5. **4.1** — Drift (requer tuning finado)
6. **1.1** — Instanciação (requer hardware?)

### 🥉 Prioridade Baixa (Capricho)
7. **1.2** — Streaming de geometria
8. **3.3** — Wind ambience
9. **2.6** — Refinr material details

---

## 📅 Cronograma Estimado

| Fase | Tempo Estimado | Milestone |
|------|---------------|-----------|
| FASE 0 (Setup) | 2h | Branch criado, observáveis configurados |
| FASE 1 (Performance) | 4h | Benchmark de referência, FPS ↑ 10-30% |
| FASE 2 (Visual) | 14h | Iluminação dinâmica, Canvas responsivo, Weather workarounds |
| FASE 3 (Audio) | 8h | Engine retro, wind |
| FASE 4 (Gameplay) | 6h | Drone, bônus drifter |
| FASE 5 (Deploy) | 3h | Testes, docs, release artifacts |
| **TOTAL** | **~37h** | ~5-7 dias de trabalho incremental |

---

## ✅ Checklists de Validação

Para cada implementação, verificar:

- [ ] Todos os testes passam (`npm test`)
- [ ] TypeScript sem erros (`npx tsc --noEmit`)
- [ ] Build web funciona (`npm run build`)
- [ ] Android debug funciona (`npm run android:debug`)
- [ ] Windows build funciona (`npm run desktop:build`)
- [ ] FPS medidos no Firebase (benchmark novo)
- [ ] Discord/tastsecondary runs em emulador android в заг ра ли accept improved na performance
- [ ] Personas violações (não rompa gameplay original)
- [ ] Efeitos separam gradativamente: "não seletivo, é um piano"

---

## 🔧 Configuração Adicional Opcional

### Parâmetros Revisados (`src/game/constants.ts` adicionais):

```typescript
// Iluminação Dinâmica
export const LIGHTING_V2 = {
  DAY_MIN_INTENSITY: 0.15,
  DAY_MAX_INTENSITY: 0.30,
  NIGHT_MIN_INTENSITY: 1.2,
  NIGHT_MAX_INTENSITY: 1.5,
  CURVE_SENSITIVITY: 0.4,
  HAZARD: 0.15, // neblinacionais
  MODAL: 0.3,
} as const;

// Efeitos de Parallax
export const PARALLAX_V2 = {
  ENABLED: true,
  VELOCITY_THRESHOLD: 180, // km/h
  MAX_MULTIPLIER: 1.4,
  MIN_MULTIPLIER: 1.0,
  DENSITY_DECAY: 0.5, // distância para efeito ser perceptível
} as const;

// Áudio Retro
export const AUDIO_V2 = {
  ENGINE_WAVEFORM: 'sawtooth' as 'sine' | 'square' | 'sawtooth' | 'triangle',
  ENGINE_TUNING_INTERVAL: 50, // função de demente baseada em gear
  WIND_ENABLED: true,
  WIND_INTENSITY: {
    DAY_3: 0.75,
    DAY_4: 0.50,
    DAY_5: 0.85,
  } as const,
} as const;
```

---

## 📚 Referência Técnica

### Tecnologias Disponíveis:
- **R3F shaders**: `src/shaders/` - ser criados
- **Three.js Postprocessing**: @react-three/postprocessing
- **Web Audio API**: built-in, createOscillator, createNoiseBuffer
- **Componentização**: Arquitetura já bem modular

### Scripts Úteis:
```bash
# Testes
npm test                      # Executa todos os 18 testes

# Build
npm run build                 # Export statico
npm run android:debug         # APK + gradle
npm run desktop:build         # Tauri PM + NSIS

# Profiling
node scripts/profiling.mjs    # (criar script) - measure GPU/CPU usage
```

---

## 🚨 Considerações Importantes

### Gameplay
- **Nunca** rompa o gameplay original (relógio = único inimigo)
- **Evite** mecânicas opaσa para os fundamentos (do jogo lento)
- **Balance** drift e bônus de velocidade para não serem obsessivos

### Performance
- Tudo comparteda-elastic para cair contra frames de Android
- Preferir solução de CPU pixelada sobre algo que derrubem FPS

### Audio
- Pessoas (player) devem poder cair o de dois
- Noise de pastas áudio só por stereo

---

## ✨ Ideia Final: "Vibe Check" Feature

**Humor Fina**: Ao completar todos 5 dias, adicionar um resumo com "Vibe Doesn't Made":

```
Se você:
- Bateu < 10 vezes   → "NUDGED!" (Passabadisc)
- Ficou > 15s / jogo → "CALCULATED!" (Implicit)
- Sobreviveu noite total → "DARK MODE EXPLORA!"

e o que você fez:
- 240+ km/h final   → "OVERDRIVE!" (my)
- Sem bater em dia 4 → "THE NEON MASTER!" (retirement)
```

**Recurso opcional** (decontrastar em uma release depois):
- Icones de tinturas aplicadas
- Grito final forzando em contato ligado

---

## 🎯 Próximo Passo

Quando quiser começar, é sábio:

1. Começar pela **ILUMINAÇÃO DINÂMICA** (Fase 2, 2.1) - melhora lúdico o tanto mais lúdicamente, é request exclusivo.
2. Ou iniciar com a **ILUMINAÇÃO + RÁPIDOS** (2.1, 2.2) só que com shading simples - geração rápida, muita eficácia.
3. O audio eventualiza depois

Quer focar em um primeiro pill especifico? (diga qual)

---

**Fichas Críticas**:
- A "House Stereo" não é injury sĩ (de puσιαnyed)
- Mantem implementações de efeito isolado para testar incremental
- Recorde cada fase numa tag git separada: `feat/v2-dynamic-lighting`, etc.

Muito obrigado pela confiança! 🎮🚗💨
