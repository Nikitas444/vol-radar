/**
 * Text of the guide page (/guide/, /ru/guide/ …) and of the static shell on the home page.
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
  /** link from the home page to the guide */
  guideLink: string;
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
          'Filters narrow the field to «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.l1}}» or your own «{{preset.watchlist}}». Stablecoins can be hidden.',
        ],
      },
      {
        h: 'Data and updates',
        p: [
          'Prices, market cap and volume come from CoinGecko, with CoinPaprika as a backup; short periods (15m, 30m, 6h, 12h) come from CoinPaprika and Binance. Data refreshes every minute.',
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
    guideLink: 'How to read the radar',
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
          'Los filtros reducen el campo a «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.l1}}» o tu propia «{{preset.watchlist}}». Las stablecoins se pueden ocultar.',
        ],
      },
      {
        h: 'Datos y actualizaciones',
        p: [
          'Los precios, la capitalización y el volumen vienen de CoinGecko, con CoinPaprika como respaldo; los periodos cortos (15m, 30m, 6h, 12h) vienen de CoinPaprika y Binance. Los datos se actualizan cada minuto.',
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
    guideLink: 'Cómo leer el radar',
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
          'Os filtros reduzem o campo a «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.l1}}» ou à sua própria «{{preset.watchlist}}». As stablecoins podem ser ocultadas.',
        ],
      },
      {
        h: 'Dados e atualizações',
        p: [
          'Preços, capitalização e volume vêm da CoinGecko, com a CoinPaprika como reserva; os períodos curtos (15m, 30m, 6h, 12h) vêm da CoinPaprika e da Binance. Os dados são atualizados a cada minuto.',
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
    guideLink: 'Como ler o radar',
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
          'Les filtres réduisent le champ à «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.l1}}» ou à votre propre «{{preset.watchlist}}». Les stablecoins peuvent être masqués.',
        ],
      },
      {
        h: 'Données et mises à jour',
        p: [
          'Les prix, la capitalisation et le volume viennent de CoinGecko, avec CoinPaprika en secours ; les périodes courtes (15m, 30m, 6h, 12h) viennent de CoinPaprika et de Binance. Les données sont actualisées chaque minute.',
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
    guideLink: 'Comment lire le radar',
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
          'Filter begrenzen das Feld auf «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.l1}}» oder deine eigene «{{preset.watchlist}}». Stablecoins lassen sich ausblenden.',
        ],
      },
      {
        h: 'Daten und Aktualisierung',
        p: [
          'Kurse, Marktkapitalisierung und Volumen stammen von CoinGecko, CoinPaprika dient als Reserve; kurze Zeiträume (15m, 30m, 6h, 12h) kommen von CoinPaprika und Binance. Die Daten werden jede Minute aktualisiert.',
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
    guideLink: 'So liest du das Radar',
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
          'Фильтры оставляют на поле только «{{preset.hot}}», «{{preset.trending}}», «{{preset.gainers}}», «{{preset.losers}}», «{{preset.ai}}», «{{preset.meme}}», «{{preset.l1}}» или ваш собственный список «{{preset.watchlist}}». Стейблкоины можно скрыть.',
        ],
      },
      {
        h: 'Данные и обновление',
        p: [
          'Цены, капитализация и объём приходят из CoinGecko, запасной источник — CoinPaprika; короткие периоды (15m, 30m, 6h, 12h) берутся из CoinPaprika и Binance. Данные обновляются каждую минуту.',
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
    guideLink: 'Как читать радар',
    disclaimer: 'Рыночные данные: CoinGecko, CoinPaprika, Binance. Не является финансовой рекомендацией.',
  },
};
