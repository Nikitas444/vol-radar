/**
 * Text of the page about quantum-resistant coins (/quantum-resistant-coins/ and its twelve translations).
 * The coins themselves come from src/lib/quantum.ts. `{{live}}` is the list of coins that are live,
 * `{{key}}` the interface translation of that key, as in the guide.
 */
import type { Lang } from '../src/i18n';

export interface QuantumCopy {
  title: string;
  description: string;
  h1: string;
  lead: string;
  why: { h: string; p: string[] };
  /** table heads: signature scheme, on mainnet since, plan for mainnet */
  signature: string;
  since: string;
  plan: string;
  limits: { h: string; p: string[] };
  faq: { q: string; a: string }[];
  /** button to the filter in the app */
  cta: string;
}

export const QUANTUM_COPY: Record<Lang, QuantumCopy> = {
  en: {
    title: 'Quantum-resistant crypto: list of coins and their status — Vol Radar',
    description: 'Which top-300 coins already have post-quantum signatures on mainnet and which are still testing them: signature scheme, launch date and a source for each.',
    h1: 'Quantum-resistant cryptocurrencies: who is ready and who is testing',
    lead: 'Coins from the top 300 by market cap where post-quantum signatures already work or run in a test network. Plans and promises do not count, and every coin has a source.',
    why: {
      h: 'Why coins need post-quantum signatures',
      p: [
        'Most blockchains prove who owns a coin with elliptic-curve signatures (ECDSA, Ed25519). A powerful enough quantum computer could work out the private key from a public key and sign a transfer for the owner. No such machine exists today, but changing a blockchain takes years, so networks are starting now.',
        'Post-quantum signatures rest on other mathematics: lattices (ML-DSA, Falcon) or hash functions (SLH-DSA, XMSS).',
      ],
    },
    signature: 'Signature',
    since: 'On mainnet since',
    plan: 'Mainnet plan',
    limits: {
      h: 'What the status does not mean',
      p: [
        'No network here is fully quantum-proof yet: block production, bridges and old keys are separate work. Almost everywhere the protection is opt-in: until the owner switches to a new key or moves the coins to a new address, they stay under the old signature.',
        'The list is checked by hand and changes quickly. Before you act on it, open the source and the documentation of your wallet.',
      ],
    },
    faq: [
      { q: 'Which cryptocurrencies are quantum-resistant today?', a: 'In the top 300, post-quantum signatures already work on the mainnet of these coins: {{live}}. In most of them the owner has to switch the protection on.' },
      { q: 'Is Bitcoin quantum-resistant?', a: 'No. Bitcoin has proposals such as BIP-360, but post-quantum signatures do not work in the network yet, so it is not in this list.' },
      { q: 'What are ML-DSA, SLH-DSA and Falcon?', a: 'Digital signature schemes designed to withstand quantum computers. ML-DSA and SLH-DSA are the US NIST standards FIPS 204 and FIPS 205; Falcon was also selected by NIST and has smaller signatures.' },
      { q: 'Does a post-quantum signature make a coin a good investment?', a: 'No. It is a technical property, not a price forecast. This page is not financial advice.' },
    ],
    cta: 'See these coins on the radar',
  },

  es: {
    title: 'Criptomonedas resistentes a la computación cuántica: lista — Vol Radar',
    description: 'Qué monedas del top 300 ya tienen firmas poscuánticas en la red principal y cuáles las están probando: tipo de firma, fecha de lanzamiento y fuente de cada una.',
    h1: 'Criptomonedas resistentes a la computación cuántica: cuáles están listas y cuáles en pruebas',
    lead: 'Monedas del top 300 por capitalización donde las firmas poscuánticas ya funcionan o se prueban en una red de test. Los planes y las promesas no cuentan, y cada moneda tiene su fuente.',
    why: {
      h: 'Por qué las monedas necesitan firmas poscuánticas',
      p: [
        'La mayoría de las blockchains demuestran quién es el dueño de una moneda con firmas de curva elíptica (ECDSA, Ed25519). Un ordenador cuántico lo bastante potente podría deducir la clave privada a partir de la pública y firmar una transferencia en lugar del dueño. Hoy no existe una máquina así, pero cambiar una blockchain lleva años, por eso las redes empiezan ya.',
        'Las firmas poscuánticas se basan en otras matemáticas: retículos (ML-DSA, Falcon) o funciones hash (SLH-DSA, XMSS).',
      ],
    },
    signature: 'Firma',
    since: 'En la red principal desde',
    plan: 'Plan para la red principal',
    limits: {
      h: 'Lo que el estado no significa',
      p: [
        'Ninguna de estas redes está todavía protegida por completo: la producción de bloques, los puentes y las claves antiguas son un trabajo aparte. En casi todas la protección es opcional: hasta que el dueño cambie a una clave nueva o mueva las monedas a una dirección nueva, siguen bajo la firma antigua.',
        'La lista se comprueba a mano y cambia rápido. Antes de tomar decisiones, abre la fuente y la documentación de tu monedero.',
      ],
    },
    faq: [
      { q: '¿Qué criptomonedas son resistentes a la computación cuántica hoy?', a: 'En el top 300, las firmas poscuánticas ya funcionan en la red principal de estas monedas: {{live}}. En la mayoría, el dueño tiene que activar la protección.' },
      { q: '¿Bitcoin es resistente a la computación cuántica?', a: 'No. Bitcoin tiene propuestas como BIP-360, pero las firmas poscuánticas todavía no funcionan en la red, por eso no está en esta lista.' },
      { q: '¿Qué son ML-DSA, SLH-DSA y Falcon?', a: 'Esquemas de firma digital diseñados para resistir a los ordenadores cuánticos. ML-DSA y SLH-DSA son los estándares FIPS 204 y FIPS 205 del NIST de EE. UU.; Falcon también fue seleccionado por el NIST y tiene firmas más pequeñas.' },
      { q: '¿Una firma poscuántica convierte a una moneda en buena inversión?', a: 'No. Es una propiedad técnica, no una previsión de precio. Esta página no es asesoramiento financiero.' },
    ],
    cta: 'Ver estas monedas en el radar',
  },

  pt: {
    title: 'Criptomoedas resistentes à computação quântica: lista — Vol Radar',
    description: 'Quais moedas do top 300 já têm assinaturas pós-quânticas na rede principal e quais ainda estão testando: tipo de assinatura, data de lançamento e fonte de cada uma.',
    h1: 'Criptomoedas resistentes à computação quântica: quais estão prontas e quais em teste',
    lead: 'Moedas do top 300 por capitalização em que as assinaturas pós-quânticas já funcionam ou rodam em uma rede de teste. Planos e promessas não contam, e cada moeda tem sua fonte.',
    why: {
      h: 'Por que as moedas precisam de assinaturas pós-quânticas',
      p: [
        'A maioria das blockchains prova quem é o dono de uma moeda com assinaturas de curva elíptica (ECDSA, Ed25519). Um computador quântico potente o bastante poderia descobrir a chave privada a partir da pública e assinar uma transferência no lugar do dono. Essa máquina ainda não existe, mas mudar uma blockchain leva anos, por isso as redes começam agora.',
        'As assinaturas pós-quânticas se apoiam em outra matemática: reticulados (ML-DSA, Falcon) ou funções hash (SLH-DSA, XMSS).',
      ],
    },
    signature: 'Assinatura',
    since: 'Na rede principal desde',
    plan: 'Plano para a rede principal',
    limits: {
      h: 'O que o status não significa',
      p: [
        'Nenhuma destas redes está totalmente protegida ainda: a produção de blocos, as pontes e as chaves antigas são um trabalho à parte. Em quase todas a proteção é opcional: até o dono trocar para uma chave nova ou mover as moedas para um endereço novo, elas continuam sob a assinatura antiga.',
        'A lista é conferida à mão e muda rápido. Antes de agir, abra a fonte e a documentação da sua carteira.',
      ],
    },
    faq: [
      { q: 'Quais criptomoedas são resistentes à computação quântica hoje?', a: 'No top 300, as assinaturas pós-quânticas já funcionam na rede principal destas moedas: {{live}}. Na maioria delas, o dono precisa ativar a proteção.' },
      { q: 'O Bitcoin é resistente à computação quântica?', a: 'Não. O Bitcoin tem propostas como a BIP-360, mas as assinaturas pós-quânticas ainda não funcionam na rede, por isso ele não está nesta lista.' },
      { q: 'O que são ML-DSA, SLH-DSA e Falcon?', a: 'Esquemas de assinatura digital criados para resistir a computadores quânticos. ML-DSA e SLH-DSA são os padrões FIPS 204 e FIPS 205 do NIST dos EUA; o Falcon também foi selecionado pelo NIST e tem assinaturas menores.' },
      { q: 'Uma assinatura pós-quântica torna a moeda um bom investimento?', a: 'Não. É uma propriedade técnica, não uma previsão de preço. Esta página não é aconselhamento financeiro.' },
    ],
    cta: 'Ver estas moedas no radar',
  },

  fr: {
    title: 'Cryptos résistantes au quantique : liste et statut — Vol Radar',
    description: 'Quelles cryptos du top 300 ont déjà des signatures post-quantiques sur le réseau principal et lesquelles les testent : type de signature, date et source pour chacune.',
    h1: 'Cryptomonnaies résistantes au quantique : lesquelles sont prêtes, lesquelles sont en test',
    lead: 'Les cryptos du top 300 par capitalisation où les signatures post-quantiques fonctionnent déjà ou tournent sur un réseau de test. Les plans et les promesses ne comptent pas, et chaque crypto a sa source.',
    why: {
      h: 'Pourquoi les cryptos ont besoin de signatures post-quantiques',
      p: [
        'La plupart des blockchains prouvent à qui appartient une crypto avec des signatures à courbes elliptiques (ECDSA, Ed25519). Un ordinateur quantique assez puissant pourrait retrouver la clé privée à partir de la clé publique et signer un transfert à la place du propriétaire. Une telle machine n’existe pas aujourd’hui, mais modifier une blockchain prend des années : les réseaux s’y mettent donc dès maintenant.',
        'Les signatures post-quantiques reposent sur d’autres mathématiques : les réseaux euclidiens (ML-DSA, Falcon) ou les fonctions de hachage (SLH-DSA, XMSS).',
      ],
    },
    signature: 'Signature',
    since: 'Sur le réseau principal depuis',
    plan: 'Objectif réseau principal',
    limits: {
      h: 'Ce que le statut ne dit pas',
      p: [
        'Aucun de ces réseaux n’est encore entièrement protégé : la production des blocs, les ponts et les anciennes clés sont des chantiers à part. Presque partout, la protection est facultative : tant que le propriétaire n’est pas passé à une nouvelle clé ou n’a pas déplacé ses fonds vers une nouvelle adresse, ils restent sous l’ancienne signature.',
        'La liste est vérifiée à la main et évolue vite. Avant d’agir, ouvrez la source et la documentation de votre portefeuille.',
      ],
    },
    faq: [
      { q: 'Quelles cryptomonnaies résistent au quantique aujourd’hui ?', a: 'Dans le top 300, les signatures post-quantiques fonctionnent déjà sur le réseau principal de ces cryptos : {{live}}. Pour la plupart, c’est au propriétaire d’activer la protection.' },
      { q: 'Bitcoin résiste-t-il au quantique ?', a: 'Non. Bitcoin a des propositions comme BIP-360, mais les signatures post-quantiques ne fonctionnent pas encore sur le réseau : il n’est donc pas dans cette liste.' },
      { q: 'Que sont ML-DSA, SLH-DSA et Falcon ?', a: 'Des schémas de signature numérique conçus pour résister aux ordinateurs quantiques. ML-DSA et SLH-DSA sont les normes FIPS 204 et FIPS 205 du NIST américain ; Falcon a aussi été retenu par le NIST et ses signatures sont plus petites.' },
      { q: 'Une signature post-quantique fait-elle d’une crypto un bon investissement ?', a: 'Non. C’est une propriété technique, pas une prévision de prix. Cette page n’est pas un conseil financier.' },
    ],
    cta: 'Voir ces cryptos sur le radar',
  },

  de: {
    title: 'Quantensichere Kryptowährungen: Liste und Status — Vol Radar',
    description: 'Welche Coins der Top 300 schon Post-Quanten-Signaturen im Mainnet haben und welche noch testen: Signaturverfahren, Startdatum und Quelle zu jedem Coin.',
    h1: 'Quantensichere Kryptowährungen: wer bereit ist und wer noch testet',
    lead: 'Coins aus den Top 300 nach Marktkapitalisierung, bei denen Post-Quanten-Signaturen schon funktionieren oder in einem Testnetz laufen. Pläne und Versprechen zählen nicht, und zu jedem Coin gibt es eine Quelle.',
    why: {
      h: 'Warum Coins Post-Quanten-Signaturen brauchen',
      p: [
        'Die meisten Blockchains belegen mit Signaturen auf elliptischen Kurven (ECDSA, Ed25519), wem ein Coin gehört. Ein ausreichend starker Quantencomputer könnte aus dem öffentlichen Schlüssel den privaten berechnen und anstelle des Besitzers eine Überweisung signieren. So eine Maschine gibt es heute nicht, aber der Umbau einer Blockchain dauert Jahre, deshalb fangen die Netzwerke jetzt an.',
        'Post-Quanten-Signaturen beruhen auf anderer Mathematik: auf Gittern (ML-DSA, Falcon) oder auf Hashfunktionen (SLH-DSA, XMSS).',
      ],
    },
    signature: 'Signatur',
    since: 'Im Mainnet seit',
    plan: 'Plan fürs Mainnet',
    limits: {
      h: 'Was der Status nicht bedeutet',
      p: [
        'Keines dieser Netzwerke ist schon vollständig quantensicher: Blockproduktion, Bridges und alte Schlüssel sind eigene Baustellen. Fast überall ist der Schutz freiwillig: Bis der Besitzer auf einen neuen Schlüssel wechselt oder die Coins an eine neue Adresse sendet, bleiben sie unter der alten Signatur.',
        'Die Liste wird von Hand geprüft und ändert sich schnell. Öffne die Quelle und die Dokumentation deiner Wallet, bevor du danach handelst.',
      ],
    },
    faq: [
      { q: 'Welche Kryptowährungen sind heute quantensicher?', a: 'In den Top 300 funktionieren Post-Quanten-Signaturen bereits im Mainnet dieser Coins: {{live}}. Bei den meisten muss der Besitzer den Schutz selbst einschalten.' },
      { q: 'Ist Bitcoin quantensicher?', a: 'Nein. Für Bitcoin gibt es Vorschläge wie BIP-360, aber im Netzwerk funktionieren Post-Quanten-Signaturen noch nicht. Deshalb steht Bitcoin nicht in dieser Liste.' },
      { q: 'Was sind ML-DSA, SLH-DSA und Falcon?', a: 'Digitale Signaturverfahren, die Quantencomputern standhalten sollen. ML-DSA und SLH-DSA sind die Standards FIPS 204 und FIPS 205 des US-amerikanischen NIST; Falcon wurde ebenfalls vom NIST ausgewählt und hat kleinere Signaturen.' },
      { q: 'Macht eine Post-Quanten-Signatur einen Coin zu einer guten Anlage?', a: 'Nein. Sie ist eine technische Eigenschaft, keine Kursprognose. Diese Seite ist keine Anlageberatung.' },
    ],
    cta: 'Diese Coins auf dem Radar ansehen',
  },

  ru: {
    title: 'Квантовоустойчивые криптовалюты: список и статус — Vol Radar',
    description: 'У каких монет из топ-300 постквантовая подпись уже работает в основной сети, а какие её ещё тестируют: вид подписи, дата запуска и источник по каждой.',
    h1: 'Квантовоустойчивые криптовалюты: кто готов, а кто тестирует',
    lead: 'Монеты из топ-300 по капитализации, у которых постквантовые подписи уже работают или запущены в тестовой сети. Планы и обещания не считаются, у каждой монеты есть источник.',
    why: {
      h: 'Зачем монетам постквантовые подписи',
      p: [
        'Большинство блокчейнов подтверждает владельца монет подписью на эллиптических кривых (ECDSA, Ed25519). Достаточно мощный квантовый компьютер сможет вычислить закрытый ключ по открытому и подписать перевод вместо владельца. Сегодня таких машин нет, но перестройка блокчейна занимает годы, поэтому сети начинают уже сейчас.',
        'Постквантовые подписи построены на другой математике: на решётках (ML-DSA, Falcon) или на хеш-функциях (SLH-DSA, XMSS).',
      ],
    },
    signature: 'Подпись',
    since: 'Запуск в основной сети',
    plan: 'План запуска',
    limits: {
      h: 'Чего статус не означает',
      p: [
        'Ни одна из этих сетей пока не защищена полностью: выпуск блоков, мосты и старые ключи — отдельная работа. Почти везде защита включается по желанию: пока владелец не перешёл на новый ключ или не перевёл монеты на новый адрес, они остаются под старой подписью.',
        'Список проверяется вручную и быстро меняется. Прежде чем что-то делать, откройте источник и документацию своего кошелька.',
      ],
    },
    faq: [
      { q: 'Какие криптовалюты уже квантовоустойчивы?', a: 'В топ-300 постквантовые подписи уже работают в основной сети у этих монет: {{live}}. У большинства из них защиту должен включить сам владелец.' },
      { q: 'Биткоин устойчив к квантовым компьютерам?', a: 'Нет. Для биткоина есть предложения, например BIP-360, но в самой сети постквантовые подписи пока не работают, поэтому его нет в списке.' },
      { q: 'Что такое ML-DSA, SLH-DSA и Falcon?', a: 'Схемы цифровой подписи, рассчитанные на защиту от квантовых компьютеров. ML-DSA и SLH-DSA — стандарты FIPS 204 и FIPS 205 американского института NIST; Falcon тоже отобран NIST, его подписи короче.' },
      { q: 'Делает ли постквантовая подпись монету хорошей инвестицией?', a: 'Нет. Это техническое свойство, а не прогноз цены. Страница не является финансовой рекомендацией.' },
    ],
    cta: 'Посмотреть эти монеты на радаре',
  },

  hi: {
    title: 'क्वांटम-रेज़िस्टेंट क्रिप्टो: कॉइन की सूची और स्थिति — Vol Radar',
    description: 'टॉप 300 के किन कॉइन में पोस्ट-क्वांटम सिग्नेचर मेननेट पर चल रहे हैं और कौन अभी टेस्ट कर रहे हैं: सिग्नेचर का प्रकार, लॉन्च की तारीख और हर कॉइन का स्रोत।',
    h1: 'क्वांटम-रेज़िस्टेंट क्रिप्टोकरेंसी: कौन तैयार है और कौन टेस्ट कर रहा है',
    lead: 'मार्केट कैप के हिसाब से टॉप 300 के वे कॉइन जिनमें पोस्ट-क्वांटम सिग्नेचर पहले से काम कर रहे हैं या टेस्ट नेटवर्क पर चल रहे हैं। योजनाएँ और वादे नहीं गिने जाते, और हर कॉइन का स्रोत दिया गया है।',
    why: {
      h: 'कॉइन को पोस्ट-क्वांटम सिग्नेचर क्यों चाहिए',
      p: [
        'ज़्यादातर ब्लॉकचेन एलिप्टिक-कर्व सिग्नेचर (ECDSA, Ed25519) से साबित करते हैं कि कॉइन किसका है। काफ़ी ताकतवर क्वांटम कंप्यूटर पब्लिक की से प्राइवेट की निकालकर मालिक की जगह ट्रांसफ़र साइन कर सकता है। आज ऐसी कोई मशीन नहीं है, लेकिन ब्लॉकचेन बदलने में सालों लगते हैं, इसलिए नेटवर्क अभी से शुरुआत कर रहे हैं।',
        'पोस्ट-क्वांटम सिग्नेचर अलग गणित पर टिके हैं: लैटिस (ML-DSA, Falcon) या हैश फ़ंक्शन (SLH-DSA, XMSS)।',
      ],
    },
    signature: 'सिग्नेचर',
    since: 'मेननेट पर कब से',
    plan: 'मेननेट की योजना',
    limits: {
      h: 'इस स्थिति का मतलब क्या नहीं है',
      p: [
        'इनमें से कोई भी नेटवर्क अभी पूरी तरह क्वांटम-सुरक्षित नहीं है: ब्लॉक बनाना, ब्रिज और पुरानी कीज़ अलग काम हैं। लगभग हर जगह सुरक्षा वैकल्पिक है: जब तक मालिक नई की पर नहीं जाता या कॉइन नए पते पर नहीं भेजता, वे पुराने सिग्नेचर के तहत ही रहते हैं।',
        'सूची हाथ से जाँची जाती है और तेज़ी से बदलती है। कोई कदम उठाने से पहले स्रोत और अपने वॉलेट के दस्तावेज़ देखें।',
      ],
    },
    faq: [
      { q: 'आज कौन-सी क्रिप्टोकरेंसी क्वांटम-रेज़िस्टेंट हैं?', a: 'टॉप 300 में इन कॉइन के मेननेट पर पोस्ट-क्वांटम सिग्नेचर पहले से काम कर रहे हैं: {{live}}। इनमें से ज़्यादातर में सुरक्षा मालिक को खुद चालू करनी होती है।' },
      { q: 'क्या Bitcoin क्वांटम-रेज़िस्टेंट है?', a: 'नहीं। Bitcoin के लिए BIP-360 जैसे प्रस्ताव हैं, लेकिन नेटवर्क में पोस्ट-क्वांटम सिग्नेचर अभी काम नहीं करते, इसलिए वह इस सूची में नहीं है।' },
      { q: 'ML-DSA, SLH-DSA और Falcon क्या हैं?', a: 'क्वांटम कंप्यूटर का सामना करने के लिए बनी डिजिटल सिग्नेचर स्कीम। ML-DSA और SLH-DSA अमेरिकी NIST के मानक FIPS 204 और FIPS 205 हैं; Falcon को भी NIST ने चुना है और उसके सिग्नेचर छोटे होते हैं।' },
      { q: 'क्या पोस्ट-क्वांटम सिग्नेचर से कॉइन अच्छा निवेश बन जाता है?', a: 'नहीं। यह एक तकनीकी गुण है, कीमत का अनुमान नहीं। यह पेज वित्तीय सलाह नहीं है।' },
    ],
    cta: 'इन कॉइन को रडार पर देखें',
  },

  tr: {
    title: 'Kuantuma dayanıklı kripto paralar: liste ve durum — Vol Radar',
    description: 'İlk 300’deki hangi coinlerde kuantum sonrası imzalar ana ağda çalışıyor, hangileri hâlâ test ediyor: imza türü, başlangıç tarihi ve her biri için kaynak.',
    h1: 'Kuantuma dayanıklı kripto paralar: hangileri hazır, hangileri testte',
    lead: 'Piyasa değerine göre ilk 300’de olup kuantum sonrası imzaların şimdiden çalıştığı ya da bir test ağında denendiği coinler. Planlar ve vaatler sayılmaz; her coinin bir kaynağı vardır.',
    why: {
      h: 'Coinlerin neden kuantum sonrası imzalara ihtiyacı var',
      p: [
        'Çoğu blok zinciri bir coinin kime ait olduğunu eliptik eğri imzalarıyla (ECDSA, Ed25519) kanıtlar. Yeterince güçlü bir kuantum bilgisayar, açık anahtardan özel anahtarı hesaplayıp sahibinin yerine transfer imzalayabilir. Bugün böyle bir makine yok, ama bir blok zincirini değiştirmek yıllar sürer; bu yüzden ağlar şimdiden başlıyor.',
        'Kuantum sonrası imzalar farklı bir matematiğe dayanır: kafesler (ML-DSA, Falcon) veya özet fonksiyonları (SLH-DSA, XMSS).',
      ],
    },
    signature: 'İmza',
    since: 'Ana ağda başlangıç',
    plan: 'Ana ağ planı',
    limits: {
      h: 'Bu durum ne anlama gelmez',
      p: [
        'Bu ağların hiçbiri henüz tamamen kuantum güvenli değil: blok üretimi, köprüler ve eski anahtarlar ayrı işlerdir. Neredeyse her yerde koruma isteğe bağlıdır: sahibi yeni bir anahtara geçene ya da coinleri yeni bir adrese taşıyana kadar coinler eski imzanın altında kalır.',
        'Liste elle kontrol edilir ve hızla değişir. Buna göre hareket etmeden önce kaynağı ve cüzdanınızın belgelerini açın.',
      ],
    },
    faq: [
      { q: 'Bugün hangi kripto paralar kuantuma dayanıklı?', a: 'İlk 300’de kuantum sonrası imzalar şu coinlerin ana ağında şimdiden çalışıyor: {{live}}. Çoğunda korumayı coin sahibinin açması gerekir.' },
      { q: 'Bitcoin kuantuma dayanıklı mı?', a: 'Hayır. Bitcoin için BIP-360 gibi öneriler var, ama kuantum sonrası imzalar ağda henüz çalışmıyor; bu yüzden listede yer almıyor.' },
      { q: 'ML-DSA, SLH-DSA ve Falcon nedir?', a: 'Kuantum bilgisayarlara dayanacak şekilde tasarlanmış dijital imza yöntemleri. ML-DSA ve SLH-DSA, ABD’deki NIST’in FIPS 204 ve FIPS 205 standartlarıdır; Falcon da NIST tarafından seçilmiştir ve imzaları daha küçüktür.' },
      { q: 'Kuantum sonrası imza bir coini iyi bir yatırım yapar mı?', a: 'Hayır. Bu teknik bir özelliktir, fiyat tahmini değildir. Bu sayfa yatırım tavsiyesi değildir.' },
    ],
    cta: 'Bu coinleri radarda gör',
  },

  zh: {
    title: '抗量子加密货币：币种列表与进展 — Vol Radar',
    description: '市值前 300 的币种中，哪些已在主网启用后量子签名，哪些仍在测试：签名方案、上线日期，每个币种都附来源。',
    h1: '抗量子加密货币：哪些已就绪，哪些在测试',
    lead: '市值前 300 中，后量子签名已经可用或正在测试网运行的币种。计划和承诺不算在内，每个币种都附有来源。',
    why: {
      h: '为什么加密货币需要后量子签名',
      p: [
        '大多数区块链用椭圆曲线签名（ECDSA、Ed25519）证明币归谁所有。足够强大的量子计算机可以从公钥推算出私钥，替持有人签署转账。目前还没有这样的机器，但改造一条区块链需要数年时间，所以各个网络现在就开始行动。',
        '后量子签名基于不同的数学原理：格（ML-DSA、Falcon）或哈希函数（SLH-DSA、XMSS）。',
      ],
    },
    signature: '签名',
    since: '主网上线时间',
    plan: '主网计划',
    limits: {
      h: '这个状态不代表什么',
      p: [
        '这里没有任何一个网络已经完全抗量子：出块、跨链桥和旧密钥都需要另行改造。几乎所有网络的保护都是可选的：在持有人换用新密钥或把币转到新地址之前，这些币仍由旧签名保护。',
        '列表由人工核对，变化很快。采取行动之前，请先查看来源和你所用钱包的文档。',
      ],
    },
    faq: [
      { q: '目前哪些加密货币抗量子？', a: '在市值前 300 中，以下币种的主网已支持后量子签名：{{live}}。其中大多数需要持有人自行启用保护。' },
      { q: '比特币抗量子吗？', a: '不抗。比特币有 BIP-360 等提案，但后量子签名尚未在网络中运行，因此不在这份列表里。' },
      { q: 'ML-DSA、SLH-DSA 和 Falcon 是什么？', a: '为抵御量子计算机而设计的数字签名方案。ML-DSA 和 SLH-DSA 是美国 NIST 的标准 FIPS 204 和 FIPS 205；Falcon 同样由 NIST 选定，签名更小。' },
      { q: '有了后量子签名，这个币就值得投资吗？', a: '不一定。这是技术特性，不是价格预测。本页内容不构成投资建议。' },
    ],
    cta: '在雷达上查看这些币种',
  },

  id: {
    title: 'Kripto tahan kuantum: daftar koin dan statusnya — Vol Radar',
    description: 'Koin mana di 300 teratas yang sudah punya tanda tangan pasca-kuantum di mainnet dan mana yang masih menguji: jenis tanda tangan, tanggal rilis, dan sumbernya.',
    h1: 'Mata uang kripto tahan kuantum: mana yang siap, mana yang masih diuji',
    lead: 'Koin dari 300 teratas menurut kapitalisasi pasar yang tanda tangan pasca-kuantumnya sudah berfungsi atau berjalan di jaringan uji. Rencana dan janji tidak dihitung, dan setiap koin punya sumber.',
    why: {
      h: 'Mengapa koin butuh tanda tangan pasca-kuantum',
      p: [
        'Sebagian besar blockchain membuktikan pemilik koin dengan tanda tangan kurva eliptik (ECDSA, Ed25519). Komputer kuantum yang cukup kuat dapat menghitung kunci privat dari kunci publik, lalu menandatangani transfer atas nama pemiliknya. Mesin seperti itu belum ada, tetapi mengubah blockchain butuh bertahun-tahun, jadi jaringan mulai dari sekarang.',
        'Tanda tangan pasca-kuantum bertumpu pada matematika lain: kisi (ML-DSA, Falcon) atau fungsi hash (SLH-DSA, XMSS).',
      ],
    },
    signature: 'Tanda tangan',
    since: 'Di mainnet sejak',
    plan: 'Rencana mainnet',
    limits: {
      h: 'Apa yang tidak dimaksud oleh status ini',
      p: [
        'Belum ada jaringan di sini yang sepenuhnya tahan kuantum: produksi blok, bridge, dan kunci lama adalah pekerjaan tersendiri. Hampir di semua jaringan perlindungan ini opsional: sampai pemilik beralih ke kunci baru atau memindahkan koin ke alamat baru, koin tetap memakai tanda tangan lama.',
        'Daftar ini diperiksa secara manual dan cepat berubah. Sebelum bertindak, buka sumbernya dan dokumentasi dompet Anda.',
      ],
    },
    faq: [
      { q: 'Kripto apa saja yang tahan kuantum saat ini?', a: 'Di 300 teratas, tanda tangan pasca-kuantum sudah berfungsi di mainnet koin-koin ini: {{live}}. Pada sebagian besar koin, pemilik harus mengaktifkan perlindungannya sendiri.' },
      { q: 'Apakah Bitcoin tahan kuantum?', a: 'Tidak. Bitcoin punya usulan seperti BIP-360, tetapi tanda tangan pasca-kuantum belum berfungsi di jaringannya, jadi Bitcoin tidak ada di daftar ini.' },
      { q: 'Apa itu ML-DSA, SLH-DSA, dan Falcon?', a: 'Skema tanda tangan digital yang dirancang untuk menahan komputer kuantum. ML-DSA dan SLH-DSA adalah standar FIPS 204 dan FIPS 205 dari NIST Amerika Serikat; Falcon juga dipilih NIST dan tanda tangannya lebih kecil.' },
      { q: 'Apakah tanda tangan pasca-kuantum membuat koin jadi investasi yang bagus?', a: 'Tidak. Ini sifat teknis, bukan perkiraan harga. Halaman ini bukan nasihat keuangan.' },
    ],
    cta: 'Lihat koin-koin ini di radar',
  },

  ja: {
    title: '耐量子暗号資産の一覧と対応状況 — Vol Radar',
    description: '時価総額トップ 300 のうち、耐量子署名がメインネットで使える銘柄とテスト中の銘柄を一覧にしました。署名方式、開始日、出典つき。',
    h1: '耐量子暗号資産：対応済みの銘柄とテスト中の銘柄',
    lead: '時価総額トップ 300 のうち、耐量子署名がすでに使える、またはテストネットで動いている銘柄です。計画や約束だけのものは含めず、すべての銘柄に出典を付けています。',
    why: {
      h: '暗号資産に耐量子署名が必要な理由',
      p: [
        '多くのブロックチェーンは、楕円曲線署名（ECDSA、Ed25519）でコインの持ち主を証明します。十分に強力な量子コンピューターがあれば、公開鍵から秘密鍵を割り出し、持ち主の代わりに送金へ署名できてしまいます。そのような機械はまだありませんが、ブロックチェーンの変更には何年もかかるため、各ネットワークは今から準備を始めています。',
        '耐量子署名は別の数学に基づきます。格子（ML-DSA、Falcon）やハッシュ関数（SLH-DSA、XMSS）です。',
      ],
    },
    signature: '署名方式',
    since: 'メインネット開始',
    plan: 'メインネット予定',
    limits: {
      h: 'この状況が意味しないこと',
      p: [
        '完全に量子安全なネットワークは、ここにはまだありません。ブロック生成、ブリッジ、古い鍵への対応は別の作業です。ほとんどの銘柄で保護は任意です。持ち主が新しい鍵に切り替えるか、新しいアドレスへ移すまで、コインは従来の署名のままです。',
        '一覧は手作業で確認しており、状況はすぐに変わります。行動する前に、出典とお使いのウォレットの説明を確認してください。',
      ],
    },
    faq: [
      { q: '現在、量子耐性のある暗号資産はどれですか？', a: 'トップ 300 では、次の銘柄のメインネットで耐量子署名がすでに使えます：{{live}}。多くの銘柄では、持ち主が自分で保護を有効にする必要があります。' },
      { q: 'ビットコインに量子耐性はありますか？', a: 'いいえ。BIP-360 などの提案はありますが、耐量子署名はネットワーク上でまだ使えないため、この一覧には含めていません。' },
      { q: 'ML-DSA、SLH-DSA、Falcon とは何ですか？', a: '量子コンピューターに耐えるよう設計されたデジタル署名方式です。ML-DSA と SLH-DSA は米国 NIST の標準 FIPS 204 と FIPS 205 です。Falcon も NIST に選ばれた方式で、署名がより小さくなります。' },
      { q: '耐量子署名があれば良い投資先になりますか？', a: 'いいえ。技術的な性質であり、価格の予測ではありません。このページは投資助言ではありません。' },
    ],
    cta: 'これらの銘柄をレーダーで見る',
  },

  ko: {
    title: '양자 내성 암호화폐: 코인 목록과 현황 — Vol Radar',
    description: '시가총액 상위 300개 코인 중 양자 내성 서명이 메인넷에서 작동하는 코인과 아직 테스트 중인 코인. 서명 방식, 시작일, 코인별 출처를 정리했습니다.',
    h1: '양자 내성 암호화폐: 준비된 코인과 테스트 중인 코인',
    lead: '시가총액 상위 300개 가운데 양자 내성 서명이 이미 작동하거나 테스트 네트워크에서 돌아가는 코인입니다. 계획과 약속은 포함하지 않으며, 모든 코인에 출처가 있습니다.',
    why: {
      h: '코인에 양자 내성 서명이 필요한 이유',
      p: [
        '대부분의 블록체인은 타원곡선 서명(ECDSA, Ed25519)으로 코인의 주인을 증명합니다. 충분히 강력한 양자 컴퓨터는 공개 키에서 개인 키를 알아내 주인 대신 송금에 서명할 수 있습니다. 그런 기계는 아직 없지만 블록체인을 바꾸는 데는 여러 해가 걸리므로 네트워크들은 지금부터 준비하고 있습니다.',
        '양자 내성 서명은 다른 수학에 기반합니다. 격자(ML-DSA, Falcon) 또는 해시 함수(SLH-DSA, XMSS)입니다.',
      ],
    },
    signature: '서명 방식',
    since: '메인넷 시작',
    plan: '메인넷 계획',
    limits: {
      h: '이 상태가 의미하지 않는 것',
      p: [
        '여기 있는 네트워크 중 완전히 양자 안전한 곳은 아직 없습니다. 블록 생성, 브리지, 오래된 키는 별도의 작업입니다. 거의 모든 곳에서 보호는 선택 사항입니다. 주인이 새 키로 바꾸거나 코인을 새 주소로 옮기기 전까지는 기존 서명으로 보호됩니다.',
        '목록은 직접 확인하며 빠르게 바뀝니다. 결정을 내리기 전에 출처와 사용하는 지갑의 문서를 확인하세요.',
      ],
    },
    faq: [
      { q: '현재 양자 내성을 갖춘 암호화폐는 무엇인가요?', a: '상위 300개 중 다음 코인의 메인넷에서 양자 내성 서명이 이미 작동합니다: {{live}}. 대부분은 주인이 직접 보호 기능을 켜야 합니다.' },
      { q: '비트코인은 양자 내성이 있나요?', a: '아니요. BIP-360 같은 제안은 있지만 네트워크에서 양자 내성 서명이 아직 작동하지 않아 이 목록에 없습니다.' },
      { q: 'ML-DSA, SLH-DSA, Falcon은 무엇인가요?', a: '양자 컴퓨터를 견디도록 설계된 디지털 서명 방식입니다. ML-DSA와 SLH-DSA는 미국 NIST의 표준 FIPS 204와 FIPS 205이며, Falcon도 NIST가 선정했고 서명 크기가 더 작습니다.' },
      { q: '양자 내성 서명이 있으면 좋은 투자 대상인가요?', a: '아니요. 기술적 특성일 뿐 가격 예측이 아닙니다. 이 페이지는 투자 조언이 아닙니다.' },
    ],
    cta: '레이더에서 이 코인들 보기',
  },

  ar: {
    title: 'العملات المشفرة المقاومة للكم: القائمة والحالة — Vol Radar',
    description: 'أي عملات من أكبر 300 عملة تعمل فيها توقيعات ما بعد الكم على الشبكة الرئيسية وأيها ما زال يختبرها: نوع التوقيع وتاريخ الإطلاق ومصدر لكل عملة.',
    h1: 'العملات المشفرة المقاومة للكم: من الجاهز ومن ما زال يختبر',
    lead: 'عملات من أكبر 300 عملة حسب القيمة السوقية تعمل فيها توقيعات ما بعد الكم بالفعل أو تُجرَّب على شبكة اختبار. الخطط والوعود لا تُحتسب، ولكل عملة مصدر.',
    why: {
      h: 'لماذا تحتاج العملات إلى توقيعات ما بعد الكم',
      p: [
        'تُثبت معظم سلاسل الكتل ملكية العملات بتوقيعات المنحنيات الإهليلجية (ECDSA وEd25519). ويمكن لحاسوب كمّي قوي بما يكفي أن يستنتج المفتاح الخاص من المفتاح العام ويوقّع تحويلًا بدلًا من المالك. لا توجد آلة كهذه اليوم، لكن تعديل سلسلة كتل يستغرق سنوات، ولذلك تبدأ الشبكات من الآن.',
        'تعتمد توقيعات ما بعد الكم على رياضيات مختلفة: الشبيكات (ML-DSA وFalcon) أو دوال التجزئة (SLH-DSA وXMSS).',
      ],
    },
    signature: 'التوقيع',
    since: 'على الشبكة الرئيسية منذ',
    plan: 'خطة الشبكة الرئيسية',
    limits: {
      h: 'ما الذي لا تعنيه هذه الحالة',
      p: [
        'لا توجد هنا شبكة محمية بالكامل من الكم حتى الآن: فإنتاج الكتل والجسور والمفاتيح القديمة عمل منفصل. والحماية اختيارية في كل الشبكات تقريبًا: تبقى العملات تحت التوقيع القديم إلى أن ينتقل المالك إلى مفتاح جديد أو ينقلها إلى عنوان جديد.',
        'تُراجَع القائمة يدويًا وتتغير بسرعة. قبل أن تتصرف بناءً عليها، افتح المصدر ووثائق محفظتك.',
      ],
    },
    faq: [
      { q: 'ما العملات المشفرة المقاومة للكم اليوم؟', a: 'ضمن أكبر 300 عملة، تعمل توقيعات ما بعد الكم بالفعل على الشبكة الرئيسية لهذه العملات: {{live}}. وفي معظمها يجب على المالك تفعيل الحماية بنفسه.' },
      { q: 'هل البيتكوين مقاوم للكم؟', a: 'لا. توجد مقترحات للبيتكوين مثل BIP-360، لكن توقيعات ما بعد الكم لا تعمل في الشبكة بعد، ولذلك ليس في هذه القائمة.' },
      { q: 'ما هي ML-DSA وSLH-DSA وFalcon؟', a: 'أنظمة توقيع رقمي مصممة لمقاومة الحواسيب الكمية. ML-DSA وSLH-DSA هما معيارا FIPS 204 وFIPS 205 من المعهد الأمريكي NIST؛ أما Falcon فقد اختاره NIST أيضًا وتوقيعاته أصغر.' },
      { q: 'هل يجعل توقيع ما بعد الكم العملة استثمارًا جيدًا؟', a: 'لا. إنها خاصية تقنية وليست توقعًا للسعر. هذه الصفحة ليست نصيحة مالية.' },
    ],
    cta: 'شاهد هذه العملات على الرادار',
  },
};
