/**
 * Text of the guide page (/guide/, /ru/guide/ …).
 * `{{key}}` is replaced with the interface translation of that key, so the guide always
 * names buttons and filters exactly as the app does.
 */
import type { Lang } from '../src/i18n';

export interface GuideCopy {
  title: string;
  description: string;
  h1: string;
  lead: string;
  sections: { h: string; p: string[] }[];
  faqTitle: string;
  faq: { q: string; a: string }[];
  /** button back to the app */
  cta: string;
  disclaimer: string;
}

export const GUIDE: Record<Lang, GuideCopy> = {
  en: {
    title: 'How to read crypto bubbles and the volume matrix — Vol Radar guide',
    description:
      'What bubble size and colour mean, how the Price × Volume matrix reveals volume anomalies, what the HOT mark is and where the data comes from.',
    h1: 'How to read Vol Radar: crypto bubbles and volume anomalies',
    lead: 'Vol Radar shows the top 300 cryptocurrencies as live bubbles and as a Price × Volume matrix, so unusual volume and sharp price moves stand out in seconds. It is free, has no ads and needs no sign-up.',
    sections: [
      {
        h: 'Crypto bubbles',
        p: [
          'Each bubble is a coin. Its size shows market cap by default — or 24h volume, price change, Vol/MCap turnover or rank. Its colour shows the price change over the selected period: green is up, red is down, and the brighter the colour, the bigger the move.',
          'Tabs switch the period: 15 and 30 minutes, 1, 6, 12 and 24 hours, 7, 14 and 30 days, 1 year. You can edit tabs and add your own, drag bubbles, zoom in with a pinch or the mouse wheel, and tap a bubble to open the coin with its price chart.',
        ],
      },
      {
        h: 'Price × Volume matrix',
        p: [
          'The «{{view.quadrant}}» view places every coin by two numbers: price change over the period (left to right) and Vol/MCap turnover — 24h trading volume divided by market cap (bottom to top).',
          'Top right: «{{quad.tr}}». Top left: «{{quad.tl}}». Bottom right: «{{quad.br}}». Bottom left: «{{quad.bl}}». Coins at the top centre trade heavily while the price barely moves — «{{quad.top}}».',
        ],
      },
      {
        h: 'HOT mark and filters',
        p: [
          'A coin is marked HOT when its 24h volume exceeds 25% of its market cap, or when its price moved 4% or more within an hour.',
          'Filters narrow the field to «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}» or your own «{{preset.watchlist}}». Stablecoins can be hidden.',
        ],
      },
      {
        h: 'Data and updates',
        p: [
          'Prices, market cap and volume come from CoinGecko, with CoinPaprika as a backup; short periods (15m, 30m, 6h, 12h) come from CoinPaprika and Binance. Prices of coins traded on Binance update live, everything else every minute.',
          'When a coin gains 2% within 5 minutes, its bubble bursts into fireworks; a fall sends a quiet wave. The «{{air}}» mode hides the controls and changes filters and periods by itself. Effects, sound and colours are set in «{{set.title}}».',
          'Vol Radar installs as an app on a phone or a desktop and shows the last snapshot when you are offline. Any view can be shared as a picture.',
        ],
      },
    ],
    faqTitle: 'Questions and answers',
    faq: [
      {
        q: 'What is a crypto bubble chart?',
        a: 'A market map where every coin is a circle: the size shows how big the coin is, the colour shows whether its price is rising or falling. You read the whole market at a glance instead of scanning a table.',
      },
      {
        q: 'What is Vol/MCap turnover?',
        a: 'The 24h trading volume divided by market cap. A few percent is ordinary for a large coin; above 25% the coin changes hands unusually fast, which often comes with news, listings or speculation.',
      },
      {
        q: 'How do I find coins with abnormal volume?',
        a: 'Open the «{{view.quadrant}}» view and look at its upper part, or choose the «{{preset.hot}}» filter. Coins above the dashed HOT line trade more than a quarter of their market cap per day.',
      },
      { q: 'Is Vol Radar free?', a: 'Yes. No ads, no sign-up and no API keys.' },
      {
        q: 'Is this financial advice?',
        a: 'No. Vol Radar visualises public market data. High volume or a sharp move is a reason to look closer, not a signal to buy or sell.',
      },
    ],
    cta: 'Open the radar',
    disclaimer: 'Market data: CoinGecko, CoinPaprika, Binance. Not financial advice.',
  },

  es: {
    title: 'Cómo leer las burbujas cripto y la matriz de volumen — guía de Vol Radar',
    description:
      'Qué significan el tamaño y el color de las burbujas, cómo la matriz Precio × Volumen revela anomalías de volumen, qué es la marca HOT y de dónde vienen los datos.',
    h1: 'Cómo leer Vol Radar: burbujas cripto y anomalías de volumen',
    lead: 'Vol Radar muestra las 300 principales criptomonedas como burbujas en vivo y como una matriz Precio × Volumen, para que el volumen inusual y los movimientos bruscos de precio salten a la vista en segundos. Es gratis, sin anuncios y sin registro.',
    sections: [
      {
        h: 'Burbujas cripto',
        p: [
          'Cada burbuja es una moneda. Su tamaño muestra por defecto la capitalización de mercado, o bien el volumen de 24 h, el cambio de precio, la rotación Vol/MCap o el ranking. Su color muestra el cambio de precio en el periodo elegido: verde es subida, rojo es bajada, y cuanto más intenso el color, mayor el movimiento.',
          'Las pestañas cambian el periodo: 15 y 30 minutos, 1, 6, 12 y 24 horas, 7, 14 y 30 días, 1 año. Puedes editar las pestañas y añadir las tuyas, arrastrar burbujas, acercar con un pellizco o la rueda del ratón y tocar una burbuja para abrir la moneda con su gráfico de precio.',
        ],
      },
      {
        h: 'Matriz Precio × Volumen',
        p: [
          'La vista «{{view.quadrant}}» coloca cada moneda según dos números: el cambio de precio en el periodo (de izquierda a derecha) y la rotación Vol/MCap, es decir, el volumen negociado en 24 h dividido por la capitalización (de abajo arriba).',
          'Arriba a la derecha: «{{quad.tr}}». Arriba a la izquierda: «{{quad.tl}}». Abajo a la derecha: «{{quad.br}}». Abajo a la izquierda: «{{quad.bl}}». Las monedas del centro superior se negocian mucho mientras el precio apenas se mueve: «{{quad.top}}».',
        ],
      },
      {
        h: 'Marca HOT y filtros',
        p: [
          'Una moneda recibe la marca HOT cuando su volumen de 24 h supera el 25% de su capitalización, o cuando su precio se movió un 4% o más en una hora.',
          'Los filtros reducen el campo a «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}» o tu propia «{{preset.watchlist}}». Las stablecoins se pueden ocultar.',
        ],
      },
      {
        h: 'Datos y actualizaciones',
        p: [
          'Los precios, la capitalización y el volumen vienen de CoinGecko, con CoinPaprika como respaldo; los periodos cortos (15m, 30m, 6h, 12h) vienen de CoinPaprika y Binance. Los precios de las monedas que cotizan en Binance se actualizan en vivo; lo demás, cada minuto.',
          'Cuando una moneda sube un 2% en 5 minutos, su burbuja estalla en fuegos artificiales; una caída lanza una onda discreta. El modo «{{air}}» oculta los controles y cambia solo los filtros y periodos. Los efectos, el sonido y los colores se ajustan en «{{set.title}}».',
          'Vol Radar se instala como aplicación en el móvil o en el ordenador y muestra la última captura cuando no hay conexión. Cualquier vista se puede compartir como imagen.',
        ],
      },
    ],
    faqTitle: 'Preguntas y respuestas',
    faq: [
      {
        q: '¿Qué es un gráfico de burbujas cripto?',
        a: 'Un mapa del mercado donde cada moneda es un círculo: el tamaño muestra lo grande que es la moneda y el color, si su precio sube o baja. Lees todo el mercado de un vistazo en lugar de recorrer una tabla.',
      },
      {
        q: '¿Qué es la rotación Vol/MCap?',
        a: 'El volumen negociado en 24 h dividido por la capitalización de mercado. Un pequeño porcentaje es normal para una moneda grande; por encima del 25% la moneda cambia de manos inusualmente rápido, lo que suele acompañar a noticias, listados o especulación.',
      },
      {
        q: '¿Cómo encuentro monedas con volumen anormal?',
        a: 'Abre la vista «{{view.quadrant}}» y mira su parte superior, o elige el filtro «{{preset.hot}}». Las monedas por encima de la línea discontinua HOT negocian más de una cuarta parte de su capitalización al día.',
      },
      { q: '¿Vol Radar es gratis?', a: 'Sí. Sin anuncios, sin registro y sin claves de API.' },
      {
        q: '¿Es asesoramiento financiero?',
        a: 'No. Vol Radar visualiza datos públicos del mercado. Un volumen alto o un movimiento brusco es un motivo para mirar más de cerca, no una señal de compra o venta.',
      },
    ],
    cta: 'Abrir el radar',
    disclaimer: 'Datos de mercado: CoinGecko, CoinPaprika, Binance. No es asesoramiento financiero.',
  },

  pt: {
    title: 'Como ler as bolhas cripto e a matriz de volume — guia do Vol Radar',
    description:
      'O que significam o tamanho e a cor das bolhas, como a matriz Preço × Volume revela anomalias de volume, o que é a marca HOT e de onde vêm os dados.',
    h1: 'Como ler o Vol Radar: bolhas cripto e anomalias de volume',
    lead: 'O Vol Radar mostra as 300 maiores criptomoedas como bolhas ao vivo e como uma matriz Preço × Volume, para que volume incomum e movimentos bruscos de preço apareçam em segundos. É grátis, sem anúncios e sem cadastro.',
    sections: [
      {
        h: 'Bolhas cripto',
        p: [
          'Cada bolha é uma moeda. O tamanho mostra por padrão a capitalização de mercado — ou o volume de 24 h, a variação de preço, o giro Vol/MCap ou o ranking. A cor mostra a variação de preço no período escolhido: verde é alta, vermelho é queda, e quanto mais viva a cor, maior o movimento.',
          'As abas trocam o período: 15 e 30 minutos, 1, 6, 12 e 24 horas, 7, 14 e 30 dias, 1 ano. Você pode editar as abas e criar as suas, arrastar bolhas, aproximar com uma pinça ou a roda do mouse e tocar numa bolha para abrir a moeda com o gráfico de preço.',
        ],
      },
      {
        h: 'Matriz Preço × Volume',
        p: [
          'A visão «{{view.quadrant}}» posiciona cada moeda por dois números: a variação de preço no período (da esquerda para a direita) e o giro Vol/MCap — o volume negociado em 24 h dividido pela capitalização (de baixo para cima).',
          'Canto superior direito: «{{quad.tr}}». Superior esquerdo: «{{quad.tl}}». Inferior direito: «{{quad.br}}». Inferior esquerdo: «{{quad.bl}}». As moedas no centro superior negociam muito enquanto o preço quase não se move: «{{quad.top}}».',
        ],
      },
      {
        h: 'Marca HOT e filtros',
        p: [
          'Uma moeda recebe a marca HOT quando o volume de 24 h passa de 25% da capitalização, ou quando o preço se moveu 4% ou mais em uma hora.',
          'Os filtros reduzem o campo a «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}» ou à sua própria «{{preset.watchlist}}». As stablecoins podem ser ocultadas.',
        ],
      },
      {
        h: 'Dados e atualizações',
        p: [
          'Preços, capitalização e volume vêm da CoinGecko, com a CoinPaprika como reserva; os períodos curtos (15m, 30m, 6h, 12h) vêm da CoinPaprika e da Binance. Os preços das moedas negociadas na Binance são atualizados ao vivo; o restante, a cada minuto.',
          'Quando uma moeda sobe 2% em 5 minutos, sua bolha estoura em fogos de artifício; uma queda envia uma onda discreta. O modo «{{air}}» esconde os controles e troca filtros e períodos sozinho. Efeitos, som e cores ficam em «{{set.title}}».',
          'O Vol Radar pode ser instalado como aplicativo no celular ou no computador e mostra a última captura quando você está offline. Qualquer visão pode ser compartilhada como imagem.',
        ],
      },
    ],
    faqTitle: 'Perguntas e respostas',
    faq: [
      {
        q: 'O que é um gráfico de bolhas cripto?',
        a: 'Um mapa do mercado em que cada moeda é um círculo: o tamanho mostra o porte da moeda e a cor, se o preço sobe ou cai. Você lê o mercado inteiro de relance em vez de percorrer uma tabela.',
      },
      {
        q: 'O que é o giro Vol/MCap?',
        a: 'O volume negociado em 24 h dividido pela capitalização de mercado. Alguns por cento é normal para uma moeda grande; acima de 25% a moeda troca de mãos com rapidez incomum, o que costuma acompanhar notícias, listagens ou especulação.',
      },
      {
        q: 'Como encontro moedas com volume anormal?',
        a: 'Abra a visão «{{view.quadrant}}» e olhe a parte de cima, ou escolha o filtro «{{preset.hot}}». As moedas acima da linha tracejada HOT negociam mais de um quarto da capitalização por dia.',
      },
      { q: 'O Vol Radar é grátis?', a: 'Sim. Sem anúncios, sem cadastro e sem chaves de API.' },
      {
        q: 'Isso é recomendação financeira?',
        a: 'Não. O Vol Radar visualiza dados públicos de mercado. Volume alto ou um movimento brusco é motivo para olhar com mais atenção, não um sinal de compra ou venda.',
      },
    ],
    cta: 'Abrir o radar',
    disclaimer: 'Dados de mercado: CoinGecko, CoinPaprika, Binance. Não é recomendação financeira.',
  },

  fr: {
    title: 'Comment lire les bulles crypto et la matrice de volume — guide Vol Radar',
    description:
      'Ce que signifient la taille et la couleur des bulles, comment la matrice Prix × Volume révèle les anomalies de volume, ce qu’est la marque HOT et d’où viennent les données.',
    h1: 'Comment lire Vol Radar : bulles crypto et anomalies de volume',
    lead: 'Vol Radar affiche les 300 premières cryptomonnaies sous forme de bulles en direct et de matrice Prix × Volume : les volumes inhabituels et les mouvements de prix brusques se repèrent en quelques secondes. C’est gratuit, sans publicité et sans inscription.',
    sections: [
      {
        h: 'Bulles crypto',
        p: [
          'Chaque bulle est une cryptomonnaie. Sa taille indique par défaut la capitalisation, ou bien le volume sur 24 h, la variation de prix, la rotation Vol/MCap ou le rang. Sa couleur indique la variation de prix sur la période choisie : vert pour la hausse, rouge pour la baisse, et plus la couleur est vive, plus le mouvement est fort.',
          'Les onglets changent la période : 15 et 30 minutes, 1, 6, 12 et 24 heures, 7, 14 et 30 jours, 1 an. Vous pouvez modifier les onglets et créer les vôtres, déplacer les bulles, zoomer en pinçant ou avec la molette, et toucher une bulle pour ouvrir la fiche de la cryptomonnaie avec son graphique de prix.',
        ],
      },
      {
        h: 'Matrice Prix × Volume',
        p: [
          'La vue «{{view.quadrant}}» place chaque cryptomonnaie selon deux nombres : la variation de prix sur la période (de gauche à droite) et la rotation Vol/MCap, c’est-à-dire le volume échangé en 24 h divisé par la capitalisation (de bas en haut).',
          'En haut à droite : «{{quad.tr}}». En haut à gauche : «{{quad.tl}}». En bas à droite : «{{quad.br}}». En bas à gauche : «{{quad.bl}}». Les cryptomonnaies en haut au centre s’échangent beaucoup alors que le prix bouge à peine : «{{quad.top}}».',
        ],
      },
      {
        h: 'Marque HOT et filtres',
        p: [
          'Une cryptomonnaie reçoit la marque HOT quand son volume sur 24 h dépasse 25 % de sa capitalisation, ou quand son prix a bougé de 4 % ou plus en une heure.',
          'Les filtres réduisent le champ à «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}» ou à votre propre «{{preset.watchlist}}». Les stablecoins peuvent être masqués.',
        ],
      },
      {
        h: 'Données et mises à jour',
        p: [
          'Les prix, la capitalisation et le volume viennent de CoinGecko, avec CoinPaprika en secours ; les périodes courtes (15m, 30m, 6h, 12h) viennent de CoinPaprika et de Binance. Les prix des cryptos cotées sur Binance sont actualisés en direct, le reste chaque minute.',
          'Quand une crypto gagne 2 % en 5 minutes, sa bulle éclate en feu d’artifice ; une chute envoie une onde discrète. Le mode « {{air}} » masque les commandes et change seul de filtre et de période. Les effets, le son et les couleurs se règlent dans « {{set.title}} ».',
          'Vol Radar s’installe comme une application sur téléphone ou ordinateur et affiche le dernier instantané hors connexion. Chaque vue peut être partagée sous forme d’image.',
        ],
      },
    ],
    faqTitle: 'Questions et réponses',
    faq: [
      {
        q: 'Qu’est-ce qu’un graphique à bulles crypto ?',
        a: 'Une carte du marché où chaque cryptomonnaie est un cercle : la taille indique son poids, la couleur indique si son prix monte ou baisse. On lit tout le marché d’un coup d’œil au lieu de parcourir un tableau.',
      },
      {
        q: 'Qu’est-ce que la rotation Vol/MCap ?',
        a: 'Le volume échangé en 24 h divisé par la capitalisation. Quelques pour cent sont habituels pour une grande cryptomonnaie ; au-delà de 25 %, elle change de mains à une vitesse inhabituelle, ce qui accompagne souvent des annonces, des cotations ou de la spéculation.',
      },
      {
        q: 'Comment trouver les cryptomonnaies au volume anormal ?',
        a: 'Ouvrez la vue «{{view.quadrant}}» et regardez sa partie haute, ou choisissez le filtre «{{preset.hot}}». Les cryptomonnaies au-dessus de la ligne pointillée HOT échangent plus d’un quart de leur capitalisation par jour.',
      },
      { q: 'Vol Radar est-il gratuit ?', a: 'Oui. Sans publicité, sans inscription et sans clé d’API.' },
      {
        q: 'Est-ce un conseil financier ?',
        a: 'Non. Vol Radar visualise des données de marché publiques. Un volume élevé ou un mouvement brusque est une raison d’y regarder de plus près, pas un signal d’achat ou de vente.',
      },
    ],
    cta: 'Ouvrir le radar',
    disclaimer: 'Données de marché : CoinGecko, CoinPaprika, Binance. Ceci n’est pas un conseil financier.',
  },

  de: {
    title: 'Krypto-Blasen und Volumen-Matrix richtig lesen — Vol Radar Anleitung',
    description:
      'Was Größe und Farbe der Blasen bedeuten, wie die Preis-×-Volumen-Matrix Volumen-Anomalien sichtbar macht, was die HOT-Markierung ist und woher die Daten stammen.',
    h1: 'Vol Radar lesen: Krypto-Blasen und Volumen-Anomalien',
    lead: 'Vol Radar zeigt die 300 größten Kryptowährungen als Live-Blasen und als Preis-×-Volumen-Matrix, sodass ungewöhnliches Volumen und starke Kursbewegungen in Sekunden auffallen. Kostenlos, ohne Werbung und ohne Anmeldung.',
    sections: [
      {
        h: 'Krypto-Blasen',
        p: [
          'Jede Blase ist ein Coin. Die Größe zeigt standardmäßig die Marktkapitalisierung — oder das 24h-Volumen, die Kursänderung, den Vol/MCap-Umschlag oder den Rang. Die Farbe zeigt die Kursänderung im gewählten Zeitraum: Grün steht für Anstieg, Rot für Rückgang, und je kräftiger die Farbe, desto größer die Bewegung.',
          'Tabs wechseln den Zeitraum: 15 und 30 Minuten, 1, 6, 12 und 24 Stunden, 7, 14 und 30 Tage, 1 Jahr. Du kannst Tabs bearbeiten und eigene anlegen, Blasen verschieben, mit zwei Fingern oder dem Mausrad zoomen und eine Blase antippen, um den Coin mit Kurschart zu öffnen.',
        ],
      },
      {
        h: 'Preis-×-Volumen-Matrix',
        p: [
          'Die Ansicht «{{view.quadrant}}» ordnet jeden Coin nach zwei Zahlen ein: der Kursänderung im Zeitraum (von links nach rechts) und dem Vol/MCap-Umschlag, also dem 24h-Handelsvolumen geteilt durch die Marktkapitalisierung (von unten nach oben).',
          'Oben rechts: «{{quad.tr}}». Oben links: «{{quad.tl}}». Unten rechts: «{{quad.br}}». Unten links: «{{quad.bl}}». Coins oben in der Mitte werden stark gehandelt, während sich der Kurs kaum bewegt: «{{quad.top}}».',
        ],
      },
      {
        h: 'HOT-Markierung und Filter',
        p: [
          'Ein Coin wird als HOT markiert, wenn sein 24h-Volumen 25 % der Marktkapitalisierung übersteigt oder sich der Kurs innerhalb einer Stunde um 4 % oder mehr bewegt hat.',
          'Filter begrenzen das Feld auf «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}» oder deine eigene «{{preset.watchlist}}». Stablecoins lassen sich ausblenden.',
        ],
      },
      {
        h: 'Daten und Aktualisierung',
        p: [
          'Kurse, Marktkapitalisierung und Volumen stammen von CoinGecko, CoinPaprika dient als Reserve; kurze Zeiträume (15m, 30m, 6h, 12h) kommen von CoinPaprika und Binance. Kurse von Coins, die auf Binance gehandelt werden, aktualisieren sich live, alles andere jede Minute.',
          'Steigt ein Coin innerhalb von 5 Minuten um 2 %, zerplatzt seine Blase in einem Feuerwerk; ein Fall löst eine leise Welle aus. Der Modus «{{air}}» blendet die Bedienelemente aus und wechselt Filter und Zeiträume von selbst. Effekte, Ton und Farben stellst du unter «{{set.title}}» ein.',
          'Vol Radar lässt sich als App auf dem Handy oder Desktop installieren und zeigt offline den letzten Stand. Jede Ansicht kann als Bild geteilt werden.',
        ],
      },
    ],
    faqTitle: 'Fragen und Antworten',
    faq: [
      {
        q: 'Was ist ein Krypto-Blasendiagramm?',
        a: 'Eine Marktkarte, auf der jeder Coin ein Kreis ist: Die Größe zeigt, wie groß der Coin ist, die Farbe, ob sein Kurs steigt oder fällt. So erfasst du den ganzen Markt auf einen Blick, statt eine Tabelle durchzugehen.',
      },
      {
        q: 'Was ist der Vol/MCap-Umschlag?',
        a: 'Das 24h-Handelsvolumen geteilt durch die Marktkapitalisierung. Wenige Prozent sind bei einem großen Coin üblich; über 25 % wechselt der Coin ungewöhnlich schnell den Besitzer, oft begleitet von Nachrichten, Listings oder Spekulation.',
      },
      {
        q: 'Wie finde ich Coins mit ungewöhnlichem Volumen?',
        a: 'Öffne die Ansicht «{{view.quadrant}}» und schau auf den oberen Bereich, oder wähle den Filter «{{preset.hot}}». Coins oberhalb der gestrichelten HOT-Linie handeln pro Tag mehr als ein Viertel ihrer Marktkapitalisierung.',
      },
      { q: 'Ist Vol Radar kostenlos?', a: 'Ja. Keine Werbung, keine Anmeldung und keine API-Schlüssel.' },
      {
        q: 'Ist das eine Anlageberatung?',
        a: 'Nein. Vol Radar visualisiert öffentliche Marktdaten. Hohes Volumen oder eine starke Bewegung ist ein Anlass, genauer hinzusehen, kein Kauf- oder Verkaufssignal.',
      },
    ],
    cta: 'Radar öffnen',
    disclaimer: 'Marktdaten: CoinGecko, CoinPaprika, Binance. Keine Anlageberatung.',
  },

  ru: {
    title: 'Как читать криптопузыри и матрицу объёма — гид по Vol Radar',
    description:
      'Что означают размер и цвет пузырей, как матрица «Цена × Объём» показывает аномалии объёма, что такое метка HOT и откуда берутся данные.',
    h1: 'Как читать Vol Radar: криптопузыри и аномалии объёма',
    lead: 'Vol Radar показывает 300 крупнейших криптовалют в виде живых пузырей и матрицы «Цена × Объём»: необычный объём и резкие движения цены видны за секунды. Бесплатно, без рекламы и без регистрации.',
    sections: [
      {
        h: 'Криптопузыри',
        p: [
          'Каждый пузырь — это монета. Размер по умолчанию показывает капитализацию, а по выбору — объём за 24 часа, изменение цены, оборот Vol/MCap или место в рейтинге. Цвет показывает изменение цены за выбранный период: зелёный — рост, красный — падение, и чем ярче цвет, тем сильнее движение.',
          'Вкладки переключают период: 15 и 30 минут, 1, 6, 12 и 24 часа, 7, 14 и 30 дней, 1 год. Вкладки можно редактировать и добавлять свои, пузыри — перетаскивать, поле — приближать щипком или колесом мыши, а нажатие на пузырь открывает монету с графиком цены.',
        ],
      },
      {
        h: 'Матрица «Цена × Объём»',
        p: [
          'Режим «{{view.quadrant}}» расставляет монеты по двум числам: изменение цены за период (слева направо) и оборот Vol/MCap — объём торгов за 24 часа, делённый на капитализацию (снизу вверх).',
          'Справа вверху: «{{quad.tr}}». Слева вверху: «{{quad.tl}}». Справа внизу: «{{quad.br}}». Слева внизу: «{{quad.bl}}». Монеты вверху по центру активно торгуются, а цена почти не меняется: «{{quad.top}}».',
        ],
      },
      {
        h: 'Метка HOT и фильтры',
        p: [
          'Монета получает метку HOT, когда её объём за 24 часа превышает 25% капитализации или цена изменилась на 4% и больше за час.',
          'Фильтры оставляют на поле только «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}» или ваш собственный список «{{preset.watchlist}}». Стейблкоины можно скрыть.',
        ],
      },
      {
        h: 'Данные и обновление',
        p: [
          'Цены, капитализация и объём приходят из CoinGecko, запасной источник — CoinPaprika; короткие периоды (15m, 30m, 6h, 12h) берутся из CoinPaprika и Binance. Цены монет, которые торгуются на Binance, обновляются вживую, остальное — каждую минуту.',
          'Когда монета вырастает на 2% за 5 минут, её пузырь взрывается салютом, а при падении идёт тихая волна. Режим «{{air}}» прячет кнопки и сам меняет фильтры и периоды. Эффекты, звук и цвета настраиваются в меню «{{set.title}}».',
          'Vol Radar устанавливается как приложение на телефон или компьютер и без сети показывает последний снимок рынка. Любым видом можно поделиться как картинкой.',
        ],
      },
    ],
    faqTitle: 'Вопросы и ответы',
    faq: [
      {
        q: 'Что такое диаграмма криптопузырей?',
        a: 'Карта рынка, где каждая монета — круг: размер показывает, насколько монета крупная, цвет — растёт её цена или падает. Весь рынок читается с одного взгляда, без просмотра таблицы.',
      },
      {
        q: 'Что такое оборот Vol/MCap?',
        a: 'Объём торгов за 24 часа, делённый на капитализацию. Несколько процентов — обычное значение для крупной монеты; выше 25% монета переходит из рук в руки необычно быстро, что часто сопровождает новости, листинги или спекуляции.',
      },
      {
        q: 'Как найти монеты с аномальным объёмом?',
        a: 'Откройте режим «{{view.quadrant}}» и посмотрите на верхнюю часть, либо выберите фильтр «{{preset.hot}}». Монеты выше пунктирной линии HOT торгуются на сумму больше четверти своей капитализации в сутки.',
      },
      { q: 'Vol Radar бесплатный?', a: 'Да. Без рекламы, без регистрации и без API-ключей.' },
      {
        q: 'Это финансовая рекомендация?',
        a: 'Нет. Vol Radar визуализирует открытые рыночные данные. Высокий объём или резкое движение — повод присмотреться, а не сигнал покупать или продавать.',
      },
    ],
    cta: 'Открыть радар',
    disclaimer: 'Рыночные данные: CoinGecko, CoinPaprika, Binance. Не является финансовой рекомендацией.',
  },

  hi: {
    title: 'क्रिप्टो बबल्स और वॉल्यूम मैट्रिक्स कैसे पढ़ें — Vol Radar गाइड',
    description:
      'बबल का आकार और रंग क्या बताते हैं, Price × Volume मैट्रिक्स वॉल्यूम एनॉमली कैसे दिखाता है, HOT निशान क्या है और डेटा कहाँ से आता है।',
    h1: 'Vol Radar कैसे पढ़ें: क्रिप्टो बबल्स और वॉल्यूम एनॉमली',
    lead: 'Vol Radar टॉप 300 क्रिप्टोकरेंसी को लाइव बबल्स और Price × Volume मैट्रिक्स के रूप में दिखाता है, ताकि असामान्य वॉल्यूम और तेज़ कीमत बदलाव सेकंडों में नज़र आ जाएँ। यह मुफ़्त है, इसमें विज्ञापन नहीं हैं और साइन-अप की ज़रूरत नहीं।',
    sections: [
      {
        h: 'क्रिप्टो बबल्स',
        p: [
          'हर बबल एक कॉइन है। डिफ़ॉल्ट रूप से उसका आकार मार्केट कैप दिखाता है — या 24h वॉल्यूम, कीमत में बदलाव, Vol/MCap टर्नओवर या रैंक। रंग चुनी गई अवधि में कीमत का बदलाव दिखाता है: हरा यानी बढ़त, लाल यानी गिरावट, और रंग जितना चमकीला, हलचल उतनी बड़ी।',
          'टैब अवधि बदलते हैं: 15 और 30 मिनट; 1, 6, 12 और 24 घंटे; 7, 14 और 30 दिन; 1 साल। आप टैब बदल सकते हैं और अपने टैब जोड़ सकते हैं, बबल्स को खींच सकते हैं, पिंच या माउस व्हील से ज़ूम कर सकते हैं, और किसी बबल पर टैप करके कॉइन का प्राइस चार्ट खोल सकते हैं।',
        ],
      },
      {
        h: 'Price × Volume मैट्रिक्स',
        p: [
          '«{{view.quadrant}}» व्यू हर कॉइन को दो संख्याओं से रखता है: अवधि में कीमत का बदलाव (बाएँ से दाएँ) और Vol/MCap टर्नओवर — 24h ट्रेडिंग वॉल्यूम को मार्केट कैप से भाग देकर (नीचे से ऊपर)।',
          'ऊपर दाएँ: «{{quad.tr}}»। ऊपर बाएँ: «{{quad.tl}}»। नीचे दाएँ: «{{quad.br}}»। नीचे बाएँ: «{{quad.bl}}»। ऊपर बीच में वे कॉइन हैं जिनमें भारी ट्रेडिंग हो रही है पर कीमत लगभग स्थिर है — «{{quad.top}}»।',
        ],
      },
      {
        h: 'HOT निशान और फ़िल्टर',
        p: [
          'किसी कॉइन पर HOT निशान तब लगता है जब उसका 24h वॉल्यूम मार्केट कैप के 25% से ज़्यादा हो, या एक घंटे में कीमत 4% या उससे ज़्यादा हिली हो।',
          'फ़िल्टर से आप सिर्फ़ «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}» या अपनी «{{preset.watchlist}}» देख सकते हैं। स्टेबलकॉइन छिपाए जा सकते हैं।',
        ],
      },
      {
        h: 'डेटा और अपडेट',
        p: [
          'कीमत, मार्केट कैप और वॉल्यूम CoinGecko से आते हैं, बैकअप के तौर पर CoinPaprika; छोटी अवधियाँ (15m, 30m, 6h, 12h) CoinPaprika और Binance से। Binance पर ट्रेड होने वाले कॉइन की कीमतें लाइव अपडेट होती हैं, बाकी सब हर मिनट।',
          'जब कोई कॉइन 5 मिनट में 2% चढ़ता है, तो उसका बबल आतिशबाज़ी के साथ फूटता है; गिरने पर एक हल्की लहर चलती है। «{{air}}» मोड बटन छिपा देता है और फ़िल्टर व अवधि खुद बदलता है। इफ़ेक्ट, आवाज़ और रंग «{{set.title}}» में सेट होते हैं।',
          'Vol Radar फ़ोन या कंप्यूटर पर ऐप की तरह इंस्टॉल हो जाता है और ऑफ़लाइन होने पर आख़िरी स्नैपशॉट दिखाता है। किसी भी व्यू को इमेज के रूप में शेयर किया जा सकता है।',
        ],
      },
    ],
    faqTitle: 'सवाल और जवाब',
    faq: [
      {
        q: 'क्रिप्टो बबल चार्ट क्या है?',
        a: 'मार्केट का नक्शा, जिसमें हर कॉइन एक गोला है: आकार बताता है कि कॉइन कितना बड़ा है, रंग बताता है कि कीमत बढ़ रही है या गिर रही है। टेबल पढ़ने के बजाय पूरा मार्केट एक नज़र में दिख जाता है।',
      },
      {
        q: 'Vol/MCap टर्नओवर क्या है?',
        a: '24h ट्रेडिंग वॉल्यूम को मार्केट कैप से भाग देने पर मिलने वाली संख्या। बड़े कॉइन के लिए कुछ प्रतिशत सामान्य है; 25% से ऊपर कॉइन असामान्य रूप से तेज़ी से हाथ बदल रहा है, जो अक्सर ख़बरों, लिस्टिंग या सट्टेबाज़ी के साथ होता है।',
      },
      {
        q: 'असामान्य वॉल्यूम वाले कॉइन कैसे खोजें?',
        a: '«{{view.quadrant}}» व्यू खोलें और उसका ऊपरी हिस्सा देखें, या «{{preset.hot}}» फ़िल्टर चुनें। डैश वाली HOT लाइन के ऊपर के कॉइन रोज़ अपने मार्केट कैप के चौथाई से ज़्यादा ट्रेड होते हैं।',
      },
      { q: 'क्या Vol Radar मुफ़्त है?', a: 'हाँ। न विज्ञापन, न साइन-अप, न API कुंजी।' },
      {
        q: 'क्या यह निवेश सलाह है?',
        a: 'नहीं। Vol Radar सार्वजनिक मार्केट डेटा को विज़ुअल रूप में दिखाता है। ऊँचा वॉल्यूम या तेज़ हलचल ग़ौर से देखने की वजह है, ख़रीदने या बेचने का संकेत नहीं।',
      },
    ],
    cta: 'रडार खोलें',
    disclaimer: 'मार्केट डेटा: CoinGecko, CoinPaprika, Binance। यह निवेश सलाह नहीं है।',
  },

  tr: {
    title: 'Kripto baloncukları ve hacim matrisi nasıl okunur — Vol Radar rehberi',
    description:
      'Baloncuk boyutu ve rengi ne anlama gelir, Fiyat × Hacim matrisi hacim anomalilerini nasıl gösterir, HOT işareti nedir ve veriler nereden gelir.',
    h1: 'Vol Radar nasıl okunur: kripto baloncukları ve hacim anomalileri',
    lead: 'Vol Radar ilk 300 kripto parayı canlı baloncuklar ve bir Fiyat × Hacim matrisi olarak gösterir; olağandışı hacim ve sert fiyat hareketleri saniyeler içinde göze çarpar. Ücretsizdir, reklam içermez ve kayıt gerektirmez.',
    sections: [
      {
        h: 'Kripto baloncukları',
        p: [
          'Her baloncuk bir coindir. Boyutu varsayılan olarak piyasa değerini gösterir; isterseniz 24 saatlik hacmi, fiyat değişimini, Vol/MCap devir hızını ya da sırayı. Rengi seçilen periyottaki fiyat değişimini gösterir: yeşil yükseliş, kırmızı düşüş; renk ne kadar parlaksa hareket o kadar büyüktür.',
          'Sekmeler periyodu değiştirir: 15 ve 30 dakika; 1, 6, 12 ve 24 saat; 7, 14 ve 30 gün; 1 yıl. Sekmeleri düzenleyebilir, kendi sekmelerinizi ekleyebilir, baloncukları sürükleyebilir, iki parmakla ya da fare tekerleğiyle yakınlaştırabilir ve bir baloncuğa dokunup coinin fiyat grafiğini açabilirsiniz.',
        ],
      },
      {
        h: 'Fiyat × Hacim matrisi',
        p: [
          '«{{view.quadrant}}» görünümü her coini iki sayıya göre yerleştirir: periyottaki fiyat değişimi (soldan sağa) ve Vol/MCap devir hızı, yani 24 saatlik işlem hacminin piyasa değerine oranı (aşağıdan yukarı).',
          'Sağ üst: «{{quad.tr}}». Sol üst: «{{quad.tl}}». Sağ alt: «{{quad.br}}». Sol alt: «{{quad.bl}}». Üst ortadaki coinlerde fiyat neredeyse yerinde sayarken yoğun işlem döner: «{{quad.top}}».',
        ],
      },
      {
        h: 'HOT işareti ve filtreler',
        p: [
          'Bir coinin 24 saatlik hacmi piyasa değerinin %25’ini aştığında ya da fiyatı bir saat içinde %4 veya daha fazla oynadığında coin HOT olarak işaretlenir.',
          'Filtreler alanı «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}» ya da kendi «{{preset.watchlist}}» listenizle sınırlar. Stabil coinler gizlenebilir.',
        ],
      },
      {
        h: 'Veriler ve güncelleme',
        p: [
          'Fiyat, piyasa değeri ve hacim CoinGecko’dan, yedek olarak CoinPaprika’dan gelir; kısa periyotlar (15m, 30m, 6h, 12h) CoinPaprika ve Binance’ten alınır. Binance’te işlem gören coinlerin fiyatları canlı, geri kalan her şey dakikada bir güncellenir.',
          'Bir coin 5 dakika içinde %2 yükselince baloncuğu havai fişeklerle patlar; düşüşte sessiz bir dalga yayılır. «{{air}}» modu düğmeleri gizler, filtreleri ve periyotları kendi değiştirir. Efektler, ses ve renkler «{{set.title}}» menüsünden ayarlanır.',
          'Vol Radar telefona ya da bilgisayara uygulama olarak kurulabilir ve çevrimdışıyken son görüntüyü gösterir. Her görünüm resim olarak paylaşılabilir.',
        ],
      },
    ],
    faqTitle: 'Sorular ve cevaplar',
    faq: [
      {
        q: 'Kripto baloncuk grafiği nedir?',
        a: 'Her coinin bir daire olduğu bir piyasa haritası: boyut coinin büyüklüğünü, renk fiyatın yükselip düştüğünü gösterir. Tabloyu satır satır okumak yerine tüm piyasayı tek bakışta görürsünüz.',
      },
      {
        q: 'Vol/MCap devir hızı nedir?',
        a: '24 saatlik işlem hacminin piyasa değerine bölünmesidir. Büyük bir coin için birkaç yüzde olağandır; %25’in üstünde coin alışılmadık hızda el değiştirir ve bu çoğu zaman haber, listeleme ya da spekülasyonla birlikte gelir.',
      },
      {
        q: 'Anormal hacimli coinleri nasıl bulurum?',
        a: '«{{view.quadrant}}» görünümünü açıp üst kısmına bakın ya da «{{preset.hot}}» filtresini seçin. Kesikli HOT çizgisinin üstündeki coinler günde piyasa değerlerinin dörtte birinden fazlası kadar işlem görür.',
      },
      { q: 'Vol Radar ücretsiz mi?', a: 'Evet. Reklam yok, kayıt yok, API anahtarı yok.' },
      {
        q: 'Bu bir yatırım tavsiyesi mi?',
        a: 'Hayır. Vol Radar herkese açık piyasa verilerini görselleştirir. Yüksek hacim ya da sert hareket daha yakından bakmak için bir sebeptir, al ya da sat sinyali değildir.',
      },
    ],
    cta: 'Radarı aç',
    disclaimer: 'Piyasa verileri: CoinGecko, CoinPaprika, Binance. Yatırım tavsiyesi değildir.',
  },

  zh: {
    title: '如何看懂加密货币气泡图和成交量矩阵 — Vol Radar 指南',
    description: '气泡的大小和颜色代表什么，价格 × 成交量矩阵如何揭示成交量异动，HOT 标记是什么，数据从哪里来。',
    h1: '如何使用 Vol Radar：加密货币气泡图与成交量异动',
    lead: 'Vol Radar 以实时气泡和价格 × 成交量矩阵展示市值前 300 的加密货币，让异常放量和剧烈价格波动在几秒内一目了然。完全免费，没有广告，也无需注册。',
    sections: [
      {
        h: '加密货币气泡图',
        p: [
          '每个气泡代表一个币种。气泡大小默认表示市值，也可以切换为 24h 成交量、涨跌幅、Vol/MCap 换手率或排名。颜色表示所选周期内的价格变化：绿色上涨，红色下跌，颜色越亮，波动越大。',
          '标签用于切换周期：15 和 30 分钟，1、6、12 和 24 小时，7、14 和 30 天，1 年。你可以编辑标签、添加自己的标签、拖动气泡、用双指或鼠标滚轮缩放，点击气泡即可打开币种详情和价格走势图。',
        ],
      },
      {
        h: '价格 × 成交量矩阵',
        p: [
          '“{{view.quadrant}}”视图按两个数字摆放每个币种：周期内的涨跌幅（从左到右）和 Vol/MCap 换手率，即 24h 成交额除以市值（从下到上）。',
          '右上：“{{quad.tr}}”。左上：“{{quad.tl}}”。右下：“{{quad.br}}”。左下：“{{quad.bl}}”。位于上方中间的币种成交活跃而价格几乎不动——“{{quad.top}}”。',
        ],
      },
      {
        h: 'HOT 标记与筛选',
        p: [
          '当币种 24h 成交额超过其市值的 25%，或一小时内价格波动达到 4% 及以上时，会被标记为 HOT。',
          '筛选可以只显示“{{preset.hot}}”、“{{preset.trending}}”、“{{preset.gainers}}”、“{{preset.losers}}”、“{{preset.ai}}”、“{{preset.meme}}”、“{{preset.quantum}}”、“{{preset.l1}}”或你的“{{preset.watchlist}}”。稳定币可以隐藏。',
        ],
      },
      {
        h: '数据与更新',
        p: [
          '价格、市值和成交量来自 CoinGecko，CoinPaprika 作为备用；短周期（15m、30m、6h、12h）数据来自 CoinPaprika 和 Binance。在 Binance 交易的币种价格实时更新，其余数据每分钟刷新一次。',
          '某个币种 5 分钟内上涨 2% 时，它的气泡会炸开成烟花；下跌时则泛起一圈安静的波纹。“{{air}}”模式会隐藏按钮，并自动切换筛选和周期。效果、声音和配色可在“{{set.title}}”中设置。',
          'Vol Radar 可以像应用一样安装到手机或电脑上，离线时显示最近一次的快照。任何视图都可以生成图片分享。',
        ],
      },
    ],
    faqTitle: '常见问题',
    faq: [
      {
        q: '什么是加密货币气泡图？',
        a: '一张市场地图，每个币种是一个圆：大小表示币种体量，颜色表示价格是涨是跌。不用逐行看表格，一眼就能看清整个市场。',
      },
      {
        q: '什么是 Vol/MCap 换手率？',
        a: '24h 成交额除以市值。对大币种来说几个百分点很正常；超过 25% 说明该币换手异常快，往往伴随消息面、上新或投机炒作。',
      },
      {
        q: '如何找到成交量异常的币种？',
        a: '打开“{{view.quadrant}}”视图看上半部分，或选择“{{preset.hot}}”筛选。位于 HOT 虚线上方的币种，每天的成交额超过其市值的四分之一。',
      },
      { q: 'Vol Radar 免费吗？', a: '免费。没有广告，无需注册，也不需要 API 密钥。' },
      {
        q: '这是投资建议吗？',
        a: '不是。Vol Radar 只是把公开的市场数据可视化。放量或急涨急跌是值得细看的理由，而不是买入或卖出的信号。',
      },
    ],
    cta: '打开雷达',
    disclaimer: '市场数据：CoinGecko、CoinPaprika、Binance。不构成投资建议。',
  },

  id: {
    title: 'Cara membaca gelembung kripto dan matriks volume — panduan Vol Radar',
    description:
      'Arti ukuran dan warna gelembung, cara matriks Harga × Volume mengungkap anomali volume, apa itu tanda HOT, dan dari mana datanya berasal.',
    h1: 'Cara membaca Vol Radar: gelembung kripto dan anomali volume',
    lead: 'Vol Radar menampilkan 300 kripto teratas sebagai gelembung live dan matriks Harga × Volume, sehingga volume tak wajar dan pergerakan harga tajam langsung terlihat dalam hitungan detik. Gratis, tanpa iklan, dan tanpa daftar akun.',
    sections: [
      {
        h: 'Gelembung kripto',
        p: [
          'Setiap gelembung adalah satu koin. Ukurannya secara bawaan menunjukkan kapitalisasi pasar — atau volume 24 jam, perubahan harga, perputaran Vol/MCap, atau peringkat. Warnanya menunjukkan perubahan harga pada periode yang dipilih: hijau naik, merah turun, dan makin terang warnanya, makin besar pergerakannya.',
          'Tab mengganti periode: 15 dan 30 menit; 1, 6, 12, dan 24 jam; 7, 14, dan 30 hari; 1 tahun. Anda bisa mengubah tab dan menambah tab sendiri, menyeret gelembung, memperbesar dengan cubitan atau roda mouse, lalu mengetuk gelembung untuk membuka koin beserta grafik harganya.',
        ],
      },
      {
        h: 'Matriks Harga × Volume',
        p: [
          'Tampilan «{{view.quadrant}}» menempatkan setiap koin berdasarkan dua angka: perubahan harga pada periode tersebut (kiri ke kanan) dan perputaran Vol/MCap — volume perdagangan 24 jam dibagi kapitalisasi pasar (bawah ke atas).',
          'Kanan atas: «{{quad.tr}}». Kiri atas: «{{quad.tl}}». Kanan bawah: «{{quad.br}}». Kiri bawah: «{{quad.bl}}». Koin di bagian atas tengah ramai diperdagangkan sementara harganya nyaris diam — «{{quad.top}}».',
        ],
      },
      {
        h: 'Tanda HOT dan filter',
        p: [
          'Koin diberi tanda HOT ketika volume 24 jamnya melebihi 25% kapitalisasi pasarnya, atau ketika harganya bergerak 4% atau lebih dalam satu jam.',
          'Filter mempersempit tampilan menjadi «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.quantum}}», «{{preset.l1}}», atau «{{preset.watchlist}}» milik Anda. Stablecoin bisa disembunyikan.',
        ],
      },
      {
        h: 'Data dan pembaruan',
        p: [
          'Harga, kapitalisasi pasar, dan volume berasal dari CoinGecko, dengan CoinPaprika sebagai cadangan; periode pendek (15m, 30m, 6h, 12h) berasal dari CoinPaprika dan Binance. Harga koin yang diperdagangkan di Binance diperbarui langsung, sisanya setiap menit.',
          'Saat sebuah koin naik 2% dalam 5 menit, gelembungnya pecah menjadi kembang api; saat turun, muncul gelombang yang tenang. Mode «{{air}}» menyembunyikan tombol serta mengganti filter dan periode sendiri. Efek, suara, dan warna diatur di «{{set.title}}».',
          'Vol Radar bisa dipasang sebagai aplikasi di ponsel atau komputer dan menampilkan snapshot terakhir saat offline. Setiap tampilan bisa dibagikan sebagai gambar.',
        ],
      },
    ],
    faqTitle: 'Tanya jawab',
    faq: [
      {
        q: 'Apa itu grafik gelembung kripto?',
        a: 'Peta pasar tempat setiap koin digambarkan sebagai lingkaran: ukurannya menunjukkan seberapa besar koin itu, warnanya menunjukkan apakah harganya naik atau turun. Seluruh pasar terbaca sekilas tanpa perlu menelusuri tabel.',
      },
      {
        q: 'Apa itu perputaran Vol/MCap?',
        a: 'Volume perdagangan 24 jam dibagi kapitalisasi pasar. Beberapa persen itu wajar untuk koin besar; di atas 25% koin berpindah tangan dengan sangat cepat, sering kali bersamaan dengan berita, listing, atau spekulasi.',
      },
      {
        q: 'Bagaimana cara menemukan koin dengan volume tak wajar?',
        a: 'Buka tampilan «{{view.quadrant}}» dan lihat bagian atasnya, atau pilih filter «{{preset.hot}}». Koin di atas garis putus-putus HOT diperdagangkan lebih dari seperempat kapitalisasi pasarnya setiap hari.',
      },
      { q: 'Apakah Vol Radar gratis?', a: 'Ya. Tanpa iklan, tanpa daftar akun, dan tanpa kunci API.' },
      {
        q: 'Apakah ini saran keuangan?',
        a: 'Bukan. Vol Radar memvisualisasikan data pasar publik. Volume tinggi atau pergerakan tajam adalah alasan untuk melihat lebih dekat, bukan sinyal untuk membeli atau menjual.',
      },
    ],
    cta: 'Buka radar',
    disclaimer: 'Data pasar: CoinGecko, CoinPaprika, Binance. Bukan saran keuangan.',
  },

  ja: {
    title: '暗号資産バブルチャートと出来高マトリクスの見方 — Vol Radar ガイド',
    description: 'バブルの大きさと色の意味、価格 × 出来高マトリクスで出来高の異常を見つける方法、HOT マークとは何か、データの出どころを解説します。',
    h1: 'Vol Radar の見方：暗号資産バブルと出来高の異常',
    lead: 'Vol Radar は時価総額上位 300 の暗号資産を、ライブのバブルと価格 × 出来高マトリクスで表示します。異常な出来高や価格の急変が数秒でわかります。無料・広告なし・登録不要です。',
    sections: [
      {
        h: '暗号資産バブル',
        p: [
          'バブル 1 つが 1 銘柄です。大きさは初期設定では時価総額を表し、24h 出来高、騰落率、Vol/MCap 回転率、順位にも切り替えられます。色は選んだ期間の価格変化を表します。緑は上昇、赤は下落で、色が明るいほど値動きが大きいことを示します。',
          'タブで期間を切り替えます：15 分・30 分、1・6・12・24 時間、7・14・30 日、1 年。タブの編集や追加、バブルのドラッグ、ピンチやマウスホイールでのズームができ、バブルをタップすると銘柄の詳細と価格チャートが開きます。',
        ],
      },
      {
        h: '価格 × 出来高マトリクス',
        p: [
          '「{{view.quadrant}}」表示では、各銘柄を 2 つの数値で配置します。横軸は期間中の騰落率（左から右）、縦軸は Vol/MCap 回転率、つまり 24h の売買代金を時価総額で割った値（下から上）です。',
          '右上は「{{quad.tr}}」、左上は「{{quad.tl}}」、右下は「{{quad.br}}」、左下は「{{quad.bl}}」。上部の中央にある銘柄は、価格がほとんど動かないまま活発に売買されています。これが「{{quad.top}}」です。',
        ],
      },
      {
        h: 'HOT マークとフィルター',
        p: [
          '24h 出来高が時価総額の 25% を超えた銘柄、または 1 時間で価格が 4% 以上動いた銘柄には HOT マークが付きます。',
          'フィルターで「{{preset.hot}}」「{{preset.trending}}」「{{preset.gainers}}」「{{preset.losers}}」「{{preset.ai}}」「{{preset.meme}}」「{{preset.quantum}}」「{{preset.l1}}」、または自分の「{{preset.watchlist}}」に絞り込めます。ステーブルコインは非表示にできます。',
        ],
      },
      {
        h: 'データと更新',
        p: [
          '価格・時価総額・出来高は CoinGecko から取得し、予備として CoinPaprika を使います。短い期間（15m、30m、6h、12h）は CoinPaprika と Binance のデータです。Binance で取引されている銘柄の価格はリアルタイムで、それ以外は毎分更新されます。',
          '銘柄が 5 分以内に 2% 上がるとバブルが弾けて花火になり、下がると静かな波が広がります。「{{air}}」モードではボタンが隠れ、フィルターと期間が自動で切り替わります。エフェクト、音、色は「{{set.title}}」で設定できます。',
          'Vol Radar はスマートフォンやパソコンにアプリとしてインストールでき、オフラインでも最後のスナップショットを表示します。どの表示も画像として共有できます。',
        ],
      },
    ],
    faqTitle: 'よくある質問',
    faq: [
      {
        q: '暗号資産バブルチャートとは？',
        a: '銘柄をひとつずつ円で表した市場マップです。大きさは銘柄の規模、色は価格が上がっているか下がっているかを示します。表を一行ずつ追わなくても、市場全体をひと目で把握できます。',
      },
      {
        q: 'Vol/MCap 回転率とは？',
        a: '24h の売買代金を時価総額で割った値です。大型銘柄なら数パーセントが普通で、25% を超えると異例の速さで売買されており、ニュースや上場、投機を伴うことがよくあります。',
      },
      {
        q: '出来高が異常な銘柄はどう探す？',
        a: '「{{view.quadrant}}」表示を開いて上の方を見るか、「{{preset.hot}}」フィルターを選びます。破線の HOT ラインより上の銘柄は、1 日に時価総額の 4 分の 1 以上が売買されています。',
      },
      { q: 'Vol Radar は無料ですか？', a: 'はい。広告なし、登録不要、API キーも不要です。' },
      {
        q: '投資助言ですか？',
        a: 'いいえ。Vol Radar は公開されている市場データを可視化するツールです。出来高の急増や急な値動きは詳しく見るきっかけであり、売買のシグナルではありません。',
      },
    ],
    cta: 'レーダーを開く',
    disclaimer: '市場データ：CoinGecko、CoinPaprika、Binance。投資助言ではありません。',
  },

  ko: {
    title: '암호화폐 버블 차트와 거래량 매트릭스 보는 법 — Vol Radar 가이드',
    description: '버블의 크기와 색이 뜻하는 것, 가격 × 거래량 매트릭스로 거래량 이상 신호를 찾는 방법, HOT 표시의 의미와 데이터 출처를 설명합니다.',
    h1: 'Vol Radar 보는 법: 암호화폐 버블과 거래량 이상 신호',
    lead: 'Vol Radar는 시가총액 상위 300개 암호화폐를 실시간 버블과 가격 × 거래량 매트릭스로 보여 줍니다. 비정상적인 거래량과 급격한 가격 변동이 몇 초 만에 눈에 들어옵니다. 무료이며 광고와 회원 가입이 없습니다.',
    sections: [
      {
        h: '암호화폐 버블',
        p: [
          '버블 하나가 코인 하나입니다. 크기는 기본적으로 시가총액을 나타내며, 24시간 거래량, 가격 변동률, Vol/MCap 회전율, 순위로 바꿀 수 있습니다. 색은 선택한 기간의 가격 변화를 나타냅니다. 초록은 상승, 빨강은 하락이며 색이 밝을수록 움직임이 큽니다.',
          '탭으로 기간을 바꿉니다: 15분·30분, 1·6·12·24시간, 7·14·30일, 1년. 탭을 편집하거나 직접 추가하고, 버블을 끌어 옮기고, 핀치나 마우스 휠로 확대할 수 있으며, 버블을 누르면 코인 상세 정보와 가격 차트가 열립니다.',
        ],
      },
      {
        h: '가격 × 거래량 매트릭스',
        p: [
          '“{{view.quadrant}}” 보기는 각 코인을 두 숫자로 배치합니다. 가로는 기간 동안의 가격 변동률(왼쪽에서 오른쪽), 세로는 Vol/MCap 회전율, 즉 24시간 거래대금을 시가총액으로 나눈 값(아래에서 위)입니다.',
          '오른쪽 위: “{{quad.tr}}”. 왼쪽 위: “{{quad.tl}}”. 오른쪽 아래: “{{quad.br}}”. 왼쪽 아래: “{{quad.bl}}”. 위쪽 가운데에 있는 코인은 가격이 거의 움직이지 않는데 거래가 활발합니다 — “{{quad.top}}”.',
        ],
      },
      {
        h: 'HOT 표시와 필터',
        p: [
          '24시간 거래량이 시가총액의 25%를 넘거나, 1시간 안에 가격이 4% 이상 움직인 코인에는 HOT 표시가 붙습니다.',
          '필터로 “{{preset.hot}}”, “{{preset.trending}}”, “{{preset.gainers}}”, “{{preset.losers}}”, “{{preset.ai}}”, “{{preset.meme}}”, “{{preset.quantum}}”, “{{preset.l1}}” 또는 나만의 “{{preset.watchlist}}”만 볼 수 있습니다. 스테이블코인은 숨길 수 있습니다.',
        ],
      },
      {
        h: '데이터와 업데이트',
        p: [
          '가격, 시가총액, 거래량은 CoinGecko에서 가져오고 CoinPaprika를 예비로 씁니다. 짧은 기간(15m, 30m, 6h, 12h)은 CoinPaprika와 Binance 데이터입니다. Binance에서 거래되는 코인의 가격은 실시간으로, 나머지는 1분마다 갱신됩니다.',
          '코인이 5분 안에 2% 오르면 버블이 불꽃놀이로 터지고, 떨어지면 조용한 물결이 퍼집니다. “{{air}}” 모드는 버튼을 숨기고 필터와 기간을 스스로 바꿉니다. 효과, 소리, 색상은 “{{set.title}}”에서 설정합니다.',
          'Vol Radar는 휴대폰이나 컴퓨터에 앱처럼 설치할 수 있고, 오프라인에서는 마지막 스냅샷을 보여 줍니다. 어떤 보기든 이미지로 공유할 수 있습니다.',
        ],
      },
    ],
    faqTitle: '자주 묻는 질문',
    faq: [
      {
        q: '암호화폐 버블 차트란?',
        a: '코인 하나하나를 원으로 표시한 시장 지도입니다. 크기는 코인의 규모를, 색은 가격이 오르는지 내리는지를 보여 줍니다. 표를 한 줄씩 읽지 않아도 시장 전체가 한눈에 들어옵니다.',
      },
      {
        q: 'Vol/MCap 회전율이란?',
        a: '24시간 거래대금을 시가총액으로 나눈 값입니다. 대형 코인은 몇 퍼센트가 보통이고, 25%를 넘으면 유난히 빠르게 손바뀜이 일어나는 것으로 뉴스, 상장, 투기와 함께 나타나는 경우가 많습니다.',
      },
      {
        q: '거래량이 비정상적인 코인은 어떻게 찾나요?',
        a: '“{{view.quadrant}}” 보기를 열어 위쪽을 보거나 “{{preset.hot}}” 필터를 고르세요. 점선 HOT 선 위에 있는 코인은 하루에 시가총액의 4분의 1 이상이 거래됩니다.',
      },
      { q: 'Vol Radar는 무료인가요?', a: '네. 광고도, 회원 가입도, API 키도 필요 없습니다.' },
      {
        q: '투자 조언인가요?',
        a: '아닙니다. Vol Radar는 공개된 시장 데이터를 시각화할 뿐입니다. 높은 거래량이나 급격한 움직임은 자세히 살펴볼 이유이지, 매수나 매도 신호가 아닙니다.',
      },
    ],
    cta: '레이더 열기',
    disclaimer: '시장 데이터: CoinGecko, CoinPaprika, Binance. 투자 조언이 아닙니다.',
  },

  ar: {
    title: 'كيف تقرأ فقاعات العملات المشفرة ومصفوفة الحجم — دليل Vol Radar',
    description:
      'ماذا يعني حجم الفقاعة ولونها، وكيف تكشف مصفوفة السعر × الحجم شذوذ حجم التداول، وما علامة HOT، ومن أين تأتي البيانات.',
    h1: 'كيف تقرأ Vol Radar: فقاعات العملات المشفرة وشذوذ الحجم',
    lead: 'يعرض Vol Radar أكبر 300 عملة مشفرة في صورة فقاعات حيّة ومصفوفة السعر × الحجم، فتبرز أحجام التداول غير المعتادة وتحركات الأسعار الحادة خلال ثوانٍ. الخدمة مجانية، بلا إعلانات ولا تحتاج إلى تسجيل.',
    sections: [
      {
        h: 'فقاعات العملات المشفرة',
        p: [
          'كل فقاعة تمثّل عملة. يعبّر حجمها افتراضيًا عن القيمة السوقية، ويمكن جعله يعبّر عن حجم التداول خلال 24 ساعة أو تغيّر السعر أو معدل دوران Vol/MCap أو الترتيب. ويعبّر لونها عن تغيّر السعر خلال المدة المختارة: الأخضر صعود والأحمر هبوط، وكلما كان اللون أسطع كانت الحركة أكبر.',
          'تغيّر التبويبات المدة: 15 و30 دقيقة، و1 و6 و12 و24 ساعة، و7 و14 و30 يومًا، وسنة واحدة. يمكنك تعديل التبويبات وإضافة تبويباتك، وسحب الفقاعات، والتكبير بإصبعين أو بعجلة الفأرة، والنقر على أي فقاعة لفتح العملة مع رسم سعرها.',
        ],
      },
      {
        h: 'مصفوفة السعر × الحجم',
        p: [
          'تضع طريقة العرض «{{view.quadrant}}» كل عملة وفق رقمين: تغيّر السعر خلال المدة (من اليسار إلى اليمين) ومعدل دوران Vol/MCap، أي حجم التداول خلال 24 ساعة مقسومًا على القيمة السوقية (من الأسفل إلى الأعلى).',
          'أعلى اليمين: «{{quad.tr}}». أعلى اليسار: «{{quad.tl}}». أسفل اليمين: «{{quad.br}}». أسفل اليسار: «{{quad.bl}}». العملات في أعلى الوسط يُتداول عليها بكثافة بينما يكاد سعرها لا يتحرك — «{{quad.top}}».',
        ],
      },
      {
        h: 'علامة HOT والفلاتر',
        p: [
          'تحصل العملة على علامة HOT عندما يتجاوز حجم تداولها خلال 24 ساعة نسبة 25% من قيمتها السوقية، أو عندما يتحرك سعرها 4% أو أكثر خلال ساعة.',
          'تحصر الفلاتر العرض في «{{preset.hot}}» أو «{{preset.trending}}» أو «{{preset.gainers}}» أو «{{preset.losers}}» أو «{{preset.ai}}» أو «{{preset.meme}}» أو «{{preset.quantum}}» أو «{{preset.l1}}» أو «{{preset.watchlist}}» الخاصة بك. ويمكن إخفاء العملات المستقرة.',
        ],
      },
      {
        h: 'البيانات والتحديث',
        p: [
          'تأتي الأسعار والقيمة السوقية وحجم التداول من CoinGecko، مع CoinPaprika كمصدر احتياطي؛ أما المدد القصيرة (15m و30m و6h و12h) فمصدرها CoinPaprika وBinance. تُحدَّث أسعار العملات المتداولة على Binance مباشرةً، وبقية البيانات كل دقيقة.',
          'عندما ترتفع عملة بنسبة 2% خلال 5 دقائق تنفجر فقاعتها بألعاب نارية، أما الهبوط فيُطلق موجة هادئة. يُخفي وضع «{{air}}» الأزرار ويبدّل المرشحات والمدد تلقائيًا. تُضبط المؤثرات والصوت والألوان من «{{set.title}}».',
          'يمكن تثبيت Vol Radar كتطبيق على الهاتف أو الكمبيوتر، ويعرض آخر لقطة عند انقطاع الاتصال. ويمكن مشاركة أي عرض كصورة.',
        ],
      },
    ],
    faqTitle: 'أسئلة وأجوبة',
    faq: [
      {
        q: 'ما هو مخطط فقاعات العملات المشفرة؟',
        a: 'خريطة للسوق تظهر فيها كل عملة كدائرة: يدل حجمها على حجم العملة، ويدل لونها على ارتفاع سعرها أو انخفاضه. ترى السوق كلها بنظرة واحدة بدل تصفّح جدول.',
      },
      {
        q: 'ما معدل دوران Vol/MCap؟',
        a: 'حجم التداول خلال 24 ساعة مقسومًا على القيمة السوقية. بضع نقاط مئوية أمر عادي لعملة كبيرة؛ أما فوق 25% فالعملة تنتقل بين الأيدي بسرعة غير معتادة، وغالبًا ما يرافق ذلك أخبار أو إدراج جديد أو مضاربة.',
      },
      {
        q: 'كيف أجد العملات ذات الحجم غير الطبيعي؟',
        a: 'افتح طريقة العرض «{{view.quadrant}}» وانظر إلى جزئها العلوي، أو اختر فلتر «{{preset.hot}}». العملات فوق خط HOT المتقطع يُتداول منها يوميًا أكثر من ربع قيمتها السوقية.',
      },
      { q: 'هل Vol Radar مجاني؟', a: 'نعم. بلا إعلانات ولا تسجيل ولا مفاتيح API.' },
      {
        q: 'هل هذه نصيحة مالية؟',
        a: 'لا. يعرض Vol Radar بيانات السوق العامة بشكل مرئي. الحجم المرتفع أو الحركة الحادة سبب للتمعّن، وليس إشارة للشراء أو البيع.',
      },
    ],
    cta: 'افتح الرادار',
    disclaimer: 'بيانات السوق: CoinGecko وCoinPaprika وBinance. ليست نصيحة مالية.',
  },
};
