# Luxx Energy — Landing page

Landing page institucional da Luxx Energy, posicionada como **empresa de
infraestrutura energética** (não apenas energia solar), com foco em
conversão de leads B2B. ⚠️ Nome, cores e logo ainda são um placeholder —
veja o banner no topo do site e a seção "Identidade visual" abaixo.

1. **Hero com animação 3D ao vivo** — instalação de placas, casa ganhando
   energia própria e economia no fim do mês, em loop (Three.js, com sombras,
   vidro e bloom — sem vídeo pré-gravado).
2. **Soluções, metodologia e caso de cliente** — seções de autoridade que
   cobrem geração solar, armazenamento (BESS), eficiência, monitoramento,
   manutenção e grandes projetos.
3. **Camadas do painel em "scrollytelling"** — ao rolar a página, o modelo 3D
   se monta/desmonta e destaca cada camada (sub-seção de "como funciona" a
   geração solar).
4. **Simulador de geração solar** — uma das soluções, não mais o centro do
   site: digite um endereço, ajuste um contorno sobre o telhado e veja
   quantas placas solares cabem, com estimativa de potência (kWp) e geração
   mensal.
5. **Captação de lead B2B** — formulário "Fale com um especialista" (nome,
   empresa, telefone, interesse), com envio real via Formspree (ou local, em
   modo demonstração) e botão flutuante de WhatsApp.

## Identidade visual

O site usa cores e nome ("Luxx Energy") como placeholder profissional —
um banner no topo do site avisa isso para quem visitar. Quando você tiver o
manual de marca definitivo, atualize `css/style.css` (tokens em `:root`) e
o texto do logo em `index.html`, e remova o `.brand-banner`.

Sem nenhuma configuração extra, o site inteiro já funciona em **modo
demonstração** (telhado ilustrativo, leads salvos no navegador). Para ativar
os recursos reais, siga os passos abaixo.

## Como rodar localmente

É necessário servir os arquivos por um servidor HTTP (os módulos JavaScript
não funcionam abrindo o `index.html` direto no navegador via `file://`).

Opção 1 — Node.js instalado:

```bash
npx serve -l 5173 .
```

Opção 2 — Python instalado:

```bash
python3 -m http.server 5173
```

Depois abra `http://localhost:5173` no navegador.

## Satélite gratuito (padrão, já ativo)

O simulador já funciona com satélite real por padrão, sem nenhuma chave
configurada: usa [MapLibre GL JS](https://maplibre.org) (biblioteca de mapa
de código aberto) com imagens do [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)
(satélite público, sem chave) e busca de endereço via
[Nominatim/OpenStreetMap](https://nominatim.org) (geocodificação pública,
sem chave). Não precisa de cartão de crédito nem de conta em nada.

Se quiser um provedor pago (geralmente com imagens mais recentes/nítidas em
algumas regiões), configure `GOOGLE_MAPS_API_KEY` ou `MAPBOX_ACCESS_TOKEN`
em `js/config.js` — veja as seções abaixo. A ordem de prioridade é: Google
(se configurado) → Mapbox (se configurado) → satélite gratuito → ilustração
(só se todos os anteriores falharem, por exemplo sem internet).

> ⚠️ No Mapbox, o token funciona para mapa/geocodificação mas a camada de
> **satélite** especificamente só é liberada depois que a conta tem um
> método de pagamento cadastrado em
> [account.mapbox.com/billing](https://account.mapbox.com/billing) (mesmo
> dentro da cota gratuita). Sem isso, o site detecta a falha sozinho e cai
> para o satélite gratuito automaticamente — nada quebra.

## Como ativar fotos reais do Google Maps (opcional)

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/).
2. Crie um projeto novo (ou use um existente).
3. No menu "APIs e serviços" → "Biblioteca", ative:
   - **Maps JavaScript API**
   - **Geocoding API**
4. Vá em "APIs e serviços" → "Credenciais" → "Criar credenciais" →
   "Chave de API". Copie a chave gerada.
5. (Recomendado) Clique na chave criada e em "Restrições de aplicativo",
   escolha "Referenciadores HTTP" e adicione:
   - `http://localhost:5173/*`
   - o domínio onde for publicar o site (ex: `https://seusite.com/*`)
6. Abra o arquivo [`js/config.js`](js/config.js) e cole a chave:

   ```js
   window.APP_CONFIG = {
     GOOGLE_MAPS_API_KEY: "SUA_CHAVE_AQUI"
   };
   ```

7. Recarregue a página. O banner de "modo demonstração" desaparece e o
   campo de endereço passa a centralizar o mapa de satélite real.

> ⚠️ O Google exige uma conta de faturamento (cartão de crédito) vinculada
> ao projeto do Google Cloud para ativar essas APIs, mesmo havendo uma cota
> gratuita mensal generosa. Nunca compartilhe sua chave de API publicamente
> sem restrições de referenciador.

## Como ativar o recebimento real de leads (Formspree)

1. Acesse [formspree.io](https://formspree.io) e crie uma conta gratuita.
2. Crie um novo formulário e copie a URL de endpoint (algo como
   `https://formspree.io/f/abcdwxyz`).
3. Abra [`js/config.js`](js/config.js) e cole em `LEAD_FORM_ENDPOINT`.
4. Recarregue a página. Os envios do formulário "Quero uma proposta" passam
   a chegar no seu e-mail/painel do Formspree.

Sem isso, cada envio fica salvo apenas no navegador da pessoa (chave
`solarview_leads` no `localStorage`) — útil para testar o fluxo, mas não
chega a lugar nenhum de verdade.

## Como ativar o botão de WhatsApp

Abra [`js/config.js`](js/config.js) e preencha `WHATSAPP_NUMBER` com o
número completo, só dígitos, com DDI e DDD — ex: `"5511999999999"`. O botão
flutuante aparece automaticamente no canto da tela.

## Como funciona o cálculo de placas

- O contorno do telhado é tratado como um paralelogramo definido pelos
  pontos A, B e D (o ponto C é calculado automaticamente).
- A área é convertida para metros reais (usando a latitude/longitude no modo
  real, ou uma escala fixa de pixels por metro no modo demonstração).
- Placas de 1,7m × 1,0m (ou 1,0m × 1,7m no modo retrato) são distribuídas
  dentro da área, com uma margem de segurança de 0,3m nas bordas.
- A partir da quantidade de placas, estimamos:
  - **Potência instalada**: `quantidade × 450 Wp`
  - **Geração mensal**: `potência (kWp) × 4,5 horas de sol pico × 30 dias × 0,8 (taxa de performance)`

Essa é uma estimativa educativa e visual — sombreamento, estrutura do
telhado, inclinação, orientação solar e normas locais podem alterar o
resultado real. Para um projeto real, consulte uma empresa especializada.

## Estrutura do projeto

```
site-solar/
├── index.html              # estrutura da página
├── css/style.css            # estilos, animações e layout responsivo
├── js/config.js              # chaves/endpoints (edite aqui)
├── js/panel-model.js          # geometria 3D compartilhada do painel
├── js/hero-scene.js           # cena 3D ambiente do hero (loop contínuo)
├── js/panel-layers.js         # cena 3D interativa + scrollytelling
├── js/roof-planner.js         # simulador de telhado (demo + Google Maps)
├── js/lead-form.js            # formulário de lead (Formspree + WhatsApp)
├── js/main.js                 # menu mobile, FAQ e animações de entrada
└── README.md
```
