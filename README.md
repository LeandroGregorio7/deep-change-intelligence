# Deep Change Intelligence v3.0 — Piloto Gratuito no GitHub

Plataforma modular de **GeoAI multitemporal (5 cm a 2,0 m)** para detecção, rastreamento de linhagem (2 a 30 períodos), diagnóstico temático e apoio à decisão com **Agente de IA Copiloto (BYOK)** — estruturada sob o princípio **Build Once, Run Anywhere** (custo fixo **R$ 0/mês** no GitHub, pronta para escalar para nuvem paga sem reescrever o núcleo `deepchange-core`).

## Principais Capacidades (v3.0)
- **Pirâmide de Escala (5 cm a 2,0 m):** Faixa A (5–25 cm drones/ortofotos), Faixa B (25–80 cm satélites VHR) e Faixa C (0,8–2,0 m satélites HR e Super-Resolução com flag SR explícita).
- **Dualidade de Entrada:** Suporte nativo a **RGB 3 bandas** (incluindo ortofotos de drone e captura de streaming **WMS/WMTS/XYZ** na AOI) e **Multiespectral 4+ bandas** (GeoTIFF/COG/STAC com NDVI, NDWI, NBR e BSI).
- **Série Temporal Longa (2 a 30 períodos):** Processamento incremental **O(1)** por nova data (dias, semanas, meses ou anos), Grafo de Linhagem com eventos `1→1`, `0→1`, `1→0`, `1→N (split)`, `N→1 (merge)` e estado `Inconclusivo`, com taxas normalizadas por `Δt`.
- **Motor Híbrido de Modelos:** Rota A (COCO/LVIS, DOTA/xView/SpaceNet, GroundingDINO/YOLO-World + refinamento **SAM / FastSAM / SAM 2**), Rota B (Pacotes Temáticos Curados) e Rota C (**BYOM** ONNX/PyTorch via `model_manifest.json`).
- **Mote do Produto:** **Agente de IA Copiloto (BYOK Gemini/Groq Free)**, 3 temáticas de diagnóstico (**Ambiental**, **Urbano/Fundiário**, **Infraestrutura/Ativos Lineares**), fila de **Revisão Humana (QA)** e saídas completas (**Painel Web**, **PDF/HTML**, **GeoJSON/CSV**, **Timelapse**).

## Como Publicar no GitHub Pages (R$ 0/mês)
1. Crie um repositório chamado `deep-change-intelligence` no GitHub (ex.: `LeandroGregorio7/deep-change-intelligence`).
2. Faça `git push` de todos os arquivos desta pasta para a branch `main`.
3. Em **Settings → Pages → Build and deployment**, selecione **Source: GitHub Actions**.
4. O workflow `.github/workflows/deploy-pages.yml` publicará automaticamente a pasta `web/` em `https://<seu-usuario>.github.io/deep-change-intelligence/`.

## Como Rodar o Motor Python (`deepchange-core`)
```bash
pip install -e .
pytest tests/
```

## GPU Gratuita Sob Demanda
- **Hugging Face Spaces (ZeroGPU / CPU Free):** faça upload da pasta `worker_hf_space/` + `core/` para um Space Docker e cole a URL do endpoint no painel web.
- **Google Colab (T4 gratuito):** abra `notebooks/deep_change_colab_runner.ipynb` diretamente no Colab para processar AOIs maiores e exportar resultados compatíveis com o painel.

## Limites Explícitos do Cenário Gratuito
Este piloto é destinado a demonstrações públicas, benchmarks, portfólio e AOIs leves/médias, sem SLA comercial ou isolamento multi-tenant LGPD. Para operação comercial B2B/B2G, o mesmo pacote `core/` acopla-se a Cloud Run, Workers GPU elásticos, PostGIS + pgvector e S3/R2.
