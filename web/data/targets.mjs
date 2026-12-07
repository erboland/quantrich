// Leaderboard targets. One line per organisation: [name, domain, category, region]
// Categories: bank | exchange | fintech | invest | infra | bench
export const CATEGORIES = {
  bank: 'Banks',
  exchange: 'Crypto',
  fintech: 'Fintech & payments',
  invest: 'Brokerage & investing',
  infra: 'Market infrastructure & regulators',
  bench: 'Big Tech (benchmark)',
};
const T = `
JPMorgan Chase|chase.com|bank|US
Bank of America|bankofamerica.com|bank|US
Wells Fargo|wellsfargo.com|bank|US
Citi|citi.com|bank|US
Goldman Sachs|goldmansachs.com|bank|US
Morgan Stanley|morganstanley.com|bank|US
U.S. Bank|usbank.com|bank|US
PNC|pnc.com|bank|US
Capital One|capitalone.com|bank|US
Truist|truist.com|bank|US
HSBC|hsbc.com|bank|UK
Barclays|barclays.co.uk|bank|UK
Lloyds Bank|lloydsbank.com|bank|UK
NatWest|natwest.com|bank|UK
Standard Chartered|sc.com|bank|UK
Santander|santander.com|bank|ES
BBVA|bbva.com|bank|ES
BNP Paribas|bnpparibas.com|bank|FR
Société Générale|societegenerale.com|bank|FR
Crédit Agricole|credit-agricole.com|bank|FR
Deutsche Bank|deutsche-bank.de|bank|DE
Commerzbank|commerzbank.de|bank|DE
ING|ing.com|bank|NL
UBS|ubs.com|bank|CH
UniCredit|unicreditgroup.eu|bank|IT
Intesa Sanpaolo|intesasanpaolo.com|bank|IT
Nordea|nordea.com|bank|FI
RBC|rbcroyalbank.com|bank|CA
TD|td.com|bank|CA
Scotiabank|scotiabank.com|bank|CA
BMO|bmo.com|bank|CA
MUFG|mufg.jp|bank|JP
SMBC|smbc.co.jp|bank|JP
Mizuho|mizuhogroup.com|bank|JP
ICBC|icbc.com.cn|bank|CN
China Construction Bank|ccb.com|bank|CN
Bank of China|boc.cn|bank|CN
DBS|dbs.com|bank|SG
OCBC|ocbc.com|bank|SG
UOB|uob.com.sg|bank|SG
HDFC Bank|hdfcbank.com|bank|IN
ICICI Bank|icicibank.com|bank|IN
State Bank of India|sbi.co.in|bank|IN
Commonwealth Bank|commbank.com.au|bank|AU
ANZ|anz.com.au|bank|AU
Westpac|westpac.com.au|bank|AU
NAB|nab.com.au|bank|AU
Itaú|itau.com.br|bank|BR
Bradesco|bradesco.com.br|bank|BR
Emirates NBD|emiratesnbd.com|bank|AE
Kaspi.kz|kaspi.kz|bank|KZ
Halyk Bank|halykbank.kz|bank|KZ
Bank CenterCredit|bcc.kz|bank|KZ
ForteBank|forte.kz|bank|KZ
Freedom Bank|bankffin.kz|bank|KZ
Eurasian Bank|eubank.kz|bank|KZ
Bereke Bank|berekebank.kz|bank|KZ
TBC Uzbekistan|tbcbank.uz|bank|UZ
Kapitalbank|kapitalbank.uz|bank|UZ
Binance|binance.com|exchange|Global
Coinbase|coinbase.com|exchange|US
Kraken|kraken.com|exchange|US
OKX|okx.com|exchange|Global
Bybit|bybit.com|exchange|Global
Bitget|bitget.com|exchange|Global
KuCoin|kucoin.com|exchange|Global
Gate|gate.com|exchange|Global
HTX|htx.com|exchange|Global
MEXC|mexc.com|exchange|Global
Crypto.com|crypto.com|exchange|Global
Gemini|gemini.com|exchange|US
Bitstamp|bitstamp.net|exchange|EU
Bitfinex|bitfinex.com|exchange|Global
Upbit|upbit.com|exchange|KR
Bithumb|bithumb.com|exchange|KR
Deribit|deribit.com|exchange|Global
BitMEX|bitmex.com|exchange|Global
Hyperliquid|hyperliquid.xyz|exchange|Global
Uniswap|uniswap.org|exchange|Global
MetaMask|metamask.io|exchange|Global
Ledger|ledger.com|exchange|FR
Trezor|trezor.io|exchange|CZ
Phantom|phantom.com|exchange|US
Blockchain.com|blockchain.com|exchange|UK
Circle|circle.com|exchange|US
Tether|tether.to|exchange|Global
Etherscan|etherscan.io|exchange|Global
CoinMarketCap|coinmarketcap.com|exchange|Global
CoinGecko|coingecko.com|exchange|Global
OpenSea|opensea.io|exchange|US
Stripe|stripe.com|fintech|US
PayPal|paypal.com|fintech|US
Square|squareup.com|fintech|US
Adyen|adyen.com|fintech|NL
Wise|wise.com|fintech|UK
Revolut|revolut.com|fintech|UK
Monzo|monzo.com|fintech|UK
Starling Bank|starlingbank.com|fintech|UK
N26|n26.com|fintech|DE
Chime|chime.com|fintech|US
SoFi|sofi.com|fintech|US
Klarna|klarna.com|fintech|SE
Affirm|affirm.com|fintech|US
Plaid|plaid.com|fintech|US
Brex|brex.com|fintech|US
Ramp|ramp.com|fintech|US
Mercury|mercury.com|fintech|US
Checkout.com|checkout.com|fintech|UK
Worldpay|worldpay.com|fintech|US
Fiserv|fiserv.com|fintech|US
FIS|fisglobal.com|fintech|US
Visa|visa.com|fintech|US
Mastercard|mastercard.com|fintech|US
American Express|americanexpress.com|fintech|US
Discover|discover.com|fintech|US
Venmo|venmo.com|fintech|US
Cash App|cash.app|fintech|US
Payoneer|payoneer.com|fintech|US
Airwallex|airwallex.com|fintech|SG
Nubank|nubank.com.br|fintech|BR
Mercado Pago|mercadopago.com|fintech|AR
Paytm|paytm.com|fintech|IN
PhonePe|phonepe.com|fintech|IN
Razorpay|razorpay.com|fintech|IN
Alipay|alipay.com|fintech|CN
Toss|toss.im|fintech|KR
GoCardless|gocardless.com|fintech|UK
Marqeta|marqeta.com|fintech|US
Uzum|uzum.uz|fintech|UZ
Charles Schwab|schwab.com|invest|US
Fidelity|fidelity.com|invest|US
Vanguard|vanguard.com|invest|US
BlackRock|blackrock.com|invest|US
Interactive Brokers|interactivebrokers.com|invest|US
E*TRADE|etrade.com|invest|US
Robinhood|robinhood.com|invest|US
eToro|etoro.com|invest|IL
Trading 212|trading212.com|invest|UK
Webull|webull.com|invest|US
Wealthfront|wealthfront.com|invest|US
Betterment|betterment.com|invest|US
Public|public.com|invest|US
Saxo|home.saxo|invest|DK
DEGIRO|degiro.com|invest|NL
Freedom24|freedom24.com|invest|KZ
TradingView|tradingview.com|invest|US
Morningstar|morningstar.com|invest|US
Swift|swift.com|infra|BE
Nasdaq|nasdaq.com|infra|US
NYSE|nyse.com|infra|US
LSEG|lseg.com|infra|UK
CME Group|cmegroup.com|infra|US
DTCC|dtcc.com|infra|US
Euroclear|euroclear.com|infra|BE
Federal Reserve|federalreserve.gov|infra|US
U.S. SEC|sec.gov|infra|US
European Central Bank|ecb.europa.eu|infra|EU
Bank of England|bankofengland.co.uk|infra|UK
BIS|bis.org|infra|CH
IMF|imf.org|infra|Global
National Bank of Kazakhstan|nationalbank.kz|infra|KZ
AIX (Astana)|aix.kz|infra|KZ
Google|google.com|bench|US
Cloudflare|cloudflare.com|bench|US
Apple|apple.com|bench|US
Microsoft|microsoft.com|bench|US
Amazon|amazon.com|bench|US
Meta|meta.com|bench|US
GitHub|github.com|bench|US
OpenAI|openai.com|bench|US
Anthropic|anthropic.com|bench|US
Netflix|netflix.com|bench|US
`;
export const TARGETS = T.trim().split('\n').map((l) => { const [name, domain, category, region] = l.split('|'); return { name, domain, category, region }; });
